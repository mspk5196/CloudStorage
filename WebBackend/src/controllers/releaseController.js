import fs from 'fs';
import path from 'path';
import ReleaseModel from '../models/ReleaseModel.js';

/**
 * Portable path resolver for stored binary files across Windows and Docker Linux
 */
export function resolveReleaseFilePath(storedPath) {
  if (!storedPath) return null;
  if (fs.existsSync(storedPath)) return storedPath;

  const filename = path.basename(storedPath.replace(/\\/g, '/'));
  const candidateDirs = [
    path.resolve('uploads/releases'),
    path.resolve('/usr/src/app/uploads/releases'),
    path.resolve('uploads/cloudstorage'),
    path.resolve('/usr/src/app/uploads/cloudstorage'),
    path.resolve('uploads'),
    path.resolve('/usr/src/app/uploads'),
    path.resolve('G:/MY PROJECTS/CloudStorage/WebBackend/uploads/releases')
  ];

  for (const dir of candidateDirs) {
    const candidate = path.join(dir, filename);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
}

export const getLatestRelease = async (req, res) => {
  try {
    const osType = req.query.os || null;
    const packageType = req.query.pkg || null;
    const release = await ReleaseModel.getLatest(osType, packageType);
    if (!release) {
      return res.status(404).json({ success: false, message: 'No connector releases found' });
    }
    return res.json({ success: true, data: release });
  } catch (err) {
    console.error('[ReleaseController] getLatest error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch latest release' });
  }
};

export const getAllReleases = async (req, res) => {
  try {
    const osType = req.query.os || null;
    const releases = await ReleaseModel.getAll(osType);
    return res.json({ success: true, data: releases });
  } catch (err) {
    console.error('[ReleaseController] getAll error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch releases' });
  }
};

export const downloadLatestRelease = async (req, res) => {
  try {
    let osType = req.query.os;
    const packageType = req.query.pkg;

    // Auto-detect OS from User-Agent if not explicitly requested
    if (!osType) {
      const ua = req.headers['user-agent'] || '';
      if (/linux/i.test(ua)) {
        osType = 'linux';
      } else {
        osType = 'windows';
      }
    }

    const release = await ReleaseModel.getLatest(osType, packageType);
    if (!release) {
      return res.status(404).json({ success: false, message: 'No connector releases found' });
    }

    const resolvedPath = resolveReleaseFilePath(release.file_path);
    const hasDiskFile = resolvedPath && fs.existsSync(resolvedPath);
    let binaryBuffer = null;
    if (!hasDiskFile) {
      binaryBuffer = await ReleaseModel.getBinaryById(release.id);
    }

    if (!hasDiskFile && !binaryBuffer) {
      console.warn(`[ReleaseController] Binary not found on disk or DB for release v${release.version}: ${release.file_path}`);
      return res.status(404).json({ success: false, message: 'Connector binary not available for download' });
    }

    // Determine download filename and appropriate extension
    let extension = resolvedPath ? path.extname(resolvedPath) : path.extname(release.file_path || '');
    if (!extension) {
      if (release.os_type === 'linux') {
        extension = release.package_type === 'deb' ? '.deb'
          : release.package_type === 'rpm' ? '.rpm'
          : release.package_type === 'tar.gz' ? '.tar.gz'
          : '.AppImage';
      } else {
        extension = '.exe';
      }
    }

    const downloadFileName = `MSPK-MyStorConnector-v${release.version}-${release.os_type}-${release.architecture || 'amd64'}${extension}`;
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadFileName}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, X-Checksum-SHA256');
    if (release.checksum_sha256) {
      res.setHeader('X-Checksum-SHA256', release.checksum_sha256);
    }

    if (hasDiskFile) {
      return res.download(resolvedPath, downloadFileName);
    }
    return res.send(binaryBuffer);
  } catch (err) {
    console.error('[ReleaseController] download error:', err);
    return res.status(500).json({ success: false, message: 'Failed to serve connector download' });
  }
};

export const checkUpdate = async (req, res) => {
  try {
    const currentVersion = (req.query.version || req.query.currentVersion || '').trim();
    const osType = (req.query.os || 'windows').toLowerCase().trim();
    const packageType = (req.query.pkg || '').toLowerCase().trim();

    const latest = await ReleaseModel.getLatest(osType, packageType);
    if (!latest) {
      return res.json({ updateAvailable: false });
    }

    const updateAvailable = currentVersion ? (currentVersion !== latest.version) : false;

    // Check if mandatory (if currentVersion is less than min_supported_version)
    let mandatory = false;
    if (latest.min_supported_version && currentVersion) {
      mandatory = currentVersion < latest.min_supported_version;
    }

    return res.json({
      updateAvailable,
      currentVersion,
      latestVersion: latest.version,
      releaseNotes: latest.release_notes,
      downloadUrl: latest.download_url || `/api/connector/download/latest?os=${latest.os_type}&pkg=${latest.package_type}`,
      osType: latest.os_type,
      packageType: latest.package_type,
      architecture: latest.architecture,
      checksumSha256: latest.checksum_sha256,
      mandatory,
      createdAt: latest.created_at,
    });
  } catch (err) {
    console.error('[ReleaseController] checkUpdate error:', err);
    return res.status(500).json({ updateAvailable: false, error: err.message });
  }
};

