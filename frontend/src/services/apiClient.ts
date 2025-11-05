import axios, { AxiosInstance } from 'axios';

interface Printer {
  dev_id: string;
  name: string;
  online: boolean;
  print_status: string;
  dev_model_name: string;
  dev_product_name: string;
}

class APIClient {
  private client: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: '/api',
      timeout: 30000,
    });
  }

  setToken(token: string) {
    this.token = token;
    this.client.post('/auth/token', { token });
  }

  async login(email: string, password: string) {
    const response = await this.client.post('/auth/login', { email, password });
    return response.data;
  }

  async verifyCode(code: string) {
    const response = await this.client.post('/auth/verify', { code });
    return response.data;
  }

  async getPrinters(): Promise<Printer[]> {
    const response = await this.client.get('/printers');
    return response.data;
  }

  async getPrinterStatus(deviceId: string) {
    const response = await this.client.get(`/printers/${deviceId}/status`);
    return response.data;
  }

  async connectPrinter(deviceId: string) {
    const response = await this.client.post(`/printers/${deviceId}/connect`);
    return response.data;
  }

  async disconnectPrinter(deviceId: string) {
    const response = await this.client.post(`/printers/${deviceId}/disconnect`);
    return response.data;
  }

  async getCameraInfo(deviceId: string) {
    const response = await this.client.get(`/printers/${deviceId}/camera`);
    return response.data;
  }
}

export const apiClient = new APIClient();
