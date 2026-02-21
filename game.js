const TILE = 28;
const ROWS = 20;
const COLS = 20;

const mapData = [
  '####################',
  '#........##........#',
  '#.####.#.##.#.####.#',
  '#o####.#.##.#.####o#',
  '#..................#',
  '#.####.######.####.#',
  '#......##..##......#',
  '######.##..##.######',
  '######.#....#.######',
  '#......#.GG.#......#',
  '#.####.#....#.####.#',
  '#......##..##......#',
  '#.####.######.####.#',
  '#..................#',
  '#o####.#.##.#.####o#',
  '#...##.#.##.#.##...#',
  '###.##.#.##.#.##.###',
  '#......P...........#',
  '#........##........#',
  '####################'
];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const statusEl = document.getElementById('status');

const DIRS = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }
};

let walls = new Set();
let dots = new Set();
let powerDots = new Set();
let score = 0;
let lives = 3;
let ghostFrightenedUntil = 0;
let gameOver = false;
let win = false;
let playerStart = { x: 1, y: 1 };

const player = {
  x: 1,
  y: 1,
  dir: { x: 0, y: 0 },
  nextDir: { x: 0, y: 0 }
};

const ghosts = [];

function key(x, y) {
  return `${x},${y}`;
}

function isWall(x, y) {
  return walls.has(key(x, y));
}

function resetPositions() {
  player.x = playerStart.x;
  player.y = playerStart.y;
  player.dir = { x: 0, y: 0 };
  player.nextDir = { x: 0, y: 0 };

  ghosts.forEach((ghost) => {
    ghost.x = ghost.startX;
    ghost.y = ghost.startY;
    ghost.dir = randomDir(ghost.x, ghost.y);
  });
}

function loadMap() {
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const cell = mapData[y][x];
      const k = key(x, y);
      if (cell === '#') walls.add(k);
      if (cell === '.') dots.add(k);
      if (cell === 'o') powerDots.add(k);
      if (cell === 'P') {
        playerStart = { x, y };
        player.x = x;
        player.y = y;
      }
      if (cell === 'G') {
        ghosts.push({
          x,
          y,
          startX: x,
          startY: y,
          dir: randomDir(x, y)
        });
      }
    }
  }
}

function drawCircle(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawMap() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  walls.forEach((w) => {
    const [x, y] = w.split(',').map(Number);
    ctx.fillStyle = '#2432a5';
    ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
  });

  dots.forEach((d) => {
    const [x, y] = d.split(',').map(Number);
    drawCircle(x * TILE + TILE / 2, y * TILE + TILE / 2, 3, '#f3f3f3');
  });

  powerDots.forEach((d) => {
    const [x, y] = d.split(',').map(Number);
    drawCircle(x * TILE + TILE / 2, y * TILE + TILE / 2, 6, '#9cf6ff');
  });
}

function drawPlayer() {
  const centerX = player.x * TILE + TILE / 2;
  const centerY = player.y * TILE + TILE / 2;
  const angle = Math.atan2(player.dir.y, player.dir.x);
  const mouth = 0.3;

  ctx.fillStyle = '#ffd447';
  ctx.beginPath();
  ctx.moveTo(centerX, centerY);
  ctx.arc(centerX, centerY, TILE / 2 - 3, angle + mouth, angle - mouth + Math.PI * 2);
  ctx.fill();
}

function drawGhosts() {
  const frightened = Date.now() < ghostFrightenedUntil;

  ghosts.forEach((ghost) => {
    const x = ghost.x * TILE;
    const y = ghost.y * TILE;
    ctx.fillStyle = frightened ? '#6ec7ff' : '#ff5f6d';
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 4, TILE - 8, TILE - 8, 8);
    ctx.fill();

    drawCircle(x + 10, y + 12, 2, '#fff');
    drawCircle(x + 18, y + 12, 2, '#fff');
  });
}

function randomDir(x, y) {
  const options = Object.values(DIRS).filter((d) => !isWall(x + d.x, y + d.y));
  return options[Math.floor(Math.random() * options.length)] || { x: 0, y: 0 };
}

function moveEntity(entity) {
  const nx = entity.x + entity.dir.x;
  const ny = entity.y + entity.dir.y;
  if (!isWall(nx, ny)) {
    entity.x = nx;
    entity.y = ny;
  }
}

function updatePlayer() {
  const wantedX = player.x + player.nextDir.x;
  const wantedY = player.y + player.nextDir.y;

  if (!isWall(wantedX, wantedY)) {
    player.dir = player.nextDir;
  }

  moveEntity(player);

  const pos = key(player.x, player.y);
  if (dots.delete(pos)) score += 10;
  if (powerDots.delete(pos)) {
    score += 50;
    ghostFrightenedUntil = Date.now() + 7000;
  }

  if (dots.size === 0 && powerDots.size === 0) {
    win = true;
    gameOver = true;
    statusEl.textContent = 'You Win!';
  }
}

function updateGhosts() {
  ghosts.forEach((ghost) => {
    const canContinue = !isWall(ghost.x + ghost.dir.x, ghost.y + ghost.dir.y);
    const atJunction = Object.values(DIRS).filter((d) => !isWall(ghost.x + d.x, ghost.y + d.y)).length > 2;

    if (!canContinue || atJunction || Math.random() < 0.2) {
      ghost.dir = randomDir(ghost.x, ghost.y);
    }

    moveEntity(ghost);

    if (ghost.x === player.x && ghost.y === player.y) {
      if (Date.now() < ghostFrightenedUntil) {
        score += 200;
        ghost.x = ghost.startX;
        ghost.y = ghost.startY;
      } else {
        lives -= 1;
        if (lives <= 0) {
          gameOver = true;
          statusEl.textContent = 'Game Over';
        }
        resetPositions();
      }
    }
  });
}

function render() {
  drawMap();
  drawPlayer();
  drawGhosts();

  scoreEl.textContent = String(score);
  livesEl.textContent = String(lives);
  if (!gameOver) {
    statusEl.textContent = Date.now() < ghostFrightenedUntil ? 'Power Mode!' : 'Playing';
  }

  if (gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(win ? 'YOU WIN!' : 'GAME OVER', canvas.width / 2, canvas.height / 2);
    ctx.font = '20px sans-serif';
    ctx.fillText('F5でリスタート', canvas.width / 2, canvas.height / 2 + 34);
  }
}

function gameLoop() {
  if (!gameOver) {
    updatePlayer();
    updateGhosts();
  }
  render();
}

window.addEventListener('keydown', (event) => {
  if (DIRS[event.key]) {
    player.nextDir = DIRS[event.key];
    event.preventDefault();
  }
});

loadMap();
setInterval(gameLoop, 130);
render();
