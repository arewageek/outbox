// Package server serves the web app and relays the shared feed.
package server

import (
	"net/http"

	"github.com/arewageek/outbox/apps/host/internal/feed"
	"github.com/arewageek/outbox/apps/host/internal/storage"
)

type server struct {
	feed   *feed.Feed
	images *storage.Store
	key    string
}

// New returns the handler for the web app and its API. Only devices that
// joined with key can read or add to the feed.
func New(items *feed.Feed, images *storage.Store, key string, web http.Handler) http.Handler {
	s := &server{feed: items, images: images, key: key}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /join", s.join)
	mux.Handle("GET /api/events", s.requireKey(s.streamEvents))
	mux.Handle("POST /api/messages", s.requireKey(s.postMessage))
	mux.Handle("POST /api/images", s.requireKey(s.postImage))
	mux.Handle("GET /api/images/{id}", s.requireKey(s.getImage))
	mux.Handle("GET /", web)
	return mux
}
