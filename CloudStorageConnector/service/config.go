package service

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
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

	// Apply defaults for missing fields
	if cfg.BackendURL == "" {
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

func defaultBackendURL() string {
	// Override via environment variable for development
	if url := os.Getenv("MSPK_BACKEND_URL"); url != "" {
		return url
	}
	return "http://localhost:3001"
}
