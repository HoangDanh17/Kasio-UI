import {
  HubConnectionBuilder,
  LogLevel,
  type HubConnection,
} from '@microsoft/signalr';
import { API_BASE } from '@/api/client';

export function createRealtimeConnection(path: string): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(`${API_BASE}${path}`, { withCredentials: true })
    .withAutomaticReconnect([0, 2_000, 5_000, 10_000, 30_000])
    .configureLogging(LogLevel.Warning)
    .build();
}

export { HubConnectionState } from '@microsoft/signalr';
