/**
 * Elegant & Simple Tic-Tac-Toe Game Controller
 */

// Game State Variables
let board = Array(9).fill(null);
let currentMode = 'ai'; // 'ai' or 'friend'
let currentPlayer = 'X';
let gameActive = true;

// Scores
let scores = {
    X: 0,
    O: 0,
    draws: 0
};

// Winning Combos
const WINNING_COMBOS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
    [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Audio Synthesizer (Web Audio API)
let audioCtx = null;

function playSound(type) {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!audioCtx) {
            audioCtx = new AudioContext();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        if (type === 'x') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, audioCtx.currentTime);
            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.1);
        } else if (type === 'o') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(554.37, audioCtx.currentTime); // C#5
            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.12);
        } else if (type === 'win') {
            const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
            freqs.forEach((f, i) => {
                const subOsc = audioCtx.createOscillator();
                const subGain = audioCtx.createGain();
                subOsc.connect(subGain);
                subGain.connect(audioCtx.destination);
                subOsc.type = 'sine';
                subOsc.frequency.setValueAtTime(f, audioCtx.currentTime + i * 0.08);
                subGain.gain.setValueAtTime(0.08, audioCtx.currentTime + i * 0.08);
                subGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.08 + 0.3);
                subOsc.start(audioCtx.currentTime + i * 0.08);
                subOsc.stop(audioCtx.currentTime + i * 0.08 + 0.3);
            });
        } else if (type === 'draw') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(349.23, audioCtx.currentTime); // F4
            osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 0.3);
            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.3);
        } else if (type === 'click') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, audioCtx.currentTime);
            gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.05);
        }
    } catch (e) {
        console.warn('Audio context error:', e);
    }
}

// Elements
const DOM = {
    board: document.getElementById('game-board'),
    statusText: document.getElementById('status-text'),
    statusBadge: document.getElementById('status-badge'),
    winnerOverlay: document.getElementById('winner-overlay'),
    winnerMessage: document.getElementById('winner-message'),
    winnerEmoji: document.getElementById('winner-emoji'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    btnReset: document.getElementById('btn-reset'),
    modeAI: document.getElementById('mode-ai'),
    modeFriend: document.getElementById('mode-friend'),
    scoreX: document.getElementById('score-x'),
    scoreO: document.getElementById('score-o'),
    scoreDraws: document.getElementById('score-draws')
};

// Initialize
function initApp() {
    createBoardElements();
    bindEvents();
    resetGame();
}

function createBoardElements() {
    DOM.board.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.classList.add('cell');
        cell.dataset.index = i;
        DOM.board.appendChild(cell);
    }
}

function bindEvents() {
    // Cell Clicks
    DOM.board.addEventListener('click', (e) => {
        const cell = e.target.closest('.cell');
        if (!cell || !gameActive) return;
        
        // Block player moves if AI is active and it's O's turn
        if (currentMode === 'ai' && currentPlayer === 'O') return;

        const idx = parseInt(cell.dataset.index);
        if (board[idx] !== null) return;

        handlePlayerMove(idx);
    });

    // Mode Switchers
    DOM.modeAI.addEventListener('click', () => {
        if (currentMode === 'ai') return;
        playSound('click');
        currentMode = 'ai';
        DOM.modeAI.classList.add('active');
        DOM.modeFriend.classList.remove('active');
        resetScores();
        resetGame();
    });

    DOM.modeFriend.addEventListener('click', () => {
        if (currentMode === 'friend') return;
        playSound('click');
        currentMode = 'friend';
        DOM.modeFriend.classList.add('active');
        DOM.modeAI.classList.remove('active');
        resetScores();
        resetGame();
    });

    // Resets
    DOM.btnReset.addEventListener('click', () => {
        playSound('click');
        resetGame();
    });
    DOM.btnPlayAgain.addEventListener('click', () => {
        playSound('click');
        resetGame();
    });

    // Audio Unlocker
    document.addEventListener('click', () => {
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }, { once: true });
}

function handlePlayerMove(idx) {
    board[idx] = currentPlayer;
    drawSymbol(idx, currentPlayer);
    playSound(currentPlayer.toLowerCase());
    
    const result = checkWinner(board);
    if (result) {
        handleGameOver(result);
    } else {
        // Toggle Turn
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
        updateTurnDisplay();

        // AI Turn
        if (currentMode === 'ai' && currentPlayer === 'O' && gameActive) {
            setTimeout(handleAIMove, 400); // Natural thinking delay
        }
    }
}

function handleAIMove() {
    if (!gameActive) return;
    const bestMove = getBestMove(board);
    if (bestMove !== null) {
        board[bestMove] = 'O';
        drawSymbol(bestMove, 'O');
        playSound('o');

        const result = checkWinner(board);
        if (result) {
            handleGameOver(result);
        } else {
            currentPlayer = 'X';
            updateTurnDisplay();
        }
    }
}

