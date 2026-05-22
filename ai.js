/**
 * AI Game Arena - Artificial Intelligence Engines
 * Implements Minimax, Alpha-Beta Pruning, and Q-Learning algorithms.
 */

// Global search metrics
let searchMetrics = {
    nodesEvaluated: 0,
    maxDepthReached: 0,
    startTime: 0,
    endTime: 0
};

// ==========================================
// 1. RANDOM AGENT
// ==========================================
function getRandomMove(game) {
    const moves = game.getValidMoves();
    if (moves.length === 0) return null;
    const idx = Math.floor(Math.random() * moves.length);
    return moves[idx];
}

// ==========================================
// 2. HEURISTIC EVALUATION FUNCTIONS
// ==========================================

/**
 * Tic-Tac-Toe Heuristic Evaluator
 * Evaluates board position for 'O' (typically the AI) versus 'X' (the human).
 */
function evaluateTicTacToe(game) {
    const board = game.board;
    const size = game.size;
    const aiVal = 'O';
    const opponentVal = 'X';

    // Terminal wins are already handled in the search wrapper,
    // but we add a safety check or evaluate non-terminal states.
    if (game.status === 'win') {
        return game.winner === aiVal ? 1000 : -1000;
    }
    if (game.status === 'draw') {
        return 0;
    }

    let score = 0;

    // Helper to evaluate lines of length `size`
    const evaluateLine = (indices) => {
        let aiCount = 0;
        let oppCount = 0;
        for (const idx of indices) {
            if (board[idx] === aiVal) aiCount++;
            else if (board[idx] === opponentVal) oppCount++;
        }

        // If line contains both players, it is blocked
        if (aiCount > 0 && oppCount > 0) return 0;
        
        if (aiCount > 0) {
            return Math.pow(10, aiCount - 1); // 1 cell = 1, 2 cells = 10, 3 cells = 100
        }
        if (oppCount > 0) {
            return -Math.pow(10, oppCount - 1) * 1.2; // Slightly higher weight to block
        }
        return 0;
    };

    // 1. Evaluate Rows
    for (let r = 0; r < size; r++) {
        const row = [];
        for (let c = 0; c < size; c++) row.push(r * size + c);
        score += evaluateLine(row);
    }

    // 2. Evaluate Columns
    for (let c = 0; c < size; c++) {
        const col = [];
        for (let r = 0; r < size; r++) col.push(r * size + c);
        score += evaluateLine(col);
    }

    // 3. Diagonals
    const diag1 = [];
    const diag2 = [];
    for (let i = 0; i < size; i++) {
        diag1.push(i * size + i);
        diag2.push(i * size + (size - 1 - i));
    }
    score += evaluateLine(diag1);
    score += evaluateLine(diag2);

    // Center preference
    if (size % 2 === 1) {
        const center = Math.floor(size / 2) * size + Math.floor(size / 2);
        if (board[center] === aiVal) score += 3;
        else if (board[center] === opponentVal) score -= 3;
    }

    return score;
}

/**
 * Connect Four Heuristic Evaluator
 * Scans all 4-in-a-row windows on a standard 7x6 board.
 * Evaluates for player 'R' (Pink/AI) versus player 'Y' (Cyan/Human).
 */
