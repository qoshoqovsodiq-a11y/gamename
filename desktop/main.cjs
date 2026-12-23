const { app, BrowserWindow, protocol, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const APP_SCHEME = 'app';
const APP_HOST = 'sfera-kuch';
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// Keep a permanent, secure origin so localStorage & IndexedDB saves never disappear across restarts.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

function resolveDistDir() {
  const packagedDist = path.join(__dirname, 'dist');
  if (fs.existsSync(path.join(packagedDist, 'index.html'))) {
    return packagedDist;
  }
  const siblingDist = path.join(__dirname, '..', 'dist');
  if (fs.existsSync(path.join(siblingDist, 'index.html'))) {
    return siblingDist;
  }
  return null;
}

function registerDistProtocol(distDir) {
  const resolvedRoot = path.resolve(distDir);
  protocol.handle(APP_SCHEME, (request) => {
    try {
      const reqUrl = new URL(request.url);
      let reqPath = decodeURIComponent(reqUrl.pathname || '/');
      if (reqPath === '/' || reqPath === '') reqPath = '/index.html';

      let targetPath = path.resolve(resolvedRoot, '.' + reqPath);
      // Guard against directory traversal
      if (!targetPath.startsWith(resolvedRoot + path.sep) && targetPath !== resolvedRoot) {
        return new Response('Forbidden', { status: 403 });
      }
      if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
        // SPA fallback
        targetPath = path.join(resolvedRoot, 'index.html');
      }

      const ext = path.extname(targetPath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const data = fs.readFileSync(targetPath);
      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000',
        },
      });
    } catch {
      return new Response('Not Found', { status: 404 });
    }
  });
}

let mainWindow = null;

function resolveIconPath() {
  const packagedIcon = path.join(__dirname, 'public', 'pwa-512x512.png');
  if (fs.existsSync(packagedIcon)) return packagedIcon;
  const siblingIcon = path.join(__dirname, '..', 'public', 'pwa-512x512.png');
  if (fs.existsSync(siblingIcon)) return siblingIcon;
  return undefined;
}

function createWindow(distDir) {
  const iconPath = resolveIconPath();
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 620,
    backgroundColor: '#08070a',
    title: 'Sfera Kuch',
    autoHideMenuBar: true,
    icon: iconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (distDir) {
    void mainWindow.loadURL(`${APP_ORIGIN}/`);
  } else {
    mainWindow.loadURL(
      'data:text/html;charset=utf-8,' +
        encodeURIComponent(
          '<!doctype html><html lang="uz"><body style="background:#08070a;color:#f4f5f7;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center;padding:24px;"><div><h2>dist papkasi topilmadi</h2><p>Avval asosiy papkada <b>npm run build</b> buyrug‘ini ishga tushiring.</p></div></body></html>'
        )
    );
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    const distDir = resolveDistDir();
    if (distDir) {
      registerDistProtocol(distDir);
    }
    createWindow(distDir);

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow(distDir);
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
