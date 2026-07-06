package main

import (
	"context"
	"fmt"
	"os"
	"path/filepath"

	"CloudStorageConnector/service"
)

// App struct — holds all runtime state for the Connector application.
type App struct {
	ctx  context.Context
	cfg  *service.Config
	api  *service.APIClient
	hb   *service.HeartbeatService
	tw   *service.TaskWorker
	idx  *service.IndexerService
	tray *service.TrayService
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{}
}

// SetTray wires the system-tray service into the App so heartbeat updates
// can flip the status badge from any goroutine.
func (a *App) SetTray(t *service.TrayService) {
	a.tray = t
}

// GetTray returns the tray service (used by main.go callbacks).
func (a *App) GetTray() *service.TrayService {
	return a.tray
}

// startup is called when the app starts. The context is saved
// so we can call the runtime methods.
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx

	// Load persisted config (token, deviceId, workspaceId, storagePath)
	cfg, err := service.LoadConfig()
	if err != nil {
		fmt.Println("[Connector] Failed to load config:", err)
		cfg = &service.Config{}
	}
	a.cfg = cfg

	// Create API client pointing at MSPK Cloud backend
	a.api = service.NewAPIClient(cfg.BackendURL)

	// If we already have a device token, start heartbeat immediately
	if cfg.DeviceToken != "" {
		a.startHeartbeat()
		if a.tray != nil {
			a.tray.SetStatus(true)
		}
	}
}

// shutdown is called when the app is closing.
// We send a disconnect signal so the portal shows OFFLINE right away.
func (a *App) shutdown(ctx context.Context) {
	if a.hb != nil {
		a.hb.Stop()
	}
	if a.tw != nil {
		a.tw.Stop()
	}
	if a.idx != nil {
		a.idx.Stop()
	}
	if a.cfg != nil && a.cfg.DeviceToken != "" {
		_ = a.api.Disconnect(a.cfg.DeviceToken)
	}
}

// startHeartbeat initialises and starts the heartbeat goroutine.
func (a *App) startHeartbeat() {
	if a.hb != nil {
		a.hb.Stop()
	}
	a.hb = service.NewHeartbeatService(a.api, a.cfg.DeviceToken, a.cfg.StoragePath, a.onHeartbeatStatus)
	a.hb.Start()

	if a.tw != nil {
		a.tw.Stop()
	}
	a.tw = service.NewTaskWorker(a.api, a.cfg.DeviceToken, a.cfg.StoragePath, func() {
		if a.idx != nil {
			a.idx.ForceScan()
		}
	})
	a.tw.Start()

	if a.idx != nil {
		a.idx.Stop()
	}
	a.idx = service.NewIndexerService(a.api, a.cfg.DeviceToken, a.cfg.WorkspaceID, a.cfg.StoragePath)
	a.idx.Start()
}

// onHeartbeatStatus is called by the heartbeat goroutine after each ping so
// we can update the tray icon.
func (a *App) onHeartbeatStatus(online bool) {
	if a.tray != nil {
		a.tray.SetStatus(online)
	}
}

// ─────────────────────────────────────────────────────────────
// Methods exposed to the Wails frontend (React)
// ─────────────────────────────────────────────────────────────

// GetConnectionState returns the current connection state for the UI.
func (a *App) GetConnectionState() map[string]interface{} {
	connected := a.cfg != nil && a.cfg.DeviceToken != ""
	return map[string]interface{}{
		"connected":     connected,
		"deviceName":    a.safeStr(a.cfg, func(c *service.Config) string { return c.DeviceName }),
		"workspaceName": a.safeStr(a.cfg, func(c *service.Config) string { return c.WorkspaceName }),
		"storagePath":   a.safeStr(a.cfg, func(c *service.Config) string { return c.StoragePath }),
		"backendURL":    a.safeStr(a.cfg, func(c *service.Config) string { return c.BackendURL }),
	}
}

// Login authenticates the user against the MSPK Auth Service.
func (a *App) Login(email, password string) map[string]interface{} {
	result, err := a.api.Login(email, password)
	if err != nil {
		return map[string]interface{}{"success": false, "error": err.Error()}
	}
	a.api.SetUserToken(result.UserToken)
	a.cfg.AuthUserID = result.AuthUserID
	return map[string]interface{}{
		"success":   true,
		"userToken": result.UserToken,
		"user":      result.User,
	}
}