function evaluateConnectFour(game) {
    const board = game.board;
    const R = game.rows;
    const C = game.cols;
    const aiVal = 'R';
    const opponentVal = 'Y';

    if (game.status === 'win') {
        return game.winner === aiVal ? 100000 : -100000;
    }
    if (game.status === 'draw') {
        return 0;
    }

    let score = 0;

    // Weight center column slightly higher to control the board
    const centerCol = Math.floor(C / 2);
    for (let r = 0; r < R; r++) {
        const cellVal = board[r * C + centerCol];
        if (cellVal === aiVal) score += 4;
        else if (cellVal === opponentVal) score -= 4;

        // Adjacent column center preference
        if (centerCol > 0) {
            const leftVal = board[r * C + (centerCol - 1)];
            if (leftVal === aiVal) score += 1.5;
            else if (leftVal === opponentVal) score -= 1.5;
        }
        if (centerCol < C - 1) {
            const rightVal = board[r * C + (centerCol + 1)];
            if (rightVal === aiVal) score += 1.5;
            else if (rightVal === opponentVal) score -= 1.5;
        }
    }

    // Helper to evaluate a window of 4 spaces
    const evaluateWindow = (w) => {
        let aiCount = 0;
        let oppCount = 0;
        let emptyCount = 0;

        for (const val of w) {
            if (val === aiVal) aiCount++;
            else if (val === opponentVal) oppCount++;
            else emptyCount++;
        }

        if (aiCount === 4) return 10000;
        if (aiCount === 3 && emptyCount === 1) return 100;
        if (aiCount === 2 && emptyCount === 2) return 10;

        if (oppCount === 3 && emptyCount === 1) return -900; // Strong blocker weight
        if (oppCount === 2 && emptyCount === 2) return -8;
        if (oppCount === 4) return -10000;

        return 0;
    };

    // Horizontal sliding window
    for (let r = 0; r < R; r++) {
        for (let c = 0; c < C - 3; c++) {
            const idx = r * C + c;
            const w = [board[idx], board[idx + 1], board[idx + 2], board[idx + 3]];
            score += evaluateWindow(w);
        }
    }

    // Vertical sliding window
    for (let r = 0; r < R - 3; r++) {
        for (let c = 0; c < C; c++) {
            const idx = r * C + c;
            const w = [board[idx], board[idx + C], board[idx + 2 * C], board[idx + 3 * C]];
            score += evaluateWindow(w);
        }
    }

    // Diagonal down-right (\) sliding window
    for (let r = 0; r < R - 3; r++) {
        for (let c = 0; c < C - 3; c++) {
            const idx = r * C + c;
            const w = [board[idx], board[idx + C + 1], board[idx + 2 * C + 2], board[idx + 3 * C + 3]];
            score += evaluateWindow(w);
        }
    }

    // Diagonal up-right (/) sliding window
    for (let r = 3; r < R; r++) {
        for (let c = 0; c < C - 3; c++) {
            const idx = r * C + c;
            const w = [board[idx], board[idx - C + 1], board[idx - 2 * C + 2], board[idx - 3 * C + 3]];
            score += evaluateWindow(w);
        }
    }

    return score;
}

// Wrapper select evaluator based on game type
function evaluateGame(game) {
    searchMetrics.nodesEvaluated++;
    if (game instanceof TicTacToeGame) {
        return evaluateTicTacToe(game);
    } else {
        return evaluateConnectFour(game);
    }
}

// ==========================================
// 3. MINIMAX (STANDARD)
// ==========================================
function getMinimaxMove(game, maxDepth = 6) {
    searchMetrics = {
        nodesEvaluated: 0,
        maxDepthReached: 0,
        startTime: performance.now(),
        endTime: 0
    };

    const isTicTacToe = game instanceof TicTacToeGame;
    // Set absolute depth limit to prevent browser freezing
    const depthLimit = isTicTacToe ? (game.size === 3 ? 9 : 4) : maxDepth;
    const validMoves = game.getValidMoves();
    const isMaximizing = true; // The AI tries to maximize its score

    let bestMove = null;
    let bestVal = -Infinity;

    for (const move of validMoves) {
        game.makeMove(move);
        const moveVal = minimaxSearch(game, 0, false, depthLimit);
        game.undoMove();

        if (moveVal > bestVal) {
            bestVal = moveVal;
            bestMove = move;
        }
    }

    searchMetrics.endTime = performance.now();
    return {
        move: bestMove,
        score: bestVal,
        metrics: {
            nodes: searchMetrics.nodesEvaluated,
            depth: searchMetrics.maxDepthReached,
            time: (searchMetrics.endTime - searchMetrics.startTime).toFixed(1)
        }
    };
}

