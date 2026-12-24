// Package webui embeds the built web app.
package webui

import (
	"embed"
	"io/fs"
)

//go:embed all:dist
var dist embed.FS

// FS returns the built web app. It holds only .gitkeep until the web app is built.
func FS() (fs.FS, error) {
	return fs.Sub(dist, "dist")
}
