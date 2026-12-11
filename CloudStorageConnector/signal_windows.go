//go:build windows

package main

func ignoreSighup() {
	// Windows GUI subsystem binaries do not attach to a console or receive SIGHUP.
}
