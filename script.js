// DOM Elements
const cells = document.querySelectorAll('.cell');
const statusText = document.getElementById('status');
const restartBtn = document.getElementById('restartButton');
const modeBtns = document.querySelectorAll('.mode-btn');

// Game State Variables
let options = ["", "", "", "", "", "", "", "", ""]; // Tracks the 9 cells
let currentPlayer = "X";
let running = false;
let gameMode = "PVP"; // Can be 'PVP', 'PVC_EASY', or 'PVC_HARD'
let isComputerThinking = false;

// UI Color Constants
const COLOR_X = "#38bdf8";    // Sky blue
const COLOR_O = "#f472b6";    // Pink
const COLOR_WIN = "#22c55e";  // Green
const COLOR_DRAW = "#f8fafc"; // White
const COLOR_THINKING = "#94a3b8"; // Slate for thinking status

// Array of all possible winning lines (indices in `options` array)
const winConditions = [
    [0, 1, 2], // top row
    [3, 4, 5], // middle row
    [6, 7, 8], // bottom row
    [0, 3, 6], // left column
    [1, 4, 7], // middle column
    [2, 5, 8], // right column
    [0, 4, 8], // diagonal top-left to bottom-right
    [2, 4, 6]  // diagonal top-right to bottom-left
];

// Initialize Game
function initializeGame() {
    cells.forEach(cell => cell.addEventListener('click', cellClicked));
    restartBtn.addEventListener('click', restartGame);
    
    // Add listeners for mode selection
    modeBtns.forEach(btn => btn.addEventListener('click', function() {
        modeBtns.forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        gameMode = this.getAttribute('data-mode');
        restartGame();
    }));

    updateStatusText(`Player ${currentPlayer}'s Turn`);
    statusText.style.color = COLOR_X; // X always starts
    running = true;
}

// Handle cell click event
function cellClicked() {
    const cellIndex = this.getAttribute('data-index');

    // Ignore click if cell is already filled, game is over, or computer is thinking
    if (options[cellIndex] !== "" || !running || isComputerThinking) {
        return;
    }

    // In single player, prevent player from clicking during 'O's turn completely
    if (gameMode !== 'PVP' && currentPlayer === 'O') {
        return;
    }

    updateCell(this, cellIndex);
    checkWinner();
}

// Update the logical state and the UI for a cell
function updateCell(cell, index) {
    options[index] = currentPlayer;
    cell.textContent = currentPlayer;
    // Add class 'x' or 'o' to trigger specific CSS color and animation
    cell.classList.add(currentPlayer.toLowerCase());
}

// Switch back and forth between 'X' and 'O'
function changePlayer() {
    currentPlayer = (currentPlayer === "X") ? "O" : "X";
    
    if (gameMode !== 'PVP' && currentPlayer === 'O') {
        isComputerThinking = true;
        updateStatusText(`Computer is thinking...`);
        statusText.style.color = COLOR_THINKING;
        // Add a slight delay so it feels natural
        setTimeout(makeComputerMove, 500);
    } else {
        updateStatusText(`Player ${currentPlayer}'s Turn`);
        statusText.style.color = currentPlayer === "X" ? COLOR_X : COLOR_O;
    }
}

// Computer Move Logic
function makeComputerMove() {
    if (!running) return;
    
    let bestMoveIndex;
    
    if (gameMode === 'PVC_EASY') {
        // Random move logic
        const emptyCells = options.map((val, index) => val === "" ? index : null).filter(val => val !== null);
        bestMoveIndex = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    } else if (gameMode === 'PVC_HARD') {
        // Minimax logic for hard mode
        bestMoveIndex = getMinimaxBestMove();
    }
    
    isComputerThinking = false;
    
    // Play the move
    const cell = cells[bestMoveIndex];
    updateCell(cell, bestMoveIndex);
    checkWinner();
}

// Minimax algorithm wrapper
function getMinimaxBestMove() {
    let bestScore = -Infinity;
    let move;
    
    for (let i = 0; i < options.length; i++) {
        if (options[i] === "") {
            options[i] = 'O'; // Try move as maximizing player (Computer 'O')
            let score = minimax(options, 0, false);
            options[i] = ""; // Undo move
            
            if (score > bestScore) {
                bestScore = score;
                move = i;
            }
        }
    }
    return move;
}

// The core Minimax algorithm
function minimax(board, depth, isMaximizing) {
    let result = checkWinStateForMinimax(board);
    if (result === 'O') return 10 - depth; // Computer wins
    if (result === 'X') return depth - 10; // Player wins
    if (result === 'tie') return 0; // Draw
    
    if (isMaximizing) {
        let bestScore = -Infinity;
        for (let i = 0; i < board.length; i++) {
            if (board[i] === "") {
                board[i] = 'O';
                let score = minimax(board, depth + 1, false);
                board[i] = "";
                bestScore = Math.max(score, bestScore);
            }
        }
        return bestScore;
    } else {
        let bestScore = Infinity;
        for (let i = 0; i < board.length; i++) {
            if (board[i] === "") {
                board[i] = 'X';
                let score = minimax(board, depth + 1, true);
                board[i] = "";
                bestScore = Math.min(score, bestScore);
            }
        }
        return bestScore;
    }
}

// Helper for Minimax to evaluate board state without UI changes
function checkWinStateForMinimax(board) {
    for (let i = 0; i < winConditions.length; i++) {
        const [a, b, c] = winConditions[i];
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return board[a]; // Returns 'X' or 'O'
        }
    }
    if (!board.includes("")) return 'tie';
    return null; // Game continues
}

// Check if a player has won or if it's a draw and update UI
function checkWinner() {
    let roundWon = false;
    let winningCells = [];

    for (let i = 0; i < winConditions.length; i++) {
        const condition = winConditions[i];
        const cellA = options[condition[0]];
        const cellB = options[condition[1]];
        const cellC = options[condition[2]];

        if (cellA === "" || cellB === "" || cellC === "") {
            continue;
        }

        if (cellA === cellB && cellB === cellC) {
            roundWon = true;
            winningCells = condition;
            break;
        }
    }

    if (roundWon) {
        updateStatusText(`Player ${currentPlayer} Wins!`);
        statusText.style.color = COLOR_WIN;
        
        winningCells.forEach(index => {
            cells[index].classList.add('win');
        });
        
        running = false;
    } else if (!options.includes("")) {
        updateStatusText(`It's a Draw!`);
        statusText.style.color = COLOR_DRAW;
        running = false;
    } else {
        changePlayer();
    }
}

// Helper to add minor text animation
function updateStatusText(message) {
    statusText.style.opacity = '0';
    setTimeout(() => {
        statusText.textContent = message;
        statusText.style.opacity = '1';
    }, 150);
}

// Reset everything to start a new game
function restartGame() {
    currentPlayer = "X";
    options = ["", "", "", "", "", "", "", "", ""];
    isComputerThinking = false;
    
    updateStatusText(`Player ${currentPlayer}'s Turn`);
    statusText.style.color = COLOR_X;
    
    cells.forEach(cell => {
        cell.textContent = "";
        cell.classList.remove('x', 'o', 'win');
    });
    
    running = true;
}

// Start the app when script loads
initializeGame();
