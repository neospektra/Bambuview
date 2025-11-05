import { useState, useEffect } from 'react';
import { apiClient } from '../services/apiClient';
import { wsClient } from '../services/websocketClient';
import { PrinterCard } from './PrinterCard';
import './Dashboard.css';

interface Printer {
  dev_id: string;
  name: string;
  online: boolean;
  print_status: string;
  dev_model_name: string;
  dev_product_name: string;
}

interface DashboardProps {
  onLogout: () => void;
}

export function Dashboard({ onLogout }: DashboardProps) {
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [printerStatuses, setPrinterStatuses] = useState<Map<string, any>>(new Map());

  useEffect(() => {
    loadPrinters();
    wsClient.connect();

    // Listen for printer updates
    const handlePrinterUpdate = (data: any) => {
      setPrinterStatuses(prev => new Map(prev.set(data.deviceId, data.data)));
    };

    wsClient.on('printerStatus', handlePrinterUpdate);

    return () => {
      wsClient.off('printerStatus', handlePrinterUpdate);
      wsClient.disconnect();
    };
  }, []);

  const loadPrinters = async () => {
    try {
      setIsLoading(true);
      const printersData = await apiClient.getPrinters();
      setPrinters(printersData);

      // Auto-connect to all printers
      for (const printer of printersData) {
        try {
          await apiClient.connectPrinter(printer.dev_id);
        } catch (err) {
          console.error(`Failed to connect printer ${printer.dev_id}:`, err);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load printers');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading printers...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-error">
        <p>{error}</p>
        <button onClick={loadPrinters} className="btn-primary">Retry</button>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>Bambuview</h1>
          <div className="header-actions">
            <button onClick={loadPrinters} className="btn-secondary">
              Refresh
            </button>
            <button onClick={onLogout} className="btn-secondary">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-content">
        {printers.length === 0 ? (
          <div className="empty-state">
            <h2>No Printers Found</h2>
            <p>No Bambu printers are connected to your account.</p>
          </div>
        ) : (
          <div className="printers-grid">
            {printers.map((printer) => (
              <PrinterCard
                key={printer.dev_id}
                printer={printer}
                status={printerStatuses.get(printer.dev_id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
