package main

import (
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestWebHandlerForwardsToDevServer(t *testing.T) {
	devServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		io.WriteString(w, "dev "+r.URL.Path)
	}))
	defer devServer.Close()

	web, err := webHandler(devServer.URL)
	if err != nil {
		t.Fatal(err)
	}
	response := httptest.NewRecorder()
	web.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/src/main.tsx", nil))

	if got := response.Body.String(); got != "dev /src/main.tsx" {
		t.Fatalf("body = %q, want the dev server's response", got)
	}
}
