import axios, { AxiosInstance } from 'axios';

interface LoginResponse {
  accessToken?: string;
  refreshToken?: string;
  needsVerification?: boolean;
  tfaKey?: string;
}

interface Device {
  dev_id: string;
  name: string;
  online: boolean;
  print_status: string;
  dev_model_name: string;
  dev_access_code: string;
  dev_product_name: string;
}

export class BambuCloudAPI {
  private client: AxiosInstance;
  private token: string | null = null;
  private tfaKey: string | null = null;
  private baseURL = 'https://api.bambulab.com/v1';

  constructor() {
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'BambuView/1.0'
      }
    });

    // Load token from environment if available
    if (process.env.BAMBU_TOKEN) {
      this.setToken(process.env.BAMBU_TOKEN);
    }
  }

  setToken(token: string): void {
    this.token = token;
    this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    try {
      const response = await this.client.post('/user/login', {
        account: email,
        password: password
      });

      if (response.data.tfaKey) {
        // 2FA required
        this.tfaKey = response.data.tfaKey;
        return {
          needsVerification: true,
          tfaKey: response.data.tfaKey
        };
      }

      if (response.data.accessToken) {
        this.setToken(response.data.accessToken);
        return {
          accessToken: response.data.accessToken,
          refreshToken: response.data.refreshToken
        };
      }

      throw new Error('Invalid login response');
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Login failed');
      }
      throw error;
    }
  }

  async verifyCode(code: string): Promise<LoginResponse> {
    if (!this.tfaKey) {
      throw new Error('No TFA key available');
    }

    try {
      const response = await this.client.post('/user/login/verify', {
        tfaKey: this.tfaKey,
        code: code
      });

      if (response.data.accessToken) {
        this.setToken(response.data.accessToken);
        this.tfaKey = null;
        return {
          accessToken: response.data.accessToken,
          refreshToken: response.data.refreshToken
        };
      }

      throw new Error('Invalid verification response');
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Verification failed');
      }
      throw error;
    }
  }

  async getDevices(): Promise<Device[]> {
    if (!this.token) {
      throw new Error('Not authenticated');
    }

    try {
      const response = await this.client.get('/iot-service/api/user/bind');
      return response.data.devices || [];
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Failed to fetch devices');
      }
      throw error;
    }
  }

  async getDeviceStatus(deviceId: string): Promise<any> {
    if (!this.token) {
      throw new Error('Not authenticated');
    }

    try {
      const response = await this.client.get(`/iot-service/api/user/device/${deviceId}`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Failed to fetch device status');
      }
      throw error;
    }
  }

  async getCameraCredentials(deviceId: string): Promise<{ username: string; password: string }> {
    if (!this.token) {
      throw new Error('Not authenticated');
    }

    try {
      const response = await this.client.get(`/iot-service/api/user/device/${deviceId}/camera`);
      return {
        username: response.data.username || 'bblp',
        password: response.data.accessCode || response.data.password
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Failed to fetch camera credentials');
      }
      throw error;
    }
  }

  isAuthenticated(): boolean {
    return this.token !== null;
  }
}
