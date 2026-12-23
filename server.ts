import express from 'express';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { createEmptyInput, createSimulation, stepSimulation } from './src/game/engine';
import type {
  ClientToServerMsg,
  NetMatchStatePayload,
  RoomPlayerInfo,
  RoomStatePayload,
  RoomSummary,
  ServerToClientMsg,
} from './src/game/netTypes';
import type { ArenaId, FighterId, GameEvent, InputState, SimulationState } from './src/game/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const VALID_FIGHTERS = new Set<FighterId>(['zayan', 'meher', 'rook', 'vex']);
const VALID_ARENAS = new Set<ArenaId>(['rooftop', 'ridge', 'penthouse', 'harbor', 'colosseum']);

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 18);
  return cleaned || fallback;
}

function getLanAddresses(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const name of Object.keys(nets)) {
    for (const info of nets[name] ?? []) {
      if (info.family === 'IPv4' && !info.internal) {
        ips.push(info.address);
      }
    }
  }
  return ips;
}

interface ClientConn {
  id: string;
  ws: WebSocket;
  roomCode: string | null;
  slot: 'p1' | 'p2' | null;
}

interface EdgeLatchedInput {
  held: InputState;
  pending: Partial<InputState>;
}

function createLatched(): EdgeLatchedInput {
  return {
    held: createEmptyInput(),
    pending: {},
  };
}

const EDGE_KEYS: (keyof InputState)[] = [
  'lpJustPressed',
  'rpJustPressed',
  'lkJustPressed',
  'rkJustPressed',
  'throwJustPressed',
  'armLockJustPressed',
  'legLockJustPressed',
  'jumpJustPressed',
  'sidestepJustPressed',
  'dashFwdJustPressed',
  'dashBackJustPressed',
  'tauntJustPressed',
  'heatJustPressed',
  'rageJustPressed',
];

function mergeInput(latched: EdgeLatchedInput, incoming: InputState): void {
  latched.held.left = !!incoming.left;
  latched.held.right = !!incoming.right;
  latched.held.up = !!incoming.up;
  latched.held.down = !!incoming.down;
  latched.held.block = !!incoming.block;
  for (const k of EDGE_KEYS) {
    if (incoming[k]) latched.pending[k] = true;
  }
}

function consumeInput(latched: EdgeLatchedInput): InputState {
  const out: InputState = {
    left: latched.held.left,
    right: latched.held.right,
    up: latched.held.up,
    down: latched.held.down,
    block: latched.held.block,
    lpJustPressed: !!latched.pending.lpJustPressed,
    rpJustPressed: !!latched.pending.rpJustPressed,
    lkJustPressed: !!latched.pending.lkJustPressed,
    rkJustPressed: !!latched.pending.rkJustPressed,
    throwJustPressed: !!latched.pending.throwJustPressed,
    armLockJustPressed: !!latched.pending.armLockJustPressed,
    legLockJustPressed: !!latched.pending.legLockJustPressed,
    jumpJustPressed: !!latched.pending.jumpJustPressed,
    sidestepJustPressed: !!latched.pending.sidestepJustPressed,
    dashFwdJustPressed: !!latched.pending.dashFwdJustPressed,
    dashBackJustPressed: !!latched.pending.dashBackJustPressed,
    tauntJustPressed: !!latched.pending.tauntJustPressed,
    heatJustPressed: !!latched.pending.heatJustPressed,
    rageJustPressed: !!latched.pending.rageJustPressed,
  };
  latched.pending = {};
  return out;
}

interface Room {
  code: string;
  arena: ArenaId;
  status: 'lobby' | 'playing' | 'gameover';
  p1: ClientConn;
  p1Info: RoomPlayerInfo;
  p2: ClientConn | null;
  p2Info: RoomPlayerInfo | null;
  p1Input: EdgeLatchedInput;
  p2Input: EdgeLatchedInput;
  sim: SimulationState | null;
  tickHandle: NodeJS.Timeout | null;
  eventBuffer: GameEvent[];
  seq: number;
  lastBroadcastAt: number;
  lastTickAt: number;
  createdAt: number;
}

const rooms = new Map<string, Room>();
const allClients = new Set<ClientConn>();
let connCounter = 1;

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 64; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

function send(ws: WebSocket, msg: ServerToClientMsg): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function buildRoomSummaryList(): RoomSummary[] {
  const out: RoomSummary[] = [];
  for (const r of rooms.values()) {
    if (r.status === 'gameover' && !r.p2) continue;
    out.push({
      code: r.code,
      hostName: r.p1Info.name,
      p1Id: r.p1Info.fighterId,
      p2Id: r.p2Info?.fighterId ?? 'rook',
      arena: r.arena,
      players: r.p2 ? 2 : 1,
      status: r.status === 'playing' ? 'playing' : 'lobby',
    });
  }
  return out;
}

