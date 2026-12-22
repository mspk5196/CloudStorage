package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"runtime"
	"sync"
	"time"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
	"CloudStorageConnector/service"
)

// App struct — holds all runtime state for the Connector application.
type App struct {
	ctx           context.Context
	cfg           *service.Config
	api           *service.APIClient
	hb            *service.HeartbeatService
	tw            *service.TaskWorker
	idx           *service.IndexerService
	tray          *service.TrayService
	oauthMu       sync.Mutex
	oauthCancel   context.CancelFunc
	oauthListener net.Listener
	oauthSrv      *http.Server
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
		service.AppendConnectorLog("[Connector] Starting workers (deviceId=%s workspaceId=%s storageRoot=%q backend=%s)", cfg.DeviceID, cfg.WorkspaceID, cfg.StoragePath, cfg.BackendURL)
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
// we can update the tray icon and persist backfilled device identifiers.
func (a *App) onHeartbeatStatus(online bool, devId, devUuid string) {
	if a.tray != nil {
		a.tray.SetStatus(online)
	}
	if online && devUuid != "" && a.cfg != nil && a.cfg.DeviceUUID == "" {
		a.cfg.DeviceUUID = devUuid
		if devId != "" && a.cfg.DeviceID == "" {
			a.cfg.DeviceID = devId
		}
		_ = service.SaveConfig(a.cfg)
	}
}

// ─────────────────────────────────────────────────────────────
// Methods exposed to the Wails frontend (React)
// ─────────────────────────────────────────────────────────────

// GetConnectionState returns the current connection state for the UI.
func (a *App) GetConnectionState() map[string]interface{} {
	connected := a.cfg != nil && a.cfg.DeviceToken != ""
	storagePath := a.safeStr(a.cfg, func(c *service.Config) string { return c.StoragePath })
	storageError := ""
	if connected && storagePath != "" {
		if wErr := service.CheckStorageWritable(storagePath); wErr != nil {
			storageError = wErr.Error()
		}
	}
	return map[string]interface{}{
		"connected":     connected,
		"deviceId":      a.safeStr(a.cfg, func(c *service.Config) string { return c.DeviceID }),
		"deviceUuid":    a.safeStr(a.cfg, func(c *service.Config) string { return c.DeviceUUID }),
		"userEmail":     a.safeStr(a.cfg, func(c *service.Config) string { return c.UserEmail }),
		"deviceName":    a.safeStr(a.cfg, func(c *service.Config) string { return c.DeviceName }),
		"workspaceName": a.safeStr(a.cfg, func(c *service.Config) string { return c.WorkspaceName }),
		"storagePath":   storagePath,
		"storageError":  storageError,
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
	userEmail := email
	if uEmail, ok := result.User["email"].(string); ok && uEmail != "" {
		userEmail = uEmail
	}
	a.cfg.UserEmail = userEmail
	return map[string]interface{}{
		"success":   true,
		"userToken": result.UserToken,
		"user":      result.User,
	}
}

// StartGoogleOAuth implements the loopback redirect OAuth 2.0 flow for native apps.
// It:
//  1. Starts a temporary HTTP server on a fixed local port (59823).
//  2. Opens the Google consent screen in the user's default browser.
//  3. Waits up to 2 minutes for Google to redirect back to the local server.
//  4. Sends the captured auth code to the backend to exchange for a user_token.
//
// The Google client_secret never touches the connector — it lives only on the backend.
func (a *App) StartGoogleOAuth() map[string]interface{} {
	a.oauthMu.Lock()
	defer a.oauthMu.Unlock()

	// Cancel any active OAuth flow
	if a.oauthCancel != nil {
		a.oauthCancel()
		a.oauthCancel = nil
	}
	if a.oauthSrv != nil {
		_ = a.oauthSrv.Close()
		a.oauthSrv = nil
	}
	if a.oauthListener != nil {
		_ = a.oauthListener.Close()
		a.oauthListener = nil
	}

	// ── 1. Bind to an available callback port ─────────────────────────────────
	// Tests candidate ports (including any override in GOOGLE_OAUTH_CALLBACK_PORT)
	// and falls back to dynamic port 0 so that Windows Hyper-V port exclusion ranges
	// or busy ports never cause OAuth failures in development or production.
	var listener net.Listener
	var actualPort int
	var err error

	overridePort := os.Getenv("GOOGLE_OAUTH_CALLBACK_PORT")
	var candidatePorts []string
	if overridePort != "" {
		candidatePorts = []string{overridePort, "18234", "28234", "38234", "8085", "0"}
	} else {
		candidatePorts = []string{"18234", "28234", "38234", "8085", "59823", "0"}
	}

	for _, p := range candidatePorts {
		addr := "127.0.0.1:" + p
		listener, err = net.Listen("tcp", addr)
		if err == nil {
			actualPort = listener.Addr().(*net.TCPAddr).Port
			break
		}
	}

	if err != nil || listener == nil {
		return map[string]interface{}{
			"success": false,
			"error":   fmt.Sprintf("Failed to bind an available local port for OAuth: %v", err),
		}
	}
	a.oauthListener = listener
	redirectURI := fmt.Sprintf("http://127.0.0.1:%d/callback", actualPort)

	ctx2, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	a.oauthCancel = cancel
	defer func() {
		cancel()
		if a.oauthSrv != nil {
			_ = a.oauthSrv.Close()
			a.oauthSrv = nil
		}
		if a.oauthListener != nil {
			_ = a.oauthListener.Close()
			a.oauthListener = nil
		}
		a.oauthCancel = nil
	}()

	// ── 2. Build Google OAuth URL ────────────────────────────────────────────
	clientID := os.Getenv("GOOGLE_CLIENT_ID")
	if clientID == "" {
		// fall back to the same client_id used by the web portal
		clientID = "988458222119-2hoh20jdck2jqaos0s5o4kjvccqfqqnf.apps.googleusercontent.com"
	}

	stateBytes := make([]byte, 16)
	_, _ = rand.Read(stateBytes)
	state := hex.EncodeToString(stateBytes)

	params := url.Values{
		"client_id":     {clientID},
		"redirect_uri":  {redirectURI},
		"response_type": {"code"},
		"scope":         {"openid email profile"},
		"state":         {state},
		"access_type":   {"offline"},
		"prompt":        {"select_account"},
	}
	authURL := "https://accounts.google.com/o/oauth2/v2/auth?" + params.Encode()

	// ── 3. Start the local callback server ───────────────────────────────────
	codeCh := make(chan string, 1)
	errCh  := make(chan error, 1)

	mux := http.NewServeMux()
	srv := &http.Server{Handler: mux}
	a.oauthSrv = srv

	mux.HandleFunc("/callback", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("state") != state {
			errCh <- fmt.Errorf("state mismatch — possible CSRF")
			http.Error(w, "State mismatch", http.StatusBadRequest)
			return
		}
		code := r.URL.Query().Get("code")
		if code == "" {
			errCh <- fmt.Errorf("no code in OAuth callback")
			http.Error(w, "Missing code", http.StatusBadRequest)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = w.Write([]byte(`<!DOCTYPE html><html><body style="font-family:system-ui,sans-serif;text-align:center;padding:60px;background:#0f1117;color:#fff">` +
			`<h2 style="color:#10b981">&#10003; Signed in successfully!</h2>` +
			`<p style="color:#94a3b8">You can close this tab and return to MyStor Connector.</p>` +
			`<script>setTimeout(()=>window.close(),1500)</script></body></html>`))
		codeCh <- code
	})

	go func() { _ = srv.Serve(listener) }()

	// ── 4. Open the browser ───────────────────────────────────────────────────
	wailsRuntime.BrowserOpenURL(a.ctx, authURL)

	// ── 5. Wait for callback (2-minute timeout or cancellation) ───────────────
	var code string
	select {
	case code = <-codeCh:
	case cbErr := <-errCh:
		return map[string]interface{}{"success": false, "error": cbErr.Error()}
	case <-ctx2.Done():
		if ctx2.Err() == context.Canceled {
			return map[string]interface{}{"success": false, "error": "Google sign-in was restarted"}
		}
		return map[string]interface{}{"success": false, "error": "Google login timed out (2 minutes)"}
	}

	// ── 6. Exchange code via backend ─────────────────────────────────────────
	result, err := a.api.GoogleLoginWithCode(code, redirectURI)
	if err != nil {
		return map[string]interface{}{"success": false, "error": err.Error()}
	}
	a.api.SetUserToken(result.UserToken)
	a.cfg.AuthUserID = result.AuthUserID
	if uEmail, ok := result.User["email"].(string); ok && uEmail != "" {
		a.cfg.UserEmail = uEmail
	}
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
	cleanPath := service.NormalizeStoragePath(path)
	vol := filepath.VolumeName(cleanPath)
	if cleanPath != vol && cleanPath != vol+string(filepath.Separator) {
		return map[string]interface{}{"success": false, "error": "Only whole disk partitions (e.g., C:\\, D:\\) can be selected. Selecting sub-folders inside a partition is blocked."}
	}

	if err := os.MkdirAll(cleanPath, 0755); err != nil {
		return map[string]interface{}{"success": false, "error": fmt.Sprintf("Cannot create directory: %v", err)}
	}
	if err := service.CheckStorageWritable(cleanPath); err != nil {
		return map[string]interface{}{"success": false, "error": fmt.Sprintf("Selected drive is not writable (%v). Grant Modify/Write permission to %s or select another writable drive.", err, cleanPath)}
	}
	a.cfg.StoragePath = cleanPath

	// Return disk info immediately so the UI can show a storage bar.
	info := service.GetDiskInfo(cleanPath)
	return map[string]interface{}{
		"success":    true,
		"path":       cleanPath,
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
		storagePath = filepath.Join(os.Getenv("USERPROFILE"), "MyStor")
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
		FreeSpace:         info.Free,
	})
	if err != nil {
		return map[string]interface{}{"success": false, "error": err.Error()}
	}

	a.cfg.DeviceToken   = result.DeviceToken
	a.cfg.DeviceID      = result.DeviceID
	a.cfg.DeviceUUID    = result.DeviceUUID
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

// UploadLocalFile encrypts a local file directly into the physical storage root and pushes metadata to WebBackend (fast local upload).
func (a *App) UploadLocalFile(sourcePath string, relativeDir string) map[string]interface{} {
	if a.cfg == nil || a.cfg.DeviceToken == "" || a.cfg.StoragePath == "" {
		return map[string]interface{}{"success": false, "error": "Device is not registered or storage path is not configured"}
	}

	info, err := os.Stat(sourcePath)
	if err != nil {
		return map[string]interface{}{"success": false, "error": fmt.Sprintf("File error: %v", err)}
	}

	fileName := filepath.Base(sourcePath)
	var relPath string
	if relativeDir != "" {
		relPath = filepath.Join(relativeDir, fileName)
	} else {
		relPath = fileName
	}
	relPath = filepath.ToSlash(relPath)

	targetPath := service.GetEncryptedDiskPath(a.cfg.StoragePath, relPath)

	// Encrypt source file directly into target physical storage path
	if err := service.EncryptFileToLocal(sourcePath, targetPath); err != nil {
		return map[string]interface{}{"success": false, "error": fmt.Sprintf("Encryption failed: %v", err)}
	}

	ext := filepath.Ext(fileName)
	if ext != "" {
		ext = ext[1:]
	}

	hashStr := fmt.Sprintf("%x", sha256.Sum256([]byte(relPath+fmt.Sprint(info.Size()))))

	// Push file metadata to WebBackend DB
	req := service.IndexFilesRequest{
		WorkspaceID: a.cfg.WorkspaceID,
		Files: []service.FileIndexInfo{
			{
				FileName:       fileName,
				FileExtension:  ext,
				MimeType:       "application/octet-stream",
				FileSize:       info.Size(),
				FileHash:       hashStr,
				RelativePath:   relPath,
				LastModifiedAt: info.ModTime().Format(time.RFC3339),
			},
		},
	}

	if err := a.api.IndexFiles(a.cfg.DeviceToken, req); err != nil {
		return map[string]interface{}{"success": false, "error": fmt.Sprintf("Failed to index file in database: %v", err)}
	}

	if a.idx != nil {
		a.idx.ForceScan()
	}

	return map[string]interface{}{
		"success":      true,
		"fileName":     fileName,
		"relativePath": relPath,
	}
}

// GetDefaultStoragePath returns the suggested storage path for this OS user.
func (a *App) GetDefaultStoragePath() string {
	return filepath.Join(os.Getenv("USERPROFILE"), "MyStor")
}

var AppVersion = "1.0.0"

// InitAppVersionFromWails sets AppVersion from embedded wails.json info.productVersion.
func InitAppVersionFromWails(raw []byte) {
	var cfg struct {
		Info struct {
			ProductVersion string `json:"productVersion"`
		} `json:"info"`
	}
	if err := json.Unmarshal(raw, &cfg); err == nil && cfg.Info.ProductVersion != "" {
		AppVersion = cfg.Info.ProductVersion
	}
}

// GetAppVersion returns the current connector version from wails.json.
func (a *App) GetAppVersion() string {
	return AppVersion
}

const windowsStoreURL = "https://apps.microsoft.com/store/detail/9NPLKSMV3M6V?cid=DevShareMCLPCS"
const windowsStoreAppURI = "ms-windows-store://pdp/?productid=9NPLKSMV3M6V"

// OpenExternalURL opens a URL in the user's default system browser.
func (a *App) OpenExternalURL(targetURL string) {
	if a.ctx != nil && targetURL != "" {
		wailsRuntime.BrowserOpenURL(a.ctx, targetURL)
	}
}

// OpenStoreAndCloseForUpdate opens the Microsoft Store product page and cleanly exits
// the connector so the Store can update the running MSIX package without file locks.
func (a *App) OpenStoreAndCloseForUpdate() {
	if a.ctx != nil {
		wailsRuntime.BrowserOpenURL(a.ctx, windowsStoreAppURI)
	}
	go func() {
		time.Sleep(800 * time.Millisecond)
		a.shutdown(a.ctx)
		os.Exit(0)
	}()
}

// CheckForUpdates checks if a newer version of the connector application is available on the backend.
func (a *App) CheckForUpdates() map[string]interface{} {
	res, err := a.api.CheckForUpdates(AppVersion)
	if err != nil {
		return map[string]interface{}{
			"success": false,
			"error":   err.Error(),
		}
	}
	osType := res.OSType
	if osType == "" {
		osType = runtime.GOOS
	}
	return map[string]interface{}{
		"success":         true,
		"updateAvailable": res.UpdateAvailable,
		"currentVersion":  AppVersion,
		"latestVersion":   res.LatestVersion,
		"releaseNotes":    res.ReleaseNotes,
		"downloadUrl":     res.DownloadURL,
		"osType":          osType,
		"storeUrl":        windowsStoreURL,
		"packageType":     res.PackageType,
		"checksumSha256":  res.ChecksumSHA256,
		"mandatory":       res.Mandatory,
	}
}

// ApplyUpdate downloads, verifies, and installs the latest version in-place.
func (a *App) ApplyUpdate(downloadURL, checksum string) map[string]interface{} {
	err := a.api.DownloadAndApplyUpdate(downloadURL, checksum)
	if err != nil {
		return map[string]interface{}{
			"success": false,
			"error":   err.Error(),
		}
	}
	return map[string]interface{}{
		"success": true,
		"message": "Update initiated successfully. Restarting application...",
	}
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
