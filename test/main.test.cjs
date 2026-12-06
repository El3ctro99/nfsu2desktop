const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const {EventEmitter}=require('node:events');
const {pathToFileURL}=require('node:url');
function boot(connected=false){
  const ipc=new EventEmitter(), ses=new EventEmitter();
  for(const name of ['PermissionRequest','PermissionCheck','DevicePermission','DisplayMediaRequest']) ses['set'+name+'Handler']=fn=>ses[name]=fn;
  let win,ready;
  class Window extends EventEmitter {
    constructor(options){super();win=this;this.options=options;this.url='';this.loads=[];this.code=[];this.webContents=new EventEmitter();Object.assign(this.webContents,{mainFrame:{url:''},getURL:()=>this.url,setUserAgent(){},setWindowOpenHandler:fn=>this.open=fn,executeJavaScript:async code=>{this.code.push(code);return null;}});}
    isDestroyed(){return false;} setMenuBarVisibility(){} loadFile(){this.url=pathToFileURL(path.resolve('index.html')).href;this.webContents.mainFrame.url=this.url;} loadURL(url){this.loads.push(url);this.url=url;this.webContents.mainFrame.url=url;} setTitle(){}
  }
  const app=new EventEmitter();Object.assign(app,{commandLine:{appendSwitch(){},hasSwitch(){return false;},getSwitchValue(){return '';}},setName(){},setAppUserModelId(){},getVersion:()=> '1.1.6-security.1',userAgentFallback:'Electron/45',whenReady:()=>({then:fn=>{ready=fn;}})});
  const activities=[];
  class Client extends EventEmitter {
    login(){if(connected){this.emit('ready');return Promise.resolve();}return Promise.reject(new Error('no Discord'));}
    setActivity(activity){activities.push(activity);return Promise.resolve();}
  }
  const electron={app,BrowserWindow:Window,dialog:{showMessageBox:async()=>({response:0})},ipcMain:ipc,nativeImage:{createFromPath:()=>({isEmpty:()=>true})},powerSaveBlocker:{start:()=>1},session:{defaultSession:ses},shell:{openExternal:()=>{throw Error('unexpected external launch');}}};
  const sandbox={require:name=>name==='electron'?electron:name==='discord-rpc'?{Client}:name==='./security'?require('../security'):require(name),__dirname:path.resolve('.'),process:{platform:'win32'},URL,setTimeout(){},setInterval(){},clearInterval(){},console,fetch:()=>{throw Error('unexpected remote fetch');}};
  vm.runInNewContext(fs.readFileSync('main.js','utf8'),sandbox);ready();
  return {win,ipc,ses,activities};
}
test('real main handlers reject spoofed IPC, subframes and game launcher calls',()=>{
  const {win,ipc}=boot();const frame=win.webContents.mainFrame;
  ipc.emit('load-site',{sender:{},senderFrame:frame});assert.equal(win.loads.length,0);
  ipc.emit('load-site',{sender:win.webContents,senderFrame:{url:frame.url}});assert.equal(win.loads.length,0);
  ipc.emit('load-site',{sender:win.webContents,senderFrame:frame},'javascript:evil()');assert.deepEqual(win.loads,['https://nfsu2.xyz/']);
  ipc.emit('retry-connection',{sender:win.webContents,senderFrame:frame});assert.equal(win.loads.length,1);
});
test('real navigation and popup handlers block scheme, origin and redirect escapes',()=>{
  const {win}=boot();
  for(const event of ['will-navigate','will-redirect']) for(const url of ['file:///C:/Windows','http://nfsu2.xyz','https://sub.nfsu2.xyz','https://evil.org']) {let blocked=false;win.webContents.emit(event,{preventDefault:()=>blocked=true},url);assert.equal(blocked,true,event+url);}
  let blocked=false;win.webContents.emit('will-navigate',{preventDefault:()=>blocked=true},'https://nfsu2.xyz/play');assert.equal(blocked,false);
  for(const url of ['https://nfsu2.xyz','file:///C:/Windows']) assert.equal(win.open({url}).action,'deny');
});
test('real permission handlers deny subframes, foreign origins, media and devices',()=>{
  const {win,ses}=boot();win.loadURL('https://nfsu2.xyz/');
  const details={isMainFrame:true,requestingUrl:win.url};
  const request=(p,d=details)=>{let result;ses.PermissionRequest(win.webContents,p,v=>result=v,d);return result;};
  assert.equal(request('fullscreen'),true);assert.equal(request('media'),false);assert.equal(request('gamepad',{...details,isMainFrame:false}),false);assert.equal(request('fullscreen',{...details,requestingUrl:'https://evil.org'}),false);
  assert.equal(ses.PermissionCheck(win.webContents,'gamepad',win.url,details),true);assert.equal(ses.PermissionCheck(win.webContents,'gamepad',win.url,{...details,isMainFrame:false}),false);assert.equal(ses.DevicePermission({origin:win.url}),false);
});
test('bundled injection only runs on exact game origin, with sandbox retained',async()=>{
  const {win}=boot(); assert.equal(win.options.webPreferences.sandbox,true);assert.equal(win.options.webPreferences.nodeIntegration,false);assert.equal(win.options.webPreferences.contextIsolation,true);
  win.loadURL('https://evil.org/?nfsu2.xyz');win.webContents.emit('did-finish-load');await Promise.resolve();assert.equal(win.code.length,0);
  win.loadURL('https://nfsu2.xyz/');win.webContents.emit('did-finish-load');await Promise.resolve();assert.equal(win.code.length,1);assert.match(win.code[0],/MOD_VERSION/);
});
test('real Discord IPC rejects untrusted frames and applies sanitization and rate limiting',async()=>{
  const {win,ipc,activities}=boot(true);await Promise.resolve();await Promise.resolve();activities.length=0;
  win.loadURL('https://nfsu2.xyz/');
  const activity={details:'Racing',state:'Bayview',largeImageText:'Underground 2',smallImageText:'Driver',startTimestamp:Date.now(),buttons:[{url:'https://evil.org'}],largeImageKey:'https://evil.org'};
  ipc.emit('discord-rpc-set-activity',{sender:win.webContents,senderFrame:{url:win.url}},activity);assert.equal(activities.length,0);
  ipc.emit('discord-rpc-set-activity',{sender:{},senderFrame:win.webContents.mainFrame},activity);assert.equal(activities.length,0);
  ipc.emit('discord-rpc-set-activity',{sender:win.webContents,senderFrame:win.webContents.mainFrame},{...activity,state:5});assert.equal(activities.length,0);
  const event={sender:win.webContents,senderFrame:win.webContents.mainFrame};
  ipc.emit('discord-rpc-set-activity',event,activity);assert.equal(activities.length,1);assert.equal(activities[0].largeImageKey,'logo');assert.equal(activities[0].buttons[0].url,'https://nfsu2.xyz/');
  ipc.emit('discord-rpc-set-activity',event,activity);assert.equal(activities.length,1);
});
