// Package server serves the web app and relays the shared feed.
package server

import (
	"crypto/rand"
	"net/http"

	"github.com/arewageek/outbox/apps/host/internal/devices"
	"github.com/arewageek/outbox/apps/host/internal/feed"
	"github.com/arewageek/outbox/apps/host/internal/storage"
)

type server struct {
	feed    *feed.Feed
	files   *storage.Store
	devices *devices.Store
	key     string
	oneTime *oneTimeKey
	// joinLink is the address in the QR code. It contains key.
	joinLink string
	// session is new on each run, so devices can tell a restarted host apart.
	session string
}

// New returns the handler for the web app and its API. Only devices that
// joined with key or oneTime, or that are in remembered, can read or add to the
// feed. oneTime works for a single device.
func New(items *feed.Feed, files *storage.Store, remembered *devices.Store, key, oneTime, joinLink string, web http.Handler) http.Handler {
	s := &server{feed: items, files: files, devices: remembered, key: key, oneTime: &oneTimeKey{key: oneTime}, joinLink: joinLink, session: rand.Text()}

	// Every route here needs the key.
	api := http.NewServeMux()
	api.HandleFunc("GET /events", s.streamEvents)
	api.HandleFunc("POST /messages", s.postMessage)
	api.HandleFunc("POST /files", s.postFile)
	api.HandleFunc("GET /files/{id}", s.getFile)
	api.HandleFunc("GET /join-link", s.getJoinLink)
	api.HandleFunc("POST /remember", s.postRemember)
	api.HandleFunc("DELETE /remember", s.deleteRemember)

	// Browsers share cookies between ports, so without this any other site at
	// localhost could post with the key of this one.
	ownPagesOnly := http.NewCrossOriginProtection()

	mux := http.NewServeMux()
	mux.HandleFunc("GET /join", s.join)
	mux.Handle("/api/", http.StripPrefix("/api", ownPagesOnly.Handler(s.requireKey(api.ServeHTTP))))
	mux.Handle("/", web)
	return mux
}
