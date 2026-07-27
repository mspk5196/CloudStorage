package service

import (
	_ "embed"
	"fmt"

	"github.com/getlantern/systray"
)

//go:embed icon.ico
var trayIconBytes []byte

// TrayService manages the Windows system-tray icon and menu.
// It exposes callbacks so main.go can wire up window show/hide/quit actions.
type TrayService struct {
	OnShow       func()
	OnDisconnect func()
	OnQuit       func()

	statusItem *systray.MenuItem
	connected  bool
}

// NewTrayService creates a new TrayService with the provided callbacks.
func NewTrayService(onShow, onDisconnect, onQuit func()) *TrayService {
	return &TrayService{
		OnShow:       onShow,
		OnDisconnect: onDisconnect,
		OnQuit:       onQuit,
	}
}

// Run starts the systray event loop. Must be called from the main goroutine
// (or a goroutine that is dedicated to it). Blocks until the tray is destroyed.
func (t *TrayService) Run() {
	systray.Run(t.onReady, t.onExit)
}

// SetStatus updates the status menu item label (call from any goroutine).
func (t *TrayService) SetStatus(online bool) {
	t.connected = online
	if t.statusItem == nil {
		return
	}
	if online {
		t.statusItem.SetTitle("● Status: ONLINE")
	} else {
		t.statusItem.SetTitle("○ Status: OFFLINE")
	}
}

// Quit tears down the tray (call this when the app should actually exit).
func (t *TrayService) Quit() {
	systray.Quit()
}

// ── internal ──────────────────────────────────────────────────────────────────

func (t *TrayService) onReady() {
	// Set the icon — use embedded bytes or load from file.
	// For now we use a small hard-coded 1×1 ICO placeholder; replace with
	// your real icon bytes via go:embed in the final build.
	systray.SetIcon(trayIconBytes)
	systray.SetTitle("MSPK Connector")
	systray.SetTooltip("MSPK Cloud Storage Connector")

	// Menu items
	mOpen := systray.AddMenuItem("Open MSPK Connector", "Show the main window")
	t.statusItem = systray.AddMenuItem("○ Status: OFFLINE", "")
	t.statusItem.Disable() // read-only info label
	systray.AddSeparator()
	mDisconnect := systray.AddMenuItem("Disconnect Device", "Disconnect from cloud and stop heartbeat")
	systray.AddSeparator()
	mQuit := systray.AddMenuItem("Quit", "Exit the Connector completely")

	// Update status if already connected
	if t.connected {
		t.statusItem.SetTitle("● Status: ONLINE")
	}

	// Event loop
	go func() {
		for {
			select {
			case <-mOpen.ClickedCh:
				fmt.Println("[Tray] Open clicked")
				if t.OnShow != nil {
					t.OnShow()
				}
			case <-mDisconnect.ClickedCh:
				fmt.Println("[Tray] Disconnect clicked")
				if t.OnDisconnect != nil {
					t.OnDisconnect()
				}
			case <-mQuit.ClickedCh:
				fmt.Println("[Tray] Quit clicked")
				if t.OnQuit != nil {
					t.OnQuit()
				}
				systray.Quit()
				return
			}
		}
	}()
}

func (t *TrayService) onExit() {
	fmt.Println("[Tray] Exited")
}

// defaultIcon returns a minimal valid ICO file (16×16, single 1-bit colour plane).
// Replace this with your real icon bytes using //go:embed.
func defaultIcon() []byte {
	// Minimal 1×1 ICO — enough to avoid a nil crash.
	// In production, embed a real 16×16 ICO file.
	return []byte{
		0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x01, 0x01,
		0x00, 0x00, 0x01, 0x00, 0x18, 0x00, 0x30, 0x00,
		0x00, 0x00, 0x16, 0x00, 0x00, 0x00, 0x28, 0x00,
		0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x02, 0x00,
		0x00, 0x00, 0x01, 0x00, 0x18, 0x00, 0x00, 0x00,
		0x00, 0x00, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00,
		0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
		0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x80,
		0xFF, 0x00, 0x00, 0x00, 0x00, 0x00,
	}
}