function broadcastRoomList(): void {
  const msg: ServerToClientMsg = { type: 'rooms:list', rooms: buildRoomSummaryList() };
  for (const c of allClients) {
    if (!c.roomCode) send(c.ws, msg);
  }
}

function makeRoomPayload(room: Room, yourSlot: 'p1' | 'p2'): RoomStatePayload {
  return {
    code: room.code,
    status: room.status,
    arena: room.arena,
    p1: { ...room.p1Info },
    p2: room.p2Info ? { ...room.p2Info } : null,
    yourSlot,
  };
}

function broadcastRoomState(room: Room): void {
  send(room.p1.ws, { type: 'room:state', room: makeRoomPayload(room, 'p1') });
  if (room.p2) {
    send(room.p2.ws, { type: 'room:state', room: makeRoomPayload(room, 'p2') });
  }
}

function stopRoomLoop(room: Room): void {
  if (room.tickHandle) {
    clearInterval(room.tickHandle);
    room.tickHandle = null;
  }
}

function startRoomMatch(room: Room): void {
  if (!room.p2 || !room.p2Info) return;
  stopRoomLoop(room);
  room.status = 'playing';
  room.p1Info.rematchReady = false;
  room.p2Info.rematchReady = false;
  room.p1Input = createLatched();
  room.p2Input = createLatched();
  room.eventBuffer = [];
  room.seq = 0;

  const sim = createSimulation('local_mp', room.p1Info.fighterId, room.p2Info.fighterId, room.arena, 1);
  room.sim = sim;
  room.lastTickAt = Date.now();
  room.lastBroadcastAt = 0;

  send(room.p1.ws, { type: 'match:started', room: makeRoomPayload(room, 'p1') });
  send(room.p2.ws, { type: 'match:started', room: makeRoomPayload(room, 'p2') });
  broadcastRoomList();

  room.tickHandle = setInterval(() => {
    if (!room.sim || room.status !== 'playing') {
      stopRoomLoop(room);
      return;
    }
    const now = Date.now();
    const dt = Math.min(Math.max((now - room.lastTickAt) / 1000, 0.004), 0.045);
    room.lastTickAt = now;

    const p1In = consumeInput(room.p1Input);
    const p2In = consumeInput(room.p2Input);
    stepSimulation(room.sim, p1In, dt, false, p2In);

    if (room.sim.events.length > 0) {
      room.eventBuffer.push(...room.sim.events);
    }

    const matchEnded = room.sim.roundPhase === 'match_over' && room.sim.lastSnapshot !== null;
    const due = now - room.lastBroadcastAt >= 33 || room.eventBuffer.length > 0 || matchEnded;
    if (due) {
      room.lastBroadcastAt = now;
      room.seq++;
      const payload: NetMatchStatePayload = {
        sim: room.sim,
        events: room.eventBuffer,
        snapshot: room.sim.lastSnapshot,
        seq: room.seq,
      };
      const msg: ServerToClientMsg = { type: 'match:state', payload };
      send(room.p1.ws, msg);
      if (room.p2) send(room.p2.ws, msg);
      room.eventBuffer = [];
    }

    if (matchEnded) {
      room.status = 'gameover';
      stopRoomLoop(room);
      broadcastRoomState(room);
      broadcastRoomList();
    }
  }, 16);
}

function removeClientFromRoom(client: ClientConn): void {
  const code = client.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  client.roomCode = null;
  client.slot = null;
  if (!room) return;

  stopRoomLoop(room);

  if (room.p1 === client) {
    if (room.p2) {
      // Promote P2 to host or notify and close cleanly
      const leavingName = room.p1Info.name;
      send(room.p2.ws, { type: 'room:opponent_left', name: leavingName });
      room.p1 = room.p2;
      room.p1.slot = 'p1';
      room.p1Info = {
        ...(room.p2Info ?? {
          slot: 'p1',
          name: 'Player 1',
          fighterId: 'zayan',
          connected: true,
          rematchReady: false,
        }),
        slot: 'p1',
        rematchReady: false,
      };
      room.p2 = null;
      room.p2Info = null;
      room.status = 'lobby';
      room.sim = null;
      broadcastRoomState(room);
    } else {
      rooms.delete(code);
    }
  } else if (room.p2 === client) {
    const leavingName = room.p2Info?.name ?? 'Player 2';
    room.p2 = null;
    room.p2Info = null;
    room.status = 'lobby';
    room.sim = null;
    room.p1Info.rematchReady = false;
    send(room.p1.ws, { type: 'room:opponent_left', name: leavingName });
    broadcastRoomState(room);
  }
  broadcastRoomList();
}

