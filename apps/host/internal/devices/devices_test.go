package devices

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func remember(t *testing.T, store *Store) string {
	t.Helper()
	key, err := store.Remember()
	if err != nil {
		t.Fatal(err)
	}
	return key
}

func TestDevicesAreRememberedAfterARestart(t *testing.T) {
	path := filepath.Join(t.TempDir(), "outbox", "devices.json")
	phone := remember(t, NewStore(path))
	laptop := remember(t, NewStore(path))

	restarted := NewStore(path)
	if !restarted.Recognize(phone) || !restarted.Recognize(laptop) {
		t.Error("a remembered device was not recognized")
	}
	if restarted.Recognize("") || restarted.Recognize("guess") {
		t.Error("an unknown key was recognized")
	}
}

func TestKeysAreNotStored(t *testing.T) {
	path := filepath.Join(t.TempDir(), "devices.json")
	key := remember(t, NewStore(path))

	content, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(content), key) {
		t.Error("the file contains the key itself")
	}
}

func TestUnusedDevicesAreForgotten(t *testing.T) {
	now := time.Now()
	store := NewStore(filepath.Join(t.TempDir(), "devices.json"))
	store.now = func() time.Time { return now }
	used, unused := remember(t, store), remember(t, store)

	now = now.Add(Lifetime - time.Hour)
	if err := store.Renew(used); err != nil {
		t.Fatal(err)
	}
	now = now.Add(2 * time.Hour)

	if !store.Recognize(used) {
		t.Error("a device in use was forgotten")
	}
	if store.Recognize(unused) {
		t.Error("an unused device is still remembered")
	}
}

func TestForgetKeepsOtherDevices(t *testing.T) {
	store := NewStore(filepath.Join(t.TempDir(), "devices.json"))
	phone, laptop := remember(t, store), remember(t, store)

	if err := store.Forget(phone); err != nil {
		t.Fatal(err)
	}
	if store.Recognize(phone) {
		t.Error("the forgotten device is still remembered")
	}
	if !store.Recognize(laptop) {
		t.Error("another device was forgotten too")
	}
}

func TestForgetAllReachesARunningHost(t *testing.T) {
	path := filepath.Join(t.TempDir(), "devices.json")
	running := NewStore(path)
	key := remember(t, running)

	command := NewStore(path)
	if err := command.ForgetAll(); err != nil {
		t.Fatal(err)
	}
	if running.Recognize(key) {
		t.Error("the device is still remembered")
	}
	if err := command.ForgetAll(); err != nil {
		t.Errorf("forgetting when nothing is remembered: %v", err)
	}
}
