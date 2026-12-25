// Command outbox runs the Outbox host.
package main

import (
	"context"
	"crypto/rand"
	"errors"
	"flag"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"syscall"
	"time"

	"github.com/arewageek/outbox/apps/host/internal/feed"
	"github.com/arewageek/outbox/apps/host/internal/network"
	"github.com/arewageek/outbox/apps/host/internal/server"
	"github.com/arewageek/outbox/apps/host/internal/webui"
	"github.com/mdp/qrterminal/v3"
)

// version is overridden at build time with -ldflags "-X main.version=...".
var version = "dev"

func main() {
	port := flag.Int("port", 4321, "port to listen on")
	host := flag.String("host", "", "address other devices use to reach this computer (detected if empty)")
	flag.Parse()

	if err := run(*host, *port); err != nil {
		fmt.Fprintln(os.Stderr, "outbox:", err)
		os.Exit(1)
	}
}

// run serves the feed until the user presses Ctrl+C.
func run(host string, port int) error {
	if host == "" {
		address, err := network.LANAddress()
		if err != nil {
			return fmt.Errorf("could not find your network address, set it with --host: %w", err)
		}
		host = address
	}

	web, err := webui.FS()
	if err != nil {
		return err
	}
	if _, err := fs.Stat(web, "index.html"); err != nil {
		fmt.Fprintln(os.Stderr, "Warning: the web app is not built. Run \"make build\".")
	}

	listener, err := net.Listen("tcp", ":"+strconv.Itoa(port))
	if err != nil {
		return err
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	key := rand.Text()
	httpServer := &http.Server{
		Handler:           server.New(feed.New(), key, web),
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
	if err := httpServer.Shutdown(shutdownCtx); err != nil && !errors.Is(err, context.DeadlineExceeded) {
		return err
	}
	fmt.Println("\nSession ended.")
	return nil
}

func printInstructions(host string, port int, key string) {
	joinURL := func(host string) string {
		return fmt.Sprintf("http://%s/join?key=%s", net.JoinHostPort(host, strconv.Itoa(port)), key)
	}

	fmt.Printf("outbox %s\n\nScan to join from a device on the same Wi-Fi:\n\n", version)
	qrterminal.GenerateHalfBlock(joinURL(host), qrterminal.L, os.Stdout)
	fmt.Printf("\n%s\n\nOn this computer: %s\n\nPress Ctrl+C to stop.\n", joinURL(host), joinURL("localhost"))
}
