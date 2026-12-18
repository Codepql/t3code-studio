// User-invoked compatibility check. Never patches the source installation.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { archive, sha } from '../src/core/lib.mjs';
import { resourcesDir } from '../src/core/platform.mjs';

if (!process.argv[2]) throw Error('请指定已退出且未安装补丁的官方 T3 Code 目录。');
const source = resourcesDir(path.resolve(process.argv[2]));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-copy-'));
const install = path.join(temp,'app');
const data = path.join(temp,'data');
const resources = resourcesDir(install);
const target = path.join(resources,'server.asar');
const cli = fileURLToPath(new URL('../bin/t3code-studio.mjs', import.meta.url));
const invoke = command => execFileSync(process.execPath,[cli,command,'--install-dir',install,'--data-dir',data],
  {stdio:'inherit',windowsHide:true,env:{...process.env,T3ZH_HOME:''}});
try {
  fs.mkdirSync(resources,{recursive:true});
  for(const file of ['server.asar','app.asar'])fs.copyFileSync(path.join(source,file),path.join(resources,file));
  const pkg=JSON.parse(archive(fs.readFileSync(path.join(resources,'app.asar'))).read('package.json'));
  const digest=()=>sha(fs.readFileSync(target));
  const before=digest();
  invoke('check');
  assert.equal(digest(),before);
  for(const command of ['apply','upgrade']){
    invoke(command);
    const state=JSON.parse(fs.readFileSync(path.join(data,'state.json')));
    assert.equal(state.status,'applied');
    assert.equal(state.originalSha256,before);
    assert.equal(state.patchedSha256,digest());
    assert.notEqual(before,digest());
  }
  invoke('restore');
  assert.equal(digest(),before);
  console.log(JSON.stringify({version:pkg.version,commit:pkg.t3codeCommitHash,original:before,restored:digest()}));
} finally {
  fs.rmSync(temp,{recursive:true,force:true,maxRetries:3});
}
