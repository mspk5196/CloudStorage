package service

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

// APIClient handles all HTTP communication with the MSPK Cloud backend.
type APIClient struct {
	baseURL        string
	userToken      string
	client         *http.Client
	transferClient *http.Client
}

// NewAPIClient creates a new API client for the given backend URL.
func NewAPIClient(baseURL string) *APIClient {
	return &APIClient{
		baseURL: baseURL,
		client: &http.Client{
			Timeout: 15 * time.Second,
		},
		transferClient: &http.Client{
			Timeout: 10 * time.Minute,
		},
	}
}

// SetUserToken sets the user JWT for authenticated requests.
func (c *APIClient) SetUserToken(token string) {
	c.userToken = token
}

// SetBackendURL updates the backend URL (e.g., from settings).
func (c *APIClient) SetBackendURL(url string) {
	c.baseURL = url
}

// ─────────────────────────────────────────────────────────────
// Auth
// ─────────────────────────────────────────────────────────────

// LoginResult contains the JWT and basic user info after a successful login.
type LoginResult struct {
	UserToken  string                 `json:"userToken"`
	AuthUserID string                 `json:"authUserId"`
	User       map[string]interface{} `json:"user"`
}

// Login authenticates against the MSPK Auth Service via the backend proxy.
func (c *APIClient) Login(email, password string) (*LoginResult, error) {
	body := map[string]string{"email": email, "password": password}
	resp, err := c.post("/api/auth/login", body, false)
	if err != nil {
		return nil, err
	}

	// The MSPK Auth Service may return the token under different key names.
	// We use a flexible struct that captures all known variants (mirrors the
	// web portal's AuthContext fallback logic).
	var result struct {
		Success bool   `json:"success"`
		Message string `json:"message"`

		// Top-level token variants (some MSPK versions return here directly)
		AccessToken string `json:"access_token"`
		AccessToken2 string `json:"accessToken"`
		UserToken   string `json:"user_token"`

		Data struct {
			// Nested token variants
			AccessToken  string                 `json:"access_token"`
			AccessToken2 string                 `json:"accessToken"`
			UserToken    string                 `json:"user_token"`
			AuthUserID   string                 `json:"auth_user_id"`
			User         map[string]interface{} `json:"user"`
		} `json:"data"`
	}
	if err := json.Unmarshal(resp, &result); err != nil {
		return nil, fmt.Errorf("failed to parse login response: %w", err)
	}
	if !result.Success {
		return nil, fmt.Errorf("%s", result.Message)
	}

	// Pick whichever token field is populated — same priority as web portal
	token := firstNonEmpty(
		result.Data.AccessToken,
		result.Data.AccessToken2,
		result.Data.UserToken,
		result.AccessToken,
		result.AccessToken2,
		result.UserToken,
	)
	if token == "" {
		return nil, fmt.Errorf("login succeeded but no token was returned — check backend logs for the full MSPK response shape")
	}

	return &LoginResult{
		UserToken:  token,
		AuthUserID: result.Data.AuthUserID,
		User:       result.Data.User,
	}, nil
}

// firstNonEmpty returns the first non-empty string from the provided values.
func firstNonEmpty(vals ...string) string {
	for _, v := range vals {
		if v != "" {
			return v
		}
	}
	return ""
}

// GoogleLogin authenticates using a Google id_token by proxying through the backend.
// The connector never touches @mspkapps/auth-client directly — all secrets live on the server.
func (c *APIClient) GoogleLogin(idToken string) (*LoginResult, error) {
	body := map[string]string{"id_token": idToken}
	resp, err := c.post("/api/auth/google", body, false)
	if err != nil {
		return nil, err
	}

	var result struct {
		Success bool   `json:"success"`
		Message string `json:"message"`

		// Top-level token variants
		AccessToken  string `json:"access_token"`
		AccessToken2 string `json:"accessToken"`
		UserToken    string `json:"user_token"`

		Data struct {
			AccessToken  string                 `json:"access_token"`
			AccessToken2 string                 `json:"accessToken"`
			UserToken    string                 `json:"user_token"`
			AuthUserID   string                 `json:"auth_user_id"`
			User         map[string]interface{} `json:"user"`
		} `json:"data"`
	}
	if err := json.Unmarshal(resp, &result); err != nil {
		return nil, fmt.Errorf("failed to parse google auth response: %w", err)
	}
	if !result.Success {
		return nil, fmt.Errorf("%s", result.Message)
	}

	token := firstNonEmpty(
		result.Data.AccessToken,
		result.Data.AccessToken2,
		result.Data.UserToken,
		result.AccessToken,
		result.AccessToken2,
		result.UserToken,
	)
	if token == "" {
		return nil, fmt.Errorf("google auth succeeded but no token was returned")
	}

	return &LoginResult{
		UserToken:  token,
		AuthUserID: result.Data.AuthUserID,
		User:       result.Data.User,
	}, nil
}

