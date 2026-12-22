//go:build windows

package main

import (
	"fmt"
	"syscall"
	"unsafe"
)

// registerApplicationRestart registers MyStor Connector with Windows Restart Manager
// so Microsoft Store / MSIX updates can cleanly close the running app and relaunch it afterward.
func registerApplicationRestart() {
	kernel32 := syscall.NewLazyDLL("kernel32.dll")
	proc := kernel32.NewProc("RegisterApplicationRestart")
	if err := proc.Find(); err != nil {
		return
	}
	cmdLine, _ := syscall.UTF16PtrFromString("")
	ret, _, _ := proc.Call(uintptr(unsafe.Pointer(cmdLine)), 0)
	if ret != 0 {
		fmt.Printf("[RestartManager] RegisterApplicationRestart returned 0x%x\n", ret)
	}
}
