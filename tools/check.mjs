import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function check(root) {
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const file = path.join(root, entry.name);
    if (entry.isDirectory()) check(file);
    else if (file.endsWith('.mjs')) execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  }
}
for (const root of ['src','bin','tools','test']) check(root);
