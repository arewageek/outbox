// Package server serves the web app and relays the shared feed.
package server

import (
	"io/fs"
	"net/http"

	"github.com/arewageek/outbox/apps/host/internal/feed"
)

type server struct {
	feed *feed.Feed
	key  string
}

// New returns the handler for the web app and its API. Only devices that
// joined with key can read or add to the feed.
func New(items *feed.Feed, key string, web fs.FS) http.Handler {
	s := &server{feed: items, key: key}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /join", s.join)
	mux.Handle("GET /api/events", s.requireKey(s.streamEvents))
	mux.Handle("POST /api/messages", s.requireKey(s.postMessage))
	mux.Handle("GET /", http.FileServerFS(web))
	return mux
}
