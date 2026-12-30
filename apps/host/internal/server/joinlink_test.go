package server

import (
	"bytes"
	"encoding/json"
	"image/png"
	"net/http"
	"testing"
)

func TestJoinedDeviceCanInviteAnother(t *testing.T) {
	ts, client := newTestServer(t)
	join(t, ts, client)

	resp, err := client.Get(ts.URL + "/api/join-link")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var received struct {
		Link string
		QR   []byte
	}
	if err := json.NewDecoder(resp.Body).Decode(&received); err != nil {
		t.Fatal(err)
	}

	if received.Link != testJoinLink {
		t.Errorf("link = %q, want %q", received.Link, testJoinLink)
	}
	if _, err := png.Decode(bytes.NewReader(received.QR)); err != nil {
		t.Errorf("the QR code is not an image: %v", err)
	}
}

func TestStrangersCannotGetTheJoinLink(t *testing.T) {
	ts, stranger := newTestServer(t)
	resp, err := stranger.Get(ts.URL + "/api/join-link")
	if got := status(t, resp, err); got != http.StatusUnauthorized {
		t.Errorf("status = %d, want 401", got)
	}
}
