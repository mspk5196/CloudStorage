# MyStor Desktop Connector

Decentralized Private Cloud Storage Desktop Client built with [Wails v2](https://wails.io/) (Go + React).

---

## 🛠️ Prerequisites

- **Go**: 1.20+ (Go 1.24 recommended)
- **Node.js**: v18+ or v20 LTS
- **Wails v2 CLI**:
  ```bash
  go install github.com/wailsapp/wails/v2/cmd/wails@latest
  ```

---

## 💻 Building for Windows

### Method 1: Using the automated batch script
Double-click or run:
```cmd
build-windows.bat
```

### Method 2: Using the Wails CLI
```powershell
cd "CloudStorageConnector"
wails build -clean -platform windows/amd64
```

The compiled binary will be located at:
```
build/bin/MyStorConnector.exe
```

---

## 🐧 Building for Linux

Because Wails uses CGo and WebKit2GTK for native Linux windowing, cross-compiling directly from Windows requires a Linux CGo toolchain. The recommended options are:

### Method 1: Using Docker on Windows (No Linux VM needed)
Make sure Docker Desktop is running, then run:
```cmd
build-linux.bat
```
Or directly with Docker:
The build produces the Linux binary and three installable artifacts:
```
build/bin/MyStorConnector-linux-amd64
build/packages/mystor-connector_1.0.0_amd64.deb
build/packages/mystor-connector-1.0.0-1.x86_64.rpm
build/packages/MyStorConnector-1.0.0-linux-amd64.tar.gz
```

Install the Debian package with `sudo apt install ./build/packages/mystor-connector_1.0.0_amd64.deb`, or the RPM with `sudo dnf install ./build/packages/mystor-connector-1.0.0-1.x86_64.rpm`. These packages register a desktop launcher and declare the GTK, WebKitGTK 4.0, and Ayatana AppIndicator runtime dependencies. Extract the tarball and run `./MyStorConnector`; install those runtime libraries separately if needed. The package version defaults to `1.0.0` and can be overridden with the `APP_VERSION` environment variable.

### Method 2: On Native Linux or WSL2 (Ubuntu / Debian)
1. Install Linux WebKit and GTK headers:
   ```bash
   sudo apt update
   sudo apt install -y build-essential pkg-config libgtk-3-dev libwebkit2gtk-4.0-dev libayatana-appindicator3-dev
   ```
2. Install the RPM packaging tools, then build and package:
   ```bash
   sudo apt install -y rpm
   wails build -platform linux/amd64 -o MyStorConnector-linux-amd64
   bash build/linux/package.sh
   ```
   The `.deb`, `.rpm`, and `.tar.gz` files will be written to `build/packages/`.

---

## 🚀 Live Development Mode

Run live development with hot reload:
```bash
wails dev
```
