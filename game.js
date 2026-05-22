/**
 * AI Game Arena - Core Game Mechanics
 * Includes Tic-Tac-Toe and Connect Four state engines.
 */

class TicTacToeGame {
    constructor(size = 3) {
        this.size = size;
        this.reset();
    }

    reset() {
        this.board = Array(this.size * this.size).fill(null);
        this.currentPlayer = 'X'; // 'X' goes first, 'O' is second/AI
        this.winner = null;
        this.winningLine = null; // Stores indices of winning cells
        this.status = 'ongoing'; // 'ongoing', 'win', 'draw'
        this.moveHistory = [];
    }

    getValidMoves() {
        if (this.status !== 'ongoing') return [];
        const moves = [];
        for (let i = 0; i < this.board.length; i++) {
            if (this.board[i] === null) {
                moves.push(i);
            }
        }
        return moves;
    }

    makeMove(index) {
        if (index < 0 || index >= this.board.length || this.board[index] !== null || this.status !== 'ongoing') {
            return false;
        }

        this.board[index] = this.currentPlayer;
        this.moveHistory.push(index);
        
        this.checkGameStatus();
        if (this.status === 'ongoing') {
            this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
        }
        return true;
    }

    undoMove() {
        if (this.moveHistory.length === 0) return false;
        const lastMove = this.moveHistory.pop();
        this.board[lastMove] = null;
        this.winner = null;
        this.winningLine = null;
        this.status = 'ongoing';
        // Alternate player back
        this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
        return true;
    }

    checkGameStatus() {
        const size = this.size;
        const board = this.board;

        // Helper to check if a line is a win
        const checkLine = (indices) => {
            const first = board[indices[0]];
            if (first === null) return false;
            for (let i = 1; i < indices.length; i++) {
                if (board[indices[i]] !== first) return false;
            }
            this.winner = first;
            this.winningLine = indices;
            this.status = 'win';
            return true;
        };

        // 1. Check Rows
        for (let r = 0; r < size; r++) {
            const rowIndices = [];
            for (let c = 0; c < size; c++) {
                rowIndices.push(r * size + c);
            }
            if (checkLine(rowIndices)) return;
        }

        // 2. Check Columns
        for (let c = 0; c < size; c++) {
            const colIndices = [];
            for (let r = 0; r < size; r++) {
                colIndices.push(r * size + c);
            }
            if (checkLine(colIndices)) return;
        }

        // 3. Check Main Diagonal (Top-Left to Bottom-Right)
        const diag1Indices = [];
        for (let i = 0; i < size; i++) {
            diag1Indices.push(i * size + i);
        }
        if (checkLine(diag1Indices)) return;

        // 4. Check Anti Diagonal (Top-Right to Bottom-Left)
        const diag2Indices = [];
        for (let i = 0; i < size; i++) {
            diag2Indices.push(i * size + (size - 1 - i));
        }
        if (checkLine(diag2Indices)) return;

        // 5. Check Draw
        if (board.every(cell => cell !== null)) {
            this.status = 'draw';
            return;
        }

        this.status = 'ongoing';
    }

    // Hash state for Reinforcement Learning Q-Table lookup
    getHash() {
        return this.board.map(cell => cell === null ? '-' : cell).join('');
    }
}

class ConnectFourGame {
    constructor(cols = 7, rows = 6) {
        this.cols = cols;
        this.rows = rows;
        this.reset();
    }

    reset() {
        this.board = Array(this.cols * this.rows).fill(null); // row-major: index = r * cols + c
        this.currentPlayer = 'Y'; // 'Y' (Yellow/Cyan) goes first, 'R' (Red/Pink) is AI/opponent
        this.winner = null;
        this.winningLine = null; // Array of indices representing the 4-in-a-row
        this.status = 'ongoing'; // 'ongoing', 'win', 'draw'
        this.moveHistory = []; // stores column indices played
    }

    getValidMoves() {
        if (this.status !== 'ongoing') return [];
        const moves = [];
        // A move is valid if the top row (row 0) of a column is empty
        for (let c = 0; c < this.cols; c++) {
            if (this.board[c] === null) {
                moves.push(c);
            }
        }
        return moves;
    }

    // Get the row index where a piece will land in a column
    getLowestEmptyRow(col) {
        for (let r = this.rows - 1; r >= 0; r--) {
            if (this.board[r * this.cols + col] === null) {
                return r;
            }
        }
        return -1;
    }

    makeMove(col) {
        if (this.status !== 'ongoing') return false;
        
        const row = this.getLowestEmptyRow(col);
        if (row === -1) return false; // Column is full

        const idx = row * this.cols + col;
        this.board[idx] = this.currentPlayer;
        this.moveHistory.push(col);

        this.checkGameStatus();
        if (this.status === 'ongoing') {
            this.currentPlayer = this.currentPlayer === 'Y' ? 'R' : 'Y';
        }
        return true;
    }

    undoMove() {
        if (this.moveHistory.length === 0) return false;
        const lastCol = this.moveHistory.pop();
        
        // Find the highest occupied cell in this column to clear it
        let rowToClear = -1;
        for (let r = 0; r < this.rows; r++) {
            if (this.board[r * this.cols + lastCol] !== null) {
                rowToClear = r;
                break;
            }
        }

        if (rowToClear !== -1) {
            const idx = rowToClear * this.cols + lastCol;
            this.board[idx] = null;
        }

        this.winner = null;
        this.winningLine = null;
        this.status = 'ongoing';
        this.currentPlayer = this.currentPlayer === 'Y' ? 'R' : 'Y';
        return true;
    }

    checkGameStatus() {
        const board = this.board;
        const R = this.rows;
        const C = this.cols;

        // Check if indices match and are not null
        const checkFour = (idx1, idx2, idx3, idx4) => {
            const val = board[idx1];
            if (val !== null && val === board[idx2] && val === board[idx3] && val === board[idx4]) {
                this.winner = val;
                this.winningLine = [idx1, idx2, idx3, idx4];
                this.status = 'win';
                return true;
            }
            return false;
        };

        // 1. Horizontal wins
        for (let r = 0; r < R; r++) {
            for (let c = 0; c < C - 3; c++) {
                const idx = r * C + c;
                if (checkFour(idx, idx + 1, idx + 2, idx + 3)) return;
            }
        }

        // 2. Vertical wins
        for (let r = 0; r < R - 3; r++) {
            for (let c = 0; c < C; c++) {
                const idx = r * C + c;
                if (checkFour(idx, idx + C, idx + 2 * C, idx + 3 * C)) return;
            }
        }

        // 3. Diagonal wins (Down-Right: \)
        for (let r = 0; r < R - 3; r++) {
            for (let c = 0; c < C - 3; c++) {
                const idx = r * C + c;
                if (checkFour(idx, idx + C + 1, idx + 2 * C + 2, idx + 3 * C + 3)) return;
            }
        }

        // 4. Diagonal wins (Up-Right: /)
        for (let r = 3; r < R; r++) {
            for (let c = 0; c < C - 3; c++) {
                const idx = r * C + c;
                if (checkFour(idx, idx - C + 1, idx - 2 * C + 2, idx - 3 * C + 3)) return;
            }
        }

        // 5. Draw
        if (board.every(cell => cell !== null)) {
            this.status = 'draw';
            return;
        }

        this.status = 'ongoing';
    }

    getHash() {
        return this.board.map(cell => cell === null ? '-' : cell).join('');
    }
}

// Export classes to window so they are globally accessible
window.TicTacToeGame = TicTacToeGame;
window.ConnectFourGame = ConnectFourGame;