function drawSymbol(idx, player) {
    const cell = DOM.board.children[idx];
    cell.classList.remove('preview-x', 'preview-o');
    cell.innerHTML = '';

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("class", "symbol");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    if (player === 'X') {
        path.setAttribute("d", "M 25,25 L 75,75 M 75,25 L 25,75");
        path.setAttribute("class", "x-path");
    } else {
        path.setAttribute("d", "M 50,15 A 35,35 0 1,0 50,85 A 35,35 0 1,0 50,15");
        path.setAttribute("class", "o-path");
    }
    
    svg.appendChild(path);
    cell.appendChild(svg);
    cell.classList.add(player === 'X' ? 'has-x' : 'has-o');
}

function updateTurnDisplay() {
    DOM.statusBadge.className = `status-badge player-${currentPlayer.toLowerCase()}-turn`;
    
    let text = `${currentPlayer}'s Turn`;
    if (currentMode === 'ai') {
        text = currentPlayer === 'X' ? "Your Turn (X)" : "AI thinking... (O)";
    }
    DOM.statusText.innerText = text;

    // Update hover previews for empty cells
    for (let i = 0; i < 9; i++) {
        const cell = DOM.board.children[i];
        if (board[i] === null) {
            cell.classList.remove('preview-x', 'preview-o');
            if (currentMode === 'friend' || currentPlayer === 'X') {
                cell.classList.add(currentPlayer === 'X' ? 'preview-x' : 'preview-o');
            }
        }
    }
}

function checkWinner(currentBoard) {
    for (const combo of WINNING_COMBOS) {
        const [a, b, c] = combo;
        if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
            return { winner: currentBoard[a], line: combo };
        }
    }
    if (currentBoard.every(cell => cell !== null)) {
        return { winner: 'draw' };
    }
    return null;
}

function handleGameOver(result) {
    gameActive = false;

    if (result.winner === 'draw') {
        scores.draws++;
        DOM.scoreDraws.innerText = scores.draws;
        DOM.winnerEmoji.innerText = '🤝';
        DOM.winnerMessage.innerText = "It's a Draw!";
        playSound('draw');
    } else {
        scores[result.winner]++;
        DOM.scoreX.innerText = scores.X;
        DOM.scoreO.innerText = scores.O;

        DOM.winnerEmoji.innerText = result.winner === 'X' ? '👑' : '👾';
        
        if (currentMode === 'ai') {
            DOM.winnerMessage.innerText = result.winner === 'X' ? "You Defeated AI!" : "AI Wins!";
        } else {
            DOM.winnerMessage.innerText = `Player ${result.winner} Wins!`;
        }

        // Highlight winning cells
        result.line.forEach(idx => {
            DOM.board.children[idx].classList.add('win-cell');
        });

        playSound('win');
    }

    // Delay showing the overlay slightly for visual breathing room
    setTimeout(() => {
        DOM.winnerOverlay.classList.add('active');
    }, 700);
}

function resetGame() {
    board = Array(9).fill(null);
    currentPlayer = 'X';
    gameActive = true;
    
    DOM.winnerOverlay.classList.remove('active');

    // Reset cells
    for (let i = 0; i < 9; i++) {
        const cell = DOM.board.children[i];
        cell.innerHTML = '';
        cell.className = 'cell';
    }

    updateTurnDisplay();
}

function resetScores() {
    scores = { X: 0, O: 0, draws: 0 };
    DOM.scoreX.innerText = '0';
    DOM.scoreO.innerText = '0';
    DOM.scoreDraws.innerText = '0';
}

// ==========================================
// UNBEATABLE MINIMAX AI ALGORITHM
// ==========================================
function minimax(tempBoard, depth, isMaximizing) {
    const result = checkWinner(tempBoard);
    if (result) {
        if (result.winner === 'O') return 10 - depth;
        if (result.winner === 'X') return depth - 10;
        if (result.winner === 'draw') return 0;
    }

    const validMoves = [];
    for (let i = 0; i < 9; i++) {
        if (tempBoard[i] === null) validMoves.push(i);
    }

    if (isMaximizing) {
        let bestScore = -Infinity;
        for (const move of validMoves) {
            tempBoard[move] = 'O';
            const score = minimax(tempBoard, depth + 1, false);
            tempBoard[move] = null;
            bestScore = Math.max(bestScore, score);
        }
        return bestScore;
    } else {
        let bestScore = Infinity;
        for (const move of validMoves) {
            tempBoard[move] = 'X';
            const score = minimax(tempBoard, depth + 1, true);
            tempBoard[move] = null;
            bestScore = Math.min(bestScore, score);
        }
        return bestScore;
    }
}

function getBestMove(currentBoard) {
    let bestScore = -Infinity;
    let bestMove = null;

    const validMoves = [];
    for (let i = 0; i < 9; i++) {
        if (currentBoard[i] === null) validMoves.push(i);
    }

    // If board is empty, standard opening optimization (take corners or center)
    if (validMoves.length === 9) {
        const standardOpenings = [0, 2, 4, 6, 8];
        return standardOpenings[Math.floor(Math.random() * standardOpenings.length)];
    }

    for (const move of validMoves) {
        currentBoard[move] = 'O';
        const score = minimax(currentBoard, 0, false);
        currentBoard[move] = null;
        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
    }
    return bestMove;
}

// Start App
window.addEventListener('DOMContentLoaded', initApp);
