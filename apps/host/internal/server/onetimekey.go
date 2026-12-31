package server

import (
	"crypto/subtle"
	"sync"
)

// oneTimeKey joins one device and then stops working. The link that opens the
// browser holds one, because other accounts on the computer can see that link in
// the list of running programs.
type oneTimeKey struct {
	mu   sync.Mutex
	key  string
	used bool
}

// use reports whether given is the key, the first time it is.
func (k *oneTimeKey) use(given string) bool {
	k.mu.Lock()
	defer k.mu.Unlock()
	if k.used || subtle.ConstantTimeCompare([]byte(given), []byte(k.key)) != 1 {
		return false
	}
	k.used = true
	return true
}
