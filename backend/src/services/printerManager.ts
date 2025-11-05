import mqtt from 'mqtt';
import { BambuCloudAPI } from './bambuCloudAPI';
import { EventEmitter } from 'events';

interface PrinterConnection {
  deviceId: string;
  mqttClient: mqtt.MqttClient | null;
  lastStatus: any;
  cameraInfo: any;
}

export class PrinterManager extends EventEmitter {
  private connections: Map<string, PrinterConnection> = new Map();
  private bambuAPI: BambuCloudAPI;
  private mqttBroker = 'mqtts://cn.mqtt.bambulab.com:8883';

  constructor(bambuAPI: BambuCloudAPI) {
    super();
    this.bambuAPI = bambuAPI;
  }

  async getDevices() {
    return await this.bambuAPI.getDevices();
  }

  async getPrinterStatus(deviceId: string) {
    const connection = this.connections.get(deviceId);
    if (connection && connection.lastStatus) {
      return connection.lastStatus;
    }
    return await this.bambuAPI.getDeviceStatus(deviceId);
  }

  async getCameraInfo(deviceId: string) {
    let connection = this.connections.get(deviceId);

    if (!connection) {
      connection = {
        deviceId,
        mqttClient: null,
        lastStatus: null,
        cameraInfo: null
      };
      this.connections.set(deviceId, connection);
    }

    if (!connection.cameraInfo) {
      const credentials = await this.bambuAPI.getCameraCredentials(deviceId);
      const devices = await this.bambuAPI.getDevices();
      const device = devices.find(d => d.dev_id === deviceId);

      if (!device) {
        throw new Error('Device not found');
      }

      // Determine camera type based on model
      const isX1Series = device.dev_model_name.startsWith('X1');

      connection.cameraInfo = {
        deviceId,
        type: isX1Series ? 'rtsp' : 'jpeg',
        ip: device.dev_access_code, // This would be the local IP in real scenarios
        username: credentials.username,
        password: credentials.password,
        model: device.dev_model_name
      };
    }

    return connection.cameraInfo;
  }

  async connectPrinter(deviceId: string) {
    if (this.connections.has(deviceId) && this.connections.get(deviceId)?.mqttClient) {
      return; // Already connected
    }

    try {
      const devices = await this.bambuAPI.getDevices();
      const device = devices.find(d => d.dev_id === deviceId);

      if (!device) {
        throw new Error('Device not found');
      }

      const mqttClient = mqtt.connect(this.mqttBroker, {
        clientId: `bambuview-${deviceId}-${Date.now()}`,
        username: 'bblp',
        password: device.dev_access_code,
        rejectUnauthorized: false
      });

      mqttClient.on('connect', () => {
        console.log(`Connected to printer ${deviceId}`);
        mqttClient.subscribe(`device/${deviceId}/report`, (err) => {
          if (err) {
            console.error(`Failed to subscribe to printer ${deviceId}:`, err);
          }
        });
      });

      mqttClient.on('message', (topic, message) => {
        try {
          const data = JSON.parse(message.toString());
          const connection = this.connections.get(deviceId);
          if (connection) {
            connection.lastStatus = data;
            this.emit('printerUpdate', { deviceId, data });
          }
        } catch (error) {
          console.error('Failed to parse MQTT message:', error);
        }
      });

      mqttClient.on('error', (error) => {
        console.error(`MQTT error for printer ${deviceId}:`, error);
      });

      const connection: PrinterConnection = {
        deviceId,
        mqttClient,
        lastStatus: null,
        cameraInfo: null
      };

      this.connections.set(deviceId, connection);
    } catch (error) {
      console.error(`Failed to connect printer ${deviceId}:`, error);
      throw error;
    }
  }

  async disconnectPrinter(deviceId: string) {
    const connection = this.connections.get(deviceId);
    if (connection && connection.mqttClient) {
      connection.mqttClient.end();
      this.connections.delete(deviceId);
    }
  }

  disconnectAll() {
    for (const [deviceId] of this.connections) {
      this.disconnectPrinter(deviceId);
    }
  }
}
