package server

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	"github.com/arewageek/outbox/apps/host/internal/feed"
)

// keepAlive stops idle connections from being closed along the way.
const keepAlive = 15 * time.Second

// streamEvents sends the feed as Server-Sent Events: first what is already
// there, then each new item, until the device disconnects.
func (s *server) streamEvents(w http.ResponseWriter, r *http.Request) {
	device := deviceID(r)
	history, updates, cancel := s.feed.Subscribe()
	defer cancel()

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	stream := http.NewResponseController(w)

	// Some clients do not report the stream as open until data arrives, which
	// on a quiet feed would be the first keep-alive.
	if err := writeComment(w, "connected"); err != nil {
		return
	}

	for _, item := range history {
		if err := writeEvent(w, item, device); err != nil {
			return
		}
	}

	ticker := time.NewTicker(keepAlive)
	defer ticker.Stop()

	for {
		if err := stream.Flush(); err != nil {
			return
		}
		select {
		case <-r.Context().Done():
			return
		case item, ok := <-updates:
			if !ok || writeEvent(w, item, device) != nil {
				return
			}
		case <-ticker.C:
			if err := writeComment(w, "keep-alive"); err != nil {
				return
			}
		}
	}
}

// writeComment sends a line that browsers receive and ignore.
func writeComment(w io.Writer, text string) error {
	_, err := fmt.Fprintf(w, ": %s\n\n", text)
	return err
}

// event is an item as one particular device receives it.
type event struct {
	feed.Item
	Mine bool `json:"mine"`
}

func writeEvent(w io.Writer, item feed.Item, device string) error {
	mine := device != "" && item.Sender == device
	data, err := json.Marshal(event{Item: item, Mine: mine})
	if err != nil {
		return err
	}
	_, err = fmt.Fprintf(w, "data: %s\n\n", data)
	return err
}
