import express from 'express';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { google } from 'googleapis';
import dotenv from 'dotenv';
import XLSX from 'xlsx';
import fs from 'fs';
import 'express-session';

declare module 'express-session' {
  interface SessionData {
    tokens: any;
  }
}

dotenv.config();

const app = express();
const PORT = 3000;

app.set('trust proxy', 1);
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});
app.use(express.json());
app.use(cookieParser());
const isProduction = process.env.NODE_ENV === 'production';
app.use(session({
  secret: process.env.SESSION_SECRET || 'routine-adhd-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    httpOnly: true,
  }
}));

const getAppUrl = (req: express.Request) => {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.headers['host'] || req.get('host');
  return `${protocol}://${host}`;
};

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET
);

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email',
];

// Auth Routes
app.get('/api/auth/url', (req, res) => {
  const currentAppUrl = getAppUrl(req);
  const redirectUri = `${currentAppUrl}/auth/callback`;
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
    redirect_uri: redirectUri
  });
  console.log(`Generated Auth URL with redirect_uri: ${redirectUri}`);
  res.json({ url });
});

app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const { code, error } = req.query;
  const currentAppUrl = getAppUrl(req);
  const redirectUri = `${currentAppUrl}/auth/callback`;

  if (error) {
    console.error('Google OAuth Error:', error);
    return res.status(500).send(`Auth error: ${error}`);
  }

  if (!code) {
    console.error('No code provided in callback');
    return res.status(400).send('No code provided');
  }

  try {
    console.log(`Exchanging code for tokens. RedirectUri: ${redirectUri}`);
    const { tokens } = await oauth2Client.getToken({
      code: code as string,
      redirect_uri: redirectUri
    });
    (req.session as any).tokens = tokens;
    
    res.type('html').send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Authentication Successful</title>
          <meta name="viewport" content="width=device-width, initial-scale=1">
        </head>
        <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8f9fa;">
          <div style="text-align: center; padding: 2.5rem; background: white; border-radius: 1.5rem; border: 1px solid #e9ecef; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); max-width: 400px; width: 90%;">
            <div style="background: #6C5CE7; color: white; width: 64px; height: 64px; border-radius: 1rem; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem; font-size: 2rem; font-weight: bold;">R</div>
            <h1 style="color: #1E272E; margin-bottom: 0.5rem; font-size: 1.5rem;">Authenticating...</h1>
            <p style="color: #636E72; font-size: 0.875rem;">Completing secure connection to Routine. This window will close automatically.</p>
            <script>
              window.onload = function() {
                if (window.opener) {
                  window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                  setTimeout(() => window.close(), 1500);
                } else {
                  setTimeout(() => { window.location.href = '/'; }, 1000);
                }
              };
            </script>
          </div>
        </body>
      </html>
    `);
  } catch (error: any) {
    console.error('Error exchanging code for tokens:', error);
    res.status(500).send(`Authentication failed: ${error.message}. Please ensure your Redirect URI is correctly configured.`);
  }
});

app.get('/api/auth/status', (req, res) => {
  const tokens = (req.session as any).tokens;
  res.json({ isAuthenticated: !!tokens });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

// Middleware to inject tokens into oauth2Client
const withAuth = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const tokens = (req.session as any).tokens;
  if (!tokens) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  oauth2Client.setCredentials(tokens);
  
  // Refresh token if needed
  if (tokens.expiry_date && tokens.expiry_date < Date.now()) {
    try {
      const { credentials } = await oauth2Client.refreshAccessToken();
      (req.session as any).tokens = { ...tokens, ...credentials };
      oauth2Client.setCredentials((req.session as any).tokens);
    } catch (error) {
      return res.status(401).json({ error: 'Session expired' });
    }
  }
  next();
};

// Local routine file endpoint
app.get('/api/routine', (req, res) => {
  try {
    const filePath = path.join(process.cwd(), 'assets', 'routine.xlsx');
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'routine.xlsx not found in assets/' });
    }
    const buffer = fs.readFileSync(filePath);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    // Skip header row, return data rows
    const values = rows.slice(1).filter((row: any[]) => row[0]);
    res.json({ values });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Write back to local routine file
app.post('/api/routine', (req, res) => {
  try {
    const filePath = path.join(process.cwd(), 'assets', 'routine.xlsx');
    const { values } = req.body as { values: any[][] };
    let existingRows: any[][] = [];
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      const wb = XLSX.read(buf, { type: 'buffer' });
      const sn = wb.SheetNames[0];
      existingRows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' }) as any[][];
    }
    const workbook = XLSX.utils.book_new();
    const header = existingRows[0] || ['Title', 'Start Time', 'End Time', 'Type', 'Notes'];
    const newSheet = XLSX.utils.aoa_to_sheet([header, ...values]);
    XLSX.utils.book_append_sheet(workbook, newSheet, 'Sheet1');
    XLSX.writeFile(workbook, filePath);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Spreadsheet & Calendar Proxy Routes
app.get('/api/sheets/:spreadsheetId', withAuth, async (req, res) => {
  try {
    const sheets = google.sheets({ version: 'v4', auth: oauth2Client });
    const response = await sheets.spreadsheets.get({
      spreadsheetId: req.params.spreadsheetId,
      includeGridData: true,
    });
    res.json(response.data);
  } catch (error: any) {
    res.status(error.code || 500).json(error.response?.data || { error: error.message });
  }
});

app.get('/api/sheets/:spreadsheetId/values/:range', withAuth, async (req, res) => {
  try {
    const sheets = google.sheets({ version: 'v4', auth: oauth2Client });
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: req.params.spreadsheetId,
      range: req.params.range,
    });
    res.json(response.data);
  } catch (error: any) {
    res.status(error.code || 500).json(error.response?.data || { error: error.message });
  }
});

app.post('/api/sheets/:spreadsheetId/values/:range', withAuth, async (req, res) => {
  try {
    const sheets = google.sheets({ version: 'v4', auth: oauth2Client });
    const response = await sheets.spreadsheets.values.update({
      spreadsheetId: req.params.spreadsheetId,
      range: req.params.range,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: req.body.values,
      },
    });
    res.json(response.data);
  } catch (error: any) {
    res.status(error.code || 500).json(error.response?.data || { error: error.message });
  }
});

app.post('/api/calendar/events', withAuth, async (req, res) => {
  try {
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: req.body,
    });
    res.json(response.data);
  } catch (error: any) {
    res.status(error.code || 500).json(error.response?.data || { error: error.message });
  }
});

// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
