package service

import (
	"fmt"
	"sync"
	"time"
)

const (
	// HeartbeatInterval is how often the Connector pings the backend.
	HeartbeatInterval = 30 * time.Second

	// HeartbeatTimeout is the max time to wait for a heartbeat response.
	HeartbeatTimeout = 10 * time.Second
)

// HeartbeatService manages the background goroutine that keeps the device ONLINE.
type HeartbeatService struct {
	api         *APIClient
	deviceToken string
	stopCh      chan struct{}
	once        sync.Once
}

// NewHeartbeatService creates a new heartbeat service.
func NewHeartbeatService(api *APIClient, deviceToken string) *HeartbeatService {
	return &HeartbeatService{
		api:         api,
		deviceToken: deviceToken,
		stopCh:      make(chan struct{}),
	}
}

// Start launches the heartbeat loop in a background goroutine.
// It sends the first ping immediately, then every HeartbeatInterval.
func (h *HeartbeatService) Start() {
	go func() {
		// Send an immediate ping on start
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

// Stop signals the heartbeat goroutine to exit.
// Safe to call multiple times.
func (h *HeartbeatService) Stop() {
	h.once.Do(func() {
		close(h.stopCh)
	})
}

// ping sends a single heartbeat to the backend.
func (h *HeartbeatService) ping() {
	if err := h.api.Heartbeat(h.deviceToken); err != nil {
		fmt.Println("[Heartbeat] Ping failed:", err)
	} else {
		fmt.Println("[Heartbeat] Ping OK —", time.Now().Format("15:04:05"))
	}
}
