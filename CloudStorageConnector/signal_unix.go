//go:build !windows

package main

import (
	"os/signal"
	"syscall"
)

// ignoreSighup prevents closing a launching terminal from terminating the background connector.
func ignoreSighup() {
	signal.Ignore(syscall.SIGHUP)
}
