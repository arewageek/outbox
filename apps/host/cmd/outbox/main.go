// Command outbox runs the Outbox host.
package main

import "fmt"

// version is overridden at build time with -ldflags "-X main.version=...".
var version = "dev"

func main() {
	fmt.Printf("outbox %s\n", version)
}
