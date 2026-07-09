//go:build windows
package main

import (
	"fmt"
	"golang.org/x/sys/windows"
)

var mutexHandle windows.Handle

func ensureSingleInstance() error {
	name := windows.StringToUTF16Ptr("Global\\MSPKCloudStorageConnectorMutex")

	h, err := windows.CreateMutex(nil, false, name)
	if err != nil {
		if err == windows.ERROR_ALREADY_EXISTS {
			return fmt.Errorf("already running")
		}
		return err
	}

	mutexHandle = h
	return nil
}