function minimaxSearch(game, depth, isMaximizing, depthLimit) {
    searchMetrics.maxDepthReached = Math.max(searchMetrics.maxDepthReached, depth);

    // Terminal check
    if (game.status === 'win') {
        const winningPlayer = game.winner;
        // Returns high score if winning player is AI, else low score
        const aiPlayer = game instanceof TicTacToeGame ? 'O' : 'R';
        return winningPlayer === aiPlayer ? (100000 - depth) : (-100000 + depth);
    }
    if (game.status === 'draw') {
        return 0;
    }
    // Depth limit reached
    if (depth >= depthLimit) {
        return evaluateGame(game);
    }

    const validMoves = game.getValidMoves();

    if (isMaximizing) {
        let maxVal = -Infinity;
        for (const move of validMoves) {
            game.makeMove(move);
            const val = minimaxSearch(game, depth + 1, false, depthLimit);
            game.undoMove();
            maxVal = Math.max(maxVal, val);
        }
        return maxVal;
    } else {
        let minVal = Infinity;
        for (const move of validMoves) {
            game.makeMove(move);
            const val = minimaxSearch(game, depth + 1, true, depthLimit);
            game.undoMove();
            minVal = Math.min(minVal, val);
        }
        return minVal;
    }
}

// ==========================================
// 4. MINIMAX WITH ALPHA-BETA PRUNING
// ==========================================
function getAlphaBetaMove(game, maxDepth = 6) {
    searchMetrics = {
        nodesEvaluated: 0,
        maxDepthReached: 0,
        startTime: performance.now(),
        endTime: 0
    };

    const isTicTacToe = game instanceof TicTacToeGame;
    // Tic-Tac-Toe standard size 3 is quick (depth 9). Larger or Connect Four requires limits.
    const depthLimit = isTicTacToe ? (game.size === 3 ? 9 : 5) : maxDepth;
    const validMoves = game.getValidMoves();

    let bestMove = null;
    let bestVal = -Infinity;
    let alpha = -Infinity;
    let beta = Infinity;

    // Move ordering optimization (heavier evaluation first)
    // Connect Four: search columns from center outwards
    if (game instanceof ConnectFourGame) {
        const center = Math.floor(game.cols / 2);
        validMoves.sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
    }

    for (const move of validMoves) {
        game.makeMove(move);
        const moveVal = alphaBetaSearch(game, 0, alpha, beta, false, depthLimit);
        game.undoMove();

        if (moveVal > bestVal) {
            bestVal = moveVal;
            bestMove = move;
        }
        alpha = Math.max(alpha, bestVal);
    }

    searchMetrics.endTime = performance.now();
    return {
        move: bestMove,
        score: bestVal,
        metrics: {
            nodes: searchMetrics.nodesEvaluated,
            depth: searchMetrics.maxDepthReached,
            time: (searchMetrics.endTime - searchMetrics.startTime).toFixed(1)
        }
    };
}

function alphaBetaSearch(game, depth, alpha, beta, isMaximizing, depthLimit) {
    searchMetrics.maxDepthReached = Math.max(searchMetrics.maxDepthReached, depth);

    // Terminal check
    if (game.status === 'win') {
        const winningPlayer = game.winner;
        const aiPlayer = game instanceof TicTacToeGame ? 'O' : 'R';
        return winningPlayer === aiPlayer ? (100000 - depth) : (-100000 + depth);
    }
    if (game.status === 'draw') {
        return 0;
    }
    // Depth limit check
    if (depth >= depthLimit) {
        return evaluateGame(game);
    }

    const validMoves = game.getValidMoves();
    if (game instanceof ConnectFourGame) {
        const center = Math.floor(game.cols / 2);
        validMoves.sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
    }

    if (isMaximizing) {
        let maxVal = -Infinity;
        for (const move of validMoves) {
            game.makeMove(move);
            const val = alphaBetaSearch(game, depth + 1, alpha, beta, false, depthLimit);
            game.undoMove();
            maxVal = Math.max(maxVal, val);
            alpha = Math.max(alpha, val);
            if (beta <= alpha) {
                break; // Beta Cutoff (Pruning)
            }
        }
        return maxVal;
    } else {
        let minVal = Infinity;
        for (const move of validMoves) {
            game.makeMove(move);
            const val = alphaBetaSearch(game, depth + 1, alpha, beta, true, depthLimit);
            game.undoMove();
            minVal = Math.min(minVal, val);
            beta = Math.min(beta, val);
            if (beta <= alpha) {
                break; // Alpha Cutoff (Pruning)
            }
        }
        return minVal;
    }
}

