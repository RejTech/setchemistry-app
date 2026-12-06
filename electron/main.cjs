const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

const isDev = Boolean(process.env.VITE_DEV_SERVER_URL);
const isOnline = process.env.SETCHEMISTRY_ONLINE === '1';
const ONLINE_URL = 'https://setchemistry.netlify.app/';

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1080,
    minHeight: 720,
    backgroundColor: '#fbfaf7',
    title: isOnline ? '反应实验室 · 在线版' : '反应实验室 · Reaction Lab',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => win.show());

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http')) shell.openExternal(url);
    return { action: 'deny' };
  });

  if (isOnline) {
    win.loadURL(ONLINE_URL);
  } else if (isDev) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