// GetWorkspaces returns the list of workspaces the logged-in user has access to.
func (a *App) GetWorkspaces() map[string]interface{} {
	workspaces, err := a.api.GetWorkspaces()
	if err != nil {
		return map[string]interface{}{"success": false, "error": err.Error()}
	}
	return map[string]interface{}{"success": true, "data": workspaces}
}

// SetStoragePath validates and saves the storage path, then returns disk info.
func (a *App) SetStoragePath(path string) map[string]interface{} {
	if err := os.MkdirAll(path, 0755); err != nil {
		return map[string]interface{}{"success": false, "error": fmt.Sprintf("Cannot create directory: %v", err)}
	}
	a.cfg.StoragePath = path

	// Return disk info immediately so the UI can show a storage bar.
	info := service.GetDiskInfo(path)
	return map[string]interface{}{
		"success":    true,
		"path":       path,
		"totalBytes": info.Total,
		"freeBytes":  info.Free,
		"usedBytes":  info.Used,
	}
}

// GetDiskInfo returns current disk usage for the configured storage path.
func (a *App) GetDiskInfo() map[string]interface{} {
	path := a.cfg.StoragePath
	if path == "" {
		path = a.GetDefaultStoragePath()
	}
	info := service.GetDiskInfo(path)
	return map[string]interface{}{
		"totalBytes": info.Total,
		"freeBytes":  info.Free,
		"usedBytes":  info.Used,
	}
}

// GetHostname returns this machine's hostname for the device name field.
func (a *App) GetHostname() string {
	name, err := os.Hostname()
	if err != nil {
		return "MY-DEVICE"
	}
	return name
}

// RegisterDevice registers this PC as a storage device in the given workspace.
func (a *App) RegisterDevice(workspaceId string, workspaceName string, deviceName string) map[string]interface{} {
	storagePath := a.cfg.StoragePath
	if storagePath == "" {
		storagePath = filepath.Join(os.Getenv("USERPROFILE"), "MSPK Cloud")
	}

	// Get disk info to send with registration
	info := service.GetDiskInfo(storagePath)

	result, err := a.api.RegisterDevice(service.RegisterDeviceRequest{
		WorkspaceID:       workspaceId,
		DeviceName:        deviceName,
		StoragePath:       storagePath,
		OSType:            "WINDOWS",
		TotalStorageBytes: info.Total,
		UsedSpace:         info.Used,
	})
	if err != nil {
		return map[string]interface{}{"success": false, "error": err.Error()}
	}

	a.cfg.DeviceToken   = result.DeviceToken
	a.cfg.DeviceID      = result.DeviceID
	a.cfg.WorkspaceID   = workspaceId
	a.cfg.WorkspaceName = workspaceName
	a.cfg.DeviceName    = deviceName
	a.cfg.StoragePath   = storagePath

	if err := service.SaveConfig(a.cfg); err != nil {
		fmt.Println("[Connector] Warning: failed to save config:", err)
	}

	a.startHeartbeat()
	if a.tray != nil {
		a.tray.SetStatus(true)
	}

	return map[string]interface{}{
		"success":    true,
		"deviceId":   result.DeviceID,
		"deviceName": deviceName,
	}
}

// Disconnect gracefully disconnects this device and clears saved config.
func (a *App) Disconnect() map[string]interface{} {
	if a.hb != nil {
		a.hb.Stop()
		a.hb = nil
	}
	if a.tw != nil {
		a.tw.Stop()
		a.tw = nil
	}
	if a.idx != nil {
		a.idx.Stop()
		a.idx = nil
	}
	if a.cfg.DeviceToken != "" {
		_ = a.api.Disconnect(a.cfg.DeviceToken)
	}
	if a.tray != nil {
		a.tray.SetStatus(false)
	}

	a.cfg = &service.Config{BackendURL: a.cfg.BackendURL}
	a.api.SetUserToken("")
	if err := service.SaveConfig(a.cfg); err != nil {
		fmt.Println("[Connector] Warning: failed to clear config:", err)
	}

	return map[string]interface{}{"success": true}
}

// GetDefaultStoragePath returns the suggested storage path for this OS user.
func (a *App) GetDefaultStoragePath() string {
	return filepath.Join(os.Getenv("USERPROFILE"), "MSPK Cloud")
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

func (a *App) safeStr(cfg *service.Config, fn func(*service.Config) string) string {
	if cfg == nil {
		return ""
	}
	return fn(cfg)
}
