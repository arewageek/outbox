package server

import (
	"io"
	"net/http"
	"strings"

	"github.com/arewageek/outbox/apps/host/internal/feed"
)

const unknownType = "application/octet-stream"

// viewableTypes are safe to open in the browser. SVG is left out on purpose,
// because it can run scripts.
var viewableTypes = map[string]feed.Kind{
	"image/jpeg":      feed.KindImage,
	"image/png":       feed.KindImage,
	"image/gif":       feed.KindImage,
	"image/webp":      feed.KindImage,
	"video/mp4":       feed.KindVideo,
	"video/webm":      feed.KindVideo,
	"video/quicktime": feed.KindVideo,
}

// readStart returns as much of a file as detectType needs.
func readStart(file io.Reader) ([]byte, error) {
	start := make([]byte, 512)
	read, err := io.ReadFull(file, start)
	if err == io.EOF || err == io.ErrUnexpectedEOF {
		err = nil // the file is shorter than that
	}
	return start[:read], err
}

// detectType reads the type from the file itself, since what a device claims
// cannot be trusted. Anything not viewable is reported as unknown.
func detectType(start []byte) string {
	contentType := http.DetectContentType(start)
	if contentType == unknownType {
		contentType = detectPhoneVideo(start)
	}
	if _, viewable := viewableTypes[contentType]; !viewable {
		return unknownType
	}
	return contentType
}

// detectPhoneVideo recognises common videos that Go does not, such as those
// recorded by an iPhone. They start with a size, "ftyp" and a brand.
func detectPhoneVideo(start []byte) string {
	if len(start) < 12 || string(start[4:8]) != "ftyp" {
		return unknownType
	}
	brand := string(start[8:12])
	switch {
	case brand == "qt  ":
		return "video/quicktime"
	case strings.HasPrefix(brand, "iso"), strings.HasPrefix(brand, "3gp"), brand == "M4V ":
		return "video/mp4"
	default:
		return unknownType
	}
}

func kindOf(contentType string) feed.Kind {
	if kind, viewable := viewableTypes[contentType]; viewable {
		return kind
	}
	return feed.KindOther
}
