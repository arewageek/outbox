package server

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"github.com/arewageek/outbox/apps/host/internal/devices"
)

func connectStatus(t *testing.T, ts *httptest.Server, client *http.Client) int {
	t.Helper()
	resp, err := client.Get(ts.URL + "/api/events")
	return status(t, resp, err)
}

func remember(t *testing.T, ts *httptest.Server, client *http.Client) int {
	t.Helper()
	resp, err := client.Post(ts.URL+"/api/remember", "", nil)
	return status(t, resp, err)
}

func isRemembered(t *testing.T, ts *httptest.Server, client *http.Client) bool {
	t.Helper()
	_, data := openStream(t, ts, client).next(t)
	var received session
	if err := json.Unmarshal([]byte(data), &received); err != nil {
		t.Fatal(err)
	}
	return received.Remembered
}

func TestOnlyRememberedDevicesJoinTheNextSession(t *testing.T) {
	remembered := devices.NewStore(filepath.Join(t.TempDir(), "devices.json"))
	first := startServer(t, context.Background(), testKey, remembered)
	phone, guest := newClient(t), newClient(t)
	join(t, first, phone)
	join(t, first, guest)

	if isRemembered(t, first, phone) {
		t.Error("the phone is remembered before asking")
	}
	if got := remember(t, first, phone); got != http.StatusNoContent {
		t.Fatalf("remember status = %d, want 204", got)
	}
	if !isRemembered(t, first, phone) {
		t.Error("the phone is not told that it is remembered")
	}

	next := startServer(t, context.Background(), "a new secret", remembered)
	if got := connectStatus(t, next, phone); got != http.StatusOK {
		t.Errorf("phone status = %d, want 200", got)
	}
	if got := connectStatus(t, next, guest); got != http.StatusUnauthorized {
		t.Errorf("guest status = %d, want 401", got)
	}
	if got := post(t, next, phone, `{"text":"hi"}`); got != http.StatusCreated {
		t.Fatalf("post status = %d, want 201", got)
	}
	if !firstItem(t, next, phone).Mine {
		t.Error("the phone does not see its own item as mine")
	}

	if err := remembered.ForgetAll(); err != nil {
		t.Fatal(err)
	}
	if got := connectStatus(t, next, phone); got != http.StatusUnauthorized {
		t.Errorf("forgotten phone status = %d, want 401", got)
	}
}

func TestStrangersCannotBeRemembered(t *testing.T) {
	ts, stranger := newTestServer(t)
	if got := remember(t, ts, stranger); got != http.StatusUnauthorized {
		t.Errorf("status = %d, want 401", got)
	}
}
