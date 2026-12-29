package server

import (
	"crypto/rand"
	"crypto/subtle"
	"net/http"
)

const (
	keyCookie    = "outbox_key"
	deviceCookie = "outbox_device" // tells a device's own items from others'
)

// join is the address in the QR code. It stores the key in a cookie, which
// also removes the key from the browser's address bar.
func (s *server) join(w http.ResponseWriter, r *http.Request) {
	key := r.URL.Query().Get("key")
	if !s.validKey(key) {
		http.Error(w, "This link has expired. Scan the new QR code.", http.StatusUnauthorized)
		return
	}
	setCookie(w, keyCookie, key)
	// Scanning again must not turn a device into a new one.
	if deviceID(r) == "" {
		setCookie(w, deviceCookie, rand.Text())
	}
	http.Redirect(w, r, "/", http.StatusSeeOther)
}

func setCookie(w http.ResponseWriter, name, value string) {
	http.SetCookie(w, &http.Cookie{
		Name:     name,
		Value:    value,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	})
}

// deviceID returns the ID given to the device when it joined, or "" if none.
func deviceID(r *http.Request) string {
	cookie, err := r.Cookie(deviceCookie)
	if err != nil {
		return ""
	}
	return cookie.Value
}

func (s *server) requireKey(next http.HandlerFunc) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		cookie, err := r.Cookie(keyCookie)
		if err != nil || !s.validKey(cookie.Value) {
			http.Error(w, "Scan the QR code to join.", http.StatusUnauthorized)
			return
		}
		next(w, r)
	})
}

func (s *server) validKey(key string) bool {
	return subtle.ConstantTimeCompare([]byte(key), []byte(s.key)) == 1
}
