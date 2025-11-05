import { WebSocketServer, WebSocket } from 'ws';
import { PrinterManager } from './printerManager';

export class WebSocketHandler {
  private wss: WebSocketServer;
  private printerManager: PrinterManager;
  private clients: Set<WebSocket> = new Set();

  constructor(wss: WebSocketServer, printerManager: PrinterManager) {
    this.wss = wss;
    this.printerManager = printerManager;
    this.setupWebSocketServer();
    this.setupPrinterListeners();
  }

  private setupWebSocketServer() {
    this.wss.on('connection', (ws: WebSocket) => {
      console.log('Client connected to WebSocket');
      this.clients.add(ws);

      ws.on('message', (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleMessage(ws, data);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      });

      ws.on('close', () => {
        console.log('Client disconnected from WebSocket');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });

      // Send initial connection confirmation
      this.sendToClient(ws, {
        type: 'connected',
        timestamp: new Date().toISOString()
      });
    });
  }

  private setupPrinterListeners() {
    this.printerManager.on('printerUpdate', (update: { deviceId: string; data: any }) => {
      this.broadcast({
        type: 'printerStatus',
        deviceId: update.deviceId,
        data: update.data,
        timestamp: new Date().toISOString()
      });
    });
  }

  private handleMessage(ws: WebSocket, message: any) {
    switch (message.type) {
      case 'ping':
        this.sendToClient(ws, { type: 'pong', timestamp: new Date().toISOString() });
        break;
      case 'subscribe':
        // Client wants to subscribe to specific printer updates
        this.sendToClient(ws, { type: 'subscribed', deviceId: message.deviceId });
        break;
      default:
        console.warn('Unknown message type:', message.type);
    }
  }

  private sendToClient(ws: WebSocket, data: any) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  private broadcast(data: any) {
    const message = JSON.stringify(data);
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }
}
