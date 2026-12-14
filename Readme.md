# MyStor - Project Documentation

**Developed by MSPK Apps™ ([mspkapps.in](https://mspkapps.in))**

---

## Overview

**MyStor** is a secure, self-hosted hybrid cloud storage platform where users store files on their own computers, servers, NAS devices, or external physical drives, while MSPK Apps™ provides authentication, workspace management, real-time connectivity, granular access control, web portal access, and mobile applications.

Unlike traditional proprietary cloud providers, MyStor does not host user files on external data centers. Files remain encrypted at rest on user-owned storage devices.

---

# Vision & Core Model

Provide a seamless cloud storage experience without requiring MSPK to host centralized file storage infrastructure or imposing recurring monthly storage fees on users for disk space.

### Traditional Cloud Storage
```text
User Files ──► Central Provider Data Center ──► Recurring Monthly Disk Costs
```

### MSPK Cloud Storage
```text
User Files ──► User's Own Storage Hardware (Encrypted at Rest) ──► MSPK Connectivity & Access Layer
```

Users provide physical storage space. MSPK Apps™ provides:
* **Authentication**: Centralized single sign-on via MSPK Auth Service (`authservices.mspkapps.in`) and Google OAuth.
* **Workspace Management**: Multi-workspace organization with owner and member access.
* **Device Registration & Live Health**: Windows & Linux storage node connector management with unique Connector IDs, 30-second heartbeats, and dynamic offline status tracking.
* **Encryption at Rest**: Automatic AES-256-CTR file encryption and filename obfuscation on physical drives (`enc_<hash>.dat`).
* **Access Control & Quotas**: Dynamic roles, folder/file level ACL permissions (`READ`, `WRITE`, `FULL`), and per-member storage quotas.
* **File Operations**: Upload, download, streaming preview, rename, copy, cut/move, soft-delete to trash, restore, and permanent purge.
* **Real-time Transfer Management**: Floating transfer widget providing live upload/download progress, deduplication, auto-hide on completion, and manual dismiss controls.
* **Sharing & Collaboration**: Public share links with expiration dates, salted scrypt password protection, download caps, and internal member sharing.
* **Web & Mobile Portals**: Modern React Web App and React Native Mobile App with feature parity.
* **Release Management**: Public landing page (`/releases`) and Desktop Connector in-app update checks.

---

# Core Concepts

## 1. User
User accounts are managed through MSPK Auth Service (`authservices.mspkapps.in`). MSPK Cloud Storage does not store raw passwords. Each user is identified by a unique `auth_user_id`.

## 2. Workspace
A workspace is the primary container for storage, files, folders, members, and connected storage devices.
* **One Owner**: Holds administrative control, workspace deletion authority, and role assignment capabilities.
* **Multiple Members**: Invited users assigned dynamic roles and specific storage quotas.
* **Multiple Storage Devices**: Physical connector nodes linked to host workspace storage.

## 3. Storage Device & Connector
A storage device is a computer or server running the **MSPK Storage Connector** (built with Go and Wails v2):
* **Unique Connector ID**: Every connector instance generates and registers a persistent unique device identifier displayed in the Connector UI and Web/Mobile device dashboards.
* **Local In-Place Encryption**: Automatically encrypts files placed in local storage with AES-256-CTR and obfuscates filenames on disk as `enc_<hash>.dat`.
* **Heartbeat & Status Monitoring**: Sends heartbeats to WebBackend every 30 seconds. Devices that miss heartbeats for more than 90 seconds are dynamically transitioned to `OFFLINE`.
* **Background Task Worker**: Polls and processes background storage tasks (`UPLOAD_FILE`, `DOWNLOAD_FILE`, `DELETE_FILE`, `DELETE_FOLDER`, `WIPE_DEVICE`).

## 4. Roles & ACL Permissions
Permissions control actions within workspaces:
* **READ**: Browse, view, search, and download files.
* **WRITE**: Upload, create folders, rename, move, copy, and move items to trash.
* **FULL**: Full control, including permanently purging files/folders, managing granular access rights (ACLs), and assigning permissions.

---

# Key Features & Architecture

### 1. Physical Storage Encryption at Rest & Filename Obfuscation
* **AES-256-CTR Encryption**: Every file saved on a physical storage drive starts with a 4-byte `MSPK` magic header (`0x4D 0x53 0x50 0x4B`), followed by a 16-byte random Initialization Vector (IV) and AES-256-CTR ciphertext.
* **Filename & Extension Obfuscation**: Physical files on disk are saved with hashed names (`enc_<sha256(relPath)[:32]>.dat`). File Explorer displays generic `.dat` files with no plain-text names, extensions, or readable contents.
* **On-the-Fly Streaming Decryption**: When an authorized user views or downloads a file from the Web Portal or Mobile App, the Backend and Connector stream decrypted plain-text data on the fly with original filenames and extensions.

### 2. Device Health, Heartbeat & Stale Task Sweep
* **Active Heartbeat Loop**: Desktop Connector pings `/api/devices/heartbeat` every 30 seconds, refreshing `last_seen` timestamps.
* **Dynamic Offline Detection**: Queries dynamically compute `OFFLINE` status if `last_seen` is older than 90 seconds, preventing offline nodes from being shown as online.
* **Automated Maintenance Sweeper**: WebBackend periodically sweeps devices and automatically marks stale/timed-out tasks as `FAILED`, keeping queues clean.
* **Offline Protection**: File download and upload operations verify device availability upfront, preventing orphaned hanging tasks when nodes are disconnected.

### 3. Real-Time Transfer Widget
* **Live Progress**: Displays percentage, transferred bytes, and total file size during browser uploads and storage downloads.
* **Session Deduplication**: Intelligently deduplicates browser uploads with background device sync tasks.
* **Auto-Dismiss & Manual Controls**: Automatically hides 4 seconds after all transfers complete, with a manual close (`✕`) button and collapse/expand toggle.

### 4. Trash Lifecycle & Safe Deletion
* **Soft-Delete to Trash**: Trashing files or folders moves them to the workspace Trash without immediately removing physical blocks, allowing quick restoration.
* **Restoration**: Restores items back to their original hierarchy, automatically placing them in the root directory if their parent folder was deleted.
* **Permanent Purge & Task Execution**: Purging trash items deletes metadata from PostgreSQL and queues asynchronous `DELETE_FILE` or `DELETE_FOLDER` tasks to the storage connector to physically wipe data from disk.

### 5. Copy, Cut, and Move Operations (Web & Mobile)
* **File & Folder Operations**: Move to Folder and Copy to Folder available across Web Portal (`CloudStorageWeb`) and Mobile App (`CloudStorageApp`).
* **Cyclic Nesting Validation**: Hierarchical validation prevents moving or copying a folder into itself or its own subfolders.
* **Collision Resolution**: Automatically appends `(Copy)` suffixes (e.g. `Report (Copy).pdf`) when copying items into destinations where matching filenames exist.

### 6. Public & Internal Sharing
* **Password-Protected Links**: Generate public download links protected by salted `scrypt` password hashing.
* **Expiration & Download Limits**: Configure expiration timestamps and atomic download counter caps.
* **Granular Item ACLs**: Grant custom access levels (`READ`, `WRITE`, `FULL`) on specific files or folders to individual team members.

### 7. File Search & Rate Limiting
* **Debounced Search**: Fast, case-insensitive substring search across workspaces with a 300ms debounce.
* **Multi-Tier Rate Limiting**: Tiered limits across general APIs, authentication routes, public shared links, and file uploads.

### 8. Secure 2-Step Workspace Deletion
* Restricted strictly to the workspace owner.
* Requires sending and verifying a 6-digit email security code.
* Cascades soft-deletion across PostgreSQL DB and queues physical disk wipe tasks for connected storage devices.

### 9. Release Management & Auto-Update Engine
* **Public Landing Page**: Public home and release landing page (`/` and `/releases`) featuring version tags, release notes, and `.exe` downloads.
* **Desktop Connector Updates**: In-app "Check for Updates" feature in the Connector UI that queries `/api/connector/check-update` and notifies users when new versions are published.

---

# Architecture & Technology Stack

## High-Level Flow

```text
React Web Portal / React Native Mobile App
                   │
                   ▼
       Node.js Express Backend API
                   │
                   ▼
         PostgreSQL Database
                   │
                   ▼
   HTTP Task Queue / Device Polling (Rate-Limit Exempt)
                   │
                   ▼
    Go Wails Desktop Storage Connector
                   │
                   ▼
Physical Storage Drive (AES-256-CTR Encrypted at Rest)
```

---

## Technology Stack

| Component | Technologies Used |
| :--- | :--- |
| **Authentication** | MSPK Auth Service (`authservices.mspkapps.in`), JWT Tokens, Google OAuth |
| **Web Frontend** | React, Vite, Vanilla CSS & Tailwind Design System (Dark mode, glassmorphism, responsive) |
| **Backend API** | Node.js, Express.js 5, PostgreSQL (`pg` pool driver), Multer, express-rate-limit |
| **Database** | PostgreSQL v14+ |
| **Desktop Connector** | Go 1.21+, Wails v2 Framework, React Frontend, AES-256-CTR Crypto |
| **Mobile App** | React Native (Expo) for Android & iOS |

---

# Database Schema Overview

* **`workspaces`**: Workspace metadata, owner ID (`owner_auth_user_id`), status, 2FA deletion code.
* **`workspace_members`**: Member assignments, user roles, status, storage limit quotas (`storage_limit_bytes`).
* **`roles`**: Master roles (Owner, Admin, Editor, Viewer).
* **`permissions`**: Fine-grained system permissions.
* **`role_permissions`**: Role-to-permission mappings.
* **`devices`**: Registered Desktop Connector storage devices with UUIDs, status, and `last_seen` timestamps.
* **`device_storage`**: Configured local storage root paths (`storage_path`), total/used/free space.
* **`folders`**: Folder hierarchy metadata, parent folder links, status (`ACTIVE` / `DELETED`), trash timestamps.
* **`files`**: File metadata, relative paths, size, hash, status (`ACTIVE` / `DELETED`), trash metadata.
* **`folder_acl` & `file_acl`**: Item-specific user access levels (`READ`, `WRITE`, `FULL`) and password/expiration options.
* **`device_tasks`**: Asynchronous device task queue (`UPLOAD_FILE`, `DOWNLOAD_FILE`, `DELETE_FILE`, `DELETE_FOLDER`, `WIPE_DEVICE`).
* **`connector_releases`**: Connector executable release versions, download paths, and release notes.
* **`audit_logs`**: System activity and security audit trail.

---

# Setup & Development Guide

### Prerequisites
* **Node.js**: v18 or later
* **Go**: v1.21 or later
* **Wails CLI**: `go install github.com/wailsapp/wails/v2/cmd/wails@latest`
* **PostgreSQL**: v14 or later

### 1. Web Backend Setup
```bash
cd WebBackend
npm install

# Configure .env file with your database and authentication credentials:
# PORT=3001
# DB_USER=postgres
# DB_PASS=<password>
# DB_NAME=cloudstorage
# DB_HOST=localhost
# DB_PORT=5432
# CORS_ORIGINS=http://localhost:5173,http://localhost:5174

npm run dev
```
> **Note**: Database schema migrations are executed automatically on backend startup via `autoMigrate()`.

### 2. Web Portal Setup
```bash
cd CloudStorageWeb
npm install
npm run dev
```

### 3. Desktop Connector Setup
```bash
cd CloudStorageConnector
wails dev
```

### 4. Mobile Application Setup
```bash
cd CloudStorageApp
npm install
npx react-native run-android  # or npx react-native run-ios
```

---

# Verification & Feature Checklist

A fully functional MSPK Cloud Storage deployment supports:

1. **User Authentication**: Login via MSPK Auth Service or Google OAuth (with account selection prompt).
2. **Workspace Administration**: Creating workspaces, managing member roles, and configuring storage limits.
3. **Storage Device Health**: Real-time heartbeat tracking, dynamic offline detection, and unique connector ID sync.
4. **Local Encryption**: Storing files locally inside encrypted `.dat` containers with AES-256-CTR encryption.
5. **File & Folder Browsing**: Full folder tree hierarchy and file navigation with accurate file sizes on both Web and Mobile.
6. **File Operations**: Seamless upload, streaming preview, download, rename, copy, move, and bulk deletion.
7. **Transfer Management**: Live progress widget with automatic completion dismissal and manual close controls.
8. **Trash & Recovery**: Soft-deleting items to trash, restoring to original or root directories, and permanent wipe.
9. **Public Sharing**: Generating link shares with password protection, expiration timers, and download caps.
10. **Desktop Updates**: Checking for and downloading compiled `.exe` updates from `/releases`.

---

**Developed by MSPK Apps™ ([mspkapps.in](https://mspkapps.in))**  
*All Rights Reserved.*


cd "G:\MY PROJECTS\CloudStorage\CloudStorageConnector"

$signtool = "C:\Program Files (x86)\Windows Kits\10\bin\10.0.19041.0\x64\signtool.exe"

& $signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 /f "path\to\your-cert.pfx" /p "Gang@2434" "build\bin\MyStorConnector.exe"
& $signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 /f "path\to\your-cert.pfx" /p "Gang@2434" "build\bin\MyStorConnector-amd64-installer.exe"