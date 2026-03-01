// Gomoku AI Engine

export type Difficulty = 'easy' | 'medium' | 'hard';
type Board = Record<string, 'black' | 'white'>;
type Role = 'black' | 'white';

const SIZE = 15;

// Score constants
const WIN = 100000;
const OPEN_FOUR = 10000;
const CLOSED_FOUR = 1000;
const OPEN_THREE = 1000;
const CLOSED_THREE = 100;
const OPEN_TWO = 100;
const CLOSED_TWO = 10;

// Directions: Horizontal, Vertical, Diagonal, Anti-Diagonal
const DIRECTIONS = [
  [1, 0], [0, 1], [1, 1], [1, -1]
];

function getOpponent(role: Role): Role {
  return role === 'black' ? 'white' : 'black';
}

// Evaluate a single position for a specific role
function evaluatePoint(board: Board, x: number, y: number, role: Role): number {
  let score = 0;

  for (const [dx, dy] of DIRECTIONS) {
    // Check line in this direction
    let count = 1;
    let block = 0;
    let empty = 0;

    // Check forward
    for (let i = 1; i <= 4; i++) {
      const nx = x + i * dx;
      const ny = y + i * dy;
      if (nx < 0 || nx >= SIZE || ny < 0 || ny >= SIZE) {
        block++;
        break;
      }
      const key = `${nx},${ny}`;
      if (board[key] === role) {
        count++;
      } else if (!board[key]) {
        empty++;
        break;
      } else {
        block++;
        break;
      }
    }

    // Check backward
    for (let i = 1; i <= 4; i++) {
      const nx = x - i * dx;
      const ny = y - i * dy;
      if (nx < 0 || nx >= SIZE || ny < 0 || ny >= SIZE) {
        block++;
        break;
      }
      const key = `${nx},${ny}`;
      if (board[key] === role) {
        count++;
      } else if (!board[key]) {
        empty++;
        break;
      } else {
        block++;
        break;
      }
    }

    // Scoring logic based on count and blocks
    if (block === 2) {
        if (count >= 5) score += WIN; // Still a win if blocked but 5 connected
        else score += 0; // Useless if blocked on both sides and < 5
    } else if (block === 1) {
      if (count >= 5) score += WIN;
      else if (count === 4) score += CLOSED_FOUR;
      else if (count === 3) score += CLOSED_THREE;
      else if (count === 2) score += CLOSED_TWO;
    } else { // block === 0 (Open)
      if (count >= 5) score += WIN;
      else if (count === 4) score += OPEN_FOUR;
      else if (count === 3) score += OPEN_THREE;
      else if (count === 2) score += OPEN_TWO;
    }
  }

  return score;
}

// Evaluate the entire board for a role
function evaluateBoard(board: Board, role: Role): number {
  let totalScore = 0;
  // We only need to evaluate occupied cells or potential moves, 
  // but for global board eval, we iterate occupied cells of that role.
  // Optimization: Iterate all keys in board.
  
  // Actually, a faster way for Minimax is to evaluate the state relative to the player.
  // Score = (My Score) - (Opponent Score * penalty_factor)
  
  let myScore = 0;
  let oppScore = 0;
  const opponent = getOpponent(role);

  // Iterate through all pieces on the board
  for (const key in board) {
    const [x, y] = key.split(',').map(Number);
    const piece = board[key];
    
    // This is a simplified evaluation: strictly summing up pattern scores of existing pieces.
    // A better eval would look at lines.
    // For performance in JS, let's stick to a point-based evaluation for now, 
    // but we must be careful not to double count. 
    // Actually, evaluating every point is slow.
    
    // Let's use the "evaluatePoint" but only for the pieces.
    // Note: This double counts lines (each piece in a line adds to score). 
    // This is actually acceptable for a heuristic as longer lines get exponentially more weight.
    
    if (piece === role) {
      myScore += evaluatePoint(board, x, y, role);
    } else {
      oppScore += evaluatePoint(board, x, y, opponent);
    }
  }

  return myScore - oppScore * 1.2; // Defensive preference
}

// Get candidate moves (empty spots near existing pieces)
function getCandidates(board: Board): {x: number, y: number}[] {
  const candidates = new Set<string>();
  const taken = Object.keys(board);
  
  if (taken.length === 0) return [{x: 7, y: 7}];

  for (const key of taken) {
    const [px, py] = key.split(',').map(Number);
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        if (dx === 0 && dy === 0) continue;
        const nx = px + dx;
        const ny = py + dy;
        if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && !board[`${nx},${ny}`]) {
          candidates.add(`${nx},${ny}`);
        }
      }
    }
  }
  
  return Array.from(candidates).map(k => {
    const [x, y] = k.split(',').map(Number);
    return {x, y};
  });
}

