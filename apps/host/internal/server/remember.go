package server

import (
	"log"
	"net/http"

	"github.com/arewageek/outbox/apps/host/internal/devices"
)

const rememberCookie = "outbox_remember" // lets a device in after a restart

// postRemember lets this device join later sessions without scanning.
func (s *server) postRemember(w http.ResponseWriter, r *http.Request) {
	if !s.remembers(r) {
		key, err := s.devices.Remember()
		if err != nil {
			log.Printf("Could not remember a device: %v", err)
			http.Error(w, "Could not remember this device.", http.StatusInternalServerError)
			return
		}
		keepRemembered(w, key, deviceID(r))
	}
	w.WriteHeader(http.StatusNoContent)
}

// deleteRemember makes this device scan again next time. Until the host stops
// it may stay, as if it had scanned this session's QR code.
func (s *server) deleteRemember(w http.ResponseWriter, r *http.Request) {
	if err := s.devices.Forget(cookieValue(r, rememberCookie)); err != nil {
		log.Printf("Could not forget a device: %v", err)
		http.Error(w, "Could not forget this device.", http.StatusInternalServerError)
		return
	}
	setCookie(w, rememberCookie, "", deleteNow)
	setCookie(w, keyCookie, s.key, untilBrowserCloses)
	setCookie(w, deviceCookie, deviceID(r), untilBrowserCloses)
	w.WriteHeader(http.StatusNoContent)
}

func (s *server) remembers(r *http.Request) bool {
	key := cookieValue(r, rememberCookie)
	if key == "" {
		return false
	}
	known, err := s.devices.Recognize(key)
	if err != nil {
		log.Printf("Could not check a remembered device: %v", err)
	}
	return known
}

// renew keeps a remembered device from expiring while it is in use.
func (s *server) renew(w http.ResponseWriter, r *http.Request) {
	key := cookieValue(r, rememberCookie)
	if err := s.devices.Renew(key); err != nil {
		log.Printf("Could not renew a remembered device: %v", err)
		return // it only expires sooner
	}
	keepRemembered(w, key, deviceID(r))
}

// keepRemembered makes the browser keep its cookies after it is closed.
func keepRemembered(w http.ResponseWriter, key, device string) {
	setCookie(w, rememberCookie, key, devices.Lifetime)
	setCookie(w, deviceCookie, device, devices.Lifetime)
}
