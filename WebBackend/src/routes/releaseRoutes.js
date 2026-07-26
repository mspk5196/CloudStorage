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
    cb(null, `CloudStorageConnector_v${ver}_${Date.now()}.exe`);
  }
});
const upload = multer({ storage });

router.get('/latest', releaseController.getLatestRelease);
router.get('/all', releaseController.getAllReleases);
router.get('/download/latest', releaseController.downloadLatestRelease);
router.get('/check-update', releaseController.checkUpdate);
router.post('/upload', upload.single('file'), releaseController.uploadRelease);

export default router;
