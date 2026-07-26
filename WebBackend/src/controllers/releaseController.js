import fs from 'fs';
import ReleaseModel from '../models/ReleaseModel.js';

export const getLatestRelease = async (req, res) => {
  try {
    const release = await ReleaseModel.getLatest();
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
    const releases = await ReleaseModel.getAll();
    return res.json({ success: true, data: releases });
  } catch (err) {
    console.error('[ReleaseController] getAll error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch releases' });
  }
};

export const downloadLatestRelease = async (req, res) => {
  try {
    const release = await ReleaseModel.getLatest();
    if (!release || !fs.existsSync(release.file_path)) {
      return res.status(404).send('Connector binary not available for download');
    }
    const downloadFileName = `MSPK-CloudStorageConnector-v${release.version}.exe`;
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    return res.download(release.file_path, downloadFileName);
  } catch (err) {
    console.error('[ReleaseController] download error:', err);
    return res.status(500).send('Failed to serve connector download');
  }
};

export const checkUpdate = async (req, res) => {
  try {
    const currentVersion = (req.query.version || req.query.currentVersion || '').trim();
    const latest = await ReleaseModel.getLatest();
    if (!latest) {
      return res.json({ updateAvailable: false });
    }
    const updateAvailable = currentVersion ? (currentVersion !== latest.version) : false;
    return res.json({
      updateAvailable,
      latestVersion: latest.version,
      releaseNotes: latest.release_notes,
      downloadUrl: '/api/connector/download/latest',
      createdAt: latest.created_at,
    });
  } catch (err) {
    console.error('[ReleaseController] checkUpdate error:', err);
    return res.status(500).json({ updateAvailable: false, error: err.message });
  }
};

export const uploadRelease = async (req, res) => {
  try {
    const { version, releaseNotes } = req.body;
    if (!version || !req.file) {
      return res.status(400).json({ success: false, message: 'Version string and executable file (.exe) are required' });
    }

    const release = await ReleaseModel.createRelease({
      version: version.trim(),
      releaseNotes: releaseNotes || '',
      filePath: req.file.path,
      fileSize: req.file.size,
    });

    return res.json({
      success: true,
      message: `Release v${release.version} uploaded successfully`,
      data: release,
    });
  } catch (err) {
    console.error('[ReleaseController] upload error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to upload release' });
  }
};
