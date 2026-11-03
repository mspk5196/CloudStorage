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
```bash
docker build -f Dockerfile.build-linux -t mystor-connector-linux-builder .
docker run --rm -v "%cd%:/app" mystor-connector-linux-builder
```
The compiled Linux binary will be located at:
```
build/bin/MyStorConnector-linux-amd64
```

### Method 2: On Native Linux or WSL2 (Ubuntu / Debian)
1. Install Linux WebKit and GTK headers:
   ```bash
   sudo apt update
   sudo apt install -y build-essential pkg-config libgtk-3-dev libwebkit2gtk-4.1-dev
   ```
2. Build with Wails:
   ```bash
   wails build -clean -platform linux/amd64 -o MyStorConnector-linux-amd64
   ```

---

## 🚀 Live Development Mode

Run live development with hot reload:
```bash
wails dev
```
