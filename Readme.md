# MSPK Cloud Storage - Project Documentation (V1)

## Overview

MSPK Cloud Storage is a self-hosted cloud storage platform where users store files on their own computers, servers, NAS devices, or external drives while MSPK provides authentication, workspace management, connectivity, permissions, and web access.

Unlike traditional cloud providers, MSPK does not store user files. Files remain on user-owned storage devices.

---

# Vision

Provide a cloud-like experience without requiring MSPK to provide storage infrastructure.

### Traditional Cloud

```text
User Files
    ↓
Provider Storage
    ↓
Monthly Storage Costs
```

### MSPK Cloud

```text
User Files
    ↓
User Storage Device
    ↓
MSPK Connectivity Layer
```

Users provide storage.

MSPK provides:

* Authentication
* Workspace Management
* User Invitations
* Permissions
* Device Registration
* Connectivity
* File Access
* Sharing

---

# Core Concepts

## User

User accounts are managed through MSPK Auth Service.

MSPK Cloud does not store passwords.

Authentication is performed using:

```text
authservices.mspkapps.in
```

Each user is identified by:

```text
auth_user_id
```

---

## Workspace

A workspace is the primary storage container.

Examples:

```text
Family Storage
Office Storage
School Storage
Personal Storage
```

Each workspace has:

* One owner
* Multiple members
* Multiple roles
* Multiple devices

---

## Device

A device is a storage node running MSPK Connector.

Examples:

```text
PRANESH-PC
HOME-SERVER
SCHOOL-NAS
```

Each device:

* Registers with MSPK Cloud
* Selects a storage location
* Maintains connection
* Reports status
* Stores files
Eg: Person A's PC/server(host storage and admin, invite members), Person B is a memeber and can access workspace according to assigned roles and permissions. person A can set permission for each file and folder and each user and role and can set how storage to allocated for each user/role/file/folder.
NOTE:- **Person B can host his own storage PC/server seperately and can be member of multiple storage workspaces and local windows/linux connector is only used for connecting and configuring storage drives for admin(person A)**
---

## Role

Roles are dynamic and user-created.

Examples:

```text
Teacher
Principal
Parent
Guest
Storage Manager
```

Roles are assigned permissions.

---

## Permission

Permissions control actions.

Examples:

```text
MANAGE_WORKSPACE
MANAGE_MEMBERS
MANAGE_ROLES
MANAGE_DEVICES
VIEW_FILES
UPLOAD_FILES
DOWNLOAD_FILES
DELETE_FILES
CREATE_FOLDER
DELETE_FOLDER
SHARE_FILES
```

---

# User Flow

## Registration

1. User visits MSPK Cloud Portal.
2. Registers through MSPK Auth Service.
3. Logs in.

---

## Workspace Creation

User creates:

```text
My Storage
```

User automatically becomes owner.

---

## Connector Installation

User downloads:

```text
MSPK Connector (Windows)
```

Future:

```text
MSPK Connector (Linux)
```

---

## Connector Setup

### Step 1

Login

```text
Email
Password
```

### Step 2

Select storage location

```text
D:\MSPK Cloud
```

### Step 3

Register device

```text
PRANESH-PC
```

### Step 4

Connector runs in background.

---

## Member Invitation

Owner invites users by email.

Example:

```text
john@gmail.com
alex@gmail.com
```

Invited users can access workspace according to assigned roles.

---

# Architecture

## High Level Architecture

```text
React Web Portal
        │
        ▼
Node.js API
        │
        ▼
MySQL
        │
        ▼
WebSocket
        │
        ▼
Go Connector
        │
        ▼
User Storage
```

---

# Technology Stack

## Authentication

Existing MSPK Auth Service

```text
authservices.mspkapps.in
```

Authentication Method:

```text
JWT
```

---

## Web Portal

Framework:

```text
React
```

Build Tool:

```text
Vite
```

Styling:

```text
Tailwind CSS
```

Language:

```text
JavaScript / TypeScript
```

---

## Backend API

Runtime:

```text
Node.js
```

Framework:

```text
Express.js
```

Database Driver:

```text
mysql2
```

Authentication:

```text
JWT Validation
```

Realtime:

```text
Socket.IO
```

---

## Database

```text
MySQL
```

---

## Desktop Connector

Language:

```text
Go
```

Desktop Framework:

```text
Wails
```

Frontend:

```text
React
```

Responsibilities:

* Login
* Device Registration
* Storage Configuration
* Folder Monitoring
* File Operations
* Heartbeat Service
* Cloud Communication

---

## File Monitoring

Go Package:

```text
fsnotify
```

---

## WebSocket Communication

Go Package:

```text
gorilla/websocket
```

---

# Database Structure

## workspaces

Stores workspaces.

---

## roles

Stores custom workspace roles.

---

## permissions

Stores master permissions.

---

## role_permissions

Maps permissions to roles.

---

## workspace_members

Maps users to workspaces.

---

## workspace_invitations

Stores email invitations.

---

## devices

Stores registered connectors.

---

## device_storage

Stores storage path information.

---

## folders

Stores folder metadata.

---

## files

Stores file metadata.

Actual files remain on user devices.

---

## activity_logs

Stores audit and activity information.

---

# Development Phases

## Phase 1

Platform Foundation

Features:

* Registration
* Login
* Workspace Creation
* Device Registration
* Storage Location Setup

Goal:

```text
User can create workspace
and register a storage device.
```

---

## Phase 2

Device Connectivity

Features:

* Heartbeat
* Online Status
* Device Monitoring

Goal:

```text
Dashboard shows
device online/offline status.
```

---

## Phase 3

File Indexing

Features:

* Scan storage folder
* Store metadata
* Folder structure

Goal:

```text
View files through portal.
```

---

## Phase 4

File Operations

Features:

* Upload
* Download
* Rename
* Delete

Goal:

```text
Fully usable cloud storage.
```

---

## Phase 5

Workspace Collaboration

Features:

* Member Invitations
* Dynamic Roles
* Permission Management

Goal:

```text
Multiple users
sharing one workspace.
```

---

## Phase 6

Sharing

Features:

* Internal Sharing
* Public Links
* Expiry Dates
* Password Protection

---

## Phase 7

Mobile Applications

Framework:

```text
React Native
```

Platforms:

```text
Android
iOS
```

Features:

* Browse Files
* Upload Files
* Download Files

---

## Phase 8

Synchronization

Features:

* Auto Sync
* Conflict Resolution
* Background Sync

---

## Phase 9

Multi-Node Storage

Features:

* Multiple Devices
* Shared Storage Nodes

---

## Phase 10

Replication

Features:

* Automatic Copies
* Redundancy
* Failover

---

## Phase 11

Enterprise Features

Features:

* Storage Quotas
* Audit Logs
* Department Access
* Organization Policies

---

## Phase 12

MSPK Ecosystem Integration

Integrations:

* MSPK Auth
* School ERP
* Transport System
* CCTV Platform
* Future MSPK Products

---

# MVP Success Criteria

A user should be able to:

1. Register through MSPK Auth.
2. Create a workspace.
3. Download MSPK Connector.
4. Login through Connector.
5. Select storage folder.
6. Register device.
7. See device online in portal.
8. Upload and download files.

Once this workflow is stable, MSPK Cloud becomes a functional self-hosted cloud storage platform.