// ==========================================
// 5. REINFORCEMENT LEARNING (Q-LEARNING)
// ==========================================
class QLearningAgent {
    constructor(gameType = 'tic-tac-toe') {
        this.gameType = gameType; // 'tic-tac-toe' or 'connect-four'
        this.qTable = {}; // key: stateHash, value: { action1: val, action2: val }
        this.alpha = 0.2; // learning rate
        this.gamma = 0.9; // discount factor
        this.epsilon = 0.3; // exploration factor
        
        this.totalEpisodesTrained = 0;
        this.winHistory = []; // Tracks win rates [wins, losses, draws] for training blocks
    }

    getQ(state, action) {
        if (!this.qTable[state]) {
            this.qTable[state] = {};
        }
        if (this.qTable[state][action] === undefined) {
            // Initialize with tiny random noise to break symmetry, or 0
            this.qTable[state][action] = 0.0;
        }
        return this.qTable[state][action];
    }

    setQ(state, action, value) {
        if (!this.qTable[state]) {
            this.qTable[state] = {};
        }
        this.qTable[state][action] = parseFloat(value.toFixed(5));
    }

    getMaxQ(state, validMoves) {
        if (validMoves.length === 0) return 0.0;
        let maxVal = -Infinity;
        for (const action of validMoves) {
            const qVal = this.getQ(state, action);
            if (qVal > maxVal) {
                maxVal = qVal;
            }
        }
        return maxVal === -Infinity ? 0.0 : maxVal;
    }

    chooseMove(game, useExploration = false) {
        const validMoves = game.getValidMoves();
        if (validMoves.length === 0) return null;

        const state = game.getHash();

        // Epsilon-Greedy selection
        if (useExploration && Math.random() < this.epsilon) {
            const randIdx = Math.floor(Math.random() * validMoves.length);
            return validMoves[randIdx];
        }

        // Greedy choice
        let bestMoves = [];
        let maxVal = -Infinity;

        for (const action of validMoves) {
            const qVal = this.getQ(state, action);
            if (qVal > maxVal) {
                maxVal = qVal;
                bestMoves = [action];
            } else if (qVal === maxVal) {
                bestMoves.push(action);
            }
        }

        // Break ties randomly
        const selectIdx = Math.floor(Math.random() * bestMoves.length);
        return bestMoves[selectIdx];
    }

    // Single step temporal difference reward updates
    updateQ(state, action, reward, nextState, nextValidMoves, isTerminal) {
        const currentQ = this.getQ(state, action);
        let targetValue = reward;
        
        if (!isTerminal) {
            const maxNextQ = this.getMaxQ(nextState, nextValidMoves);
            targetValue = reward + this.gamma * maxNextQ;
        }

        // Q-Learning TD Update Formula
        const newQ = currentQ + this.alpha * (targetValue - currentQ);
        this.setQ(state, action, newQ);
    }

