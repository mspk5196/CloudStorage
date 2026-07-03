//go:build windows

package service

import (
	"fmt"
	"unsafe"

	"golang.org/x/sys/windows"
)

// DiskInfo holds disk space information for a given path.
type DiskInfo struct {
	Total uint64
	Free  uint64
	Used  uint64
}

// GetDiskInfo returns disk space statistics for the given directory path.
// Uses the Windows GetDiskFreeSpaceEx syscall (already in golang.org/x/sys/windows).
func GetDiskInfo(path string) DiskInfo {
	pathPtr, err := windows.UTF16PtrFromString(path)
	if err != nil {
		fmt.Println("[DiskInfo] Invalid path:", err)
		return DiskInfo{}
	}

	var freeBytesAvailable  uint64
	var totalNumberOfBytes  uint64
	var totalNumberOfFreeBytes uint64

	ret, _, err := windows.NewLazySystemDLL("kernel32.dll").
		NewProc("GetDiskFreeSpaceExW").
		Call(
			uintptr(unsafe.Pointer(pathPtr)),
			uintptr(unsafe.Pointer(&freeBytesAvailable)),
			uintptr(unsafe.Pointer(&totalNumberOfBytes)),
			uintptr(unsafe.Pointer(&totalNumberOfFreeBytes)),
		)

	if ret == 0 {
		fmt.Println("[DiskInfo] GetDiskFreeSpaceEx failed:", err)
		return DiskInfo{}
	}

	used := totalNumberOfBytes - totalNumberOfFreeBytes
	return DiskInfo{
		Total: totalNumberOfBytes,
		Free:  totalNumberOfFreeBytes,
		Used:  used,
	}
}