export const uploadRelease = async (req, res) => {
  try {
    const {
      version,
      releaseNotes,
      osType = 'windows',
      packageType = 'exe',
      architecture = 'amd64',
      minSupportedVersion,
      channel = 'stable',
      installInstructions,
    } = req.body;

    if (!version || !req.file) {
      return res.status(400).json({
        success: false,
        message: 'Version string and release binary file are required',
      });
    }

    const release = await ReleaseModel.createRelease({
      version: version.trim(),
      releaseNotes: releaseNotes || '',
      filePath: req.file.path,
      fileSize: req.file.size,
      osType,
      packageType,
      architecture,
      minSupportedVersion,
      channel,
      installInstructions,
    });

    return res.json({
      success: true,
      message: `Release v${release.version} (${release.os_type}/${release.package_type}) uploaded successfully`,
      data: release,
    });
  } catch (err) {
    console.error('[ReleaseController] upload error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to upload release' });
  }
};

export const getInstallScript = async (req, res) => {
  try {
    const protocol = req.protocol;
    const host = req.get('host');
    const baseUrl = `${protocol}://${host}`;

    const script = `#!/usr/bin/env bash
# ==============================================================================
# MyStor Desktop Connector - Universal Linux Installer
# Supported: Ubuntu, Debian, Fedora, Arch, CentOS, RHEL, openSUSE, Mint, Manjaro
# ==============================================================================
set -e

echo ""
echo "🚀 Installing MyStor Desktop Connector..."
echo "--------------------------------------------------"

ARCH="$(uname -m)"
if [ "$ARCH" = "x86_64" ]; then
  ARCH_TAG="amd64"
elif [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
  ARCH_TAG="arm64"
else
  echo "⚠️ Unsupported architecture: $ARCH. MyStor currently supports x86_64 and arm64."
  exit 1
fi

INSTALL_DIR="$HOME/.local/bin"
DESKTOP_DIR="$HOME/.local/share/applications"
ICON_DIR="$HOME/.local/share/icons/hicolor/512x512/apps"
mkdir -p "$INSTALL_DIR" "$DESKTOP_DIR" "$ICON_DIR"

APP_PATH="$INSTALL_DIR/MyStorConnector.AppImage"
DOWNLOAD_URL="${baseUrl}/api/connector/download/latest?os=linux&pkg=appimage"

echo "📥 Downloading latest MyStor Connector AppImage ($ARCH_TAG)..."
curl -fsSL "$DOWNLOAD_URL" -o "$APP_PATH"
chmod +x "$APP_PATH"

# Create standard Linux Desktop Entry
cat <<EOF > "$DESKTOP_DIR/mystor-connector.desktop"
[Desktop Entry]
Name=MyStor Connector
Comment=Decentralized Private Cloud Storage Connector
Exec=$APP_PATH
Icon=mystor-connector
Terminal=false
Type=Application
Categories=Network;FileTransfer;Utility;
StartupWMClass=MyStorConnector
EOF

chmod +x "$DESKTOP_DIR/mystor-connector.desktop"

# Ensure ~/.local/bin is in PATH for user
if [[ ":$PATH:" != *":$HOME/.local/bin:"* ]]; then
  echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.bashrc"
fi

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$DESKTOP_DIR" >/dev/null 2>&1 || true
fi

# Launch detached from the terminal so closing the terminal keeps the connector running in background/tray
if command -v setsid >/dev/null 2>&1; then
  setsid -f "$APP_PATH" >/dev/null 2>&1 </dev/null
else
  nohup "$APP_PATH" >/dev/null 2>&1 </dev/null &
  disown || true
fi

echo ""
echo "✅ Installation complete! MyStor Connector is now running in the background."
echo "   Binary installed to: $APP_PATH"
echo "   Desktop shortcut: $DESKTOP_DIR/mystor-connector.desktop"
echo "   Close the window anytime to minimize to system tray; use Tray -> Quit to exit."
echo ""
`;

    res.setHeader('Content-Type', 'text/x-shellscript');
    return res.send(script);
  } catch (err) {
    console.error('[ReleaseController] install script error:', err);
    return res.status(500).send('# Error generating installer script');
  }
};
