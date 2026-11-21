import AppReleaseModel from '../models/AppReleaseModel.js';
import fs from 'fs';
import path from 'path';

export const getLatestAppRelease = async (req, res) => {
  try {
    const platform = req.query.platform || 'android';
    const release = await AppReleaseModel.getLatest(platform);
    if (!release) {
      return res.status(404).json({ success: false, message: 'No releases found for ' + platform });
    }
    return res.json({
      success: true,
      data: {
        id: release.id,
        platform: release.platform,
        version: release.version,
        versionCode: release.version_code,
        updateType: release.update_type, // 'FLEXIBLE' | 'MANDATORY'
        minVersion: release.min_version,
        releaseNotes: release.release_notes,
        downloadUrl: release.download_url,
        createdAt: release.created_at,
      },
    });
  } catch (err) {
    console.error('[AppReleaseController] getLatest error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch latest app release' });
  }
};

export const getAllAppReleases = async (req, res) => {
  try {
    const platform = req.query.platform || 'android';
    const list = await AppReleaseModel.getAll(platform);
    return res.json({ success: true, data: list });
  } catch (err) {
    console.error('[AppReleaseController] getAll error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch app releases' });
  }
};

export const publishAppRelease = async (req, res) => {
  try {
    const {
      platform = 'android',
      version,
      versionCode = 1,
      updateType = 'FLEXIBLE',
      minVersion = '1.0.0',
      releaseNotes = '',
      downloadUrl = '',
    } = req.body;

    if (!version || !version.trim()) {
      return res.status(400).json({ success: false, message: 'Version is required' });
    }

    let filePath = null;
    let fileSize = 0;
    let finalDownloadUrl = downloadUrl;

    if (req.file) {
      filePath = req.file.path;
      fileSize = req.file.size;
      finalDownloadUrl = `/api/app-version/download/${path.basename(req.file.filename)}`;
    }

    const created = await AppReleaseModel.publishRelease({
      platform,
      version,
      versionCode,
      updateType,
      minVersion,
      releaseNotes,
      downloadUrl: finalDownloadUrl,
      filePath,
      fileSize,
    });

    return res.status(201).json({
      success: true,
      message: `Successfully published ${platform} v${version} (${updateType} update)`,
      data: created,
    });
  } catch (err) {
    console.error('[AppReleaseController] publish error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to publish release' });
  }
};

export const downloadAppRelease = async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.resolve('uploads/releases', filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Release file not found' });
    }
    return res.download(filePath, filename);
  } catch (err) {
    console.error('[AppReleaseController] download error:', err);
    return res.status(500).json({ success: false, message: 'Download failed' });
  }
};

