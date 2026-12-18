package main

import (
	"context"
	"embed"
	"os"

	"CloudStorageConnector/service"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

//go:embed all:frontend/dist
var assets embed.FS

//go:embed .env
var embeddedEnv string

//go:embed wails.json
var embeddedWailsJSON []byte

func main() {
	InitAppVersionFromWails(embeddedWailsJSON)
	service.LoadEnvDefaults(embeddedEnv)
	ignoreSighup()
	registerApplicationRestart()
	if err := ensureSingleInstance(); err != nil {
		println("Another instance of MyStor Connector is already running. Please close it first.")
		os.Exit(0)
	}

	app := NewApp()

	// ctx is captured after Wails initialises — used by tray callbacks.
	var appCtx context.Context

	tray := service.NewTrayService(
		// OnShow — reveal the window
		func() {
			if appCtx != nil {
				wailsRuntime.WindowShow(appCtx)
			}
		},
		// OnDisconnect — delegate to the App method
		func() {
			app.Disconnect()
			if tray := app.GetTray(); tray != nil {
				tray.SetStatus(false)
			}
		},
		// OnQuit — actually exit (not just hide)
		func() {
			app.shutdown(appCtx)
			os.Exit(0)
		},
	)
	// Give the app a reference to the tray so it can update the status badge.
	app.SetTray(tray)

	err := wails.Run(&options.App{
		Title:  "MyStor Connector",
		Width:  520,
		Height: 680,
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		BackgroundColour: &options.RGBA{R: 10, G: 15, B: 28, A: 255},

		// Clicking ✕ hides the window; the tray icon remains.
		HideWindowOnClose: true,

		OnStartup: func(ctx context.Context) {
			appCtx = ctx
			app.startup(ctx)
			// Launch tray in a background goroutine so wails.Run is not blocked.
			go tray.Run()
		},

		OnShutdown: app.shutdown,

		Bind: []interface{}{
			app,
		},
	})

	if err != nil {
		println("Error:", err.Error())
		os.Exit(1)
	}
}
