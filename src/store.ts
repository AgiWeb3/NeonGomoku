import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { v4 as uuidv4 } from 'uuid';
import { getBestMove, Difficulty } from './utils/ai';

interface Player {
  id: string;
  username: string;
  color?: 'black' | 'white';
}

interface GameState {
  socket: Socket | null;
  isConnected: boolean;
  player: Player | null;
  opponent: Player | null;
  roomId: string | null;
  gameStatus: 'menu' | 'waiting' | 'playing' | 'finished';
  board: Record<string, 'black' | 'white'>;
  currentTurn: string | null; // playerId
  winner: string | null;
  gameMode: 'pve' | 'pvp' | 'local';
  viewMode: '2d' | '2.5d' | '3d';
  aiDifficulty: Difficulty;
  pendingMove: { x: number, y: number } | null;
  
  // Actions
  initSocket: () => void;
  setPlayer: (username: string) => void;
  createRoom: (mode: 'pvp' | 'pve' | 'local', difficulty?: Difficulty) => void;
  joinRoom: (roomId: string) => void;
  setPendingMove: (move: { x: number, y: number } | null) => void;
  confirmMove: () => void;
  makeMove: (x: number, y: number) => void;
  resetGame: () => void;
  setViewMode: (mode: '2d' | '2.5d' | '3d') => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  socket: null,
  isConnected: false,
  player: null,
  opponent: null,
  roomId: null,
  gameStatus: 'menu',
  board: {},
  currentTurn: null,
  winner: null,
  gameMode: 'pvp',
  viewMode: '3d',
  aiDifficulty: 'medium',
  pendingMove: null,

  initSocket: () => {
    if (get().socket) return;
    const socket = io();
    
    socket.on('connect', () => set({ isConnected: true }));
    socket.on('disconnect', () => set({ isConnected: false }));
    
    socket.on('room_update', ({ players, status }) => {
      const currentPlayer = get().player;
      const opponent = players.find((p: any) => p.id !== currentPlayer?.id);
      // Update self with color if assigned
      const self = players.find((p: any) => p.id === currentPlayer?.id);
      
      set({ 
        opponent: opponent || null, 
        gameStatus: status,
        player: self ? { ...currentPlayer!, ...self } : currentPlayer
      });
    });

    socket.on('game_start', ({ turn }) => {
      set({ gameStatus: 'playing', currentTurn: turn, board: {}, winner: null });
    });

    socket.on('move_made', ({ x, y, color, nextTurn }) => {
      set((state) => ({
        board: { ...state.board, [`${x},${y}`]: color },
        currentTurn: nextTurn
      }));
    });

    socket.on('game_over', ({ winner }) => {
      set({ gameStatus: 'finished', winner });
    });

    socket.on('player_left', () => {
      set({ gameStatus: 'finished', opponent: null, winner: 'disconnect' });
    });

    set({ socket });
  },

  setPlayer: (username: string) => {
    let id = localStorage.getItem('gomoku_player_id');
    if (!id) {
      id = uuidv4();
      localStorage.setItem('gomoku_player_id', id);
    }
    // Register with server
    fetch('/api/player', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, username })
    });
    set({ player: { id, username } });
  },

  createRoom: (mode, difficulty = 'medium') => {
    const { socket, player } = get();
    const roomId = uuidv4().slice(0, 6).toUpperCase();
    set({ roomId, gameMode: mode, board: {}, winner: null, aiDifficulty: difficulty });

    if (mode === 'pvp') {
      socket?.emit('join_room', { roomId, playerId: player?.id, username: player?.username });
    } else if (mode === 'pve') {
      // Local setup for PvE
      set({ 
        gameStatus: 'playing', 
        player: { ...player!, color: 'black' },
        currentTurn: player?.id,
        opponent: { id: 'ai', username: `AI Bot (${difficulty})`, color: 'white' }
      });
    }
  },

  joinRoom: (roomId) => {
    const { socket, player } = get();
    set({ roomId, gameMode: 'pvp', board: {}, winner: null, pendingMove: null });
    socket?.emit('join_room', { roomId, playerId: player?.id, username: player?.username });
  },

  setPendingMove: (move) => set({ pendingMove: move }),

  confirmMove: () => {
    const { pendingMove, makeMove } = get();
    if (pendingMove) {
      makeMove(pendingMove.x, pendingMove.y);
      set({ pendingMove: null });
    }
  },

  makeMove: (x, y) => {
    const { socket, roomId, player, gameMode, board, currentTurn, gameStatus, aiDifficulty } = get();
    
    if (gameStatus !== 'playing') return;
    if (board[`${x},${y}`]) return;

    // Clear pending move
    set({ pendingMove: null });

    if (gameMode === 'pvp') {
      if (currentTurn !== player?.id) return;
      socket?.emit('make_move', { roomId, x, y, playerId: player?.id });
    } else {
      // Local Logic (PvE)
      // 1. Player Move
      if (currentTurn !== player?.id) return;
      
      const newBoard = { ...board, [`${x},${y}`]: 'black' as const };
      set({ board: newBoard, currentTurn: 'ai' });
      
      if (checkWinLocal(newBoard, x, y, 'black')) {
        set({ gameStatus: 'finished', winner: player?.id });
        return;
      }

      // 2. AI Move
      // Use setTimeout to prevent freezing UI and simulate thinking time
      setTimeout(() => {
        // Re-get state in case it changed
        const currentBoard = get().board;
        if (get().gameStatus !== 'playing') return;

        const aiMove = getBestMove(currentBoard, aiDifficulty, 'white');
        
        if (aiMove) {
          const aiBoard = { ...currentBoard, [`${aiMove.x},${aiMove.y}`]: 'white' as const };
          set({ board: aiBoard, currentTurn: player?.id });
          if (checkWinLocal(aiBoard, aiMove.x, aiMove.y, 'white')) {
            set({ gameStatus: 'finished', winner: 'ai' });
          }
        }
      }, 100); // Small delay for UX
    }
  },

  setPendingMove: (move) => set({ pendingMove: move }),

  confirmMove: () => {
    const { pendingMove, makeMove } = get();
    if (pendingMove) {
      makeMove(pendingMove.x, pendingMove.y);
    }
  },

  resetGame: () => {
    set({ 
      gameStatus: 'menu', 
      roomId: null, 
      board: {}, 
      winner: null, 
      opponent: null 
    });
  },

  setViewMode: (mode) => set({ viewMode: mode }),
}));

// Local Helpers
function checkWinLocal(board: Record<string, string>, x: number, y: number, color: string) {
  const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (const [dx, dy] of directions) {
    let count = 1;
    for (let i = 1; i < 5; i++) if (board[`${x + i * dx},${y + i * dy}`] === color) count++; else break;
    for (let i = 1; i < 5; i++) if (board[`${x - i * dx},${y - i * dy}`] === color) count++; else break;
    if (count >= 5) return true;
  }
  return false;
}
