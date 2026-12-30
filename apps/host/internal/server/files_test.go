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

	"github.com/arewageek/outbox/apps/host/internal/feed"
)

// Enough of a PNG to be recognised, followed by more than the 512 bytes read
// for detection, so that a lost or repeated start would show.
var testImage = append([]byte("\x89PNG\r\n\x1a\n"), bytes.Repeat([]byte("pixel"), 200)...)

func postFile(t *testing.T, ts *httptest.Server, client *http.Client, content []byte) int {
	t.Helper()
	resp, err := client.Post(ts.URL+"/api/files?name=cat.png&group=holiday", "application/octet-stream", bytes.NewReader(content))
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

func TestSharedFileCanBeDownloaded(t *testing.T) {
	ts, client := newTestServer(t)
	join(t, ts, client)

	if got := postFile(t, ts, client, testImage); got != http.StatusCreated {
		t.Fatalf("post status = %d, want 201", got)
	}
	file := firstEvent(t, ts, client).File
	want := feed.File{ID: file.ID, Name: "cat.png", Kind: feed.KindImage, Size: int64(len(testImage)), Group: "holiday"}
	if *file != want {
		t.Fatalf("file = %+v, want %+v", *file, want)
	}

	resp, err := client.Get(ts.URL + "/api/files/" + file.ID)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	if content, _ := io.ReadAll(resp.Body); !bytes.Equal(content, testImage) {
		t.Errorf("downloaded %d bytes that differ from the %d sent", len(content), len(testImage))
	}
}

func TestOnlyKnownTypesOpenInTheBrowser(t *testing.T) {
	for name, test := range map[string]struct {
		content     string
		kind        feed.Kind
		contentType string
	}{
		"PNG":          {string(testImage), feed.KindImage, "image/png"},
		"MP4":          {"\x00\x00\x00\x14ftypmp42\x00\x00\x00\x00isom", feed.KindVideo, "video/mp4"},
		"Android MP4":  {"\x00\x00\x00\x14ftypisom\x00\x00\x02\x00isom", feed.KindVideo, "video/mp4"},
		"iPhone video": {"\x00\x00\x00\x14ftypqt  \x00\x00\x00\x00qt  ", feed.KindVideo, "video/quicktime"},
		"HEIC photo":   {"\x00\x00\x00\x14ftypheic\x00\x00\x00\x00mif1", feed.KindOther, unknownType},
		"HTML":         {"<!DOCTYPE html><script>alert(1)</script>", feed.KindOther, unknownType},
		"SVG":          {`<svg xmlns="http://www.w3.org/2000/svg"></svg>`, feed.KindOther, unknownType},
		"PDF":          {"%PDF-1.7", feed.KindOther, unknownType},
		"empty":        {"", feed.KindOther, unknownType},
	} {
		t.Run(name, func(t *testing.T) {
			ts, client := newTestServer(t)
			join(t, ts, client)
			if got := postFile(t, ts, client, []byte(test.content)); got != http.StatusCreated {
				t.Fatalf("post status = %d, want 201", got)
			}
			file := firstEvent(t, ts, client).File
			if file.Kind != test.kind {
				t.Errorf("kind = %q, want %q", file.Kind, test.kind)
			}

			resp, err := client.Get(ts.URL + "/api/files/" + file.ID)
			status(t, resp, err)
			if got := resp.Header.Get("Content-Type"); got != test.contentType {
				t.Errorf("content type = %q, want %q", got, test.contentType)
			}
			downloads := resp.Header.Get("Content-Disposition") == "attachment"
			if want := test.kind == feed.KindOther; downloads != want {
				t.Errorf("sent as a download = %t, want %t", downloads, want)
			}
		})
	}
}

func TestFilesRequireKey(t *testing.T) {
	ts, client := newTestServer(t)

	if got := postFile(t, ts, client, testImage); got != http.StatusUnauthorized {
		t.Errorf("post status = %d, want 401", got)
	}
	resp, err := client.Get(ts.URL + "/api/files/anything")
	if got := status(t, resp, err); got != http.StatusUnauthorized {
		t.Errorf("get status = %d, want 401", got)
	}
}
