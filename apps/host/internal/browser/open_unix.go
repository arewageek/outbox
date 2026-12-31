//go:build !windows

// Package browser opens links in the default browser.
package browser

import (
	"os/exec"
	"runtime"
	"syscall"
)

// Open shows url in the default browser. It may not return until the browser
// is closed.
func Open(url string) error {
	program := "xdg-open"
	if runtime.GOOS == "darwin" {
		program = "open"
	}
	command := exec.Command(program, url)
	// Apart from this terminal, so that Ctrl+C here does not close the browser.
	command.SysProcAttr = &syscall.SysProcAttr{Setsid: true}
	return command.Run()
}
