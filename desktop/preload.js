// 게임(웹 코드)이 쓸 수 있는 기능만 좁게 열어 줌
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('electronAPI', {
  quit: () => ipcRenderer.send('quit'),
  steamId: () => ipcRenderer.invoke('steamId'),
});
