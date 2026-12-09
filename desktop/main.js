// SAMPLE 데스크톱 앱 (Electron). 게임 본체는 app/ 폴더(압축된 웹 빌드)를 그대로 띄운다.
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

// Steam: Steam이 꺼져 있거나 앱 ID가 없으면 조용히 건너뛰고 게임은 그대로 실행
let steam = null;
try { steam = require('steamworks.js').init(); } catch (e) { steam = null; }

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 960, minHeight: 540,
    backgroundColor: '#030303', autoHideMenuBar: true, show: false,
    title: 'SAMPLE',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, devTools: !app.isPackaged },
  });
  win.setMenu(null);
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  // F11: 전체화면 전환
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  // 게임 밖 주소로 이동 금지 (외부 링크는 열지 않음)
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
}

ipcMain.on('quit', () => app.quit());
ipcMain.handle('steamId', () => { try { return steam ? steam.localplayer.getSteamId().steamId64.toString() : null; } catch (e) { return null; } });

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
try { require('steamworks.js').electronEnableSteamOverlay(); } catch (e) {}
