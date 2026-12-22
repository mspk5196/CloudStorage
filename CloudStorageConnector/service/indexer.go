package service

import (
	"crypto/sha256"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

const IndexInterval = 30 * time.Second

type IndexerService struct {
	api         *APIClient
	deviceToken string
	workspaceID string
	storageRoot string
	stopCh      chan struct{}
	forceScanCh chan struct{}
	once        sync.Once
}

func NewIndexerService(api *APIClient, deviceToken, workspaceID, storageRoot string) *IndexerService {
	return &IndexerService{
		api:         api,
		deviceToken: deviceToken,
		workspaceID: workspaceID,
		storageRoot: storageRoot,
		stopCh:      make(chan struct{}),
		forceScanCh: make(chan struct{}, 1),
	}
}

func (s *IndexerService) Start() {
	go func() {
		// Run initial index immediately
		s.scanAndPush()

		ticker := time.NewTicker(IndexInterval)
		defer ticker.Stop()

		for {
			select {
			case <-ticker.C:
				s.scanAndPush()
			case <-s.forceScanCh:
				s.scanAndPush()
			case <-s.stopCh:
				fmt.Println("[Indexer] Stopped")
				return
			}
		}
	}()
	fmt.Println("[Indexer] Started — scanning every", IndexInterval)
}

func (s *IndexerService) Stop() {
	s.once.Do(func() {
		close(s.stopCh)
	})
}

func (s *IndexerService) ForceScan() {
	select {
	case s.forceScanCh <- struct{}{}:
	default:
	}
}

func (s *IndexerService) scanAndPush() {
	if s.storageRoot == "" || s.workspaceID == "" {
		return
	}

	files := make([]FileIndexInfo, 0)

	err := filepath.Walk(s.storageRoot, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return nil // Skip files we can't access
		}
		nameUpper := strings.ToUpper(info.Name())
		if info.IsDir() {
			// Skip entering system/recycle bin/hidden/internal vault directories
			if strings.HasPrefix(nameUpper, "$") || nameUpper == "SYSTEM VOLUME INFORMATION" || info.Name() == ".git" || info.Name() == "MyStorData" {
				return filepath.SkipDir
			}
			return nil
		}

		// Skip temporary encryption files, system files, and ALREADY-OBFUSCATED storage files (enc_*.dat)
		if strings.HasPrefix(info.Name(), "enc_") && strings.HasSuffix(info.Name(), ".dat") {
			return nil
		}
		if strings.HasPrefix(nameUpper, "$") || nameUpper == "DESKTOP.INI" || nameUpper == "THUMBS.DB" || strings.HasSuffix(info.Name(), ".enc_tmp") || strings.HasSuffix(info.Name(), ".dl_tmp") {
			return nil
		}

		relPath, err := filepath.Rel(s.storageRoot, path)
		if err != nil {
			return nil
		}
		// Convert Windows backslashes to forward slashes for the backend
		relPath = strings.ReplaceAll(relPath, "\\", "/")

		// Target obfuscated encrypted file location on disk
		targetDiskPath := GetWritableEncryptedDiskPath(s.storageRoot, relPath)

		// If this is a new unencrypted file dropped directly into storageRoot by the user,
		// encrypt it into targetDiskPath (enc_*.dat) and remove the plain unencrypted file.
		if path != targetDiskPath {
			if err := EncryptFileToLocal(path, targetDiskPath); err == nil {
				_ = os.Remove(path)
			}
		}

		realSize := info.Size()
		if IsFileEncrypted(targetDiskPath) {
			if fi, err := os.Stat(targetDiskPath); err == nil && fi.Size() >= 20 {
				realSize = fi.Size() - 20
			}
		}

		ext := filepath.Ext(info.Name())
		if ext != "" {
			ext = ext[1:] // remove dot
		}

		hashStr := fmt.Sprintf("%x", sha256.Sum256([]byte(relPath+fmt.Sprint(realSize))))

		files = append(files, FileIndexInfo{
			FileName:       info.Name(),
			FileExtension:  ext,
			MimeType:       "application/octet-stream", // Placeholder
			FileSize:       realSize,
			FileHash:       hashStr,
			RelativePath:   relPath,
			LastModifiedAt: info.ModTime().Format(time.RFC3339),
		})
		return nil
	})

	if err != nil {
		fmt.Println("[Indexer] Error scanning:", err)
		return
	}

	req := IndexFilesRequest{
		WorkspaceID: s.workspaceID,
		Files:       files,
	}

	if err := s.api.IndexFiles(s.deviceToken, req); err != nil {
		fmt.Println("[Indexer] Failed to push index:", err)
	} else {
		fmt.Println("[Indexer] Pushed", len(files), "files to backend")
	}
}
