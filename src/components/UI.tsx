import { useEffect, useState } from 'react';
import { useGameStore } from '../store';
import { motion, AnimatePresence } from 'motion/react';
import { User, Trophy, Users, Monitor, Box, Layers, Grid3X3, Check, X, Zap, Cpu, Globe } from 'lucide-react';
import clsx from 'clsx';

export default function UI() {
  const { 
    gameStatus, player, opponent, currentTurn, winner, roomId, 
    setPlayer, createRoom, joinRoom, resetGame, viewMode, setViewMode,
    pendingMove, confirmMove, setPendingMove
  } = useGameStore();

  const [usernameInput, setUsernameInput] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showDifficultySelect, setShowDifficultySelect] = useState(false);

  useEffect(() => {
    if (showLeaderboard) {
      fetch('/api/leaderboard')
        .then(res => res.json())
        .then(data => setLeaderboard(data));
    }
  }, [showLeaderboard]);

  // Login Screen
  if (!player) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/90 backdrop-blur-md cyber-grid scanline">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, type: "spring" }}
          className="relative bg-black/80 border border-cyan-500/30 p-10 rounded-none shadow-[0_0_50px_rgba(6,182,212,0.15)] max-w-md w-full box-neon-cyan"
        >
          {/* Corner Accents */}
          <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-cyan-400" />
          <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-cyan-400" />
          <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-cyan-400" />
          <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-cyan-400" />

          <h1 className="text-5xl font-display font-black text-center mb-2 tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 text-neon-cyan">
            NEON
          </h1>
          <h2 className="text-3xl font-display font-bold text-center mb-8 tracking-[0.2em] text-white/90">
            GOMOKU
          </h2>

          <div className="space-y-6">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <User className="text-cyan-500/70" size={20} />
              </div>
              <input
                type="text"
                placeholder="IDENTITY_CODE"
                className="w-full bg-black/50 border border-cyan-900/50 rounded-none px-12 py-4 text-cyan-100 placeholder-cyan-900/50 focus:outline-none focus:border-cyan-500 focus:shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all font-mono tracking-wider uppercase"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
              />
            </div>
            <button
              onClick={() => usernameInput && setPlayer(usernameInput)}
              className="w-full bg-cyan-600/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-300 font-display font-bold py-4 rounded-none hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all tracking-widest uppercase group relative overflow-hidden"
            >
              <span className="relative z-10">Initialize Link</span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-400/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Difficulty Selection Modal
  if (showDifficultySelect) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80 backdrop-blur-md cyber-grid">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-black/90 border border-zinc-800 p-8 max-w-sm w-full box-neon-purple relative"
        >
           <div className="absolute -top-1 -left-1 w-3 h-3 bg-purple-500" />
           <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500" />
           <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-purple-500" />
           <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-purple-500" />

          <h2 className="text-2xl font-display font-bold text-white mb-6 text-center text-neon-purple tracking-wider">SELECT DIFFICULTY</h2>
          <div className="space-y-4">
            {[
              { id: 'easy', label: 'EASY', desc: 'Simulation Level 1', color: 'green' },
              { id: 'medium', label: 'MEDIUM', desc: 'Simulation Level 2', color: 'yellow' },
              { id: 'hard', label: 'HARD', desc: 'Simulation Level 3', color: 'red' }
            ].map((diff) => (
              <button 
                key={diff.id}
                onClick={() => { createRoom('pve', diff.id as any); setShowDifficultySelect(false); }}
                className={clsx(
                  "w-full p-4 border transition-all font-display font-bold tracking-wider text-left relative overflow-hidden group",
                  diff.color === 'green' ? "border-green-500/30 text-green-400 hover:bg-green-500/10 hover:border-green-400" :
                  diff.color === 'yellow' ? "border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10 hover:border-yellow-400" :
                  "border-red-500/30 text-red-400 hover:bg-red-500/10 hover:border-red-400"
                )}
              >
                <div className="flex justify-between items-center relative z-10">
                  <span>{diff.label}</span>
                  <Cpu size={16} className="opacity-50" />
                </div>
                <div className="text-xs font-mono opacity-60 mt-1 relative z-10">{diff.desc}</div>
                <div className={clsx("absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity", 
                  diff.color === 'green' ? "bg-green-500" : diff.color === 'yellow' ? "bg-yellow-500" : "bg-red-500"
                )} />
              </button>
            ))}
          </div>
          <button 
            onClick={() => setShowDifficultySelect(false)}
            className="w-full mt-6 py-3 text-zinc-500 hover:text-white transition-colors font-mono text-sm uppercase tracking-widest hover:text-neon-cyan"
          >
            [ Cancel Sequence ]
          </button>
        </motion.div>
      </div>
    );
  }

  // Main Menu
  if (gameStatus === 'menu') {
    return (
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-auto cyber-grid scanline">
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-black/90 border border-zinc-800 p-8 max-w-lg w-full relative overflow-hidden box-neon-cyan shadow-2xl"
        >
          {/* Header */}
          <div className="flex justify-between items-center mb-10 border-b border-white/10 pb-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-cyan-900/20 border border-cyan-500/50 flex items-center justify-center font-display font-bold text-xl text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.3)]">
                {player.username[0].toUpperCase()}
              </div>
              <div>
                <div className="text-[10px] text-cyan-500/70 font-mono uppercase tracking-widest mb-1">OPERATOR</div>
                <div className="font-bold text-white font-display tracking-wide text-lg">{player.username}</div>
              </div>
            </div>
            <button 
              onClick={() => setShowLeaderboard(!showLeaderboard)}
              className="p-3 hover:bg-white/5 border border-transparent hover:border-yellow-500/30 transition-all group"
            >
              <Trophy className="w-6 h-6 text-yellow-500/70 group-hover:text-yellow-400 group-hover:drop-shadow-[0_0_5px_rgba(234,179,8,0.5)]" />
            </button>
          </div>

          {showLeaderboard ? (
            <div className="mb-6 max-h-60 overflow-y-auto custom-scrollbar bg-black/50 border border-white/5 p-4">
              <h3 className="text-cyan-500/50 text-[10px] font-mono uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <Globe size={12} /> Global Network Rankings
              </h3>
              {leaderboard.map((user, i) => (
                <div key={i} className="flex justify-between items-center py-3 border-b border-white/5 last:border-0 hover:bg-white/5 px-2 transition-colors">
                  <div className="flex items-center gap-4">
                    <span className="text-zinc-600 font-mono w-6 text-right">0{i + 1}</span>
                    <span className="text-zinc-300 font-display tracking-wide">{user.username}</span>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="text-zinc-500 text-xs font-mono">{user.wins} WINS</span>
                    <span className="text-cyan-400 font-mono font-bold">{user.rating}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              <button
                onClick={() => setShowDifficultySelect(true)}
                className="group relative bg-zinc-900/50 hover:bg-cyan-900/10 p-6 border border-zinc-800 hover:border-cyan-500/50 transition-all hover:shadow-[0_0_20px_rgba(6,182,212,0.1)]"
              >
                <div className="flex items-center gap-6">
                  <div className="p-4 bg-cyan-500/5 border border-cyan-500/20 text-cyan-400 group-hover:text-cyan-300 group-hover:border-cyan-400/50 transition-colors">
                    <Cpu size={28} />
                  </div>
                  <div className="text-left">
                    <div className="font-display font-bold text-white text-xl mb-1 group-hover:text-neon-cyan transition-all">VS AI</div>
                    <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider group-hover:text-cyan-400/70">Simulation Mode</div>
                  </div>
                </div>
                <div className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-2 h-2 bg-cyan-500 rounded-full animate-ping" />
                </div>
              </button>

              <button
                onClick={() => createRoom('pvp')}
                className="group relative bg-zinc-900/50 hover:bg-purple-900/10 p-6 border border-zinc-800 hover:border-purple-500/50 transition-all hover:shadow-[0_0_20px_rgba(168,85,247,0.1)]"
              >
                <div className="flex items-center gap-6">
                  <div className="p-4 bg-purple-500/5 border border-purple-500/20 text-purple-400 group-hover:text-purple-300 group-hover:border-purple-400/50 transition-colors">
                    <Users size={28} />
                  </div>
                  <div className="text-left">
                    <div className="font-display font-bold text-white text-xl mb-1 group-hover:text-neon-purple transition-all">CREATE ROOM</div>
                    <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider group-hover:text-purple-400/70">Multiplayer Uplink</div>
                  </div>
                </div>
              </button>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="ROOM_ID"
                    className="w-full bg-black border border-zinc-800 px-4 py-3 text-white focus:outline-none focus:border-pink-500 font-mono uppercase tracking-widest text-center placeholder-zinc-700"
                    value={roomInput}
                    onChange={(e) => setRoomInput(e.target.value)}
                    maxLength={6}
                  />
                  <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                    <Zap size={14} className="text-zinc-700" />
                  </div>
                </div>
                <button
                  onClick={() => roomInput && joinRoom(roomInput)}
                  className="bg-pink-600/20 hover:bg-pink-500/30 border border-pink-500/50 text-pink-400 font-bold px-8 transition-all hover:shadow-[0_0_15px_rgba(236,72,153,0.3)] font-display tracking-wider"
                >
                  JOIN
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  // Waiting Screen
  if (gameStatus === 'waiting') {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/90 backdrop-blur-md cyber-grid">
        <div className="text-center relative">
          <div className="absolute -inset-10 bg-cyan-500/5 blur-3xl rounded-full animate-pulse" />
          <div className="relative z-10 border border-cyan-500/30 p-12 bg-black/80 box-neon-cyan">
            <div className="text-xs font-mono text-cyan-500/70 uppercase tracking-[0.3em] mb-6">Awaiting Connection</div>
            <div className="text-7xl font-mono font-bold text-white mb-8 tracking-widest text-neon-cyan animate-pulse">
              {roomId}
            </div>
            <div className="flex justify-center gap-2 mb-8">
              <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce delay-0" />
              <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce delay-100" />
              <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce delay-200" />
            </div>
            <button onClick={resetGame} className="text-red-400 hover:text-red-300 text-sm font-mono uppercase tracking-widest hover:underline decoration-red-500/50 underline-offset-4">
              [ Abort Sequence ]
            </button>
          </div>
        </div>
      </div>
    );
  }

  // In-Game HUD
  return (
    <div className="absolute inset-0 z-10 pointer-events-none p-4 md:p-6 flex flex-col justify-between overflow-hidden">
      {/* Top Bar */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="bg-black/80 backdrop-blur-xl border border-white/10 p-4 flex gap-6 box-neon-cyan shadow-lg">
          <div className={clsx("flex flex-col items-center transition-opacity duration-300", currentTurn === player.id ? "opacity-100" : "opacity-40 grayscale")}>
            <div className="w-3 h-3 bg-cyan-500 rotate-45 mb-2 shadow-[0_0_10px_rgba(6,182,212,0.8)]" />
            <div className="font-display font-bold text-white tracking-wide">{player.username}</div>
            <div className="text-[10px] text-cyan-400 font-mono mt-1">YOU</div>
          </div>
          <div className="w-px bg-gradient-to-b from-transparent via-white/20 to-transparent" />
          <div className={clsx("flex flex-col items-center transition-opacity duration-300", currentTurn === opponent?.id ? "opacity-100" : "opacity-40 grayscale")}>
            <div className="w-3 h-3 bg-purple-500 rotate-45 mb-2 shadow-[0_0_10px_rgba(168,85,247,0.8)]" />
            <div className="font-display font-bold text-white tracking-wide">{opponent?.username || '...'}</div>
            <div className="text-[10px] text-purple-400 font-mono mt-1">OPPONENT</div>
          </div>
        </div>

        <div className="flex gap-2 bg-black/80 backdrop-blur-xl border border-white/10 p-2 box-neon-purple shadow-lg">
          {[
            { mode: '2d', icon: Grid3X3 },
            { mode: '2.5d', icon: Layers },
            { mode: '3d', icon: Box }
          ].map((item) => (
            <button 
              key={item.mode}
              onClick={() => setViewMode(item.mode as any)}
              className={clsx(
                "p-3 transition-all relative overflow-hidden group",
                viewMode === item.mode ? "bg-purple-500/20 text-purple-300 shadow-[inset_0_0_10px_rgba(168,85,247,0.2)]" : "text-zinc-600 hover:text-white hover:bg-white/5"
              )}
            >
              <item.icon size={20} />
              {viewMode === item.mode && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-purple-500 shadow-[0_0_5px_rgba(168,85,247,1)]" />}
            </button>
          ))}
        </div>
      </div>

      {/* Game Over Modal */}
      <AnimatePresence>
        {winner && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md pointer-events-auto z-50 cyber-grid"
          >
            <div className="bg-black/90 border border-white/20 p-10 text-center shadow-[0_0_100px_rgba(0,0,0,0.8)] max-w-md w-full relative overflow-hidden box-neon-cyan">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent animate-pulse" />
              
              <div className="text-6xl mb-6 filter drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
                {winner === player.id ? '🏆' : winner === 'disconnect' ? '⚠️' : '💀'}
              </div>
              
              <h2 className="text-5xl font-display font-black text-white mb-2 tracking-tighter italic uppercase text-neon-cyan">
                {winner === player.id ? 'VICTORY' : winner === 'disconnect' ? 'DISCONNECTED' : 'DEFEATED'}
              </h2>
              
              <p className="text-cyan-400/60 font-mono text-sm tracking-[0.3em] mb-10 uppercase border-y border-white/5 py-2">
                {winner === player.id ? 'Mission Accomplished' : winner === 'disconnect' ? 'Signal Lost' : 'Mission Failed'}
              </p>
              
              <button 
                onClick={resetGame}
                className="w-full bg-white text-black font-display font-black py-4 text-xl hover:bg-cyan-400 transition-all tracking-widest uppercase hover:shadow-[0_0_30px_rgba(6,182,212,0.6)]"
              >
                REBOOT SYSTEM
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Status */}
      <div className="text-center pointer-events-none pb-8 flex flex-col items-center gap-6">
        
        {/* Mobile Confirm Button */}
        <AnimatePresence>
          {pendingMove && currentTurn === player?.id && (
            <motion.div 
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="pointer-events-auto flex gap-6 items-center"
            >
              <button 
                onClick={() => setPendingMove(null)}
                className="w-16 h-16 bg-black/80 border border-red-500/50 text-red-500 flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.2)] hover:bg-red-500/20 active:scale-95 transition-all group"
              >
                <X size={32} strokeWidth={3} className="group-hover:rotate-90 transition-transform" />
              </button>
              <button 
                onClick={confirmMove}
                className="w-24 h-24 bg-cyan-500/10 border-2 border-cyan-400 text-cyan-400 flex items-center justify-center shadow-[0_0_30px_rgba(6,182,212,0.3)] hover:bg-cyan-400 hover:text-black hover:shadow-[0_0_50px_rgba(6,182,212,0.6)] active:scale-95 transition-all animate-pulse"
              >
                <Check size={48} strokeWidth={4} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="inline-flex items-center gap-3 bg-black/80 backdrop-blur-md px-6 py-2 border border-white/10 box-neon-cyan">
          <span className="text-cyan-500/50 text-[10px] uppercase tracking-widest font-mono">SECURE CHANNEL</span>
          <div className="w-px h-3 bg-white/10" />
          <span className="text-white font-mono font-bold tracking-widest text-lg text-neon-cyan">{roomId}</span>
        </div>
      </div>
    </div>
  );
}
