package storage

import (
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/iotest"
)

func TestSaveAndReadBack(t *testing.T) {
	store, err := Open(filepath.Join(t.TempDir(), "files"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()

	id, size, err := store.Save(strings.NewReader("hello"))
	if err != nil {
		t.Fatal(err)
	}
	if size != 5 {
		t.Errorf("size = %d, want 5", size)
	}
	file, err := store.File(id)
	if err != nil {
		t.Fatal(err)
	}
	defer file.Close()

	if content, _ := io.ReadAll(file); string(content) != "hello" {
		t.Fatalf("content = %q, want %q", content, "hello")
	}
}

func TestOpenAndCloseLeaveNothingBehind(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "files")
	leftover := filepath.Join(dir, "leftover")
	if err := os.MkdirAll(dir, 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(leftover, nil, 0o600); err != nil {
		t.Fatal(err)
	}

	store, err := Open(dir)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(leftover); !os.IsNotExist(err) {
		t.Error("Open kept a leftover file")
	}

	store.Close()
	if _, err := os.Stat(dir); !os.IsNotExist(err) {
		t.Error("Close kept the folder")
	}
}

func TestFailedSaveKeepsNoFile(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "files")
	store, err := Open(dir)
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()

	if _, _, err := store.Save(iotest.ErrReader(io.ErrUnexpectedEOF)); err == nil {
		t.Fatal("Save succeeded, want an error")
	}
	if files, _ := os.ReadDir(dir); len(files) != 0 {
		t.Fatalf("%d files left, want none", len(files))
	}
}

func TestFileCannotLeaveTheStore(t *testing.T) {
	parent := t.TempDir()
	if err := os.WriteFile(filepath.Join(parent, "secret"), nil, 0o600); err != nil {
		t.Fatal(err)
	}
	store, err := Open(filepath.Join(parent, "files"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()

	if file, err := store.File("../secret"); err == nil {
		file.Close()
		t.Fatal("opened a file outside the store")
	}
}
