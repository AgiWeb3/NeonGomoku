import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import { v4 as uuidv4 } from "uuid";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Database Setup
const db = new Database("gomoku.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS players (
    id TEXT PRIMARY KEY,
    username TEXT,
    wins INTEGER DEFAULT 0,
    losses INTEGER DEFAULT 0,
    playtime INTEGER DEFAULT 0,
    rating INTEGER DEFAULT 1000
  );
`);

const getPlayer = db.prepare("SELECT * FROM players WHERE id = ?");
const createPlayer = db.prepare("INSERT OR IGNORE INTO players (id, username) VALUES (?, ?)");
const updatePlayerStats = db.prepare(`
  UPDATE players 
  SET wins = wins + ?, losses = losses + ?, playtime = playtime + ?, rating = ?
  WHERE id = ?
`);
const getLeaderboard = db.prepare("SELECT username, wins, rating FROM players ORDER BY rating DESC LIMIT 10");

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer);
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/player", (req, res) => {
    const { id, username } = req.body;
    if (!id || !username) return res.status(400).json({ error: "Missing fields" });
    createPlayer.run(id, username);
    const player = getPlayer.get(id);
    res.json(player);
  });

  app.get("/api/leaderboard", (req, res) => {
    const leaders = getLeaderboard.all();
    res.json(leaders);
  });

  // Socket.io Game Logic
  const rooms = new Map(); // roomId -> { players: [], board: [], turn: playerIndex }

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join_room", ({ roomId, playerId, username }) => {
      if (!rooms.has(roomId)) {
        rooms.set(roomId, { 
          id: roomId,
          players: [], 
          board: {}, // sparse map "x,y" -> "b" | "w"
          turn: 0, // 0 = black (first player), 1 = white
          status: "waiting"
        });
      }

      const room = rooms.get(roomId);
      
      if (room.players.length >= 2) {
        socket.emit("error", "Room is full");
        return;
      }

      const playerColor = room.players.length === 0 ? "black" : "white";
      const player = { id: playerId, socketId: socket.id, username, color: playerColor };
      room.players.push(player);
      socket.join(roomId);

      io.to(roomId).emit("room_update", { 
        players: room.players, 
        status: room.players.length === 2 ? "playing" : "waiting" 
      });

      if (room.players.length === 2) {
        io.to(roomId).emit("game_start", { turn: room.players[0].id });
      }
    });

    socket.on("make_move", ({ roomId, x, y, playerId }) => {
      const room = rooms.get(roomId);
      if (!room || room.status !== "playing") return;

      const playerIndex = room.players.findIndex(p => p.id === playerId);
      if (playerIndex !== room.turn) return; // Not your turn

      const key = `${x},${y}`;
      if (room.board[key]) return; // Occupied

      const color = room.players[playerIndex].color;
      room.board[key] = color;
      
      // Check win
      const win = checkWin(room.board, x, y, color);
      
      io.to(roomId).emit("move_made", { x, y, color, nextTurn: room.players[(room.turn + 1) % 2].id });

      if (win) {
        room.status = "finished";
        io.to(roomId).emit("game_over", { winner: playerId });
        
        // Update stats (simplified ELO-like)
        const winner = room.players[playerIndex];
        const loser = room.players[(playerIndex + 1) % 2];
        
        // In a real app, calculate rating delta based on current ratings
        updatePlayerStats.run(1, 0, 300, 10, winner.id); // +10 rating
        updatePlayerStats.run(0, 1, 300, -10, loser.id); // -10 rating
        
        rooms.delete(roomId); // Cleanup
      } else {
        room.turn = (room.turn + 1) % 2;
      }
    });

    socket.on("disconnect", () => {
      // Handle disconnects (auto-forfeit, etc.)
      // For simplicity, just remove from rooms
      for (const [roomId, room] of rooms.entries()) {
        const playerIndex = room.players.findIndex(p => p.socketId === socket.id);
        if (playerIndex !== -1) {
          room.players.splice(playerIndex, 1);
          io.to(roomId).emit("player_left");
          rooms.delete(roomId);
          break;
        }
      }
    });
  });

  // Vite Middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.join(__dirname, "dist")));
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

// Helper: Check Win (5 in a row)
function checkWin(board: Record<string, string>, x: number, y: number, color: string) {
  const directions = [
    [1, 0], [0, 1], [1, 1], [1, -1]
  ];

  for (const [dx, dy] of directions) {
    let count = 1;
    // Check forward
    for (let i = 1; i < 5; i++) {
      if (board[`${x + i * dx},${y + i * dy}`] === color) count++;
      else break;
    }
    // Check backward
    for (let i = 1; i < 5; i++) {
      if (board[`${x - i * dx},${y - i * dy}`] === color) count++;
      else break;
    }
    if (count >= 5) return true;
  }
  return false;
}

startServer();
