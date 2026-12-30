package main

import (
	"net"
	"strings"
	"testing"
)

func TestListenSaysThatThePortIsTaken(t *testing.T) {
	other, err := net.Listen("tcp", ":0")
	if err != nil {
		t.Fatal(err)
	}
	defer other.Close()

	_, err = listen(other.Addr().(*net.TCPAddr).Port)
	if err == nil || !strings.Contains(err.Error(), "is taken") {
		t.Errorf("error = %v, want one saying that the port is taken", err)
	}
}

func TestListenKeepsOtherErrors(t *testing.T) {
	_, err := listen(99999)
	if err == nil || !strings.Contains(err.Error(), "invalid port") {
		t.Errorf("error = %v, want the reason from the system", err)
	}
}
