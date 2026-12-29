package feed

import "testing"

func TestSubscribeReturnsHistoryThenUpdates(t *testing.T) {
	f := New()
	f.AddText("phone", "before")

	history, updates, cancel := f.Subscribe()
	defer cancel()
	f.AddText("phone", "after")

	if len(history) != 1 || history[0].Text != "before" {
		t.Fatalf("history = %+v, want one item %q", history, "before")
	}
	if item := <-updates; item.Text != "after" || item.ID != 2 {
		t.Fatalf("update = %+v, want %q with ID 2", item, "after")
	}
}

func TestSlowSubscriberIsDropped(t *testing.T) {
	f := New()
	_, updates, cancel := f.Subscribe()
	defer cancel()

	for range subscriberBuffer + 1 {
		f.AddText("phone", "item")
	}

	received := 0
	for range updates {
		received++
	}
	if received != subscriberBuffer {
		t.Fatalf("received %d items before close, want %d", received, subscriberBuffer)
	}
}
