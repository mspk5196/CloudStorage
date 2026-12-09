//go:build linux

package service

import (
	"fmt"

	"golang.org/x/sys/unix"
)

// DiskInfo holds disk space information for a given path.
type DiskInfo struct {
	Total uint64
	Free  uint64
	Used  uint64
}

// GetDiskInfo returns disk space statistics for the given directory path.
func GetDiskInfo(path string) DiskInfo {
	var stat unix.Statfs_t
	if err := unix.Statfs(path, &stat); err != nil {
		fmt.Println("[DiskInfo] Statfs failed:", err)
		return DiskInfo{}
	}

	total := stat.Blocks * uint64(stat.Bsize)
	free := stat.Bfree * uint64(stat.Bsize)
	return DiskInfo{
		Total: total,
		Free:  free,
		Used:  total - free,
	}
}