// GoogleLoginWithCode exchanges an OAuth authorization code (from the loopback
// redirect flow) for a user_token via the backend. The client_secret never
// leaves the server.
func (c *APIClient) GoogleLoginWithCode(code, redirectURI string) (*LoginResult, error) {
	body := map[string]string{"code": code, "redirect_uri": redirectURI}
	resp, err := c.post("/api/auth/google-code", body, false)
	if err != nil {
		return nil, err
	}

	var result struct {
		Success bool   `json:"success"`
		Message string `json:"message"`

		AccessToken  string `json:"access_token"`
		AccessToken2 string `json:"accessToken"`
		UserToken    string `json:"user_token"`

		Data struct {
			AccessToken  string                 `json:"access_token"`
			AccessToken2 string                 `json:"accessToken"`
			UserToken    string                 `json:"user_token"`
			AuthUserID   string                 `json:"auth_user_id"`
			User         map[string]interface{} `json:"user"`
		} `json:"data"`
	}
	if err := json.Unmarshal(resp, &result); err != nil {
		return nil, fmt.Errorf("failed to parse google-code response: %w", err)
	}
	if !result.Success {
		return nil, fmt.Errorf("%s", result.Message)
	}
	token := firstNonEmpty(
		result.Data.AccessToken, result.Data.AccessToken2, result.Data.UserToken,
		result.AccessToken, result.AccessToken2, result.UserToken,
	)
	if token == "" {
		return nil, fmt.Errorf("google code exchange succeeded but no token was returned")
	}
	return &LoginResult{
		UserToken:  token,
		AuthUserID: result.Data.AuthUserID,
		User:       result.Data.User,
	}, nil
}

// ─────────────────────────────────────────────────────────────
// Workspaces
// ─────────────────────────────────────────────────────────────

// GetWorkspaces returns the workspaces the logged-in user can access.
func (c *APIClient) GetWorkspaces() ([]map[string]interface{}, error) {
	resp, err := c.get("/api/workspaces", true)
	if err != nil {
		return nil, err
	}

	var result struct {
		Success bool                     `json:"success"`
		Message string                   `json:"message"`
		Data    []map[string]interface{} `json:"data"`
	}
	if err := json.Unmarshal(resp, &result); err != nil {
		return nil, fmt.Errorf("failed to parse workspaces response: %w", err)
	}
	if !result.Success {
		return nil, fmt.Errorf("%s", result.Message)
	}
	return result.Data, nil
}

// ─────────────────────────────────────────────────────────────
// Devices
// ─────────────────────────────────────────────────────────────

// RegisterDeviceRequest holds the registration payload.
type RegisterDeviceRequest struct {
	WorkspaceID       string `json:"workspaceId"`
	DeviceName        string `json:"name"`
	StoragePath       string `json:"storagePath"`
	OSType            string `json:"osType"`
	TotalStorageBytes uint64 `json:"totalStorageBytes"`
	UsedSpace         uint64 `json:"usedSpace"`
	FreeSpace         uint64 `json:"freeSpace,omitempty"`
}

// RegisterDeviceResult holds the response from device registration.
type RegisterDeviceResult struct {
	DeviceID    string `json:"deviceId"`
	DeviceUUID  string `json:"deviceUuid"`
	DeviceToken string `json:"deviceToken"`
}

