import { mulberry32, hashString, lineClues, lineCandidates } from './logic.js';

const UNKNOWN = -1;
const FILLED = 1;
const EMPTY = 0;

class NonogramGame {
  constructor(width = 10, height = 10, seed = 42) {
    this.width = width;
    this.height = height;
    this.seed = seed;
    this.solution = [];
    this.board = [];
    this.rowClues = [];
    this.colClues = [];
    this.isComplete = false;
    this.startTime = Date.now();
    
    this.generatePuzzle();
  }

  generatePuzzle() {
    // Generate a random solution
    const rng = mulberry32(this.seed);
    this.solution = [];
    for (let i = 0; i < this.height * this.width; i++) {
      this.solution.push(rng() > 0.4 ? FILLED : EMPTY);
    }

    // Calculate clues
    this.rowClues = [];
    for (let row = 0; row < this.height; row++) {
      const line = this.solution.slice(row * this.width, (row + 1) * this.width);
      this.rowClues.push(lineClues(line));
    }

    this.colClues = [];
    for (let col = 0; col < this.width; col++) {
      const line = [];
      for (let row = 0; row < this.height; row++) {
        line.push(this.solution[row * this.width + col]);
      }
      this.colClues.push(lineClues(line));
    }

    // Initialize empty board
    this.board = new Array(this.height * this.width).fill(UNKNOWN);
  }

  getCell(row, col) {
    return this.board[row * this.width + col];
  }

  setCell(row, col, value) {
    this.board[row * this.width + col] = value;
    this.checkCompletion();
  }

  toggleCell(row, col) {
    const current = this.getCell(row, col);
    let next = EMPTY;
    if (current === EMPTY) next = FILLED;
    else if (current === FILLED) next = UNKNOWN;
    
    this.setCell(row, col, next);
  }

  checkCompletion() {
    this.isComplete = this.board.every((cell, idx) => cell === this.solution[idx]);
  }

  getElapsedTime() {
    return Math.floor((Date.now() - this.startTime) / 1000);
  }

  getSolution() {
    return this.board.map(c => c === FILLED ? '1' : (c === EMPTY ? '0' : 'X')).join('');
  }

  reset() {
    this.board = new Array(this.height * this.width).fill(UNKNOWN);
    this.isComplete = false;
  }
}

// Game UI Controller
export class GameUI {
  constructor(containerId = 'main') {
    this.container = document.getElementById(containerId);
    this.game = null;
    this.cellSize = 30;
    this.soundEnabled = localStorage.getItem('sound') !== 'off';
    this.darkMode = localStorage.getItem('darkMode') === 'on';
    
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.applyTheme();
    this.newGame();
  }

  setupEventListeners() {
    document.getElementById('sound-toggle')?.addEventListener('click', () => {
      this.soundEnabled = !this.soundEnabled;
      localStorage.setItem('sound', this.soundEnabled ? 'on' : 'off');
    });

    document.getElementById('theme-toggle')?.addEventListener('click', () => {
      this.darkMode = !this.darkMode;
      document.documentElement.classList.toggle('dark-mode');
      localStorage.setItem('darkMode', this.darkMode ? 'on' : 'off');
    });
  }

  applyTheme() {
    if (this.darkMode) {
      document.documentElement.classList.add('dark-mode');
    }
  }

  newGame() {
    this.game = new NonogramGame(10, 10, Date.now());
    this.render();
  }

  render() {
    this.container.innerHTML = '';
    
    // Header
    const header = document.createElement('div');
    header.className = 'game-header';
    header.innerHTML = `
      <div class="timer">
        <span class="timer-label">Time:</span>
        <span class="timer-value">${this.formatTime(this.game.getElapsedTime())}</span>
      </div>
      <div class="clues-info">Fill ${this.game.width} × ${this.game.height} grid</div>
    `;
    this.container.appendChild(header);

    // Grid
    const gridContainer = document.createElement('div');
    gridContainer.className = 'grid-container';
    
    const grid = document.createElement('div');
    grid.className = 'grid';
    grid.style.gridTemplateColumns = `repeat(${this.game.width}, 1fr)`;
    
    for (let row = 0; row < this.game.height; row++) {
      for (let col = 0; col < this.game.width; col++) {
        const cell = document.createElement('button');
        cell.className = 'grid-cell';
        const value = this.game.getCell(row, col);
        
        if (value === FILLED) cell.classList.add('filled');
        if (value === EMPTY) cell.classList.add('empty');
        
        cell.addEventListener('click', () => {
          this.game.toggleCell(row, col);
          this.render();
          if (this.game.isComplete) this.showCompletion();
        });
        
        grid.appendChild(cell);
      }
    }
    
    gridContainer.appendChild(grid);
    this.container.appendChild(gridContainer);

    // Controls
    const controls = document.createElement('div');
    controls.className = 'controls';
    
    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'Reset';
    resetBtn.className = 'btn btn-secondary';
    resetBtn.addEventListener('click', () => {
      this.game.reset();
      this.render();
    });
    
    const submitBtn = document.createElement('button');
    submitBtn.textContent = 'Submit Solution';
    submitBtn.className = 'btn btn-primary';
    submitBtn.addEventListener('click', () => this.submitSolution());
    
    controls.appendChild(resetBtn);
    controls.appendChild(submitBtn);
    this.container.appendChild(controls);

    clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      const timerValue = this.container.querySelector('.timer-value');
      if (timerValue) {
        timerValue.textContent = this.formatTime(this.game.getElapsedTime());
      }
    }, 1000);
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  showCompletion() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="modal-content">
        <h2>🎉 Puzzle Complete!</h2>
        <p>Solved in ${this.formatTime(this.game.getElapsedTime())}</p>
        <button class="btn btn-primary" onclick="location.reload()">Play Again</button>
      </div>
    `;
    document.getElementById('modal-root').appendChild(modal);
  }

  async submitSolution() {
    if (!confirm('Submit this solution?')) return;

    const solution = this.game.getSolution();
    const payload = {
      solution,
      width: this.game.width,
      height: this.game.height,
      time: this.game.getElapsedTime(),
      seed: this.game.seed
    };

    try {
      const response = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();
      
      if (result.success) {
        alert('✓ Solution submitted successfully!\nScore: ' + result.score);
      } else {
        alert('✗ ' + (result.message || 'Submission failed'));
      }
    } catch (error) {
      alert('Error submitting solution: ' + error.message);
    }
  }
}

// Initialize the game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new GameUI('main');
});

