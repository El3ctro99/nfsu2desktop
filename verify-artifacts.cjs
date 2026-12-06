const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const asar=require('@electron/asar');
const cp=require('node:child_process');
const root=path.resolve('dist');
const names=fs.readdirSync(root).filter(n=>/\.(exe|zip)$/.test(n)&&!n.includes('__uninstaller'));
assert.equal(names.length,2);
const zip=names.find(n=>n.endsWith('.zip'));
const cache=path.join(process.env.LOCALAPPDATA,'electron-builder/Cache/7zip@1.0.0');
const dir=fs.readdirSync(cache).find(n=>fs.existsSync(path.join(cache,n,'bin/7za.exe')));
assert.ok(dir,'Run the Windows build first to download its 7zip tool');
for(const name of names) cp.execFileSync(path.join(cache,dir,'bin/7za.exe'),['t',path.join(root,name)],{stdio:'inherit'});
const archive=path.join(root,'win-unpacked/resources/app.asar');
for(const name of ['main.js','security.js','preload.js','nfsu2mod.js','splash.js','index.html','SECURITY-CHANGES.md','LICENSE']){
  assert.deepEqual(asar.extractFile(archive,name),fs.readFileSync(name),name+' differs from reviewed source');
}
const pe=fs.readFileSync(path.join(root,'win-unpacked/Underground 2 Revived.exe'));
assert.equal(pe.readUInt16LE(pe.readUInt32LE(0x3c)+4),0x8664,'game executable must be AMD64');
const lines=names.map(n=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,n))).digest('hex')+'  '+n);
fs.writeFileSync(path.join(root,'SHA256SUMS.txt'),lines.join('\n')+'\n');
console.log('Verified ZIP integrity, AMD64 payload and bundled source equality.\n'+lines.join('\n'));