// RegisterDevice registers this PC as a storage device.
// Returns the device_token that the Connector must persist for heartbeat auth.
func (c *APIClient) RegisterDevice(req RegisterDeviceRequest) (*RegisterDeviceResult, error) {
	resp, err := c.post("/api/devices/register", req, true)
	if err != nil {
		return nil, err
	}

	var result struct {
		Success bool   `json:"success"`
		Message string `json:"message"`
		Data    struct {
			ID          interface{} `json:"id"`
			UUID        string      `json:"uuid"`
			DeviceToken string      `json:"device_token"`
		} `json:"data"`
	}
	if err := json.Unmarshal(resp, &result); err != nil {
		return nil, fmt.Errorf("failed to parse register device response: %w", err)
	}
	if !result.Success {
		return nil, fmt.Errorf("%s", result.Message)
	}

	deviceID := fmt.Sprintf("%v", result.Data.ID)
	return &RegisterDeviceResult{
		DeviceID:    deviceID,
		DeviceUUID:  result.Data.UUID,
		DeviceToken: result.Data.DeviceToken,
	}, nil
}

// HeartbeatResult holds the info returned by a heartbeat ping.
type HeartbeatResult struct {
	DeviceID   string `json:"deviceId"`
	DeviceUUID string `json:"deviceUuid"`
}

// Heartbeat sends a heartbeat ping using the device token.
func (c *APIClient) Heartbeat(deviceToken string) (*HeartbeatResult, error) {
	req, err := http.NewRequest("POST", c.baseURL+"/api/devices/heartbeat", nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Device "+deviceToken)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("heartbeat request failed: %w", err)
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("heartbeat rejected (HTTP %d): %s", resp.StatusCode, string(body))
	}

	var res struct {
		Success    bool        `json:"success"`
		DeviceID   interface{} `json:"deviceId"`
		DeviceUUID string      `json:"deviceUuid"`
	}
	_ = json.Unmarshal(body, &res)

	devID := ""
	if res.DeviceID != nil {
		devID = fmt.Sprintf("%v", res.DeviceID)
	}

	return &HeartbeatResult{
		DeviceID:   devID,
		DeviceUUID: res.DeviceUUID,
	}, nil
}

