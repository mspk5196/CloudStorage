package service

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"time"
)

type TaskWorker struct {
	api         *APIClient
	deviceToken    string
	storageRoot    string
	stopCh         chan struct{}
	onTaskComplete func()
}

func NewTaskWorker(api *APIClient, deviceToken string, storageRoot string, onTaskComplete func()) *TaskWorker {
	return &TaskWorker{
		api:            api,
		deviceToken:    deviceToken,
		storageRoot:    storageRoot,
		stopCh:         make(chan struct{}),
		onTaskComplete: onTaskComplete,
	}
}

func (w *TaskWorker) Start() {
	go func() {
		ticker := time.NewTicker(2 * time.Second)
		defer ticker.Stop()

		for {
			select {
			case <-ticker.C:
				w.pollTasks()
			case <-w.stopCh:
				fmt.Println("[TaskWorker] Stopped")
				return
			}
		}
	}()
	fmt.Println("[TaskWorker] Started polling for tasks")
}

func (w *TaskWorker) Stop() {
	close(w.stopCh)
}

func (w *TaskWorker) pollTasks() {
	tasks, err := w.api.GetTasks(w.deviceToken)
	if err != nil {
		fmt.Println("[TaskWorker] Error polling tasks:", err)
		return
	}

	for _, task := range tasks {
		AppendConnectorLog("[TaskWorker] Processing task %d: %s", task.ID, task.Action)
		err := w.processTask(task)

		status := "COMPLETED"
		errMsg := ""
		if err != nil {
			errMsg = err.Error()
			AppendConnectorLog("[TaskWorker] Task %d failed: %v", task.ID, err)
			status = "FAILED"
		} else {
			AppendConnectorLog("[TaskWorker] Task %d completed", task.ID)
		}

		// Mark task as completed/failed (and upload failure reason if any)
		if cErr := w.api.CompleteTask(w.deviceToken, task.ID, status, errMsg); cErr != nil {
			AppendConnectorLog("[TaskWorker] CompleteTask %d error: %v", task.ID, cErr)
		}
	}

	if len(tasks) > 0 && w.onTaskComplete != nil {
		w.onTaskComplete()
	}
}

func (w *TaskWorker) processTask(task DeviceTask) error {
	switch task.Action {
	case "CREATE_FOLDER":
		relPath, ok := task.Payload["path"].(string)
		if !ok {
			return fmt.Errorf("invalid path payload")
		}
		return os.MkdirAll(filepath.Join(w.storageRoot, relPath), 0755)

	case "DELETE_FOLDER", "DELETE_FILE":
		relPath, ok := task.Payload["path"].(string)
		if !ok {
			return fmt.Errorf("invalid path payload")
		}
		_ = os.Remove(GetDiskPath(w.storageRoot, relPath))
		_ = os.Remove(GetEncryptedDiskPath(w.storageRoot, relPath))
		_ = os.RemoveAll(filepath.Join(w.storageRoot, relPath))
		return nil

	case "RENAME_FILE":
		oldPath, _ := task.Payload["oldPath"].(string)
		newName, _ := task.Payload["newName"].(string)
		if oldPath == "" || newName == "" {
			return fmt.Errorf("missing oldPath or newName")
		}
		dir := filepath.Dir(oldPath)
		newPath := filepath.Join(dir, newName)
		oldDisk := GetDiskPath(w.storageRoot, oldPath)
		newDisk := GetWritableEncryptedDiskPath(w.storageRoot, newPath)
		if oldDisk == newDisk {
			return nil
		}
		return os.Rename(oldDisk, newDisk)

	case "MOVE_FILE":
		oldPath, _ := task.Payload["oldPath"].(string)
		newPath, _ := task.Payload["newPath"].(string)
		if oldPath == "" || newPath == "" {
			return fmt.Errorf("missing oldPath or newPath")
		}
		oldDisk := GetDiskPath(w.storageRoot, oldPath)
		newDisk := GetWritableEncryptedDiskPath(w.storageRoot, newPath)
		if oldDisk == newDisk {
			return nil
		}
		if err := os.MkdirAll(filepath.Dir(newDisk), 0755); err != nil {
			return err
		}
		return os.Rename(oldDisk, newDisk)

	case "COPY_FILE":
		oldPath, _ := task.Payload["oldPath"].(string)
		newPath, _ := task.Payload["newPath"].(string)
		if oldPath == "" || newPath == "" {
			return fmt.Errorf("missing oldPath or newPath")
		}
		oldDisk := GetDiskPath(w.storageRoot, oldPath)
		newDisk := GetWritableEncryptedDiskPath(w.storageRoot, newPath)
		if oldDisk == newDisk {
			return nil
		}
		src, err := os.Open(oldDisk)
		if err != nil {
			return err
		}
		defer src.Close()
		if err := os.MkdirAll(filepath.Dir(newDisk), 0755); err != nil {
			return err
		}
		dst, err := os.Create(newDisk)
		if err != nil {
			return err
		}
		defer dst.Close()
		_, err = io.Copy(dst, src)
		return err

	case "DOWNLOAD_FILE":
		tempPath, _ := task.Payload["tempPath"].(string)
		targetPath, _ := task.Payload["targetPath"].(string)
		if tempPath == "" || targetPath == "" {
			return fmt.Errorf("missing tempPath or targetPath")
		}
		localPath := GetWritableEncryptedDiskPath(w.storageRoot, targetPath)
		if err := w.api.DownloadTaskFile(w.deviceToken, task.ID, tempPath, localPath); err != nil {
			return fmt.Errorf("DOWNLOAD_FILE %q: %w", targetPath, err)
		}
		return nil

	case "UPLOAD_FILE":
		sourcePath, _ := task.Payload["sourcePath"].(string)
		tempPath, _ := task.Payload["tempPath"].(string)
		if sourcePath == "" || tempPath == "" {
			return fmt.Errorf("missing sourcePath or tempPath")
		}
		localPath := GetDiskPath(w.storageRoot, sourcePath)
		if err := w.api.UploadTaskFile(w.deviceToken, task.ID, localPath, tempPath); err != nil {
			return fmt.Errorf("UPLOAD_FILE %q (disk %s): %w", sourcePath, localPath, err)
		}
		return nil

	case "WIPE_DEVICE":
		return w.wipeLocalStorage()

	default:
		return fmt.Errorf("unknown action: %s", task.Action)
	}
}

func (w *TaskWorker) wipeLocalStorage() error {
	if w.storageRoot == "" {
		return fmt.Errorf("storageRoot is empty")
	}
	entries, err := os.ReadDir(w.storageRoot)
	if err != nil {
		if os.IsNotExist(err) {
			return nil
		}
		return err
	}
	for _, entry := range entries {
		p := filepath.Join(w.storageRoot, entry.Name())
		if err := os.RemoveAll(p); err != nil {
			fmt.Printf("[TaskWorker] Warning removing %s during wipe: %v\n", p, err)
		}
	}
	fmt.Println("[TaskWorker] Wiped all local storage files & folders at:", w.storageRoot)
	return nil
}
