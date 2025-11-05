import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { BambuCloudAPI } from './services/bambuCloudAPI';
import { PrinterManager } from './services/printerManager';
import { WebSocketHandler } from './services/websocketHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const WS_PORT = process.env.WS_PORT || 3002;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Services
const bambuAPI = new BambuCloudAPI();
const printerManager = new PrinterManager(bambuAPI);

// HTTP Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Authentication
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await bambuAPI.login(email, password);
    res.json(result);
  } catch (error) {
    res.status(401).json({ error: error instanceof Error ? error.message : 'Authentication failed' });
  }
});

app.post('/api/auth/verify', async (req, res) => {
  try {
    const { code } = req.body;
    const result = await bambuAPI.verifyCode(code);
    res.json(result);
  } catch (error) {
    res.status(401).json({ error: error instanceof Error ? error.message : 'Verification failed' });
  }
});

app.post('/api/auth/token', async (req, res) => {
  try {
    const { token } = req.body;
    bambuAPI.setToken(token);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid token' });
  }
});

// Printer Management
app.get('/api/printers', async (req, res) => {
  try {
    const printers = await printerManager.getDevices();
    res.json(printers);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to fetch printers' });
  }
});

app.get('/api/printers/:deviceId/status', async (req, res) => {
  try {
    const status = await printerManager.getPrinterStatus(req.params.deviceId);
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to fetch printer status' });
  }
});

app.post('/api/printers/:deviceId/connect', async (req, res) => {
  try {
    await printerManager.connectPrinter(req.params.deviceId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to connect printer' });
  }
});

app.post('/api/printers/:deviceId/disconnect', async (req, res) => {
  try {
    await printerManager.disconnectPrinter(req.params.deviceId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to disconnect printer' });
  }
});

// Camera
app.get('/api/printers/:deviceId/camera', async (req, res) => {
  try {
    const cameraInfo = await printerManager.getCameraInfo(req.params.deviceId);
    res.json(cameraInfo);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to get camera info' });
  }
});

// WebSocket Server
const httpServer = createServer();
const wss = new WebSocketServer({ server: httpServer });
const wsHandler = new WebSocketHandler(wss, printerManager);

// Start servers
app.listen(PORT, () => {
  console.log(`🚀 HTTP Server running on http://localhost:${PORT}`);
});

httpServer.listen(WS_PORT, () => {
  console.log(`🔌 WebSocket Server running on ws://localhost:${WS_PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  printerManager.disconnectAll();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  printerManager.disconnectAll();
  process.exit(0);
});
