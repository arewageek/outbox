package server

import (
	"encoding/json"
	"net/http"
	"strings"
)

const maxMessageBytes = 1 << 20 // 1 MiB

func (s *server) postMessage(w http.ResponseWriter, r *http.Request) {
	var message struct {
		Text string `json:"text"`
	}
	body := http.MaxBytesReader(w, r.Body, maxMessageBytes)
	if err := json.NewDecoder(body).Decode(&message); err != nil {
		http.Error(w, "Message is invalid or too large.", http.StatusBadRequest)
		return
	}
	if strings.TrimSpace(message.Text) == "" {
		http.Error(w, "Message is empty.", http.StatusBadRequest)
		return
	}
	s.feed.AddText(deviceID(r), message.Text)
	w.WriteHeader(http.StatusCreated)
}
