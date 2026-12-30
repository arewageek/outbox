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

// streamEvents sends the feed as Server-Sent Events: the session, what is
// already there, then each new item, until the device or the host leaves.
func (s *server) streamEvents(w http.ResponseWriter, r *http.Request) {
	device := deviceID(r)
	remembered := s.remembers(r)
	if remembered {
		s.renew(w, r)
	}
	history, updates, cancel := s.feed.Subscribe()
	defer cancel()

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	stream := http.NewResponseController(w)

	// Sent at once, also because some clients do not report the stream as open
	// until data arrives.
	if err := writeSession(w, session{ID: s.session, Remembered: remembered}); err != nil {
		return
	}

	for _, item := range history {
		if err := writeItem(w, item, device); err != nil {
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
			// Reaches the device only if it was the host that stopped.
			if writeEvent(w, "ended", "") == nil {
				stream.Flush()
			}
			return
		case item, ok := <-updates:
			if !ok || writeItem(w, item, device) != nil {
				return
			}
		case <-ticker.C:
			if err := writeKeepAlive(w); err != nil {
				return
			}
		}
	}
}

// writeKeepAlive sends a comment, which browsers receive and ignore.
func writeKeepAlive(w io.Writer) error {
	_, err := fmt.Fprint(w, ": keep-alive\n\n")
	return err
}

func writeEvent(w io.Writer, name, data string) error {
	_, err := fmt.Fprintf(w, "event: %s\ndata: %s\n\n", name, data)
	return err
}

// session tells a device where it is.
type session struct {
	ID         string `json:"id"`
	Remembered bool   `json:"remembered"`
}

func writeSession(w io.Writer, session session) error {
	data, err := json.Marshal(session)
	if err != nil {
		return err
	}
	return writeEvent(w, "session", string(data))
}

// receivedItem is an item as one particular device receives it.
type receivedItem struct {
	feed.Item
	Mine bool `json:"mine"`
}

func writeItem(w io.Writer, item feed.Item, device string) error {
	mine := device != "" && item.Sender == device
	data, err := json.Marshal(receivedItem{Item: item, Mine: mine})
	if err != nil {
		return err
	}
	return writeEvent(w, "item", string(data))
}
