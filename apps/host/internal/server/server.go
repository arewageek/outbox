// Package server serves the web app and relays the shared feed.
package server

import (
	"crypto/rand"
	"net/http"

	"github.com/arewageek/outbox/apps/host/internal/feed"
	"github.com/arewageek/outbox/apps/host/internal/storage"
)

type server struct {
	feed  *feed.Feed
	files *storage.Store
	key   string
	// session is new on each run, so devices can tell a restarted host apart.
	session string
}

// New returns the handler for the web app and its API. Only devices that
// joined with key can read or add to the feed.
func New(items *feed.Feed, files *storage.Store, key string, web http.Handler) http.Handler {
	s := &server{feed: items, files: files, key: key, session: rand.Text()}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /join", s.join)
	mux.Handle("GET /api/events", s.requireKey(s.streamEvents))
	mux.Handle("POST /api/messages", s.requireKey(s.postMessage))
	mux.Handle("POST /api/files", s.requireKey(s.postFile))
	mux.Handle("GET /api/files/{id}", s.requireKey(s.getFile))
	mux.Handle("GET /", web)
	return mux
}
