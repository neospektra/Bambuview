import { useState, useEffect } from 'react';
import { CameraFeed } from './CameraFeed';
import { apiClient } from '../services/apiClient';
import './PrinterCard.css';

interface Printer {
  dev_id: string;
  name: string;
  online: boolean;
  print_status: string;
  dev_model_name: string;
  dev_product_name: string;
}

interface PrinterCardProps {
  printer: Printer;
  status?: any;
}

export function PrinterCard({ printer, status }: PrinterCardProps) {
  const [cameraInfo, setCameraInfo] = useState<any>(null);
  const [showCamera, setShowCamera] = useState(true);

  useEffect(() => {
    loadCameraInfo();
  }, [printer.dev_id]);

  const loadCameraInfo = async () => {
    try {
      const info = await apiClient.getCameraInfo(printer.dev_id);
      setCameraInfo(info);
    } catch (err) {
      console.error(`Failed to load camera info for ${printer.dev_id}:`, err);
    }
  };

  const getStatusColor = () => {
    if (!printer.online) return 'var(--text-secondary)';
    if (status?.print?.gcode_state === 'RUNNING') return 'var(--success)';
    if (status?.print?.gcode_state === 'PAUSE') return 'var(--warning)';
    if (status?.print?.gcode_state === 'FAILED') return 'var(--error)';
    return 'var(--accent-primary)';
  };

  const getStatusText = () => {
    if (!printer.online) return 'Offline';
    if (!status) return 'Connecting...';
    return status.print?.gcode_state || 'Idle';
  };

  const getProgress = () => {
    if (!status?.print) return 0;
    return status.print.mc_percent || 0;
  };

  const getLayerInfo = () => {
    if (!status?.print) return null;
    const current = status.print.layer_num || 0;
    const total = status.print.total_layer_num || 0;
    if (total === 0) return null;
    return { current, total };
  };

  const getTimeRemaining = () => {
    if (!status?.print?.mc_remaining_time) return null;
    const minutes = status.print.mc_remaining_time;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const getNozzleTemp = () => {
    if (!status?.print) return null;
    const current = status.print.nozzle_temper || 0;
    const target = status.print.nozzle_target_temper || 0;
    return { current, target };
  };

  const getBedTemp = () => {
    if (!status?.print) return null;
    const current = status.print.bed_temper || 0;
    const target = status.print.bed_target_temper || 0;
    return { current, target };
  };

  const layerInfo = getLayerInfo();
  const timeRemaining = getTimeRemaining();
  const nozzleTemp = getNozzleTemp();
  const bedTemp = getBedTemp();
  const progress = getProgress();

  return (
    <div className="printer-card">
      <div className="printer-header">
        <div className="printer-info">
          <h3>{printer.name}</h3>
          <div className="printer-model">{printer.dev_model_name}</div>
        </div>
        <div className="printer-status" style={{ color: getStatusColor() }}>
          <div className="status-dot" style={{ backgroundColor: getStatusColor() }}></div>
          {getStatusText()}
        </div>
      </div>

      <div className="camera-container">
        {showCamera && cameraInfo ? (
          <CameraFeed cameraInfo={cameraInfo} />
        ) : (
          <div className="camera-placeholder">
            <p>Camera {showCamera ? 'Loading...' : 'Disabled'}</p>
          </div>
        )}
        <button
          className="camera-toggle"
          onClick={() => setShowCamera(!showCamera)}
        >
          {showCamera ? '📷 Hide' : '📷 Show'}
        </button>
      </div>

      <div className="printer-details">
        {progress > 0 && (
          <div className="progress-section">
            <div className="progress-header">
              <span>Progress</span>
              <span className="progress-value">{progress}%</span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        )}

        <div className="stats-grid">
          {layerInfo && (
            <div className="stat-item">
              <div className="stat-label">Layers</div>
              <div className="stat-value">{layerInfo.current}/{layerInfo.total}</div>
            </div>
          )}

          {timeRemaining && (
            <div className="stat-item">
              <div className="stat-label">Remaining</div>
              <div className="stat-value">{timeRemaining}</div>
            </div>
          )}

          {nozzleTemp && (
            <div className="stat-item">
              <div className="stat-label">Nozzle</div>
              <div className="stat-value">
                {nozzleTemp.current}°C
                {nozzleTemp.target > 0 && (
                  <span className="stat-target"> / {nozzleTemp.target}°C</span>
                )}
              </div>
            </div>
          )}

          {bedTemp && (
            <div className="stat-item">
              <div className="stat-label">Bed</div>
              <div className="stat-value">
                {bedTemp.current}°C
                {bedTemp.target > 0 && (
                  <span className="stat-target"> / {bedTemp.target}°C</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
