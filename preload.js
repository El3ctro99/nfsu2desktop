const { contextBridge, ipcRenderer } = require('electron');

if (process.isMainFrame) {
  if (location.protocol === 'file:') {
    contextBridge.exposeInMainWorld('electronAPI', {
      loadSite: () => ipcRenderer.send('load-site'),
      retryConnection: () => ipcRenderer.send('retry-connection')
    });
  } else if (location.origin === 'https://nfsu2.xyz') {
    contextBridge.exposeInMainWorld('electronAPI', {
      updateDiscordActivity: (activity) => ipcRenderer.send('discord-rpc-set-activity', activity)
    });
  }
}
