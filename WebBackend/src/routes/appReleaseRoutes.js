import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import * as appReleaseController from '../controllers/appReleaseController.js';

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
    const ext = path.extname(file.originalname) || '.apk';
    cb(null, `MyStorApp_v${ver}_${Date.now()}${ext}`);
  },
});
const upload = multer({ storage });

// Public endpoints for mobile client and release page
router.get('/latest', appReleaseController.getLatestAppRelease);
router.get('/all', appReleaseController.getAllAppReleases);
router.get('/download/:filename', appReleaseController.downloadAppRelease);

// Admin / Publish endpoint
router.post('/publish', upload.single('file'), appReleaseController.publishAppRelease);

export default router;

