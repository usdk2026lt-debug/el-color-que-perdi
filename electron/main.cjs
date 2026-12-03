const { app, BrowserWindow, session } = require('electron');
const path = require('path');

// Improve GPU stability on Windows laptops/desktops
app.commandLine.appendSwitch('force_high_performance_gpu');

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 640,
    minHeight: 360,
    resizable: true,
    autoHideMenuBar: true,
    backgroundColor: '#0b0a16',
    title: 'El Color Que Perdí',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  win.setMenuBarVisibility(false);

  // Toggle Fullscreen with F11
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (!app.isPackaged && devServerUrl) {
    win.loadURL(devServerUrl);
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  // Strictly block any accidental external HTTP/HTTPS calls in packaged offline .exe
  if (app.isPackaged) {
    session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
      const url = details.url || '';
      if (url.startsWith('http://') || url.startsWith('https://')) {
        callback({ cancel: true });
      } else {
        callback({ cancel: false });
      }
    });
  }

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
