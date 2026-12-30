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
	File   *File     `json:"file,omitempty"`
	SentAt time.Time `json:"sentAt"`
	// Sender identifies the sending device. It is never sent to devices.
	Sender string `json:"-"`
}

// Kind is how a file can be shown.
type Kind string

const (
	KindImage Kind = "image"
	KindVideo Kind = "video"
	KindOther Kind = "other"
)

// File points to a shared file. Its bytes are stored outside the feed.
type File struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Kind Kind   `json:"kind"`
	Size int64  `json:"size"` // in bytes
	// Group is the same for files sent together.
	Group string `json:"group"`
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

// AddText shares a text message.
func (f *Feed) AddText(sender, text string) Item {
	return f.add(Item{Sender: sender, Text: text})
}

// AddFile shares a file that is already stored.
func (f *Feed) AddFile(sender string, file File) Item {
	return f.add(Item{Sender: sender, File: &file})
}

// add numbers an item, appends it and sends it to every subscriber.
func (f *Feed) add(item Item) Item {
	f.mu.Lock()
	defer f.mu.Unlock()

	item.ID = len(f.items) + 1
	item.SentAt = time.Now()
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
