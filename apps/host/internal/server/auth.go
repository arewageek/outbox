package server

import (
	"crypto/rand"
	"crypto/subtle"
	"net/http"
	"time"
)

const (
	keyCookie    = "outbox_key"
	deviceCookie = "outbox_device" // tells a device's own items from others'

	untilBrowserCloses = 0 * time.Second
	deleteNow          = -1 * time.Second
)

// join is the address in the QR code, and the one that opens the browser. It
// stores the key in a cookie, which also removes it from the address bar.
func (s *server) join(w http.ResponseWriter, r *http.Request) {
	key := r.URL.Query().Get("key")
	valid := s.validKey(key) || s.oneTime.use(key)
	// A browser may load the link twice, when a one-time key is already used.
	alreadyJoined := s.validKey(cookieValue(r, keyCookie))
	if !valid && !alreadyJoined {
		http.Error(w, "This link has expired. Scan the new QR code.", http.StatusUnauthorized)
		return
	}
	setCookie(w, keyCookie, s.key, untilBrowserCloses)
	// Scanning again must not turn a device into a new one.
	if deviceID(r) == "" {
		setCookie(w, deviceCookie, rand.Text(), untilBrowserCloses)
	}
	http.Redirect(w, r, "/", http.StatusSeeOther)
}

func setCookie(w http.ResponseWriter, name, value string, lifetime time.Duration) {
	http.SetCookie(w, &http.Cookie{
		Name:     name,
		Value:    value,
		Path:     "/",
		MaxAge:   int(lifetime.Seconds()),
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	})
}

// deviceID returns the ID given to the device when it joined, or "" if none.
func deviceID(r *http.Request) string {
	return cookieValue(r, deviceCookie)
}

func cookieValue(r *http.Request, name string) string {
	cookie, err := r.Cookie(name)
	if err != nil {
		return ""
	}
	return cookie.Value
}

// requireKey lets in devices that scanned this session's QR code, and those
// remembered from an earlier one.
func (s *server) requireKey(next http.HandlerFunc) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !s.validKey(cookieValue(r, keyCookie)) && !s.remembers(r) {
			http.Error(w, "Scan the QR code to join.", http.StatusUnauthorized)
			return
		}
		next(w, r)
	})
}

func (s *server) validKey(key string) bool {
	return subtle.ConstantTimeCompare([]byte(key), []byte(s.key)) == 1
}
