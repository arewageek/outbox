package server

import (
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
)

// openOneTimeLink returns the status of the link itself, not of the web app
// behind it.
func openOneTimeLink(t *testing.T, ts *httptest.Server, client *http.Client) int {
	t.Helper()
	client.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	resp, err := client.Get(ts.URL + "/join?key=" + testOneTimeKey)
	return status(t, resp, err)
}

func TestOneTimeKeyJoinsOneDevice(t *testing.T) {
	ts, first := newTestServer(t)

	if got := openOneTimeLink(t, ts, first); got != http.StatusSeeOther {
		t.Fatalf("first use = %d, want %d", got, http.StatusSeeOther)
	}
	if got := post(t, ts, first, `{"text":"hi"}`); got != http.StatusCreated {
		t.Errorf("post after joining = %d, want %d", got, http.StatusCreated)
	}
	address, err := url.Parse(ts.URL)
	if err != nil {
		t.Fatal(err)
	}
	for _, cookie := range first.Jar.Cookies(address) {
		if cookie.Value == testOneTimeKey {
			t.Errorf("cookie %s holds the one-time key", cookie.Name)
		}
	}

	if got := openOneTimeLink(t, ts, newClient(t)); got != http.StatusUnauthorized {
		t.Errorf("second device = %d, want %d", got, http.StatusUnauthorized)
	}
	// Browsers may load a link twice.
	if got := openOneTimeLink(t, ts, first); got != http.StatusSeeOther {
		t.Errorf("same device again = %d, want %d", got, http.StatusSeeOther)
	}
}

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
