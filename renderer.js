const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const menu = document.getElementById('menu');

let gameOver = false;
let score = 0;
let highscore = 0;

// Player
const player = {
    x: 400,
    y: 450,
    width: 60,
    height: 20,
    speed: 5,
    health: 100,
    vy: 0,
    jumpForce: -10,
    gravity: 0.5,
    onGround: true
};

const keys = {};
document.addEventListener('keydown', e => keys[e.key] = true);
document.addEventListener('keyup', e => keys[e.key] = false);

// Restart game
document.addEventListener('keydown', e => {
    if ((e.key === 'r' || e.key === 'R') && gameOver) restartGame();
});

// Start game
startBtn.addEventListener('click', () => {
    menu.style.display = 'none';
    canvas.style.display = 'block';
    update();
});

// Falling objects
let objects = [];
const particles = [];

const objectTypes = [
    { type: 'water', symbol: '💧', healthEffect: -10 },
    { type: 'fire', symbol: '🔥', healthEffect: +20 },
];

function spawnObject() {
    let obj;
    // Spawn bomb every 100 points
    if (score >= 100 && Math.floor(score) % 100 === 0 && !objects.some(o => o.type === 'bomb')) {
        obj = { type: 'bomb', symbol: '💣', healthEffect: -1000 };
    } else {
        const t = objectTypes[Math.floor(Math.random() * objectTypes.length)];
        obj = { type: t.type, symbol: t.symbol, healthEffect: t.healthEffect };
    }

    obj.x = Math.random() * (canvas.width - 20);
    obj.y = -30;
    obj.vy = 2 + score / 200;
    objects.push(obj);
}

// Particle effect
function spawnParticles(x, y, color) {
    for (let i = 0; i < 12; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.5) * 3,
            life: 20 + Math.random() * 20,
            color: color,
            size: Math.random() * 3 + 2
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        p.vy += 0.05; // gravity effect for realism
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function drawParticles() {
    for (const p of particles) {
        ctx.globalAlpha = p.life / 40;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

// Collision detection
function isColliding(player, obj) {
    return player.x < obj.x + 20 &&
           player.x + player.width > obj.x &&
           player.y < obj.y + 20 &&
           player.y + player.height > obj.y;
}

// Game update loop
function update() {
    if (!gameOver) {
        // Horizontal movement
        if (keys['ArrowLeft'] && player.x - player.speed > 0) player.x -= player.speed;
        if (keys['ArrowRight'] && player.x + player.speed + player.width < canvas.width) player.x += player.speed;

        // Jump
        if (keys['ArrowUp'] && player.onGround) {
            player.vy = player.jumpForce;
            player.onGround = false;
        }

        // Gravity
        player.y += player.vy;
        player.vy += player.gravity;

        // Ground collision
        if (player.y + player.height >= canvas.height) {
            player.y = canvas.height - player.height;
            player.vy = 0;
            player.onGround = true;
        }

        // Flame depletes
        player.health -= 0.05;
        if (player.health <= 0) {
            player.health = 0;
            gameOver = true;
            if (score > highscore) highscore = Math.floor(score);
        } else {
            score += 0.1;
        }

        // Spawn objects
        if (Math.random() < Math.min(0.02 + score / 10000, 0.08)) spawnObject();

        // Update objects
        for (let i = objects.length - 1; i >= 0; i--) {
            const obj = objects[i];
            obj.y += obj.vy;

            if (isColliding(player, obj)) {
                if (obj.type === 'bomb') {
                    player.health = 0;
                    gameOver = true;
                    if (score > highscore) highscore = Math.floor(score);
                } else {
                    player.health += obj.healthEffect;
                    if (player.health > 100) player.health = 100;
                    spawnParticles(player.x + player.width/2, player.y + player.height/2, obj.type === 'fire' ? 'orange' : 'cyan');
                }
                objects.splice(i, 1);
            } else if (obj.y > canvas.height) {
                objects.splice(i, 1);
            }
        }
    }

    updateParticles();
    draw();
    requestAnimationFrame(update);
}

// Draw everything
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw player (skateboard)
    ctx.fillStyle = 'white';
    ctx.fillRect(player.x, player.y, player.width, player.height);

    // Flickering flame
    const flameWidth = player.health * 3 * (0.9 + Math.random() * 0.2);
    const flameHeight = 20 + Math.random() * 5;
    const gradient = ctx.createRadialGradient(50 + flameWidth / 2, 30, 5, 50 + flameWidth / 2, 30, 20);
    gradient.addColorStop(0, 'rgba(255,165,0,0.9)');
    gradient.addColorStop(1, 'rgba(255,69,0,0.3)');
    ctx.fillStyle = gradient;
    ctx.fillRect(20, 20, flameWidth, flameHeight);
    ctx.strokeStyle = 'red';
    ctx.strokeRect(20, 20, 300, 20);

    // Score
    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.fillText('Score: ' + Math.floor(score), 20, 65);
    ctx.fillText('Highscore: ' + highscore, 20, 90);

    // Draw objects (water/fire/bomb)
    ctx.font = '24px Arial';
    objects.forEach(obj => {
        ctx.fillText(obj.symbol, obj.x, obj.y + 20);
    });

    // Draw particles
    drawParticles();

    // Game Over
    if (gameOver) {
        ctx.fillStyle = 'white';
        ctx.font = '48px Arial';
        ctx.fillText('Game Over!', canvas.width / 2 - 130, canvas.height / 2 - 20);
        ctx.font = '24px Arial';
        ctx.fillText("Press 'R' to Restart", canvas.width / 2 - 110, canvas.height / 2 + 30);
    }
}

// Restart
function restartGame() {
    player.x = 400;
    player.y = 450;
    player.health = 100;
    player.vy = 0;
    player.onGround = true;
    objects = [];
    particles.length = 0;
    score = 0;
    gameOver = false;
}
