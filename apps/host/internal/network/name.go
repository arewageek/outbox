package network

import (
	"os"
	"regexp"
	"strings"
)

const (
	maxLabelLength = 63 // the limit for one part of a network name
	localSuffix    = ".local"
)

var notAllowedInNames = regexp.MustCompile(`[^a-z0-9]+`)

// DefaultName includes the computer's name, so that two computers running
// Outbox on the same network do not clash.
func DefaultName() string {
	hostname, err := os.Hostname()
	if err != nil {
		return LocalName("outbox")
	}
	// Some systems include the network, as in "laptop.home".
	computer, _, _ := strings.Cut(hostname, ".")
	return LocalName("outbox-" + computer)
}

// LocalName turns text into a name that devices on the local network can look
// up, such as "My Kitchen" into "my-kitchen.local". It returns "" if nothing
// usable is left.
func LocalName(text string) string {
	label := strings.TrimSuffix(strings.ToLower(text), localSuffix)
	label = notAllowedInNames.ReplaceAllString(label, "-")
	label = strings.Trim(label[:min(len(label), maxLabelLength)], "-")
	if label == "" {
		return ""
	}
	return label + localSuffix
}
