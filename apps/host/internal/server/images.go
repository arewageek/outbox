package server

import (
	"bytes"
	"io"
	"net/http"
	"slices"
	"time"

	"github.com/arewageek/outbox/apps/host/internal/feed"
)

// SVG is left out on purpose, because it can run scripts.
var imageTypes = []string{"image/jpeg", "image/png", "image/gif", "image/webp"}

// postImage stores the request body and shares it. The type is read from the
// file itself, since what a device claims cannot be trusted.
func (s *server) postImage(w http.ResponseWriter, r *http.Request) {
	start := make([]byte, 512) // all that DetectContentType looks at
	read, err := io.ReadFull(r.Body, start)
	if err != nil && err != io.ErrUnexpectedEOF && err != io.EOF {
		http.Error(w, "The upload was interrupted.", http.StatusBadRequest)
		return
	}
	start = start[:read]
	if !slices.Contains(imageTypes, http.DetectContentType(start)) {
		http.Error(w, "Only JPEG, PNG, GIF and WebP images can be shared.", http.StatusUnsupportedMediaType)
		return
	}

	id, err := s.images.Save(io.MultiReader(bytes.NewReader(start), r.Body))
	if err != nil {
		http.Error(w, "Could not save the image.", http.StatusInternalServerError)
		return
	}
	query := r.URL.Query()
	s.feed.AddImage(deviceID(r), feed.Image{ID: id, Name: query.Get("name"), Group: query.Get("group")})
	w.WriteHeader(http.StatusCreated)
}

func (s *server) getImage(w http.ResponseWriter, r *http.Request) {
	file, err := s.images.File(r.PathValue("id"))
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer file.Close()

	w.Header().Set("X-Content-Type-Options", "nosniff")
	// ServeContent sets the type from the content, and handles partial requests.
	http.ServeContent(w, r, "", time.Time{}, file)
}
