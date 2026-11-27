import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AgentId,
  ArtifactFile,
  ClientCommand,
  ServerEvent,
  SimulationSnapshot,
} from '@shared/types';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error';

export function useSimuOfficeSocket() {
  const [snapshot, setSnapshot] = useState<SimulationSnapshot | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [lastError, setLastError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);

  const connect = useCallback(() => {
    setConnectionState('connecting');
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      retryCountRef.current = 0;
      setConnectionState('connected');
      setLastError(null);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as ServerEvent;
        if (msg.type === 'snapshot') {
          setSnapshot(msg.payload);
        } else if (msg.type === 'tick_positions') {
          setSnapshot((prev) => {
            if (!prev) return prev;
            const nextAgents = { ...prev.agents };
            for (const id of Object.keys(msg.payload.agents) as AgentId[]) {
              nextAgents[id] = {
                ...nextAgents[id],
                ...msg.payload.agents[id],
              };
            }
            const ambientUpdateMap = new Map(
              msg.payload.ambientEmployees.map((e) => [e.id, e])
            );
            const nextAmbient = prev.ambientEmployees.map((emp) => {
              const delta = ambientUpdateMap.get(emp.id);
              return delta ? { ...emp, ...delta } : emp;
            });
            return {
              ...prev,
              agents: nextAgents,
              ambientEmployees: nextAmbient,
              tickCount: msg.payload.tickCount,
            };
          });
        } else if (msg.type === 'error') {
          setLastError(msg.message);
        }
      } catch {
        setLastError('Gagal memproses pembaruan server.');
      }
    };

    ws.onerror = () => {
      if (retryCountRef.current >= 2) {
        setConnectionState('error');
        setLastError('Koneksi WebSocket ke Brain Server bermasalah.');
      }
    };

    ws.onclose = () => {
      retryCountRef.current += 1;
      setConnectionState('disconnected');
      wsRef.current = null;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      reconnectTimerRef.current = window.setTimeout(() => {
        connect();
      }, 1500);
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, [connect]);

  const sendCommand = useCallback((cmd: ClientCommand) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(cmd));
    } else {
      setLastError('Server belum terhubung. Mencoba menyambung ulang...');
    }
  }, []);

  const fetchArtifactContent = useCallback(
    async (artifactId: string): Promise<{ artifact: ArtifactFile; content: string } | null> => {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(artifactId)}`);
      if (!res.ok) return null;
      return (await res.json()) as { artifact: ArtifactFile; content: string };
    },
    []
  );

  return {
    snapshot,
    connectionState,
    lastError,
    sendCommand,
    fetchArtifactContent,
    retryConnect: connect,
  };
}
