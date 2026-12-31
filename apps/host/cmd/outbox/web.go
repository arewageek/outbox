package main

import (
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"time"

	"github.com/arewageek/outbox/apps/host/internal/webui"
)

// webHandler serves the web app: the copy built into the program or, during
// development, whatever the Vite server at devServer serves. Going through the
// host in development keeps the join link and QR code the same.
func webHandler(devServer string) (http.Handler, error) {
	if devServer != "" {
		target, err := url.Parse(devServer)
		if err != nil {
			return nil, fmt.Errorf("invalid --dev-server: %w", err)
		}
		if err := waitForDevServer(target.Host); err != nil {
			return nil, err
		}
		return &httputil.ReverseProxy{
			Rewrite: func(r *httputil.ProxyRequest) { r.SetURL(target) },
			ErrorHandler: func(w http.ResponseWriter, _ *http.Request, _ error) {
				http.Error(w, "The Vite dev server is not running. Check the terminal.", http.StatusBadGateway)
			},
		}, nil
	}

	files, err := webui.FS()
	if err != nil {
		return nil, err
	}
	if _, err := fs.Stat(files, "index.html"); err != nil {
		fmt.Fprintln(os.Stderr, "Warning: the web app is not built. Run \"make build\".")
	}
	return http.FileServerFS(files), nil
}

// waitForDevServer gives Vite time to start, because "make dev" starts it at the
// same moment as the host, which opens the browser right away.
func waitForDevServer(address string) error {
	const attempts = 100
	var err error
	for range attempts {
		var conn net.Conn
		if conn, err = net.Dial("tcp", address); err == nil {
			return conn.Close()
		}
		time.Sleep(100 * time.Millisecond)
	}
	return fmt.Errorf("the Vite dev server did not start: %w", err)
}
