package server

import (
	"encoding/json"
	"log"
	"net/http"

	"rsc.io/qr"
)

// getJoinLink lets a device that already joined bring in another one.
func (s *server) getJoinLink(w http.ResponseWriter, r *http.Request) {
	code, err := qr.Encode(s.joinLink, qr.L)
	if err != nil {
		log.Printf("Could not create the QR code: %v", err)
		http.Error(w, "Could not create the QR code.", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store") // the link holds the session key
	json.NewEncoder(w).Encode(struct {
		Link string `json:"link"`
		QR   []byte `json:"qr"` // a PNG image, which JSON carries as base64
	}{s.joinLink, code.PNG()})
}
