// Package feed holds the items shared during one session, in memory.
package feed

import (
	"slices"
	"sync"
	"time"
)

// subscriberBuffer is how many items a subscriber may fall behind.
const subscriberBuffer = 64

// Item is one thing shared to the feed.
type Item struct {
	ID     int       `json:"id"`
	Text   string    `json:"text"`
	SentAt time.Time `json:"sentAt"`
}

// Feed is safe for use by multiple goroutines.
type Feed struct {
	mu          sync.Mutex
	items       []Item
	subscribers map[chan Item]struct{}
}

// New returns an empty feed.
func New() *Feed {
	return &Feed{subscribers: make(map[chan Item]struct{})}
}

// Add appends a text item and sends it to every subscriber.
func (f *Feed) Add(text string) Item {
	f.mu.Lock()
	defer f.mu.Unlock()

	item := Item{ID: len(f.items) + 1, Text: text, SentAt: time.Now()}
	f.items = append(f.items, item)

	for updates := range f.subscribers {
		select {
		case updates <- item:
		default:
			// Drop a subscriber that is too far behind, so it cannot block the
			// others. It reconnects and receives the whole feed again.
			f.remove(updates)
		}
	}
	return item
}

// Subscribe returns the items so far and a channel of the ones that follow.
// The channel is closed if the subscriber falls too far behind.
// Call cancel when done.
func (f *Feed) Subscribe() (history []Item, updates <-chan Item, cancel func()) {
	f.mu.Lock()
	defer f.mu.Unlock()

	channel := make(chan Item, subscriberBuffer)
	f.subscribers[channel] = struct{}{}

	cancel = func() {
		f.mu.Lock()
		defer f.mu.Unlock()
		f.remove(channel)
	}
	return slices.Clone(f.items), channel, cancel
}

// remove must be called with the lock held.
func (f *Feed) remove(channel chan Item) {
	if _, ok := f.subscribers[channel]; ok {
		delete(f.subscribers, channel)
		close(channel)
	}
}