    // Asynchronous background trainer to keep the browser snappy
    trainBackground(gameSize, episodes, onProgress, onComplete) {
        let currentEpisode = 0;
        const batchSize = Math.max(50, Math.floor(episodes / 40)); // Chunk size
        
        let stats = { wins: 0, losses: 0, draws: 0 };
        const aiToken = this.gameType === 'tic-tac-toe' ? 'O' : 'R';
        const humanToken = this.gameType === 'tic-tac-toe' ? 'X' : 'Y';

        const runBatch = () => {
            const limit = Math.min(currentEpisode + batchSize, episodes);
            
            for (; currentEpisode < limit; currentEpisode++) {
                // Instantiation
                let testGame;
                if (this.gameType === 'tic-tac-toe') {
                    testGame = new TicTacToeGame(gameSize);
                } else {
                    testGame = new ConnectFourGame();
                }

                // Keep track of state-action chains
                const p1History = []; // { state, action }
                const p2History = [];

                while (testGame.status === 'ongoing') {
                    const activePlayer = testGame.currentPlayer;
                    const state = testGame.getHash();
                    
                    // We train by playing epsilon-greedy against itself
                    const action = this.chooseMove(testGame, true);
                    if (action === null) break;

                    const stepInfo = { state, action };
                    if (activePlayer === humanToken) {
                        p1History.push(stepInfo);
                    } else {
                        p2History.push(stepInfo);
                    }

                    testGame.makeMove(action);
                    
                    // After making a move, we update the PREVIOUS move of the opponent
                    // since their move resulted in this current board.
                    if (activePlayer === humanToken && p2History.length > 0) {
                        const prev = p2History[p2History.length - 1];
                        const nextValid = testGame.getValidMoves();
                        this.updateQ(prev.state, prev.action, 0.0, state, nextValid, false);
                    } else if (activePlayer === aiToken && p1History.length > 0) {
                        const prev = p1History[p1History.length - 1];
                        const nextValid = testGame.getValidMoves();
                        this.updateQ(prev.state, prev.action, 0.0, state, nextValid, false);
                    }
                }

                // Terminal rewards application
                const status = testGame.status;
                const winner = testGame.winner;

                let rP1 = 0.0;
                let rP2 = 0.0;

                if (status === 'win') {
                    if (winner === humanToken) {
                        rP1 = 1.0;  // Reward human token player
                        rP2 = -1.0; // Penalize AI token player
                        stats.losses++;
                    } else {
                        rP1 = -1.0;
                        rP2 = 1.0;
                        stats.wins++;
                    }
                } else {
                    // Draw
                    rP1 = 0.1; 
                    rP2 = 0.1;
                    stats.draws++;
                }

                // Update final state-action for P1
                if (p1History.length > 0) {
                    const lastP1 = p1History[p1History.length - 1];
                    this.updateQ(lastP1.state, lastP1.action, rP1, null, [], true);
                }

                // Update final state-action for P2
                if (p2History.length > 0) {
                    const lastP2 = p2History[p2History.length - 1];
                    this.updateQ(lastP2.state, lastP2.action, rP2, null, [], true);
                }
            }

            // Decay epsilon slightly to favor exploitation as training progresses
            this.epsilon = Math.max(0.05, this.epsilon * 0.995);
            this.totalEpisodesTrained += batchSize;

            const progressPercent = Math.min(100, Math.floor((currentEpisode / episodes) * 100));
            const tableSize = Object.keys(this.qTable).length;

            onProgress({
                percent: progressPercent,
                trained: currentEpisode,
                tableSize,
                stats: { ...stats },
                epsilon: this.epsilon.toFixed(3)
            });

            if (currentEpisode < episodes) {
                setTimeout(runBatch, 1); // Yield thread
            } else {
                this.winHistory.push(stats);
                onComplete({
                    tableSize,
                    epsilon: this.epsilon.toFixed(3)
                });
            }
        };

        // Fire off background process
        setTimeout(runBatch, 1);
    }
}

// Export AI bindings to window
window.getRandomMove = getRandomMove;
window.getMinimaxMove = getMinimaxMove;
window.getAlphaBetaMove = getAlphaBetaMove;
window.QLearningAgent = QLearningAgent;
