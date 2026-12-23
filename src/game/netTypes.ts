import type { ArenaId, FighterId, GameEvent, InputState, MatchSnapshot, SimulationState } from './types';

export interface NetworkInfo {
  port: number;
  urls: string[];
  lanIps: string[];
}

export interface RoomSummary {
  code: string;
  hostName: string;
  p1Id: FighterId;
  p2Id: FighterId;
  arena: ArenaId;
  players: number;
  status: 'lobby' | 'playing';
}

export interface RoomPlayerInfo {
  slot: 'p1' | 'p2';
  name: string;
  fighterId: FighterId;
  connected: boolean;
  rematchReady: boolean;
}

export interface RoomStatePayload {
  code: string;
  status: 'lobby' | 'playing' | 'gameover';
  arena: ArenaId;
  p1: RoomPlayerInfo;
  p2: RoomPlayerInfo | null;
  yourSlot: 'p1' | 'p2';
}

export interface NetMatchStatePayload {
  sim: SimulationState;
  events: GameEvent[];
  snapshot: MatchSnapshot | null;
  seq: number;
}

export type ClientToServerMsg =
  | { type: 'room:list' }
  | { type: 'room:create'; name: string; fighterId: FighterId; arena: ArenaId }
  | { type: 'room:join'; code: string; name: string; fighterId: FighterId }
  | { type: 'room:update'; fighterId?: FighterId; arena?: ArenaId }
  | { type: 'room:start' }
  | { type: 'room:rematch' }
  | { type: 'room:leave' }
  | { type: 'input:update'; input: InputState };

export type ServerToClientMsg =
  | { type: 'rooms:list'; rooms: RoomSummary[] }
  | { type: 'room:state'; room: RoomStatePayload }
  | { type: 'room:error'; message: string }
  | { type: 'room:left' }
  | { type: 'room:opponent_left'; name: string }
  | { type: 'match:started'; room: RoomStatePayload }
  | { type: 'match:state'; payload: NetMatchStatePayload };