// Disconnect sends a graceful disconnect signal using the device token.
func (c *APIClient) Disconnect(deviceToken string) error {
	req, err := http.NewRequest("POST", c.baseURL+"/api/devices/disconnect", nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Device "+deviceToken)

	resp, err := c.client.Do(req)
	if err != nil {
		return fmt.Errorf("disconnect request failed: %w", err)
	}
	defer resp.Body.Close()
	return nil
}

// UpdateStorageStats pushes current disk usage to the backend using the device token.
func (c *APIClient) UpdateStorageStats(deviceToken, storagePath string, totalBytes, usedBytes, freeBytes uint64) error {
	payload := map[string]interface{}{
		"storagePath":       storagePath,
		"totalStorageBytes": totalBytes,
		"usedSpace":         usedBytes,
		"freeSpace":         freeBytes,
	}
	data, _ := json.Marshal(payload)

	req, err := http.NewRequest("PATCH", c.baseURL+"/api/devices/storage-stats", bytes.NewReader(data))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Device "+deviceToken)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.client.Do(req)
	if err != nil {
		return fmt.Errorf("storage stats request failed: %w", err)
	}
	defer resp.Body.Close()
	return nil
}

// ─────────────────────────────────────────────────────────────
// Indexing
// ─────────────────────────────────────────────────────────────

type FileIndexInfo struct {
	FileName       string `json:"fileName"`
	FileExtension  string `json:"fileExtension"`
	MimeType       string `json:"mimeType"`
	FileSize       int64  `json:"fileSize"`
	FileHash       string `json:"fileHash"`
	RelativePath   string `json:"relativePath"`
	LastModifiedAt string `json:"lastModifiedAt"`
}

type IndexFilesRequest struct {
	WorkspaceID string          `json:"workspaceId"`
	Files       []FileIndexInfo `json:"files"`
}

// IndexFiles pushes a batch of scanned files to the backend
func (c *APIClient) IndexFiles(deviceToken string, req IndexFilesRequest) error {
	data, _ := json.Marshal(req)
	httpReq, err := http.NewRequest("POST", c.baseURL+"/api/files/index", bytes.NewReader(data))
	if err != nil {
		return err
	}
	httpReq.Header.Set("Authorization", "Device "+deviceToken)
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := c.client.Do(httpReq)
	if err != nil {
		return fmt.Errorf("index request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		body, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("index rejected (HTTP %d): %s", resp.StatusCode, string(body))
	}
	return nil
}

// ─────────────────────────────────────────────────────────────
// Tasks (Phase 5)
// ─────────────────────────────────────────────────────────────

type DeviceTask struct {
	ID      int                    `json:"id"`
	Action  string                 `json:"action"`
	Payload map[string]interface{} `json:"payload"`
}

// GetTasks fetches pending tasks from the backend.
func (c *APIClient) GetTasks(deviceToken string) ([]DeviceTask, error) {
	req, err := http.NewRequest("GET", c.baseURL+"/api/devices/tasks", nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Device "+deviceToken)

	resp, err := c.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("failed to fetch tasks: HTTP %d", resp.StatusCode)
	}

	var result struct {
		Success bool         `json:"success"`
		Tasks   []DeviceTask `json:"tasks"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}
	return result.Tasks, nil
}

// CompleteTask marks a task as COMPLETED or FAILED, optionally including an error reason.
func (c *APIClient) CompleteTask(deviceToken string, taskID int, status string, errorMsg string) error {
	payload := map[string]string{"status": status}
	if errorMsg != "" {
		payload["errorMessage"] = errorMsg
	}
	data, _ := json.Marshal(payload)

	req, err := http.NewRequest("POST", fmt.Sprintf("%s/api/devices/tasks/%d/complete", c.baseURL, taskID), bytes.NewReader(data))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Device "+deviceToken)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
		return fmt.Errorf("complete task failed (HTTP %d): %s", resp.StatusCode, strings.TrimSpace(string(b)))
	}
	return nil
}

const encryptedSubdir = "MyStorData"

func encryptedFileName(relPath string) string {
	cleanRel := strings.ReplaceAll(relPath, "\\", "/")
	cleanRel = strings.TrimPrefix(cleanRel, "/")

	h := sha256.Sum256([]byte(cleanRel))
	hashHex := hex.EncodeToString(h[:])
	return fmt.Sprintf("enc_%s.dat", hashHex[:32])
}

func isDirWritable(dir string) error {
	f, err := os.CreateTemp(dir, ".mystor_probe_*")
	if err != nil {
		return err
	}
	name := f.Name()
	_ = f.Close()
	_ = os.Remove(name)
	return nil
}

// CheckStorageWritable verifies that the Connector can create files in storageRoot
// (either directly at root or in its MyStorData subdirectory when NTFS root ACLs restrict root files).
func CheckStorageWritable(storageRoot string) error {
	root := NormalizeStoragePath(storageRoot)
	if err := isDirWritable(root); err == nil {
		return nil
	} else if !os.IsPermission(err) {
		return err
	}

	subDir := filepath.Join(root, encryptedSubdir)
	if err := os.MkdirAll(subDir, 0755); err != nil {
		return fmt.Errorf("cannot write to %s or create %s: %w", root, subDir, err)
	}
	if err := isDirWritable(subDir); err != nil {
		return fmt.Errorf("permission denied writing to %s and %s: %w", root, subDir, err)
	}
	return nil
}

// GetEncryptedDiskPath returns the obfuscated/encrypted disk path for reading/default lookups.
func GetEncryptedDiskPath(storageRoot string, relPath string) string {
	storageRoot = NormalizeStoragePath(storageRoot)
	return filepath.Join(storageRoot, encryptedFileName(relPath))
}

// GetWritableEncryptedDiskPath returns the writable target path for new encrypted files.
// Uses storageRoot directly if writable; falls back to storageRoot/MyStorData if the drive root blocks file creation.
func GetWritableEncryptedDiskPath(storageRoot string, relPath string) string {
	storageRoot = NormalizeStoragePath(storageRoot)
	name := encryptedFileName(relPath)
	rootPath := filepath.Join(storageRoot, name)
	if _, err := os.Stat(rootPath); err == nil {
		return rootPath
	}
	if err := isDirWritable(storageRoot); err == nil {
		return rootPath
	}
	subDir := filepath.Join(storageRoot, encryptedSubdir)
	_ = os.MkdirAll(subDir, 0755)
	return filepath.Join(subDir, name)
}

// GetDiskPath returns the physical file path for a logical relative path.
// It checks root encrypted path, then MyStorData fallback path, then raw unencrypted path.
func GetDiskPath(storageRoot string, relPath string) string {
	storageRoot = NormalizeStoragePath(storageRoot)
	name := encryptedFileName(relPath)

	encPath := filepath.Join(storageRoot, name)
	if _, err := os.Stat(encPath); err == nil {
		return encPath
	}

	subEncPath := filepath.Join(storageRoot, encryptedSubdir, name)
	if _, err := os.Stat(subEncPath); err == nil {
		return subEncPath
	}

	rawPath := filepath.Join(storageRoot, filepath.FromSlash(relPath))
	if _, err := os.Stat(rawPath); err == nil {
		_ = EncryptFileInPlace(rawPath)
		target := GetWritableEncryptedDiskPath(storageRoot, relPath)
		_ = os.MkdirAll(filepath.Dir(target), 0755)
		if err := os.Rename(rawPath, target); err == nil {
			return target
		}
		return rawPath
	}

	return encPath
}

var mspkMagicHeader = []byte{'M', 'S', 'P', 'K'}

// IsFileEncrypted checks if a file on disk has the MSPK encryption header.
func IsFileEncrypted(filePath string) bool {
	f, err := os.Open(filePath)
	if err != nil {
		return false
	}
	defer f.Close()

	header := make([]byte, 4)
	n, err := f.Read(header)
	if err != nil || n < 4 {
		return false
	}
	return bytes.Equal(header, mspkMagicHeader)
}

// EncryptFileInPlace encrypts a plain-text file in-place if it is not already encrypted.
func EncryptFileInPlace(filePath string) error {
	if IsFileEncrypted(filePath) {
		return nil
	}

	srcFile, err := os.Open(filePath)
	if err != nil {
		return err
	}
	defer srcFile.Close()

	tmpPath := filePath + ".enc_tmp"
	dstFile, err := os.Create(tmpPath)
	if err != nil {
		return err
	}

	if _, err := dstFile.Write(mspkMagicHeader); err != nil {
		dstFile.Close()
		os.Remove(tmpPath)
		return err
	}

	iv := make([]byte, aes.BlockSize)
	if _, err := rand.Read(iv); err != nil {
		dstFile.Close()
		os.Remove(tmpPath)
		return err
	}
	if _, err := dstFile.Write(iv); err != nil {
		dstFile.Close()
		os.Remove(tmpPath)
		return err
	}

	stream, err := getEncryptionStream(iv)
	if err != nil {
		dstFile.Close()
		os.Remove(tmpPath)
		return err
	}
	encWriter := &cipher.StreamWriter{S: stream, W: dstFile}

	if _, err := io.Copy(encWriter, srcFile); err != nil {
		dstFile.Close()
		os.Remove(tmpPath)
		return err
	}

	srcFile.Close()
	dstFile.Close()

	return os.Rename(tmpPath, filePath)
}

// DownloadTaskFile downloads a file from the backend temp storage and ENCRYPTS it onto the local physical drive.
func (c *APIClient) DownloadTaskFile(deviceToken string, taskID int, tempPath string, localPath string) error {
	reqURL := fmt.Sprintf("%s/api/devices/tasks/%d/download", c.baseURL, taskID)
	req, err := http.NewRequest("GET", reqURL, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Device "+deviceToken)

	resp, err := c.transferClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		b, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
		return fmt.Errorf("download failed with status %d: %s", resp.StatusCode, strings.TrimSpace(string(b)))
	}

	// Ensure directory exists
	if err := os.MkdirAll(filepath.Dir(localPath), 0755); err != nil {
		return err
	}

	// Write atomically via .dl_tmp so a failed/interrupted download never leaves a corrupt partial enc_*.dat
	tmpLocalPath := localPath + ".dl_tmp"
	outFile, err := os.Create(tmpLocalPath)
	if err != nil {
		return err
	}
	cleanupTmp := true
	defer func() {
		if outFile != nil {
			_ = outFile.Close()
		}
		if cleanupTmp {
			_ = os.Remove(tmpLocalPath)
		}
	}()

	// Write magic header (4 bytes)
	if _, err := outFile.Write(mspkMagicHeader); err != nil {
		return err
	}

	// Generate random 16-byte IV for at-rest encryption
	iv := make([]byte, aes.BlockSize)
	if _, err := rand.Read(iv); err != nil {
		return err
	}

	// Write 16-byte IV header to local file
	if _, err := outFile.Write(iv); err != nil {
		return err
	}

	// Create CTR stream writer to encrypt stream onto disk
	stream, err := getEncryptionStream(iv)
	if err != nil {
		return err
	}
	encWriter := &cipher.StreamWriter{S: stream, W: outFile}

	totalBytes := resp.ContentLength

	if totalBytes <= 0 {
		if _, err = io.Copy(encWriter, resp.Body); err != nil {
			return err
		}
	} else {
		lastPct := -1
		lastReport := time.Time{}
		reader := &ProgressReader{
			Reader: resp.Body,
			Total:  totalBytes,
			OnProgress: func(transferred int64) {
				pct := int((float64(transferred) / float64(totalBytes)) * 100)
				if pct >= 100 || (pct-lastPct >= 10 && time.Since(lastReport) >= time.Second) {
					lastPct = pct
					lastReport = time.Now()
					go func(p int64, t int64) {
						_ = c.UpdateTaskProgress(deviceToken, taskID, p, t, totalBytes)
					}(int64(pct), transferred)
				}
			},
		}

		if _, err = io.Copy(encWriter, reader); err != nil {
			return err
		}
	}

	if err := outFile.Close(); err != nil {
		outFile = nil
		return err
	}
	outFile = nil
	if err := os.Rename(tmpLocalPath, localPath); err != nil {
		return err
	}
	cleanupTmp = false
	return nil
}

// UploadTaskFile reads an ENCRYPTED local file from physical disk, DECRYPTS it on the fly, and uploads plain-text to backend.
func (c *APIClient) UploadTaskFile(deviceToken string, taskID int, localPath string, tempPath string) error {
	// First ensure file is encrypted if it was added unencrypted by user
	_ = EncryptFileInPlace(localPath)

	file, err := os.Open(localPath)
	if err != nil {
		return err
	}
	defer file.Close()

	fileInfo, err := file.Stat()
	if err != nil {
		return err
	}
	totalBytes := fileInfo.Size()

	// Read 20-byte header from local encrypted file
	var decReader io.Reader = file
	if totalBytes >= 20 {
		hdr := make([]byte, 20)
		if _, err := io.ReadFull(file, hdr); err == nil && bytes.Equal(hdr[:4], mspkMagicHeader) {
			iv := hdr[4:20]
			stream, err := getEncryptionStream(iv)
			if err == nil {
				decReader = &cipher.StreamReader{S: stream, R: file}
				totalBytes -= 20
			} else {
				file.Seek(0, io.SeekStart)
			}
		} else {
			file.Seek(0, io.SeekStart)
		}
	}

	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)

	part, err := writer.CreateFormFile("file", filepath.Base(localPath))
	if err != nil {
		return err
	}

	// Throttle progress updates so we don't fire hundreds of blocking HTTP PATCHes per file
	lastPct := -1
	lastReport := time.Time{}
	reader := &ProgressReader{
		Reader: decReader,
		Total:  totalBytes,
		OnProgress: func(transferred int64) {
			if totalBytes <= 0 {
				return
			}
			pct := int((float64(transferred) / float64(totalBytes)) * 100)
			if pct >= 100 || (pct-lastPct >= 10 && time.Since(lastReport) >= time.Second) {
				lastPct = pct
				lastReport = time.Now()
				go func(p int64, t int64) {
					_ = c.UpdateTaskProgress(deviceToken, taskID, p, t, totalBytes)
				}(int64(pct), transferred)
			}
		},
	}

	if _, err := io.Copy(part, reader); err != nil {
		return err
	}
	writer.Close()

	reqURL := fmt.Sprintf("%s/api/devices/tasks/%d/upload", c.baseURL, taskID)
	req, err := http.NewRequest("POST", reqURL, body)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Device "+deviceToken)
	req.Header.Set("Content-Type", writer.FormDataContentType())

	resp, err := c.transferClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
		return fmt.Errorf("upload failed with status %d: %s", resp.StatusCode, strings.TrimSpace(string(b)))
	}
	return nil
}

// EncryptFileToLocal encrypts a plain-text source file directly into targetPath on physical storage root using AES-256-CTR + IV.
func EncryptFileToLocal(sourcePath string, targetPath string) error {
	srcFile, err := os.Open(sourcePath)
	if err != nil {
		return err
	}
	defer srcFile.Close()

	if err := os.MkdirAll(filepath.Dir(targetPath), 0755); err != nil {
		return err
	}

	dstFile, err := os.Create(targetPath)
	if err != nil {
		return err
	}
	defer dstFile.Close()

	// Write magic header (4 bytes)
	if _, err := dstFile.Write(mspkMagicHeader); err != nil {
		return err
	}

	// Write random IV (16 bytes)
	iv := make([]byte, aes.BlockSize)
	if _, err := rand.Read(iv); err != nil {
		return err
	}
	if _, err := dstFile.Write(iv); err != nil {
		return err
	}

	stream, err := getEncryptionStream(iv)
	if err != nil {
		return err
	}
	encWriter := &cipher.StreamWriter{S: stream, W: dstFile}

	_, err = io.Copy(encWriter, srcFile)
	return err
}

// UpdateTaskProgress reports task progress to the backend.
func (c *APIClient) UpdateTaskProgress(deviceToken string, taskID int, progress, transferred, total int64) error {
	payload := map[string]interface{}{
		"progress":         progress,
		"transferredBytes": transferred,
		"totalBytes":       total,
	}
	data, _ := json.Marshal(payload)

	reqURL := fmt.Sprintf("%s/api/devices/tasks/%d/progress", c.baseURL, taskID)
	req, err := http.NewRequest("PATCH", reqURL, bytes.NewBuffer(data))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Device "+deviceToken)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	return nil
}

// ProgressReader wraps an io.Reader to track progress
type ProgressReader struct {
	io.Reader
	Total      int64
	read       int64
	lastReport time.Time
	OnProgress func(int64)
}

func (pr *ProgressReader) Read(p []byte) (int, error) {
	n, err := pr.Reader.Read(p)
	if n > 0 {
		pr.read += int64(n)
		// Report progress max once per second to avoid spamming the backend
		if time.Since(pr.lastReport) > time.Second || pr.read == pr.Total {
			pr.OnProgress(pr.read)
			pr.lastReport = time.Now()
		}
	}
	return n, err
}

// ─────────────────────────────────────────────────────────────
// HTTP helpers
// ─────────────────────────────────────────────────────────────

// get performs an authenticated GET request.
func (c *APIClient) get(path string, withUserAuth bool) ([]byte, error) {
	req, err := http.NewRequest("GET", c.baseURL+path, nil)
	if err != nil {
		return nil, err
	}
	if withUserAuth && c.userToken != "" {
		req.Header.Set("Authorization", "Bearer "+c.userToken)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("GET %s failed: %w", path, err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}
	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("API error (HTTP %d): %s", resp.StatusCode, string(body))
	}
	return body, nil
}

// post performs a JSON POST request.
func (c *APIClient) post(path string, payload interface{}, withUserAuth bool) ([]byte, error) {
	data, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("failed to marshal payload: %w", err)
	}

	req, err := http.NewRequest("POST", c.baseURL+path, bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	if withUserAuth && c.userToken != "" {
		req.Header.Set("Authorization", "Bearer "+c.userToken)
	}

	resp, err := c.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("POST %s failed: %w", path, err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}
	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("API error (HTTP %d): %s", resp.StatusCode, string(body))
	}
	return body, nil
}

func getEncryptionStream(iv []byte) (cipher.Stream, error) {
	key := sha256.Sum256([]byte("MSPK_CLOUD_AT_REST_ENC_KEY_2026"))
	block, err := aes.NewCipher(key[:])
	if err != nil {
		return nil, err
	}
	return cipher.NewCTR(block, iv), nil
}

type UpdateCheckResult struct {
	UpdateAvailable bool   `json:"updateAvailable"`
	LatestVersion   string `json:"latestVersion"`
	ReleaseNotes    string `json:"releaseNotes"`
	DownloadURL     string `json:"downloadUrl"`
	OSType          string `json:"osType"`
	PackageType     string `json:"packageType"`
	ChecksumSHA256  string `json:"checksumSha256"`
	Mandatory       bool   `json:"mandatory"`
}

// CheckForUpdates checks if a newer version of the connector exists on the backend.
func (c *APIClient) CheckForUpdates(currentVersion string) (*UpdateCheckResult, error) {
	reqURL := fmt.Sprintf("%s/api/connector/check-update?version=%s&os=%s&arch=%s", 
		c.baseURL, url.QueryEscape(currentVersion), runtime.GOOS, runtime.GOARCH)
	resp, err := c.client.Get(reqURL)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("check updates failed with status %d", resp.StatusCode)
	}

	var res UpdateCheckResult
	if err := json.NewDecoder(resp.Body).Decode(&res); err != nil {
		return nil, err
	}
	return &res, nil
}
