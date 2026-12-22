package service

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

const configFileName = "connector.json"

// Config holds all persisted Connector settings.
// Stored at %APPDATA%\MSPK\connector.json on Windows.
type Config struct {
	// BackendURL is the MSPK Cloud API base URL
	BackendURL string `json:"backendURL"`

	// AuthUserID is the MSPK auth user id (not persisted across sessions intentionally)
	AuthUserID string `json:"authUserId,omitempty"`

	// UserEmail is the email of the logged in user
	UserEmail string `json:"userEmail,omitempty"`

	// DeviceToken is the secret used for heartbeat auth (persisted)
	DeviceToken string `json:"deviceToken"`

	// DeviceID is the numeric DB id of this device
	DeviceID string `json:"deviceId"`

	// DeviceUUID is the unique connector UUID identifier
	DeviceUUID string `json:"deviceUuid,omitempty"`

	// WorkspaceID is the workspace this device is registered to
	WorkspaceID string `json:"workspaceId"`

	// WorkspaceName for display in the UI
	WorkspaceName string `json:"workspaceName"`

	// DeviceName is the name used when registering
	DeviceName string `json:"deviceName"`

	// StoragePath is the local folder serving as the storage root
	StoragePath string `json:"storagePath"`
}

// configDir returns the %APPDATA%\MSPK directory, creating it if needed.
func configDir() (string, error) {
	appData := os.Getenv("APPDATA")
	if appData == "" {
		home, err := os.UserHomeDir()
		if err != nil {
			return "", fmt.Errorf("cannot determine config dir: %w", err)
		}
		appData = home
	}
	dir := filepath.Join(appData, "MSPK")
	if err := os.MkdirAll(dir, 0700); err != nil {
		return "", fmt.Errorf("cannot create config dir %s: %w", dir, err)
	}
	return dir, nil
}

// LoadConfig reads and deserialises the connector config from disk.
// Returns an empty Config (with default BackendURL) if the file does not exist.
func LoadConfig() (*Config, error) {
	dir, err := configDir()
	if err != nil {
		return defaultConfig(), nil
	}

	path := filepath.Join(dir, configFileName)
	data, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		return defaultConfig(), nil
	}
	if err != nil {
		return nil, fmt.Errorf("cannot read config file: %w", err)
	}

	var cfg Config
	if err := json.Unmarshal(data, &cfg); err != nil {
		return nil, fmt.Errorf("cannot parse config file: %w", err)
	}

	if cfg.StoragePath != "" {
		cfg.StoragePath = NormalizeStoragePath(cfg.StoragePath)
	}

	// Always prefer MSPK_BACKEND_URL from env/.env so rebuilt or reconfigured
	// connectors never stay stuck on a stale backendURL cached in connector.json.
	if envURL := strings.TrimSpace(os.Getenv("MSPK_BACKEND_URL")); envURL != "" {
		cfg.BackendURL = strings.TrimRight(envURL, "/")
	} else if cfg.BackendURL == "" {
		cfg.BackendURL = defaultBackendURL()
	}
	return &cfg, nil
}

// SaveConfig serialises the config to disk.
func SaveConfig(cfg *Config) error {
	dir, err := configDir()
	if err != nil {
		return err
	}

	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return fmt.Errorf("cannot serialise config: %w", err)
	}

	path := filepath.Join(dir, configFileName)
	if err := os.WriteFile(path, data, 0600); err != nil {
		return fmt.Errorf("cannot write config file: %w", err)
	}
	return nil
}

func defaultConfig() *Config {
	return &Config{BackendURL: defaultBackendURL()}
}

func NormalizeStoragePath(raw string) string {
	cleaned := filepath.Clean(strings.TrimSpace(raw))
	if cleaned == "." || cleaned == "" {
		return ""
	}
	if runtime.GOOS == "windows" {
		vol := filepath.VolumeName(cleaned)
		if vol != "" && cleaned == vol {
			return vol + string(filepath.Separator)
		}
	}
	return cleaned
}

// AppendConnectorLog writes diagnostic lines to %APPDATA%/MSPK/connector.log.
func AppendConnectorLog(format string, args ...interface{}) {
	msg := fmt.Sprintf(format, args...)
	fmt.Println(msg)
	dir, err := configDir()
	if err != nil {
		return
	}
	logPath := filepath.Join(dir, "connector.log")
	if fi, err := os.Stat(logPath); err == nil && fi.Size() > 1024*1024 {
		_ = os.Rename(logPath, logPath+".1")
	}
	f, err := os.OpenFile(logPath, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0600)
	if err != nil {
		return
	}
	defer f.Close()
	_, _ = fmt.Fprintf(f, "%s %s\n", time.Now().Format(time.RFC3339), msg)
}

func defaultBackendURL() string {
	// Override via environment variable or embedded .env
	if url := strings.TrimSpace(os.Getenv("MSPK_BACKEND_URL")); url != "" {
		return strings.TrimRight(url, "/")
	}
	return "https://mystor-api.mspkapps.in"
}

// LoadEnvDefaults populates process environment variables from:
// 1. OS environment variables (highest priority, never overwritten)
// 2. An external .env file next to the executable or in the working directory
// 3. The build-time embedded .env file (fallback defaults)
func LoadEnvDefaults(embeddedEnv string) {
	// Track which keys were already set in the OS environment so we don't overwrite them.
	osSet := make(map[string]bool)
	for _, entry := range os.Environ() {
		if idx := strings.IndexByte(entry, '='); idx > 0 {
			key := entry[:idx]
			if os.Getenv(key) != "" {
				osSet[key] = true
			}
		}
	}

	applyEnvText(embeddedEnv, osSet)

	// Allow an external .env next to the executable or in cwd to override embedded defaults
	var candidates []string
	if exePath, err := os.Executable(); err == nil {
		candidates = append(candidates, filepath.Join(filepath.Dir(exePath), ".env"))
	}
	candidates = append(candidates, ".env")

	for _, p := range candidates {
		if data, err := os.ReadFile(p); err == nil {
			applyEnvText(string(data), osSet)
		}
	}
}

func applyEnvText(content string, osSet map[string]bool) {
	scanner := bufio.NewScanner(strings.NewReader(content))
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		idx := strings.IndexByte(line, '=')
		if idx <= 0 {
			continue
		}
		key := strings.TrimSpace(line[:idx])
		val := strings.TrimSpace(line[idx+1:])
		if len(val) >= 2 && ((val[0] == '"' && val[len(val)-1] == '"') || (val[0] == '\'' && val[len(val)-1] == '\'')) {
			val = val[1 : len(val)-1]
		}
		if key == "" || osSet[key] {
			continue
		}
		_ = os.Setenv(key, val)
	}
}
