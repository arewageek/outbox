// Package browser opens links in the default browser.
package browser

import (
	"runtime"

	"golang.org/x/sys/windows"
)

// Open shows url in the default browser.
func Open(url string) error {
	link, err := windows.UTF16PtrFromString(url)
	if err != nil {
		return err
	}

	// Windows asks for COM to be ready on the thread that calls ShellExecute.
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	if windows.CoInitializeEx(0, windows.COINIT_APARTMENTTHREADED|windows.COINIT_DISABLE_OLE1DDE) == nil {
		defer windows.CoUninitialize()
	}
	return windows.ShellExecute(0, nil, link, nil, nil, windows.SW_SHOWNORMAL)
}
