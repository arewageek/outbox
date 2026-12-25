package server

import (
	"bufio"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/arewageek/outbox/apps/host/internal/feed"
)

const testKey = "secret"

func newTestServer(t *testing.T) (*httptest.Server, *http.Client) {
	t.Helper()
	ts := httptest.NewServer(New(feed.New(), testKey, fstest.MapFS{}))
	t.Cleanup(ts.Close)

	jar, err := cookiejar.New(nil)
	if err != nil {
		t.Fatal(err)
	}
	return ts, &http.Client{Jar: jar, Timeout: 5 * time.Second}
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
	// The redirect leads to the web app, which is empty in tests.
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

	resp, err := client.Get(ts.URL + "/api/events")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	if got := post(t, ts, client, `{"text":"hello"}`); got != http.StatusCreated {
		t.Fatalf("post status = %d, want 201", got)
	}

	line, err := bufio.NewReader(resp.Body).ReadString('\n')
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(line, "data: ") || !strings.Contains(line, `"text":"hello"`) {
		t.Fatalf("event = %q, want the posted message", line)
	}
}
