const {test}=require('node:test');
const assert=require('node:assert/strict');
const s=require('../security');
test('game URL requires exact HTTPS origin without credentials',()=>{
  for(const u of ['https://nfsu2.xyz/','https://nfsu2.xyz/play?q=1']) assert.equal(s.isGameURL(u),true);
  for(const u of ['http://nfsu2.xyz/','https://evil.nfsu2.xyz/','https://nfsu2.xyz.evil/','https://evil/?nfsu2.xyz','file:///nfsu2.xyz','javascript:alert(1)','https://nfsu2.xyz:444/','https://user@nfsu2.xyz/','bad',null]) assert.equal(s.isGameURL(u),false,u);
});
test('only exact local splash gets launcher privileges',()=>{
  const url='file:///C:/app/index.html';
  assert.equal(s.isSplashURL(url+'?error=1',url),true);
  for(const u of ['file:///C:/app/other.html','https://nfsu2.xyz/',url+'/x']) assert.equal(s.isSplashURL(u,url),false);
});
test('permission allowlist keeps controller, fullscreen, pointer lock and saves',()=>{
  for(const p of ['gamepad','fullscreen','pointerLock','persistent-storage']) assert.equal(s.allowedPermission(p),true);
  for(const p of ['media','audioCapture','hid','usb','serial','clipboard-read','notifications','geolocation','window-management','fileSystem','unknown']) assert.equal(s.allowedPermission(p),false);
});
test('external links require HTTPS and reject credentials, schemes and oversized URLs',()=>{
  assert.equal(s.isExternalURL('https://discord.gg/example'),true);
  for(const u of ['http://example.org','file:///C:/Windows','ms-settings:','javascript:alert(1)','https://user:pass@example.org','https://example.org/'+ 'x'.repeat(2048)]) assert.equal(s.isExternalURL(u),false);
});
const activity=()=>({details:'Racing',state:'Bayview',smallImageText:'Driver',largeImageText:'Underground 2',startTimestamp:Date.now()});
test('RPC whitelists fields and replaces image keys and buttons',()=>{
  const a=s.sanitizeActivity({...activity(),buttons:[{url:'file:///evil'}],largeImageKey:'https://evil',secrets:{token:'x'}});
  assert.equal(a.largeImageKey,'logo'); assert.equal(a.secrets,undefined);
  assert.equal(a.buttons[1].url,'https://github.com/El3ctro99/nfsu2desktop/releases');
});
test('RPC rejects invalid and oversized payload fields',()=>{
  for(const bad of [null,[],{}, {...activity(),details:'x'.repeat(129)},{...activity(),state:23},{...activity(),state:'bad\nvalue'},{...activity(),startTimestamp:Infinity},{...activity(),startTimestamp:Date.now()+100000}]) assert.equal(s.sanitizeActivity(bad),null);
});
