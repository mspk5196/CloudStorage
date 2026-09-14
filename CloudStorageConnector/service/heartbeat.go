package service

import (
	"fmt"
	"sync"
	"time"
)

const (
	HeartbeatInterval = 30 * time.Second
	HeartbeatTimeout  = 10 * time.Second
)

// HeartbeatService manages the background goroutine that keeps the device ONLINE
// and periodically pushes disk usage statistics to the backend.
type HeartbeatService struct {
	api         *APIClient
	deviceToken string
	storagePath string
	onStatus    func(online bool, deviceId, deviceUuid string) // called after each ping
	stopCh      chan struct{}
	once        sync.Once
}

// NewHeartbeatService creates a new heartbeat service.
//   - api         — API client (already has device token set)
//   - deviceToken — used in the Authorization: Device header
//   - storagePath — local path for calculating disk usage
//   - onStatus    — called with true/false and device identifiers after each ping attempt
func NewHeartbeatService(api *APIClient, deviceToken, storagePath string, onStatus func(bool, string, string)) *HeartbeatService {
	return &HeartbeatService{
		api:         api,
		deviceToken: deviceToken,
		storagePath: storagePath,
		onStatus:    onStatus,
		stopCh:      make(chan struct{}),
	}
}

// Start launches the heartbeat loop in a background goroutine.
func (h *HeartbeatService) Start() {
	go func() {
		h.ping()

		ticker := time.NewTicker(HeartbeatInterval)
		defer ticker.Stop()

		for {
			select {
			case <-ticker.C:
				h.ping()
			case <-h.stopCh:
				fmt.Println("[Heartbeat] Stopped")
				return
			}
		}
	}()
	fmt.Println("[Heartbeat] Started — pinging every", HeartbeatInterval)
}

// Stop signals the heartbeat goroutine to exit cleanly.
func (h *HeartbeatService) Stop() {
	h.once.Do(func() {
		close(h.stopCh)
	})
}

// ping sends a heartbeat and pushes disk stats to the backend.
func (h *HeartbeatService) ping() {
	ok := true
	var devID, devUUID string
	res, err := h.api.Heartbeat(h.deviceToken)
	if err != nil {
		fmt.Println("[Heartbeat] Ping failed:", err)
		ok = false
	} else {
		fmt.Println("[Heartbeat] Ping OK —", time.Now().Format("15:04:05"))
		if res != nil {
			devID = res.DeviceID
			devUUID = res.DeviceUUID
		}
		// Push current disk usage alongside the heartbeat
		if h.storagePath != "" {
			info := GetDiskInfo(h.storagePath)
			if err := h.api.UpdateStorageStats(h.deviceToken, h.storagePath, info.Total, info.Used, info.Free); err != nil {
				fmt.Println("[Heartbeat] Storage stats update failed:", err)
			}
		}
	}
	if h.onStatus != nil {
		h.onStatus(ok, devID, devUUID)
	}
}
