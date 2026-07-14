// ─── File Backup Service ────────────────────────────────────────────
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const HF_BACKUP_REPO = process.env.HF_BACKUP_REPO || '';
const HF_TOKEN = process.env.HF_TOKEN || '';

export function backupFileToHF(localFilePath: string): void {
  if (!HF_TOKEN || !HF_BACKUP_REPO) {
    return; // Skip if not configured
  }
  if (!fs.existsSync(localFilePath)) return;

  const filename = path.basename(localFilePath);
  const uploadsDirs = ['/data/uploads', path.resolve('uploads')];
  let rel = '';
  for (const dir of uploadsDirs) {
    if (localFilePath.startsWith(dir + '/')) {
      rel = localFilePath.slice(dir.length + 1).replace(/\\/g, '/');
      break;
    }
  }
  if (!rel) rel = `chat/${filename}`;
  const pathInRepo = `uploads/${rel}`;

  const uploadScript = `
import os
from huggingface_hub import upload_file
try:
    upload_file(
        path_or_fileobj=os.environ['LOCAL_FILE'],
        path_in_repo=os.environ['PATH_IN_REPO'],
        repo_id=os.environ['HF_BACKUP_REPO'],
        repo_type='dataset',
        token=os.environ.get('HF_TOKEN', ''),
    )
    print('OK')
except Exception as e:
    msg = str(e).lower()
    if 'same content' in msg or 'already' in msg:
        print('SKIPPED')
    else:
        print('ERROR:', repr(e))
`;

  const child = spawn('python3', ['-c', uploadScript], {
    env: {
      ...process.env,
      LOCAL_FILE: localFilePath,
      PATH_IN_REPO: pathInRepo,
      HF_BACKUP_REPO,
      HF_TOKEN,
    },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  child.on('close', (code) => {
    if (code === 0) {
      console.log(`[BACKUP] ✅ ${filename}`);
    }
  });
  child.on('error', () => {});
}
