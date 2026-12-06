const { app, BrowserWindow, Menu, ipcMain, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');

app.commandLine.appendSwitch('ignore-certificate-errors'); // Обход SSL для Firebase на ПК
if (process.platform === 'win32') app.setAppUserModelId('ru.stroy.uchet');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'СтройУчёт',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js') // Указываем на preload.js в этой же папке
    }
  });

  // ВАЖНО: Файл index.html теперь лежит в папке www на уровень выше
  mainWindow.loadFile(path.join(__dirname, 'www', 'index.html'));

  mainWindow.once('ready-to-show', () => mainWindow.show());

  // Горячие клавиши
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F12') {
      mainWindow.webContents.toggleDevTools();
      event.preventDefault();
    }
    if (input.key === 'F5') {
      mainWindow.webContents.reload();
      event.preventDefault();
    }
  });
}

// --- ЛОГИКА АВТООБНОВЛЕНИЯ (Только для ПК) ---
autoUpdater.autoDownload = false;

ipcMain.on('check-for-updates', () => {
  autoUpdater.checkForUpdates();
});

autoUpdater.on('update-available', (info) => {
  if (mainWindow) mainWindow.webContents.send('update-available', info);
});

autoUpdater.on('update-not-available', () => {
  if (mainWindow) mainWindow.webContents.send('update-not-available');
});

autoUpdater.on('error', (err) => {
  if (mainWindow) mainWindow.webContents.send('update-error', err.message);
});

autoUpdater.on('download-progress', (progressObj) => {
  if (mainWindow) mainWindow.webContents.send('download-progress', progressObj.percent);
});

autoUpdater.on('update-downloaded', () => {
  if (mainWindow) mainWindow.webContents.send('update-downloaded');
});

ipcMain.on('download-update', () => {
  autoUpdater.downloadUpdate();
});

ipcMain.on('install-update', () => {
  autoUpdater.quitAndInstall();
});

ipcMain.on('show-notification', (_event, payload) => {
  const title = (payload && payload.title) || 'СтройУчёт';
  const body = (payload && payload.body) || '';
  if (!Notification.isSupported()) return;
  const note = new Notification({ title: String(title), body: String(body), silent: false });
  note.on('click', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });
  note.show();
});

// --- СОХРАНЕНИЕ ГОЛОСОВЫХ СООБЩЕНИЙ (Только для ПК) ---
const userDataPath = app.getPath('userData');
const audioFolderPath = path.join(userDataPath, 'voice_messages');

if (!fs.existsSync(audioFolderPath)) {
  fs.mkdirSync(audioFolderPath, { recursive: true });
}

ipcMain.handle('save-voice-message', async (event, arrayBuffer, fileName) => {
  try {
    const buffer = Buffer.from(arrayBuffer);
    const filePath = path.join(audioFolderPath, fileName);
    fs.writeFileSync(filePath, buffer);
    return { success: true, filePath };
  } catch (error) {
    console.error('Ошибка сохранения аудио:', error);
    return { success: false, error: error.message };
  }
});

// --- ЗАПУСК ПРИЛОЖЕНИЯ ---
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});