import path from 'path';
import fs from 'fs';

const TMP_TRANSFER_DIR = path.resolve(process.cwd(), 'uploads', 'tmp_transfers');

export function getTempTransferDir() {
  if (!fs.existsSync(TMP_TRANSFER_DIR)) {
    fs.mkdirSync(TMP_TRANSFER_DIR, { recursive: true });
  }
  return TMP_TRANSFER_DIR;
}

export function createTempTransferPath(prefix = 'xfer', id = '') {
  const dir = getTempTransferDir();
  const rand = Math.random().toString(36).slice(2, 8);
  const suffix = id !== '' && id !== null && id !== undefined ? `_${id}` : '';
  return path.join(dir, `${prefix}_${Date.now()}_${rand}${suffix}`);
}
