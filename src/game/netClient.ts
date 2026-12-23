import type {
  ClientToServerMsg,
  NetMatchStatePayload,
  NetworkInfo,
  RoomStatePayload,
  RoomSummary,
  ServerToClientMsg,
} from './netTypes';
import type { ArenaId, FighterId, InputState } from './types';

export interface MultiplayerClientCallbacks {
  onConnectionChange?: (connected: boolean) => void;
  onRoomsList?: (rooms: RoomSummary[]) => void;
  onRoomState?: (room: RoomStatePayload) => void;
  onMatchStarted?: (room: RoomStatePayload) => void;
  onMatchState?: (payload: NetMatchStatePayload) => void;
  onOpponentLeft?: (name: string) => void;
  onError?: (message: string) => void;
  onLeft?: () => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private cb: MultiplayerClientCallbacks;
  private reconnectTimer: number | null = null;
  private manualClose = false;
  public connected = false;

  constructor(callbacks: MultiplayerClientCallbacks) {
    this.cb = callbacks;
  }

  public setCallbacks(callbacks: MultiplayerClientCallbacks): void {
    this.cb = callbacks;
  }

  public connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.manualClose = false;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
        this.cb.onConnectionChange?.(true);
        this.send({ type: 'room:list' });
      };

      ws.onmessage = (event) => {
        let msg: ServerToClientMsg;
        try {
          msg = JSON.parse(String(event.data)) as ServerToClientMsg;
        } catch {
          return;
        }
        switch (msg.type) {
          case 'rooms:list':
            this.cb.onRoomsList?.(msg.rooms);
            break;
          case 'room:state':
            this.cb.onRoomState?.(msg.room);
            break;
          case 'match:started':
            this.cb.onMatchStarted?.(msg.room);
            break;
          case 'match:state':
            this.cb.onMatchState?.(msg.payload);
            break;
          case 'room:opponent_left':
            this.cb.onOpponentLeft?.(msg.name);
            break;
          case 'room:error':
            this.cb.onError?.(msg.message);
            break;
          case 'room:left':
            this.cb.onLeft?.();
            break;
        }
      };

      ws.onclose = () => {
        this.connected = false;
        this.ws = null;
        this.cb.onConnectionChange?.(false);
        if (!this.manualClose && this.reconnectTimer === null) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.connect();
          }, 1800);
        }
      };

      ws.onerror = () => {
        this.connected = false;
      };
    } catch {
      this.connected = false;
      this.cb.onConnectionChange?.(false);
    }
  }

  private send(msg: ClientToServerMsg): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  public requestRooms(): void {
    this.send({ type: 'room:list' });
  }

  public createRoom(name: string, fighterId: FighterId, arena: ArenaId): void {
    this.send({ type: 'room:create', name, fighterId, arena });
  }

  public joinRoom(code: string, name: string, fighterId: FighterId): void {
    this.send({ type: 'room:join', code, name, fighterId });
  }

  public updateSelection(patch: { fighterId?: FighterId; arena?: ArenaId }): void {
    this.send({ type: 'room:update', ...patch });
  }

  public startMatch(): void {
    this.send({ type: 'room:start' });
  }

  public requestRematch(): void {
    this.send({ type: 'room:rematch' });
  }

  public leaveRoom(): void {
    this.send({ type: 'room:leave' });
  }

  public sendInput(input: InputState): void {
    this.send({ type: 'input:update', input });
  }

  public disconnect(): void {
    this.manualClose = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
    this.connected = false;
  }
}

export async function fetchNetworkInfo(): Promise<NetworkInfo | null> {
  try {
    const res = await fetch('/api/network-info');
    if (!res.ok) return null;
    return (await res.json()) as NetworkInfo;
  } catch {
    return null;
  }
}
