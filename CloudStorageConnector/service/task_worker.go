package service

import (
	"fmt"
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
		ticker := time.NewTicker(5 * time.Second)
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
		fmt.Printf("[TaskWorker] Processing task %d: %s\n", task.ID, task.Action)
		err := w.processTask(task)
		
		status := "COMPLETED"
		if err != nil {
			fmt.Printf("[TaskWorker] Task %d failed: %v\n", task.ID, err)
			status = "FAILED"
		} else {
			fmt.Printf("[TaskWorker] Task %d completed\n", task.ID)
		}
		
		// Mark task as completed/failed
		_ = w.api.CompleteTask(w.deviceToken, task.ID, status)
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
		newDisk := GetEncryptedDiskPath(w.storageRoot, newPath)
		return os.Rename(oldDisk, newDisk)

	case "DOWNLOAD_FILE":
		tempPath, _ := task.Payload["tempPath"].(string)
		targetPath, _ := task.Payload["targetPath"].(string)
		if tempPath == "" || targetPath == "" {
			return fmt.Errorf("missing tempPath or targetPath")
		}
		localPath := GetEncryptedDiskPath(w.storageRoot, targetPath)
		return w.api.DownloadTaskFile(w.deviceToken, task.ID, tempPath, localPath)

	case "UPLOAD_FILE":
		sourcePath, _ := task.Payload["sourcePath"].(string)
		tempPath, _ := task.Payload["tempPath"].(string)
		if sourcePath == "" || tempPath == "" {
			return fmt.Errorf("missing sourcePath or tempPath")
		}
		localPath := GetDiskPath(w.storageRoot, sourcePath)
		return w.api.UploadTaskFile(w.deviceToken, task.ID, localPath, tempPath)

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
