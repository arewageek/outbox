package main

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strconv"
	"syscall"
	"time"

	"github.com/arewageek/outbox/apps/host/internal/feed"
	"github.com/arewageek/outbox/apps/host/internal/server"
	"github.com/arewageek/outbox/apps/host/internal/storage"
)

type hostOptions struct {
	port      int
	name      string
	host      string
	devServer string
	noBrowser bool
}

// run serves the feed until the user presses Ctrl+C.
func run(options hostOptions) error {
	web, err := webHandler(options.devServer)
	if err != nil {
		return err
	}

	listener, err := listen(options.port)
	if err != nil {
		return err
	}

	// Opened only once the port is ours, so that starting a second host cannot
	// delete the files of the first.
	files, err := openFileStore(options.port)
	if err != nil {
		return fmt.Errorf("could not prepare the folder for shared files: %w", err)
	}
	defer files.Close()

	// SIGHUP is sent when the terminal is closed.
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM, syscall.SIGHUP)
	defer stop()

	hosts, err := joinHosts(ctx, options.name, options.host)
	if err != nil {
		return err
	}

	remembered, err := openDevices()
	if err != nil {
		return err
	}

	key, oneTimeKey := rand.Text(), rand.Text()
	httpServer := &http.Server{
		Handler:           server.New(feed.New(), files, remembered, key, oneTimeKey, joinLink(hosts[0], options.port, key), web),
		ReadHeaderTimeout: 10 * time.Second,
		// Cancelling ctx also ends the open event streams, so shutdown is quick.
		BaseContext: func(net.Listener) context.Context { return ctx },
	}

	printInstructions(hosts, options.port, key)

	serveError := make(chan error, 1)
	go func() { serveError <- httpServer.Serve(listener) }()
	if !options.noBrowser {
		go openBrowser(joinLink("localhost", options.port, oneTimeKey))
	}

	select {
	case err := <-serveError:
		return err
	case <-ctx.Done():
	}

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	if err := httpServer.Shutdown(shutdownCtx); errors.Is(err, context.DeadlineExceeded) {
		httpServer.Close() // cut off uploads that are still running
	} else if err != nil {
		return err
	}
	fmt.Println("\nSession ended.")
	return nil
}

// listen takes the port, or explains what is in the way.
func listen(port int) (net.Listener, error) {
	listener, err := net.Listen("tcp", ":"+strconv.Itoa(port))
	if err == nil {
		return listener, nil
	}
	// The system's "in use" error differs between Windows and the others, so
	// this looks for a program that answers on the port instead.
	other, dialErr := net.Dial("tcp", net.JoinHostPort("localhost", strconv.Itoa(port)))
	if dialErr != nil {
		return nil, fmt.Errorf("could not use port %d: %w", port, err)
	}
	other.Close()
	return nil, fmt.Errorf("port %d is taken. If Outbox is already open, use that window. Otherwise choose another port with --port", port)
}

// openFileStore uses one folder per port. Only one host can hold a port, so
// whatever is already there was left by a run that did not stop cleanly.
func openFileStore(port int) (*storage.Store, error) {
	cache, err := os.UserCacheDir()
	if err != nil {
		return nil, err
	}
	return storage.Open(filepath.Join(cache, "outbox", strconv.Itoa(port)))
}
