# Bambuview

Multi-camera viewer for Bambu Labs 3D printers that connects via the cloud and displays camera feeds and job progression from one web page.

![Bambuview Screenshot](docs/screenshot.png)

## Features

- 🎥 **Multi-Camera View**: Monitor multiple Bambu printers simultaneously
- ☁️ **Cloud Connection**: Connect via Bambu Cloud API (no local network required)
- 📊 **Real-time Status**: Live job progress, temperatures, and layer information
- 🔄 **Auto Updates**: WebSocket-based real-time printer status updates
- 🎨 **Modern UI**: Clean, dark-themed interface optimized for monitoring
- 🔐 **Secure Authentication**: Login with your Bambu account (supports 2FA)

## Supported Printers

- Bambu X1 Series (X1, X1 Carbon) - RTSP camera support
- Bambu P1 Series - JPEG streaming support
- Bambu A1 Series - JPEG streaming support

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Bambu Labs account with registered printers
- Your printers must be connected to Bambu Cloud

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/Bambuview.git
   cd Bambuview
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Configure environment variables**
   ```bash
   cp backend/.env.example backend/.env
   ```

   Edit `backend/.env` if needed (optional - you can login via the UI):
   ```env
   PORT=3001
   WS_PORT=3002
   CORS_ORIGIN=http://localhost:5173
   ```

4. **Start the application**
   ```bash
   npm run dev
   ```

5. **Open your browser**

   Navigate to `http://localhost:5173` and login with your Bambu account.

## Architecture

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│                 │         │                  │         │                 │
│  React Frontend │◄────────┤  Express Backend │◄────────┤  Bambu Cloud    │
│  (Port 5173)    │         │  (Port 3001)     │         │  API            │
│                 │         │                  │         │                 │
└────────┬────────┘         └────────┬─────────┘         └─────────────────┘
         │                           │
         │  WebSocket                │  MQTT
         │  (Port 3002)              │
         │                           │
         └───────────────────────────┤
                                     │
                              ┌──────▼───────┐
                              │              │
                              │   Printers   │
                              │   (via MQTT) │
                              │              │
                              └──────────────┘
```

### Technology Stack

**Frontend:**
- React 18 with TypeScript
- Vite for fast development
- WebSocket for real-time updates
- Responsive CSS Grid layout

**Backend:**
- Node.js + Express
- TypeScript
- MQTT.js for printer communication
- WebSocket Server for real-time updates
- Axios for Bambu Cloud API

## Usage

### Login

1. Enter your Bambu Labs account email and password
2. If you have 2FA enabled, enter the verification code from your email
3. Your credentials are used to obtain an access token and are not stored

### Viewing Printers

- All printers connected to your Bambu account will automatically appear
- Each printer card shows:
  - Camera feed (RTSP URL for X1 series)
  - Current status (Idle, Running, Paused, etc.)
  - Print progress percentage
  - Current/total layers
  - Time remaining
  - Nozzle and bed temperatures
  - Target temperatures

### Camera Feeds

- **X1 Series**: RTSP stream URL is provided. Use VLC or another RTSP player for live viewing
- **P1/A1 Series**: JPEG streaming (requires additional backend proxy implementation)
- Toggle camera visibility with the camera button on each card

### Real-time Updates

- Status updates are pushed automatically via WebSocket
- No need to refresh the page
- Printers reconnect automatically if connection is lost

## Camera Viewing Options

### For X1 Series (RTSP)

The RTSP URL format is:
```
rtsp://bblp:access_code@printer_ip:8554/streaming/live/1
```

**Option 1: VLC Media Player**
1. Open VLC
2. Media → Open Network Stream
3. Enter the RTSP URL shown in the app
4. Click Play

**Option 2: ffplay (FFmpeg)**
```bash
ffplay "rtsp://bblp:password@ip:8554/streaming/live/1"
```

**Option 3: OBS Studio**
1. Add Source → Media Source
2. Uncheck "Local File"
3. Enter RTSP URL
4. Click OK

### For P1/A1 Series (JPEG)

JPEG streaming requires backend proxy implementation for continuous frame updates. This is currently a placeholder feature.

## Development

### Project Structure

```
Bambuview/
├── backend/
│   ├── src/
│   │   ├── index.ts              # Express server setup
│   │   └── services/
│   │       ├── bambuCloudAPI.ts  # Bambu Cloud API client
│   │       ├── printerManager.ts # MQTT printer connections
│   │       └── websocketHandler.ts # WebSocket server
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/           # React components
│   │   │   ├── Login.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── PrinterCard.tsx
│   │   │   └── CameraFeed.tsx
│   │   ├── services/             # API clients
│   │   │   ├── apiClient.ts
│   │   │   └── websocketClient.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
└── package.json
```

### Available Scripts

**Root Level:**
- `npm run dev` - Start both backend and frontend in development mode
- `npm run build` - Build both backend and frontend
- `npm run start` - Start production server

**Backend:**
- `npm run dev:backend` - Start backend dev server
- `npm run build:backend` - Build backend TypeScript

**Frontend:**
- `npm run dev:frontend` - Start frontend dev server
- `npm run build:frontend` - Build frontend for production

### API Endpoints

**Authentication:**
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/verify` - Verify 2FA code
- `POST /api/auth/token` - Set authentication token

**Printers:**
- `GET /api/printers` - Get all printers
- `GET /api/printers/:id/status` - Get printer status
- `POST /api/printers/:id/connect` - Connect to printer MQTT
- `POST /api/printers/:id/disconnect` - Disconnect from printer
- `GET /api/printers/:id/camera` - Get camera information

**WebSocket Events:**
- `connected` - Connection established
- `printerStatus` - Real-time printer status update
- `ping/pong` - Keep-alive

## Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

## Troubleshooting

### Cannot connect to printers

- Ensure your printers are online and connected to Bambu Cloud
- Check that you're logged in with the correct Bambu account
- Verify your network allows MQTT connections (port 8883)

### Camera feed not working

- X1 Series: Copy the RTSP URL and use VLC or another player
- P1/A1 Series: JPEG streaming requires additional implementation
- Check printer settings to ensure camera is enabled

### 2FA verification fails

- Ensure you're entering the code from your most recent email
- Codes expire after a few minutes
- Try requesting a new code by logging in again

### WebSocket disconnects

- This is normal and the app will reconnect automatically
- Check backend logs for connection errors
- Ensure firewall allows WebSocket connections

## Security Notes

- Your Bambu account credentials are only used to obtain an access token
- Tokens are stored in browser localStorage
- Use HTTPS in production
- Never commit `.env` files with real credentials
- Access codes for printers are transmitted securely

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - see LICENSE file for details

## Acknowledgments

- [Bambu Lab Cloud API Documentation](https://github.com/coelacant1/Bambu-Lab-Cloud-API) - Community reverse-engineered API docs
- Bambu Labs for creating amazing 3D printers
- The open-source community for MQTT and WebSocket libraries

## Roadmap

- [ ] Implement JPEG frame streaming for P1/A1 series
- [ ] Add support for sending print jobs
- [ ] Printer grouping and favorites
- [ ] Historical print statistics
- [ ] Mobile app version
- [ ] Notifications for print completion/errors
- [ ] Multi-user support
- [ ] Custom dashboard layouts

## Support

If you encounter any issues or have questions:
- Open an issue on GitHub
- Check existing issues for solutions
- Review the Bambu Labs community forums

---

**Note**: This is an unofficial third-party application and is not affiliated with or endorsed by Bambu Lab.
