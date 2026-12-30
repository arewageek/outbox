package network

import (
	"context"
	"errors"
	"log"
	"net"
	"net/netip"
	"slices"
	"time"

	"github.com/pion/mdns/v2"
	"golang.org/x/net/ipv4"
)

const (
	// The mDNS standard asks for three tries, 250ms apart, before using a name.
	nameCheckInterval = 250 * time.Millisecond
	nameCheckTimeout  = 3 * nameCheckInterval

	// Short, so that devices soon notice a changed address.
	answerLifetimeSeconds = 10

	addressCheckInterval = 5 * time.Second
)

var errNameTaken = errors.New("another computer on this network uses it")

// Announce lets devices on the local network find this computer by name, using
// mDNS, until ctx is cancelled. It keeps working when the network changes.
func Announce(ctx context.Context, name string) error {
	addresses := localAddresses()
	responder, err := startResponder(ctx, name, addresses)
	if err != nil {
		return err
	}
	go followNetwork(ctx, name, addresses, responder)
	return nil
}

// followNetwork restarts the responder whenever this computer's addresses
// change, because a responder only knows the ones it started with.
func followNetwork(ctx context.Context, name string, addresses []netip.Addr, responder *mdns.Conn) {
	ticker := time.NewTicker(addressCheckInterval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			closeResponder(responder)
			return
		case <-ticker.C:
		}

		current := localAddresses()
		if responder != nil && slices.Equal(current, addresses) {
			continue
		}
		closeResponder(responder)

		var err error
		responder, err = startResponder(ctx, name, current)
		// While there is no network this fails every time, so report it once.
		if err != nil && !slices.Equal(current, addresses) {
			log.Printf("Devices cannot use %s for now: %v", name, err)
		}
		addresses = current
	}
}

// startResponder answers for name, unless another computer already does.
func startResponder(ctx context.Context, name string, own []netip.Addr) (*mdns.Conn, error) {
	if err := checkNameIsFree(ctx, name, own); err != nil {
		return nil, err
	}
	return openMDNS(mdns.WithLocalNames(name), mdns.WithResponseTTL(answerLifetimeSeconds))
}

func checkNameIsFree(ctx context.Context, name string, own []netip.Addr) error {
	conn, err := openMDNS(mdns.WithQueryInterval(nameCheckInterval))
	if err != nil {
		return err
	}
	defer conn.Close()

	ctx, cancel := context.WithTimeout(ctx, nameCheckTimeout)
	defer cancel()
	_, owner, err := conn.QueryAddr(ctx, name)
	if err != nil {
		return nil // nobody answered
	}
	// Another Outbox on this computer may share the name.
	if slices.Contains(own, owner) {
		return nil
	}
	return errNameTaken
}

func openMDNS(options ...mdns.ServerOption) (*mdns.Conn, error) {
	address, err := net.ResolveUDPAddr("udp4", mdns.DefaultAddressIPv4)
	if err != nil {
		return nil, err
	}
	// Go lets several programs share a multicast address, so this works next to
	// the system's own mDNS service.
	socket, err := net.ListenUDP("udp4", address)
	if err != nil {
		return nil, err
	}
	conn, err := mdns.NewServer(ipv4.NewPacketConn(socket), nil, options...)
	if err != nil {
		socket.Close()
		return nil, err
	}
	return conn, nil
}

func closeResponder(responder *mdns.Conn) {
	if responder != nil {
		responder.Close()
	}
}

func localAddresses() []netip.Addr {
	found, err := net.InterfaceAddrs()
	if err != nil {
		return nil
	}
	var addresses []netip.Addr
	for _, address := range found {
		if prefix, err := netip.ParsePrefix(address.String()); err == nil {
			addresses = append(addresses, prefix.Addr())
		}
	}
	return addresses
}
