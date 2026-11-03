package service

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

// DownloadAndApplyUpdate downloads the update binary, checks sha256, and safely swaps/restarts.
func (c *APIClient) DownloadAndApplyUpdate(downloadURL, expectedChecksum string) error {
	fullURL := downloadURL
	if strings.HasPrefix(fullURL, "/") {
		fullURL = strings.TrimRight(c.baseURL, "/") + fullURL
	}

	req, err := http.NewRequest("GET", fullURL, nil)
	if err != nil {
		return fmt.Errorf("invalid download URL: %w", err)
	}

	client := &http.Client{Timeout: 5 * time.Minute}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("failed to download update: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("download server returned HTTP %d", resp.StatusCode)
	}

	tempDir := os.TempDir()
	tempFile := filepath.Join(tempDir, fmt.Sprintf("mystor_update_%d.tmp", time.Now().UnixNano()))
	out, err := os.Create(tempFile)
	if err != nil {
		return fmt.Errorf("failed to create temp update file: %w", err)
	}

	hasher := sha256.New()
	writer := io.MultiWriter(out, hasher)

	if _, err := io.Copy(writer, resp.Body); err != nil {
		out.Close()
		_ = os.Remove(tempFile)
		return fmt.Errorf("download stream failed: %w", err)
	}
	out.Close()

	// Verify checksum if provided
	if expectedChecksum != "" {
		calculatedHash := hex.EncodeToString(hasher.Sum(nil))
		if !strings.EqualFold(calculatedHash, strings.TrimSpace(expectedChecksum)) {
			_ = os.Remove(tempFile)
			return fmt.Errorf("checksum mismatch: expected %s, got %s", expectedChecksum, calculatedHash)
		}
	}

	// Apply update depending on OS
	currentExe, err := os.Executable()
	if err != nil {
		_ = os.Remove(tempFile)
		return fmt.Errorf("cannot identify current executable path: %w", err)
	}
	currentExe, _ = filepath.EvalSymlinks(currentExe)

	if runtime.GOOS == "windows" {
		// On Windows, running exe cannot be overwritten directly.
		// Write a helper batch script to replace it and relaunch.
		batPath := filepath.Join(tempDir, "apply_mystor_update.bat")
		batContent := fmt.Sprintf(`@echo off
timeout /t 2 /nobreak > NUL
move /y "%s" "%s"
start "" "%s"
del "%%~f0"
`, tempFile, currentExe, currentExe)

		if err := os.WriteFile(batPath, []byte(batContent), 0755); err != nil {
			_ = os.Remove(tempFile)
			return fmt.Errorf("failed to write update batch script: %w", err)
		}

		cmd := exec.Command("cmd.exe", "/C", batPath)
		if err := cmd.Start(); err != nil {
			return fmt.Errorf("failed to launch updater batch: %w", err)
		}

		// Gracefully terminate this application so the batch script can overwrite
		go func() {
			time.Sleep(500 * time.Millisecond)
			os.Exit(0)
		}()
		return nil
	} else {
		// On Linux (and Unix-like OSs), running binaries can be unlinked/renamed
		backupExe := currentExe + ".old"
		_ = os.Remove(backupExe)
		if err := os.Rename(currentExe, backupExe); err != nil {
			_ = os.Remove(tempFile)
			return fmt.Errorf("failed to backup current executable: %w", err)
		}

		if err := os.Rename(tempFile, currentExe); err != nil {
			// Rollback
			_ = os.Rename(backupExe, currentExe)
			_ = os.Remove(tempFile)
			return fmt.Errorf("failed to swap executable: %w", err)
		}

		// Grant execute permission 0755
		_ = os.Chmod(currentExe, 0755)

		// Restart new binary
		cmd := exec.Command(currentExe)
		cmd.Stdout = os.Stdout
		cmd.Stderr = os.Stderr
		if err := cmd.Start(); err != nil {
			// Rollback if failed to spawn
			_ = os.Rename(backupExe, currentExe)
			return fmt.Errorf("failed to launch updated binary: %w", err)
		}

		go func() {
			time.Sleep(500 * time.Millisecond)
			os.Exit(0)
		}()
		return nil
	}
}

