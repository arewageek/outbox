// Command outbox runs the Outbox host.
package main

import (
	"context"
	"crypto/rand"
	"errors"
	"flag"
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
	"github.com/arewageek/outbox/apps/host/internal/network"
	"github.com/arewageek/outbox/apps/host/internal/server"
	"github.com/arewageek/outbox/apps/host/internal/storage"
	"github.com/mdp/qrterminal/v3"
)

// version is overridden at build time with -ldflags "-X main.version=...".
var version = "dev"

func main() {
	port := flag.Int("port", 4321, "port to listen on")
	host := flag.String("host", "", "address other devices use to reach this computer (detected if empty)")
	devServer := flag.String("dev-server", "", "for development: load the web app from this Vite server URL")
	flag.Parse()

	if err := run(*host, *port, *devServer); err != nil {
		fmt.Fprintln(os.Stderr, "outbox:", err)
		os.Exit(1)
	}
}

// run serves the feed until the user presses Ctrl+C.
func run(host string, port int, devServer string) error {
	if host == "" {
		address, err := network.LANAddress()
		if err != nil {
			return fmt.Errorf("could not find your network address, set it with --host: %w", err)
		}
		host = address
	}

	web, err := webHandler(devServer)
	if err != nil {
		return err
	}

	listener, err := net.Listen("tcp", ":"+strconv.Itoa(port))
	if err != nil {
		return err
	}

	// Opened only once the port is ours, so that starting a second host cannot
	// delete the files of the first.
	files, err := openFileStore(port)
	if err != nil {
		return fmt.Errorf("could not prepare the folder for shared files: %w", err)
	}
	defer files.Close()

	// SIGHUP is sent when the terminal is closed.
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM, syscall.SIGHUP)
	defer stop()

	key := rand.Text()
	httpServer := &http.Server{
		Handler:           server.New(feed.New(), files, key, web),
		ReadHeaderTimeout: 10 * time.Second,
		// Cancelling ctx also ends the open event streams, so shutdown is quick.
		BaseContext: func(net.Listener) context.Context { return ctx },
	}

	printInstructions(host, port, key)

	serveError := make(chan error, 1)
	go func() { serveError <- httpServer.Serve(listener) }()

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

// openFileStore uses one folder per port. Only one host can hold a port, so
// whatever is already there was left by a run that did not stop cleanly.
func openFileStore(port int) (*storage.Store, error) {
	cache, err := os.UserCacheDir()
	if err != nil {
		return nil, err
	}
	return storage.Open(filepath.Join(cache, "outbox", strconv.Itoa(port)))
}

func printInstructions(host string, port int, key string) {
	joinURL := func(host string) string {
		return fmt.Sprintf("http://%s/join?key=%s", net.JoinHostPort(host, strconv.Itoa(port)), key)
	}

	fmt.Printf("outbox %s\n\nScan to join from a device on the same Wi-Fi:\n\n", version)
	qrterminal.GenerateHalfBlock(joinURL(host), qrterminal.L, os.Stdout)
	fmt.Printf("\n%s\n\nOn this computer: %s\n\nPress Ctrl+C to stop.\n", joinURL(host), joinURL("localhost"))
}
