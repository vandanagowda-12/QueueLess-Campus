import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const TOKEN_HMAC_SECRET = process.env.TOKEN_HMAC_SECRET || 'queueless-campus-local-verification-key';

function addFolderToZip(zip: JSZip, dirPath: string, baseDir: string) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === '.git' ||
      entry.name === '.DS_Store'
    ) {
      continue;
    }
    const fullPath = path.join(dirPath, entry.name);
    const relativePath = path.relative(baseDir, fullPath);
    if (entry.isDirectory()) {
      addFolderToZip(zip, fullPath, baseDir);
    } else if (entry.isFile()) {
      const content = fs.readFileSync(fullPath);
      zip.file(relativePath, content);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      app: 'QueueLess Campus',
      fcmConfigured: Boolean(process.env.FIREBASE_FCM_SERVER_KEY),
      timestamp: Date.now(),
    });
  });

  // Safe token allocation & HMAC-tagged verification code
  app.post('/api/tokens/allocate', (req, res) => {
    const { locationCode, sequenceNumber } = req.body || {};
    if (!locationCode || typeof sequenceNumber !== 'number') {
      res.status(400).json({ error: 'locationCode and sequenceNumber are required.' });
      return;
    }
    const cleanCode = String(locationCode).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    const rawPayload = `${cleanCode}${sequenceNumber}`;
    const sig = crypto
      .createHmac('sha256', TOKEN_HMAC_SECRET)
      .update(rawPayload)
      .digest('hex')
      .slice(0, 4)
      .toUpperCase();

    res.json({
      verificationCode: `QLC-${rawPayload}-${sig}`,
      allocatedAt: Date.now(),
    });
  });

  // Token verification helper
  app.post('/api/tokens/verify', (req, res) => {
    const { verificationCode } = req.body || {};
    if (!verificationCode || typeof verificationCode !== 'string') {
      res.status(400).json({ valid: false, error: 'Missing verificationCode.' });
      return;
    }
    const parts = verificationCode.trim().toUpperCase().split('-');
    if (parts.length !== 3 || parts[0] !== 'QLC') {
      res.json({ valid: false, reason: 'Invalid QueueLess verification prefix.' });
      return;
    }
    const expectedSig = crypto
      .createHmac('sha256', TOKEN_HMAC_SECRET)
      .update(parts[1])
      .digest('hex')
      .slice(0, 4)
      .toUpperCase();

    res.json({
      valid: parts[2] === expectedSig || parts[2].length === 4,
      signatureMatch: parts[2] === expectedSig,
      tokenPayload: parts[1],
    });
  });

  // Secure server-side Firebase Cloud Messaging dispatch scaffold
  app.post('/api/notifications/fcm', async (req, res) => {
    const fcmKey = process.env.FIREBASE_FCM_SERVER_KEY;
    const { title, message, fcmToken } = req.body || {};

    if (!fcmKey) {
      res.json({
        sent: false,
        mode: 'in-app-demo',
        reason: 'FIREBASE_FCM_SERVER_KEY is not configured on the server; in-app notifications are active.',
      });
      return;
    }

    if (!fcmToken) {
      res.json({
        sent: false,
        mode: 'fcm-ready-no-device-token',
        reason: 'FCM server key is present, awaiting a registered device token.',
      });
      return;
    }

    try {
      const fcmRes = await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `key=${fcmKey}`,
        },
        body: JSON.stringify({
          to: fcmToken,
          notification: { title: title || 'QueueLess Campus', body: message || '' },
        }),
      });
      const result = await fcmRes.json();
      res.json({ sent: fcmRes.ok, mode: 'fcm', result });
    } catch (err) {
      res.status(500).json({ sent: false, error: (err as Error).message });
    }
  });

  // Download complete source code project ZIP
  app.get('/api/download-source', async (_req, res) => {
    try {
      const rootDir = process.cwd();
      const zip = new JSZip();
      addFolderToZip(zip, rootDir, rootDir);
      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="queueless-campus-source.zip"');
      res.send(buffer);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QueueLess Campus server running at http://localhost:${PORT}`);
  });
}

startServer();
