package server

import (
	"net/http"
	"strings"
	"testing"
)

func TestOtherSitesCannotPost(t *testing.T) {
	ts, client := newTestServer(t)
	join(t, ts, client)

	tests := []struct {
		name, header, value string
		want                int
	}{
		{"own page", "Origin", ts.URL, http.StatusCreated},
		{"another port", "Origin", "http://127.0.0.1:1", http.StatusForbidden},
		{"another port, as browsers report it", "Sec-Fetch-Site", "same-site", http.StatusForbidden},
	}
	for _, test := range tests {
		r, err := http.NewRequest(http.MethodPost, ts.URL+"/api/messages", strings.NewReader(`{"text":"hi"}`))
		if err != nil {
			t.Fatal(err)
		}
		r.Header.Set(test.header, test.value)
		resp, err := client.Do(r)
		if got := status(t, resp, err); got != test.want {
			t.Errorf("%s = %d, want %d", test.name, got, test.want)
		}
	}
}
