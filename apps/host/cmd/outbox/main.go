// Command outbox runs the Outbox host.
package main

import (
	"flag"
	"fmt"
	"os"

	"github.com/arewageek/outbox/apps/host/internal/network"
)

// version is set from the release tag by the scripts in packaging/.
var version = "dev"

func main() {
	var options hostOptions
	flag.IntVar(&options.port, "port", 4321, "port to listen on")
	flag.StringVar(&options.name, "name", network.DefaultName(), "name other devices use to reach this computer")
	flag.StringVar(&options.host, "host", "", "address to use in the QR code instead of the name")
	flag.StringVar(&options.devServer, "dev-server", "", "for development: load the web app from this Vite server URL")
	flag.BoolVar(&options.noBrowser, "no-browser", false, "do not open the browser on this computer")
	keepOpen := flag.Bool("keep-open", false, "wait for Enter after an error, for windows that close by themselves")
	showVersion := flag.Bool("version", false, "print the version and exit")
	flag.Parse()

	if *showVersion {
		fmt.Println("outbox", version)
		return
	}

	var err error
	switch command := flag.Arg(0); command {
	case "":
		err = run(options)
	case "forget":
		err = forgetDevices()
	default:
		err = fmt.Errorf("unknown command %q", command)
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "outbox:", err)
		if *keepOpen {
			fmt.Fprintln(os.Stderr, "\nPress Enter to close.")
			fmt.Scanln()
		}
		os.Exit(1)
	}
}
