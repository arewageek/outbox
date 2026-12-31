package main

import (
	"context"
	"fmt"
	"net"
	"os"
	"strconv"

	"github.com/arewageek/outbox/apps/host/internal/browser"
	"github.com/arewageek/outbox/apps/host/internal/network"
	"github.com/mdp/qrterminal/v3"
)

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

func joinLink(host string, port int, key string) string {
	return fmt.Sprintf("http://%s/join?key=%s", net.JoinHostPort(host, strconv.Itoa(port)), key)
}

func printInstructions(hosts []string, port int, key string) {
	best, backups := joinLink(hosts[0], port, key), hosts[1:]
	fmt.Printf("outbox %s\n\nScan to join from a device on the same Wi-Fi:\n\n", version)
	qrterminal.GenerateHalfBlock(best, qrterminal.L, os.Stdout)
	fmt.Printf("\n%s\n\n", best)
	for _, backup := range backups {
		fmt.Printf("If that does not open: %s\n", joinLink(backup, port, key))
	}
	fmt.Printf("On this computer: %s\n\nPress Ctrl+C to stop.\n", joinLink("localhost", port, key))
}

func openBrowser(link string) {
	if err := browser.Open(link); err != nil {
		fmt.Printf("\nCould not open your browser (%v). Open the link next to \"On this computer\" yourself.\n", err)
	}
}
