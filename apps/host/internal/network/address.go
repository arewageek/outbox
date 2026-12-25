// Package network finds how other devices can reach this computer.
package network

import "net"

// LANAddress returns this computer's address on the local network.
func LANAddress() (string, error) {
	// Connecting over UDP sends nothing. It only asks the system which local
	// address it would use to reach the network. 192.0.2.1 is reserved for
	// documentation, so no real computer is involved.
	conn, err := net.Dial("udp4", "192.0.2.1:9")
	if err != nil {
		return "", err
	}
	defer conn.Close()

	host, _, err := net.SplitHostPort(conn.LocalAddr().String())
	return host, err
}
