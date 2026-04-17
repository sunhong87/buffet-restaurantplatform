import { useEffect, useRef, useState } from 'react';

export interface TableStatusEvent {
  table_id: number;
  status: 'Available' | 'Occupied' | 'Needs_Cleaning';
}

const WS_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8082/api/v1')
  .replace(/^http/, 'ws')
  .replace('/api/v1', '') + '/ws';

export function useRealtimeSocket(): TableStatusEvent | null {
  const [lastEvent, setLastEvent] = useState<TableStatusEvent | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    function connect() {
      const socket = new WebSocket(WS_URL);
      wsRef.current = socket;

      socket.onmessage = (event) => {
        try {
          const data: TableStatusEvent = JSON.parse(event.data);
          setLastEvent(data);
        } catch {
          // ignore malformed messages
        }
      };

      socket.onclose = () => {
        reconnectTimer.current = setTimeout(connect, 3000);
      };
    }

    connect();

    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, []);

  return lastEvent;
}
