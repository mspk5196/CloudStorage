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
	ctx     context.Context
	cfg     *service.Config
	api     *service.APIClient
	hb      *service.HeartbeatService
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{}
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
	}
}

// shutdown is called when the app is closing.
// We send a disconnect signal so the portal shows OFFLINE right away.
func (a *App) shutdown(ctx context.Context) {
	if a.hb != nil {
		a.hb.Stop()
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
	a.hb = service.NewHeartbeatService(a.api, a.cfg.DeviceToken)
	a.hb.Start()
}

// ─────────────────────────────────────────────────────────────
// Methods exposed to the Wails frontend (React)
// ─────────────────────────────────────────────────────────────

// GetConnectionState returns the current connection state for the UI.
func (a *App) GetConnectionState() map[string]interface{} {
	connected := a.cfg != nil && a.cfg.DeviceToken != ""
	return map[string]interface{}{
		"connected":    connected,
		"deviceName":   a.safeStr(a.cfg, func(c *service.Config) string { return c.DeviceName }),
		"workspaceName": a.safeStr(a.cfg, func(c *service.Config) string { return c.WorkspaceName }),
		"storagePath":  a.safeStr(a.cfg, func(c *service.Config) string { return c.StoragePath }),
		"backendURL":   a.safeStr(a.cfg, func(c *service.Config) string { return c.BackendURL }),
	}
}

// Login authenticates the user against the MSPK Auth Service.
// Returns { success, user, userToken } or { success: false, error }.
func (a *App) Login(email, password string) map[string]interface{} {
	result, err := a.api.Login(email, password)
	if err != nil {
		return map[string]interface{}{"success": false, "error": err.Error()}
	}
	// Store user token in memory (not persisted — only device_token is persisted)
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

// SetStoragePath validates and saves the storage path.
func (a *App) SetStoragePath(path string) map[string]interface{} {
	// Ensure the directory exists
	if err := os.MkdirAll(path, 0755); err != nil {
		return map[string]interface{}{"success": false, "error": fmt.Sprintf("Cannot create directory: %v", err)}
	}
	a.cfg.StoragePath = path
	return map[string]interface{}{"success": true, "path": path}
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
// On success, stores the device_token in config so future heartbeats don't need user auth.
func (a *App) RegisterDevice(workspaceId string, workspaceName string, deviceName string) map[string]interface{} {
	storagePath := a.cfg.StoragePath
	if storagePath == "" {
		defaultPath := filepath.Join(os.Getenv("USERPROFILE"), "MSPK Cloud")
		storagePath = defaultPath
	}

	result, err := a.api.RegisterDevice(service.RegisterDeviceRequest{
		WorkspaceID: workspaceId,
		DeviceName:  deviceName,
		StoragePath: storagePath,
		OSType:      "WINDOWS",
	})
	if err != nil {
		return map[string]interface{}{"success": false, "error": err.Error()}
	}

	// Persist configuration including the device token
	a.cfg.DeviceToken   = result.DeviceToken
	a.cfg.DeviceID      = result.DeviceID
	a.cfg.WorkspaceID   = workspaceId
	a.cfg.WorkspaceName = workspaceName
	a.cfg.DeviceName    = deviceName
	a.cfg.StoragePath   = storagePath

	if err := service.SaveConfig(a.cfg); err != nil {
		fmt.Println("[Connector] Warning: failed to save config:", err)
	}

	// Start heartbeat now that we have a device token
	a.startHeartbeat()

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
	if a.cfg.DeviceToken != "" {
		_ = a.api.Disconnect(a.cfg.DeviceToken)
	}

	// Clear persisted config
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
