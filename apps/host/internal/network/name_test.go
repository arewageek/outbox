package network

import (
	"strings"
	"testing"
)

func TestLocalName(t *testing.T) {
	for text, want := range map[string]string{
		"kitchen":               "kitchen.local",
		"kitchen.local":         "kitchen.local",
		"outbox-DESKTOP_1":      "outbox-desktop-1.local",
		"Arewa's Laptop":        "arewa-s-laptop.local",
		"outbox-":               "outbox.local",
		"***":                   "",
		strings.Repeat("a", 80): strings.Repeat("a", 63) + ".local",
	} {
		if got := LocalName(text); got != want {
			t.Errorf("LocalName(%q) = %q, want %q", text, got, want)
		}
	}
}
