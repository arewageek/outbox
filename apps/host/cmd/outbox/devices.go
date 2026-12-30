package main

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/arewageek/outbox/apps/host/internal/devices"
)

func openDevices() (*devices.Store, error) {
	config, err := os.UserConfigDir()
	if err != nil {
		return nil, err
	}
	return devices.NewStore(filepath.Join(config, "outbox", "devices.json")), nil
}

func forgetDevices() error {
	remembered, err := openDevices()
	if err != nil {
		return err
	}
	if err := remembered.ForgetAll(); err != nil {
		return err
	}
	fmt.Println("All devices are forgotten. They need to scan the QR code next time.")
	fmt.Println("If Outbox is running, restart it to disconnect devices that are open now.")
	return nil
}
