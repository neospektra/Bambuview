import { useEffect, useRef, useState } from 'react';
import './CameraFeed.css';

interface CameraInfo {
  deviceId: string;
  type: 'rtsp' | 'jpeg';
  ip: string;
  username: string;
  password: string;
  model: string;
}

interface CameraFeedProps {
  cameraInfo: CameraInfo;
}

export function CameraFeed({ cameraInfo }: CameraFeedProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (cameraInfo.type === 'jpeg') {
      startJPEGStream();
    } else {
      showRTSPInfo();
    }

    return () => {
      // Cleanup
    };
  }, [cameraInfo]);

  const startJPEGStream = async () => {
    // For JPEG streaming, we would implement a continuous fetch of JPEG frames
    // This is a placeholder that shows the concept
    setIsLoading(false);
    setError('JPEG streaming requires backend proxy implementation');
  };

  const showRTSPInfo = () => {
    setIsLoading(false);
    setError(null);
  };

  if (error) {
    return (
      <div className="camera-feed">
        <div className="camera-error">
          <p>{error}</p>
          <div className="camera-info">
            <p><strong>Model:</strong> {cameraInfo.model}</p>
            <p><strong>Type:</strong> {cameraInfo.type.toUpperCase()}</p>
            {cameraInfo.type === 'rtsp' && (
              <div className="rtsp-info">
                <p><strong>RTSP URL:</strong></p>
                <code>
                  rtsp://{cameraInfo.username}:{cameraInfo.password}@{cameraInfo.ip}:8554/streaming/live/1
                </code>
                <p className="info-note">
                  Use VLC or another RTSP player to view the stream directly
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="camera-feed">
        <div className="camera-loading">
          <div className="spinner"></div>
          <p>Loading camera feed...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="camera-feed">
      {cameraInfo.type === 'rtsp' ? (
        <div className="rtsp-preview">
          <div className="rtsp-placeholder">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <p>{cameraInfo.model}</p>
            <small>RTSP Stream Available</small>
          </div>
          <div className="rtsp-url">
            <code>
              rtsp://{cameraInfo.username}:***@{cameraInfo.ip}:8554/streaming/live/1
            </code>
          </div>
        </div>
      ) : (
        <canvas ref={canvasRef} className="camera-canvas" />
      )}
    </div>
  );
}
