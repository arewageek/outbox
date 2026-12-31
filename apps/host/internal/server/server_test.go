package server

import (
	"context"
	"net"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/arewageek/outbox/apps/host/internal/devices"
	"github.com/arewageek/outbox/apps/host/internal/feed"
	"github.com/arewageek/outbox/apps/host/internal/storage"
)

const testKey = "secret"
const testOneTimeKey = "one-time-secret"
const testJoinLink = "http://outbox-test.local:4321/join?key=" + testKey

func newTestServer(t *testing.T) (*httptest.Server, *http.Client) {
	t.Helper()
	remembered := devices.NewStore(filepath.Join(t.TempDir(), "devices.json"))
	return startServer(t, context.Background(), testKey, remembered), newClient(t)
}

// startServer runs until ctx is cancelled, as the real host does.
func startServer(t *testing.T, ctx context.Context, key string, remembered *devices.Store) *httptest.Server {
	t.Helper()
	files, err := storage.Open(filepath.Join(t.TempDir(), "files"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { files.Close() })
	ts := httptest.NewUnstartedServer(New(feed.New(), files, remembered, key, testOneTimeKey, testJoinLink, http.NotFoundHandler()))
	ts.Config.BaseContext = func(net.Listener) context.Context { return ctx }
	ts.Start()
	t.Cleanup(ts.Close)
	return ts
}

func newClient(t *testing.T) *http.Client {
	t.Helper()
	jar, err := cookiejar.New(nil)
	if err != nil {
		t.Fatal(err)
	}
	return &http.Client{Jar: jar, Timeout: 5 * time.Second}
}

func status(t *testing.T, resp *http.Response, err error) int {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	return resp.StatusCode
}

func join(t *testing.T, ts *httptest.Server, client *http.Client) {
	t.Helper()
	// The redirect leads to the web app, which tests do not have.
	resp, err := client.Get(ts.URL + "/join?key=" + testKey)
	status(t, resp, err)
}

func post(t *testing.T, ts *httptest.Server, client *http.Client, body string) int {
	t.Helper()
	resp, err := client.Post(ts.URL+"/api/messages", "application/json", strings.NewReader(body))
	return status(t, resp, err)
}

func TestAPIRequiresKey(t *testing.T) {
	ts, client := newTestServer(t)

	if got := post(t, ts, client, `{"text":"hi"}`); got != http.StatusUnauthorized {
		t.Errorf("post status = %d, want 401", got)
	}
	resp, err := client.Get(ts.URL + "/api/events")
	if got := status(t, resp, err); got != http.StatusUnauthorized {
		t.Errorf("events status = %d, want 401", got)
	}
	resp, err = client.Get(ts.URL + "/join?key=wrong")
	if got := status(t, resp, err); got != http.StatusUnauthorized {
		t.Errorf("join status = %d, want 401", got)
	}
}

func TestInvalidMessagesAreRejected(t *testing.T) {
	ts, client := newTestServer(t)
	join(t, ts, client)

	tooLarge := `{"text":"` + strings.Repeat("a", maxMessageBytes) + `"}`
	for name, body := range map[string]string{
		"not JSON":  "hi",
		"blank":     `{"text":"  "}`,
		"too large": tooLarge,
	} {
		if got := post(t, ts, client, body); got != http.StatusBadRequest {
			t.Errorf("%s: status = %d, want 400", name, got)
		}
	}
}

func TestPostedMessageIsStreamed(t *testing.T) {
	ts, client := newTestServer(t)
	join(t, ts, client)
	stream := openStream(t, ts, client)
	stream.next(t) // the session

	if got := post(t, ts, client, `{"text":"hello"}`); got != http.StatusCreated {
		t.Fatalf("post status = %d, want 201", got)
	}
	if name, data := stream.next(t); name != "item" || !strings.Contains(data, `"text":"hello"`) {
		t.Fatalf("event = %s %s, want the posted message", name, data)
	}
}
