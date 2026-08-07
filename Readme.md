# MSPK Cloud Storage - Project Documentation

**Developed by MSPK Apps™ ([mspkapps.in](https://mspkapps.in))**

---

## Overview

**MSPK Cloud Storage** is a secure, self-hosted hybrid cloud storage platform where users store files on their own computers, servers, NAS devices, or external physical drives while MSPK Apps™ provides authentication, workspace management, real-time connectivity, access control permissions, web portal access, and mobile applications.

Unlike traditional proprietary cloud providers, MSPK Cloud Storage does not host user files on external data centers. Files remain encrypted at rest on user-owned storage devices.

---

# Vision

Provide a seamless cloud storage experience without requiring MSPK to host centralized file storage infrastructure or imposing monthly storage fees on users for disk space.

### Traditional Cloud Storage

```text
User Files ──► Central Provider Data Center ──► Recurring Monthly Disk Costs
```

### MSPK Cloud Storage

```text
User Files ──► User's Own Storage Hardware (Encrypted at Rest) ──► MSPK Connectivity & Access Layer
```

Users provide physical storage space.

MSPK Apps™ provides:
* **Authentication**: Centralized single sign-on via MSPK Auth Service (`authservices.mspkapps.in`).
* **Workspace Management**: Multi-workspace organization with owner and member access.
* **Device Registration**: Windows & Linux storage node connector management.
* **Encryption at Rest**: Automatic AES-256-CTR file encryption & filename obfuscation on physical drives.
* **Access Control**: Dynamic roles, folder/file level ACL permissions (READ, WRITE, FULL), and storage quotas.
* **Sharing & Collaboration**: Public share links with expiry, internal sharing, and file operations (Copy, Cut/Move, Rename, Delete).
* **Web & Mobile Portals**: Modern React Web App and React Native Mobile App interfaces.
* **Release Management**: Public landing page (`/releases`) and Desktop Connector auto-update mechanism.

---

# Core Concepts

## 1. User
User accounts are managed through MSPK Auth Service (`authservices.mspkapps.in`). MSPK Cloud Storage does not store raw passwords. Each user is identified by a unique `auth_user_id`.

## 2. Workspace
A workspace is the primary container for storage, files, folders, members, and connected storage devices.

Examples:
* Personal Storage
* Family Vault
* Office / Team Workspace
* School / Department Storage

Each workspace features:
* **One Owner**: Holds full administrative control, workspace deletion authority, and role assignment capabilities.
* **Multiple Members**: Invited users assigned dynamic roles and specific storage quotas.
* **Multiple Storage Devices**: Physical connector nodes linked to host workspace storage.

## 3. Storage Device & Connector
A storage device is a computer or server running the **MSPK Storage Connector** (built with Go and Wails v2).
* **Local In-Place Encryption**: Automatically encrypts files placed in local storage with AES-256-CTR and obfuscates filenames on disk as `enc_<hash>.dat`.
* **Heartbeat & Status Monitoring**: Sends heartbeats to WebBackend every 30 seconds.
* **Task Processor**: Receives background tasks (`UPLOAD_FILE`, `DOWNLOAD_FILE`, `DELETE_FILE`, `WIPE_STORAGE`).

> **Note**: A user hosting a storage device can also be a member of other storage workspaces across the network.

## 4. Roles & ACL Permissions
Permissions control actions within workspaces:
* **READ**: Browse, view, and download files.
* **WRITE**: Upload, create folders, rename, move, and copy items.
* **FULL**: Full control, including deleting files/folders and managing granular access rights (ACLs).

---

# Key Features & Security Architecture

### 1. Physical Storage Encryption at Rest & Filename Obfuscation
* **AES-256-CTR Encryption**: Every file saved on a physical storage drive starts with a 4-byte `MSPK` magic header (`0x4D 0x53 0x50 0x4B`), followed by a 16-byte random Initialization Vector (IV) and AES-256-CTR ciphertext.
* **Filename & Extension Obfuscation**: Physical files on disk are saved with hashed names (`enc_<sha256(relPath)[:32]>.dat`). File Explorer displays generic `.dat` files with no plain-text names, extensions, or readable contents.
* **On-the-Fly Streaming Decryption**: When an authorized user views or downloads a file from the Web Portal or Mobile App, the Backend and Connector stream decrypted plain-text data on the fly with original filenames and extensions.

### 2. Copy, Cut, and Move Operations (Web & Mobile)
* **File & Folder Operations**: Seamless Move to Folder and Copy to Folder options available across Web Portal (`CloudStorageWeb`) and Mobile App (`CloudStorageApp`).
* **Cyclic Nesting Validation**: Hierarchical validation (`isDescendant`) prevents moving or copying a folder into itself or its own subfolders.
* **Collision Resolution**: Automatically appends `(Copy)` suffixes (e.g. `Report (Copy).pdf`) when copying items into destinations where matching filenames exist.

### 3. Secure 2-Step Workspace Deletion
* Restricted strictly to the workspace owner.
* Requires sending and verifying a 6-digit email security code.
* Cascades soft-deletion across PostgreSQL DB and queues physical disk wipe tasks for connected storage devices.

### 4. Release Management & Auto-Update Engine
* **Public Landing Page**: Public home and release landing page (`/` and `/releases`) featuring **MSPK Apps™** branding (`Developed by MSPK Apps™ (mspkapps.in)`), version tags, release notes, and `.exe` downloads.
* **Desktop Connector Updates**: In-app "Check for Updates" feature in the Connector UI that queries `/api/connector/check-update` and notifies users when new versions are published.

---

# Architecture & Technology Stack

## High-Level Architecture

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
   HTTP Task Queue / Device Polling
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
| **Web Frontend** | React, Vite, Vanilla CSS Design System (HSL tailored dark mode, glassmorphism) |
| **Backend API** | Node.js, Express.js, PostgreSQL (`pg` pool driver), Multer, WebBackend API |
| **Database** | PostgreSQL |
| **Desktop Connector** | Go, Wails v2 Framework, React Frontend, AES-256-CTR Crypto |
| **Mobile App** | React Native (Expo) for Android & iOS |

---

# Database Schema Overview

* **`workspaces`**: Workspace metadata, owner ID (`owner_auth_user_id`), status.
* **`workspace_members`**: Member assignments, user roles, storage limit quotas (`storage_limit_bytes`).
* **`roles`**: Master roles (Owner, Admin, Editor, Viewer).
* **`permissions`**: Fine-grained system permissions.
* **`role_permissions`**: Role-to-permission mappings.
* **`devices`**: Registered Desktop Connector storage devices.
* **`device_storage`**: Configured local storage root paths (`storage_path`).
* **`folders`**: Folder hierarchy metadata, parent folder links, ACLs.
* **`files`**: File metadata, relative paths, size, hash, and status. Physical content remains encrypted on user storage drives.
* **`folder_acl` & `file_acl`**: Item-specific user access levels (`READ`, `WRITE`, `FULL`) and storage limits.
* **`tasks`**: Asynchronous device task queue (`UPLOAD_FILE`, `DOWNLOAD_FILE`, `DELETE_FILE`, `WIPE_STORAGE`).
* **`connector_releases`**: Connector executable release versions, download paths, and release notes.
* **`audit_logs`**: System activity and security audit trail.

---

# Repository Project Structure

```text
CloudStorage/
├── WebBackend/               # Node.js & Express API server connected to PostgreSQL
│   ├── src/
│   │   ├── controllers/      # Auth, Workspace, File, Folder, Device, ACL, Release controllers
│   │   ├── models/           # Database models & queries
│   │   ├── routes/           # Express routers
│   │   └── app.js            # Server entry point
├── CloudStorageWeb/          # Public React Web Portal & Admin Interface
│   ├── src/
│   │   ├── api/              # API clients for backend endpoints
│   │   ├── components/       # FolderPickerModal, TransferWidget, UI components
│   │   ├── pages/            # ReleasePage, DashboardPage, FileBrowserPage, WorkspacePage
│   │   └── App.jsx           # React router configuration
├── CloudStorageConnector/    # Go + Wails v2 Desktop Connector Application
│   ├── service/              # Storage indexer, AES-256-CTR crypto, API client
│   ├── frontend/             # Connector React UI
│   ├── app.go                # Wails application bindings
│   └── main.go               # Go entry point
├── CloudStorageApp/          # React Native Mobile Application (Android & iOS)
│   ├── src/
│   │   ├── components/       # Mobile FolderPickerModal & UI controls
│   │   ├── pages/            # FileBrowserPage, WorkspacePage, DevicesPage
│   │   └── services/         # API integration services
└── SQL/
    └── main/
        └── public.sql        # Master PostgreSQL Database Schema
```

---

# Verification & MVP Criteria

A fully functional MSPK Cloud Storage deployment supports:

1. User registration & single sign-on via MSPK Auth Service.
2. Creating workspaces and inviting members with custom roles.
3. Installing and registering the MSPK Storage Connector on Windows/Linux nodes.
4. Setting a local storage directory (`D:\MSPK Cloud`) with automatic AES-256-CTR encryption and obfuscated `.dat` filenames.
5. Browsing files and folders through the Web Portal and Mobile App.
6. Copying, moving, renaming, downloading, and uploading files seamlessly across folders.
7. Checking for updates and downloading compiled `.exe` releases from the public landing page (`/releases`).

---

**Developed by MSPK Apps™ ([mspkapps.in](https://mspkapps.in))**  
*All Rights Reserved.*
