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

	"github.com/arewageek/outbox/apps/host/internal/devices"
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
	name := flag.String("name", network.DefaultName(), "name other devices use to reach this computer")
	host := flag.String("host", "", "address to use in the QR code instead of the name")
	devServer := flag.String("dev-server", "", "for development: load the web app from this Vite server URL")
	keepOpen := flag.Bool("keep-open", false, "wait for Enter after an error, for windows that close by themselves")
	showVersion := flag.Bool("version", false, "print the version and exit")
	flag.Parse()

	if *showVersion {
		fmt.Println("outbox", version)
		return
	}

	var err error
	switch command := flag.Arg(0); command {
	case "":
		err = run(*name, *host, *port, *devServer)
	case "forget":
		err = forgetDevices()
	default:
		err = fmt.Errorf("unknown command %q", command)
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "outbox:", err)
		if *keepOpen {
			fmt.Fprintln(os.Stderr, "\nPress Enter to close.")
			fmt.Scanln()
		}
		os.Exit(1)
	}
}

// run serves the feed until the user presses Ctrl+C.
func run(name, host string, port int, devServer string) error {
	web, err := webHandler(devServer)
	if err != nil {
		return err
	}

	listener, err := net.Listen("tcp", ":"+strconv.Itoa(port))
	if err != nil {
		return fmt.Errorf("could not use port %d, is Outbox already running? %w", port, err)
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

	hosts, err := joinHosts(ctx, name, host)
	if err != nil {
		return err
	}

	remembered, err := openDevices()
	if err != nil {
		return err
	}

	key := rand.Text()
	httpServer := &http.Server{
		Handler:           server.New(feed.New(), files, remembered, key, web),
		ReadHeaderTimeout: 10 * time.Second,
		// Cancelling ctx also ends the open event streams, so shutdown is quick.
		BaseContext: func(net.Listener) context.Context { return ctx },
	}

	printInstructions(hosts, port, key)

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

func openDevices() (*devices.Store, error) {
	config, err := os.UserConfigDir()
	if err != nil {
		return nil, err
	}
	return devices.NewStore(filepath.Join(config, "outbox", "devices.json")), nil
}

func forgetDevices() error {
	remembered, err := openDevices()
	if err != nil {
		return err
	}
	if err := remembered.ForgetAll(); err != nil {
		return err
	}
	fmt.Println("All devices are forgotten. They need to scan the QR code next time.")
	fmt.Println("If Outbox is running, restart it to disconnect devices that are open now.")
	return nil
}

// joinHosts returns the addresses devices can use, best first. A name is best,
// because it stays the same when the network changes.
func joinHosts(ctx context.Context, name, host string) ([]string, error) {
	if host != "" {
		return []string{host}, nil
	}

	address, err := network.LANAddress()
	if err != nil {
		return nil, fmt.Errorf("could not find your network address, set it with --host: %w", err)
	}

	localName := network.LocalName(name)
	if localName == "" {
		return nil, fmt.Errorf("--name %q needs at least one letter or number", name)
	}
	if err := network.Announce(ctx, localName); err != nil {
		fmt.Fprintf(os.Stderr, "Cannot use the name %s: %v.\nThe link below has a number instead. To try another name, use --name.\n\n", localName, err)
		return []string{address}, nil
	}
	return []string{localName, address}, nil
}

func printInstructions(hosts []string, port int, key string) {
	joinURL := func(host string) string {
		return fmt.Sprintf("http://%s/join?key=%s", net.JoinHostPort(host, strconv.Itoa(port)), key)
	}

	best, backups := hosts[0], hosts[1:]
	fmt.Printf("outbox %s\n\nScan to join from a device on the same Wi-Fi:\n\n", version)
	qrterminal.GenerateHalfBlock(joinURL(best), qrterminal.L, os.Stdout)
	fmt.Printf("\n%s\n\n", joinURL(best))
	for _, backup := range backups {
		fmt.Printf("If that does not open: %s\n", joinURL(backup))
	}
	fmt.Printf("On this computer: %s\n\nPress Ctrl+C to stop.\n", joinURL("localhost"))
}
