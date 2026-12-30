package server

import (
	"bufio"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/arewageek/outbox/apps/host/internal/devices"
)

type eventStream struct {
	lines *bufio.Scanner
}

func openStream(t *testing.T, ts *httptest.Server, client *http.Client) eventStream {
	t.Helper()
	resp, err := client.Get(ts.URL + "/api/events")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { resp.Body.Close() })
	return eventStream{lines: bufio.NewScanner(resp.Body)}
}

// next waits for the next event. The client's timeout is shorter than the
// keep-alive, so it fails if the host does not send at once.
func (s eventStream) next(t *testing.T) (name, data string) {
	t.Helper()
	for s.lines.Scan() {
		line := s.lines.Text()
		if value, ok := strings.CutPrefix(line, "event: "); ok {
			name = value
		}
		if value, ok := strings.CutPrefix(line, "data: "); ok {
			return name, value
		}
	}
	t.Fatalf("the stream ended without another event: %v", s.lines.Err())
	return "", ""
}

func firstItem(t *testing.T, ts *httptest.Server, client *http.Client) receivedItem {
	t.Helper()
	stream := openStream(t, ts, client)
	stream.next(t) // the session
	_, data := stream.next(t)
	var item receivedItem
	if err := json.Unmarshal([]byte(data), &item); err != nil {
		t.Fatal(err)
	}
	return item
}

func TestStreamStartsWithTheSession(t *testing.T) {
	first, client := newTestServer(t)
	join(t, first, client)
	name, session := openStream(t, first, client).next(t)
	if name != "session" || session == "" {
		t.Fatalf("first event = %q %q, want a session", name, session)
	}
	if _, again := openStream(t, first, client).next(t); again != session {
		t.Error("the session changed while the host was running")
	}

	restarted, client := newTestServer(t)
	join(t, restarted, client)
	if _, next := openStream(t, restarted, client).next(t); next == session {
		t.Error("a restarted host kept the same session")
	}
}

func TestDevicesAreToldWhenTheHostStops(t *testing.T) {
	ctx, stop := context.WithCancel(context.Background())
	defer stop()
	ts, client := startServer(t, ctx, testKey, devices.NewStore(filepath.Join(t.TempDir(), "devices.json"))), newClient(t)
	join(t, ts, client)
	stream := openStream(t, ts, client)
	stream.next(t) // the session

	stop()
	if name, _ := stream.next(t); name != "ended" {
		t.Errorf("event = %q, want ended", name)
	}
}

func TestOnlyTheSenderSeesAnItemAsMine(t *testing.T) {
	ts, phone := newTestServer(t)
	join(t, ts, phone)

	laptop := newClient(t)
	join(t, ts, laptop)

	if got := post(t, ts, phone, `{"text":"hi"}`); got != http.StatusCreated {
		t.Fatalf("post status = %d, want 201", got)
	}
	join(t, ts, phone) // scanning again keeps the same identity

	if !firstItem(t, ts, phone).Mine {
		t.Error("the sender does not see its item as mine")
	}
	if firstItem(t, ts, laptop).Mine {
		t.Error("another device sees the item as mine")
	}
}
