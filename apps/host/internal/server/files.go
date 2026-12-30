package server

import (
	"bytes"
	"io"
	"net/http"
	"time"

	"github.com/arewageek/outbox/apps/host/internal/feed"
)

// postFile stores the request body and shares it.
func (s *server) postFile(w http.ResponseWriter, r *http.Request) {
	start, err := readStart(r.Body)
	if err != nil {
		http.Error(w, "The upload was interrupted.", http.StatusBadRequest)
		return
	}

	id, size, err := s.files.Save(io.MultiReader(bytes.NewReader(start), r.Body))
	if err != nil {
		http.Error(w, "Could not save the file.", http.StatusInternalServerError)
		return
	}

	query := r.URL.Query()
	name := query.Get("name")
	if name == "" {
		name = "file"
	}
	s.feed.AddFile(deviceID(r), feed.File{
		ID:    id,
		Name:  name,
		Kind:  kindOf(detectType(start)),
		Size:  size,
		Group: query.Get("group"),
	})
	w.WriteHeader(http.StatusCreated)
}

func (s *server) getFile(w http.ResponseWriter, r *http.Request) {
	file, err := s.files.File(r.PathValue("id"))
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer file.Close()

	start, err := readStart(file)
	if err != nil {
		http.Error(w, "Could not read the file.", http.StatusInternalServerError)
		return
	}

	contentType := detectType(start)
	w.Header().Set("Content-Type", contentType)
	w.Header().Set("X-Content-Type-Options", "nosniff")
	// A page or script opened from the host could act as the person viewing it.
	if kindOf(contentType) == feed.KindOther {
		w.Header().Set("Content-Disposition", "attachment")
	}
	// ServeContent handles partial requests, which videos need for seeking.
	http.ServeContent(w, r, "", time.Time{}, file)
}
