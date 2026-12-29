package server

import (
	"bufio"
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

// Enough of a PNG to be recognised, followed by more than the 512 bytes read
// for detection, so that a lost or repeated start would show.
var testImage = append([]byte("\x89PNG\r\n\x1a\n"), bytes.Repeat([]byte("pixel"), 200)...)

func postImage(t *testing.T, ts *httptest.Server, client *http.Client, content []byte) int {
	t.Helper()
	resp, err := client.Post(ts.URL+"/api/images?name=cat.png&group=holiday", "image/png", bytes.NewReader(content))
	return status(t, resp, err)
}

// firstEvent reads the first item from the feed.
func firstEvent(t *testing.T, ts *httptest.Server, client *http.Client) event {
	t.Helper()
	resp, err := client.Get(ts.URL + "/api/events")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	lines := bufio.NewScanner(resp.Body)
	for lines.Scan() {
		data, ok := strings.CutPrefix(lines.Text(), "data: ")
		if !ok {
			continue
		}
		var item event
		if err := json.Unmarshal([]byte(data), &item); err != nil {
			t.Fatal(err)
		}
		return item
	}
	t.Fatal("the stream ended without an item")
	return event{}
}

func TestSharedImageCanBeDownloaded(t *testing.T) {
	ts, client := newTestServer(t)
	join(t, ts, client)

	if got := postImage(t, ts, client, testImage); got != http.StatusCreated {
		t.Fatalf("post status = %d, want 201", got)
	}
	item := firstEvent(t, ts, client)
	if item.Image == nil || item.Image.Name != "cat.png" || item.Image.Group != "holiday" {
		t.Fatalf("image = %+v, want cat.png in group holiday", item.Image)
	}

	resp, err := client.Get(ts.URL + "/api/images/" + item.Image.ID)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	if got := resp.Header.Get("Content-Type"); got != "image/png" {
		t.Errorf("content type = %q, want image/png", got)
	}
	if content, _ := io.ReadAll(resp.Body); !bytes.Equal(content, testImage) {
		t.Errorf("downloaded %d bytes that differ from the %d sent", len(content), len(testImage))
	}
}

func TestOtherFilesAreRejected(t *testing.T) {
	ts, client := newTestServer(t)
	join(t, ts, client)

	for name, content := range map[string]string{
		"text":  "just text",
		"SVG":   `<svg xmlns="http://www.w3.org/2000/svg"></svg>`,
		"empty": "",
	} {
		if got := postImage(t, ts, client, []byte(content)); got != http.StatusUnsupportedMediaType {
			t.Errorf("%s: status = %d, want 415", name, got)
		}
	}
}

func TestImagesRequireKey(t *testing.T) {
	ts, client := newTestServer(t)

	if got := postImage(t, ts, client, testImage); got != http.StatusUnauthorized {
		t.Errorf("post status = %d, want 401", got)
	}
	resp, err := client.Get(ts.URL + "/api/images/anything")
	if got := status(t, resp, err); got != http.StatusUnauthorized {
		t.Errorf("get status = %d, want 401", got)
	}
}