// Minimax with Alpha-Beta Pruning
function minimax(
  board: Board, 
  depth: number, 
  alpha: number, 
  beta: number, 
  isMaximizing: boolean,
  role: Role
): { score: number, move?: {x: number, y: number} } {
  
  // Terminal check (win/loss) is expensive to do fully, 
  // so we rely on depth 0 evaluation or check for immediate wins in candidates.
  // For simplicity here, we just check depth.
  
  if (depth === 0) {
    return { score: evaluateBoard(board, role) };
  }

  const candidates = getCandidates(board);
  
  // Sort candidates by a quick heuristic to improve pruning? 
  // For now, skip sorting to save time, or do a very quick sort based on proximity to center.

  if (isMaximizing) {
    let maxEval = -Infinity;
    let bestMove = candidates[0];

    for (const move of candidates) {
      const key = `${move.x},${move.y}`;
      board[key] = role; // Make move
      
      // Check if this move wins immediately
      if (checkWin(board, move.x, move.y, role)) {
        board[key] = undefined as any; // Undo
        delete board[key];
        return { score: WIN, move };
      }

      const evalResult = minimax(board, depth - 1, alpha, beta, false, role);
      board[key] = undefined as any; // Undo
      delete board[key];

      if (evalResult.score > maxEval) {
        maxEval = evalResult.score;
        bestMove = move;
      }
      alpha = Math.max(alpha, evalResult.score);
      if (beta <= alpha) break;
    }
    return { score: maxEval, move: bestMove };
  } else {
    let minEval = Infinity;
    let bestMove = candidates[0];
    const opponent = getOpponent(role);

    for (const move of candidates) {
      const key = `${move.x},${move.y}`;
      board[key] = opponent; // Make move

       // Check if opponent wins immediately
       if (checkWin(board, move.x, move.y, opponent)) {
        board[key] = undefined as any; // Undo
        delete board[key];
        return { score: -WIN, move };
      }

      const evalResult = minimax(board, depth - 1, alpha, beta, true, role);
      board[key] = undefined as any; // Undo
      delete board[key];

      if (evalResult.score < minEval) {
        minEval = evalResult.score;
        bestMove = move;
      }
      beta = Math.min(beta, evalResult.score);
      if (beta <= alpha) break;
    }
    return { score: minEval, move: bestMove };
  }
}

function checkWin(board: Board, x: number, y: number, color: string) {
  const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (const [dx, dy] of directions) {
    let count = 1;
    for (let i = 1; i < 5; i++) if (board[`${x + i * dx},${y + i * dy}`] === color) count++; else break;
    for (let i = 1; i < 5; i++) if (board[`${x - i * dx},${y - i * dy}`] === color) count++; else break;
    if (count >= 5) return true;
  }
  return false;
}

export function getBestMove(board: Board, difficulty: Difficulty, aiRole: Role = 'white'): {x: number, y: number} | null {
  const candidates = getCandidates(board);
  if (candidates.length === 0) return { x: 7, y: 7 };

  // EASY: Random valid move, but try to block immediate 4s if found easily? 
  // No, purely random/greedy for "Easy" to be beatable.
  if (difficulty === 'easy') {
    // 20% chance to pick a random move, 80% chance to pick a move that has some value
    if (Math.random() < 0.2) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
    // Simple greedy: pick move with highest immediate evaluatePoint score
    let bestScore = -Infinity;
    let bestMove = candidates[0];
    for (const move of candidates) {
        // Check offense
        const scoreOff = evaluatePoint(board, move.x, move.y, aiRole);
        // Check defense
        const scoreDef = evaluatePoint(board, move.x, move.y, getOpponent(aiRole));
        const score = Math.max(scoreOff, scoreDef);
        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
    }
    return bestMove;
  }

  // MEDIUM: Minimax Depth 2
  if (difficulty === 'medium') {
    const result = minimax(board, 2, -Infinity, Infinity, true, aiRole);
    return result.move || candidates[0];
  }

  // HARD: Minimax Depth 4 (might be slow, maybe 3 is safer for JS)
  // Let's try 3 first. 4 can take seconds.
  if (difficulty === 'hard') {
    const result = minimax(board, 3, -Infinity, Infinity, true, aiRole);
    return result.move || candidates[0];
  }

  return candidates[0];
}
