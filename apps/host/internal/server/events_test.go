package server

import (
	"net/http"
	"net/http/cookiejar"
	"testing"
	"time"
)

func TestOnlyTheSenderSeesAnItemAsMine(t *testing.T) {
	ts, phone := newTestServer(t)
	join(t, ts, phone)

	jar, err := cookiejar.New(nil)
	if err != nil {
		t.Fatal(err)
	}
	laptop := &http.Client{Jar: jar, Timeout: 5 * time.Second}
	join(t, ts, laptop)

	if got := post(t, ts, phone, `{"text":"hi"}`); got != http.StatusCreated {
		t.Fatalf("post status = %d, want 201", got)
	}
	join(t, ts, phone) // scanning again keeps the same identity

	if !firstEvent(t, ts, phone).Mine {
		t.Error("the sender does not see its item as mine")
	}
	if firstEvent(t, ts, laptop).Mine {
		t.Error("another device sees the item as mine")
	}
}