async function createServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/network-info', (_req, res) => {
    const lanIps = getLanAddresses();
    res.json({
      port: PORT,
      lanIps,
      urls: lanIps.map((ip) => `http://${ip}:${PORT}`),
    });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: buildRoomSummaryList() });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const client: ClientConn = {
      id: `c_${connCounter++}`,
      ws,
      roomCode: null,
      slot: null,
    };
    allClients.add(client);
    send(ws, { type: 'rooms:list', rooms: buildRoomSummaryList() });

    ws.on('message', (raw) => {
      let msg: ClientToServerMsg;
      try {
        msg = JSON.parse(String(raw)) as ClientToServerMsg;
      } catch {
        return;
      }

      if (msg.type === 'room:list') {
        send(ws, { type: 'rooms:list', rooms: buildRoomSummaryList() });
        return;
      }

      if (msg.type === 'room:create') {
        removeClientFromRoom(client);
        const fighterId: FighterId = VALID_FIGHTERS.has(msg.fighterId) ? msg.fighterId : 'zayan';
        const arena: ArenaId = VALID_ARENAS.has(msg.arena) ? msg.arena : 'rooftop';
        const code = generateRoomCode();
        const room: Room = {
          code,
          arena,
          status: 'lobby',
          p1: client,
          p1Info: {
            slot: 'p1',
            name: sanitizeName(msg.name, 'Player 1'),
            fighterId,
            connected: true,
            rematchReady: false,
          },
          p2: null,
          p2Info: null,
          p1Input: createLatched(),
          p2Input: createLatched(),
          sim: null,
          tickHandle: null,
          eventBuffer: [],
          seq: 0,
          lastBroadcastAt: 0,
          lastTickAt: 0,
          createdAt: Date.now(),
        };
        client.roomCode = code;
        client.slot = 'p1';
        rooms.set(code, room);
        broadcastRoomState(room);
        broadcastRoomList();
        return;
      }

      if (msg.type === 'room:join') {
        const code = String(msg.code ?? '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          send(ws, { type: 'room:error', message: `Room ${code || '?'} not found.` });
          return;
        }
        if (room.p2 && room.p2 !== client) {
          send(ws, { type: 'room:error', message: `Room ${code} is already full.` });
          return;
        }
        removeClientFromRoom(client);
        const fighterId: FighterId = VALID_FIGHTERS.has(msg.fighterId)
          ? msg.fighterId
          : room.p1Info.fighterId === 'rook'
            ? 'zayan'
            : 'rook';
        room.p2 = client;
        room.p2Info = {
          slot: 'p2',
          name: sanitizeName(msg.name, 'Player 2'),
          fighterId,
          connected: true,
          rematchReady: false,
        };
        room.status = 'lobby';
        client.roomCode = code;
        client.slot = 'p2';
        broadcastRoomState(room);
        broadcastRoomList();
        return;
      }

      if (msg.type === 'room:update') {
        if (!client.roomCode || !client.slot) return;
        const room = rooms.get(client.roomCode);
        if (!room || room.status === 'playing') return;
        if (msg.fighterId && VALID_FIGHTERS.has(msg.fighterId)) {
          if (client.slot === 'p1') room.p1Info.fighterId = msg.fighterId;
          else if (room.p2Info) room.p2Info.fighterId = msg.fighterId;
        }
        if (msg.arena && VALID_ARENAS.has(msg.arena) && client.slot === 'p1') {
          room.arena = msg.arena;
        }
        broadcastRoomState(room);
        broadcastRoomList();
        return;
      }

      if (msg.type === 'room:start') {
        if (!client.roomCode || client.slot !== 'p1') return;
        const room = rooms.get(client.roomCode);
        if (!room || !room.p2) {
          send(ws, { type: 'room:error', message: 'Waiting for Player 2 to join.' });
          return;
        }
        startRoomMatch(room);
        return;
      }

      if (msg.type === 'room:rematch') {
        if (!client.roomCode || !client.slot) return;
        const room = rooms.get(client.roomCode);
        if (!room || !room.p2 || !room.p2Info) return;
        if (client.slot === 'p1') room.p1Info.rematchReady = true;
        else room.p2Info.rematchReady = true;
        if (room.p1Info.rematchReady && room.p2Info.rematchReady) {
          startRoomMatch(room);
        } else {
          broadcastRoomState(room);
        }
        return;
      }

      if (msg.type === 'room:leave') {
        removeClientFromRoom(client);
        send(ws, { type: 'room:left' });
        send(ws, { type: 'rooms:list', rooms: buildRoomSummaryList() });
        return;
      }

      if (msg.type === 'input:update') {
        if (!client.roomCode || !client.slot || !msg.input) return;
        const room = rooms.get(client.roomCode);
        if (!room || room.status !== 'playing') return;
        if (client.slot === 'p1') mergeInput(room.p1Input, msg.input);
        else mergeInput(room.p2Input, msg.input);
      }
    });

    ws.on('close', () => {
      allClients.delete(client);
      removeClientFromRoom(client);
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname);
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    const ips = getLanAddresses();
    console.log(`Iron Crown server listening on http://localhost:${PORT}`);
    if (ips.length > 0) {
      console.log(`Wi-Fi / Hotspot LAN URLs: ${ips.map((ip) => `http://${ip}:${PORT}`).join(', ')}`);
    }
  });
}

void createServer();
