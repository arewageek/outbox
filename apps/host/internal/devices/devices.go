// Package devices remembers which devices may join without scanning again.
package devices

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"maps"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// Lifetime is how long an unused device stays remembered.
const Lifetime = 30 * 24 * time.Hour

// Store is a file of remembered devices. It is read again for every check, so
// that "outbox forget" also reaches a host that is already running.
type Store struct {
	mu   sync.Mutex
	path string
	now  func() time.Time
}

// lastUsed holds when each device was last used, by the hash of its key. The
// keys themselves are not stored, so the file does not let anyone in.
type lastUsed map[string]time.Time

// NewStore returns the store kept at path, which does not need to exist yet.
func NewStore(path string) *Store {
	return &Store{path: path, now: time.Now}
}

// Remember returns a new key that Recognize will accept.
func (s *Store) Remember() (key string, err error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	devices, err := s.load()
	if err != nil {
		return "", err
	}
	key = rand.Text()
	devices[hash(key)] = s.now()
	return key, s.save(devices)
}

// Recognize reports whether key belongs to a remembered device.
func (s *Store) Recognize(key string) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	devices, err := s.load()
	if err != nil {
		return false, err
	}
	_, known := devices[hash(key)]
	return known, nil
}

// Renew starts the lifetime of a remembered device again.
func (s *Store) Renew(key string) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	devices, err := s.load()
	if err != nil {
		return err
	}
	if _, known := devices[hash(key)]; !known {
		return nil
	}
	devices[hash(key)] = s.now()
	return s.save(devices)
}

// Forget makes key useless. It does nothing if the key is unknown.
func (s *Store) Forget(key string) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	devices, err := s.load()
	if err != nil {
		return err
	}
	delete(devices, hash(key))
	return s.save(devices)
}

// ForgetAll forgets every device.
func (s *Store) ForgetAll() error {
	s.mu.Lock()
	defer s.mu.Unlock()

	err := os.Remove(s.path)
	if errors.Is(err, fs.ErrNotExist) {
		return nil
	}
	return err
}

// load returns the devices that have not expired.
func (s *Store) load() (lastUsed, error) {
	content, err := os.ReadFile(s.path)
	if errors.Is(err, fs.ErrNotExist) {
		return lastUsed{}, nil
	}
	if err != nil {
		return nil, err
	}
	devices := lastUsed{}
	if err := json.Unmarshal(content, &devices); err != nil {
		return nil, fmt.Errorf("%s is damaged, run \"outbox forget\" to start over: %w", s.path, err)
	}
	maps.DeleteFunc(devices, func(_ string, used time.Time) bool {
		return s.now().Sub(used) > Lifetime
	})
	return devices, nil
}

func (s *Store) save(devices lastUsed) error {
	content, err := json.Marshal(devices)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(s.path), 0o700); err != nil {
		return err
	}
	// Renaming replaces the file in one step, so a crash cannot leave half of it.
	unfinished := s.path + ".new"
	if err := os.WriteFile(unfinished, content, 0o600); err != nil {
		return err
	}
	return os.Rename(unfinished, s.path)
}

func hash(key string) string {
	sum := sha256.Sum256([]byte(key))
	return hex.EncodeToString(sum[:])
}
