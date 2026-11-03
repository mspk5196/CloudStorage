import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import * as releaseController from '../controllers/releaseController.js';

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.resolve('uploads/releases');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ver = (req.body.version || 'new').replace(/[^a-zA-Z0-9.-]/g, '_');
    const osType = (req.body.osType || 'windows').toLowerCase().replace(/[^a-z0-9]/g, '');
    const pkgType = (req.body.packageType || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    let ext = path.extname(file.originalname);
    if (!ext) {
      if (pkgType === 'appimage' || osType === 'linux') ext = '.AppImage';
      else if (pkgType === 'deb') ext = '.deb';
      else if (pkgType === 'rpm') ext = '.rpm';
      else if (pkgType === 'targz' || pkgType === 'tar.gz') ext = '.tar.gz';
      else ext = '.exe';
    }
    cb(null, `MyStorConnector_v${ver}_${osType}_${Date.now()}${ext}`);
  }
});
const upload = multer({ storage });

router.get('/latest', releaseController.getLatestRelease);
router.get('/all', releaseController.getAllReleases);
router.get('/download/latest', releaseController.downloadLatestRelease);
router.get('/check-update', releaseController.checkUpdate);
router.get('/install.sh', releaseController.getInstallScript);
router.post('/upload', upload.single('file'), releaseController.uploadRelease);

export default router;
