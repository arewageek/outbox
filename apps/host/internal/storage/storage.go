// Package storage keeps shared files on disk for the length of one session.
package storage

import (
	"crypto/rand"
	"io"
	"os"
)

// Store is a folder of files, each known by a random ID.
type Store struct {
	dir  string
	root *os.Root // refuses any path that leads outside dir
}

// Open creates an empty store at dir, deleting anything already there.
func Open(dir string) (*Store, error) {
	if err := os.RemoveAll(dir); err != nil {
		return nil, err
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return nil, err
	}
	root, err := os.OpenRoot(dir)
	if err != nil {
		return nil, err
	}
	return &Store{dir: dir, root: root}, nil
}

// Save copies content to a new file and returns its ID and size.
func (s *Store) Save(content io.Reader) (id string, size int64, err error) {
	id = rand.Text()
	file, err := s.root.Create(id)
	if err != nil {
		return "", 0, err
	}
	size, err = io.Copy(file, content)
	if closeErr := file.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		s.root.Remove(id) // do not keep half a file
		return "", 0, err
	}
	return id, size, nil
}

// File returns the stored file with this ID. The caller closes it.
func (s *Store) File(id string) (*os.File, error) {
	return s.root.Open(id)
}

// Close deletes the store and everything in it.
func (s *Store) Close() error {
	s.root.Close()
	return os.RemoveAll(s.dir)
}
