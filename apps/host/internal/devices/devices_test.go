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

func recognize(t *testing.T, store *Store, key string) bool {
	t.Helper()
	known, err := store.Recognize(key)
	if err != nil {
		t.Fatal(err)
	}
	return known
}

func TestDevicesAreRememberedAfterARestart(t *testing.T) {
	path := filepath.Join(t.TempDir(), "outbox", "devices.json")
	phone := remember(t, NewStore(path))
	laptop := remember(t, NewStore(path))

	restarted := NewStore(path)
	if !recognize(t, restarted, phone) || !recognize(t, restarted, laptop) {
		t.Error("a remembered device was not recognized")
	}
	if recognize(t, restarted, "") || recognize(t, restarted, "guess") {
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

	if !recognize(t, store, used) {
		t.Error("a device in use was forgotten")
	}
	if recognize(t, store, unused) {
		t.Error("an unused device is still remembered")
	}
}

func TestForgetKeepsOtherDevices(t *testing.T) {
	store := NewStore(filepath.Join(t.TempDir(), "devices.json"))
	phone, laptop := remember(t, store), remember(t, store)

	if err := store.Forget(phone); err != nil {
		t.Fatal(err)
	}
	if recognize(t, store, phone) {
		t.Error("the forgotten device is still remembered")
	}
	if !recognize(t, store, laptop) {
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
	if recognize(t, running, key) {
		t.Error("the device is still remembered")
	}
	if err := command.ForgetAll(); err != nil {
		t.Errorf("forgetting when nothing is remembered: %v", err)
	}
}

func TestDamagedFileIsReportedUntilForgotten(t *testing.T) {
	path := filepath.Join(t.TempDir(), "devices.json")
	if err := os.WriteFile(path, []byte("{"), 0o600); err != nil {
		t.Fatal(err)
	}
	store := NewStore(path)

	if _, err := store.Recognize("key"); err == nil {
		t.Error("the damage was not reported")
	}
	if err := store.ForgetAll(); err != nil {
		t.Fatal(err)
	}
	if !recognize(t, store, remember(t, store)) {
		t.Error("devices cannot be remembered after starting over")
	}
}
