const {app,BrowserWindow,session}=require('electron');
const fs=require('node:fs');
const results={};
const packaged=process.argv.includes('--packaged');
app.setPath('userData',require('node:path').resolve(packaged?'.smoke-packaged-profile':'.smoke-profile'));
if (packaged) app.setAppPath(require('node:path').resolve('dist/win-unpacked/resources/app.asar'));
require(packaged ? './dist/win-unpacked/resources/app.asar/main.js' : './main');
app.whenReady().then(()=>{
  const win=BrowserWindow.getAllWindows()[0];
  win.hide();
  const timer=setTimeout(()=>finish('timeout'),60000);
  let running=false;
  win.webContents.on('did-finish-load',async()=>{
    if(win.webContents.getURL()!=='https://nfsu2.xyz/' || running)return;
    running=true;
    try {
      results.page=await win.webContents.executeJavaScript(`(async()=>({url:location.href, title:document.title, webgpu:!!navigator.gpu, adapter:!!(await navigator.gpu?.requestAdapter()),gamepad:typeof navigator.getGamepads==='function', fullscreen:document.fullscreenEnabled, node:typeof require, bridge:Object.keys(window.electronAPI||{}), mod:window.__nfsu2modVersion, scripts:document.scripts.length}))()`);
      results.preferences=win.webContents.getLastWebPreferences();
      win.setFullScreen(true);
      await new Promise(resolve=>setTimeout(resolve,500));
      results.fullscreenToggle=win.isFullScreen();
      win.setFullScreen(false);
      results.gpu=app.getGPUFeatureStatus();
      clearTimeout(timer);finish('loaded');
    }catch(error){clearTimeout(timer);finish(String(error));}
  });
  function finish(status){results.status=status;fs.writeFileSync(packaged?'smoke-packaged-results.json':'smoke-results.json',JSON.stringify(results,null,2));win.destroy();app.exit(status==='loaded'?0:1);}
});
