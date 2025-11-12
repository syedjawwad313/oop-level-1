class Ball {
    constructor(x, y, radius, color, velocityX, velocityY) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.color = color;
        this.velocityX = velocityX;
        this.velocityY = velocityY;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);

        // Create radial gradient for 3D effect
        const gradient = ctx.createRadialGradient(
            this.x - this.radius * 0.3, this.y - this.radius * 0.3, 0,
            this.x, this.y, this.radius
        );
        gradient.addColorStop(0, this.lightenColor(this.color, 40));
        gradient.addColorStop(0.7, this.color);
        gradient.addColorStop(1, this.darkenColor(this.color, 40));

        ctx.fillStyle = gradient;
        ctx.fill();

        // Add shadow for depth
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 5;
        ctx.shadowOffsetY = 5;

        ctx.closePath();

        // Reset shadow for other drawings
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    }

    lightenColor(color, percent) {
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
    }

    darkenColor(color, percent) {
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) - amt;
        const G = (num >> 8 & 0x00FF) - amt;
        const B = (num & 0x0000FF) - amt;
        return "#" + (0x1000000 + (R > 255 ? 255 : R < 0 ? 0 : R) * 0x10000 +
            (G > 255 ? 255 : G < 0 ? 0 : G) * 0x100 +
            (B > 255 ? 255 : B < 0 ? 0 : B)).toString(16).slice(1);
    }

    update(canvas) {
        // Apply gravity
        this.velocityY += gravity;

        // Apply speed multiplier
        this.x += this.velocityX * speedMultiplier;
        this.y += this.velocityY * speedMultiplier;

        // Check for wall collision and adjust position to prevent penetration
        if (this.x - this.radius <= 0) {
            this.velocityX = -this.velocityX;
            this.x = this.radius;
        } else if (this.x + this.radius >= canvas.width) {
            this.velocityX = -this.velocityX;
            this.x = canvas.width - this.radius;
        }

        if (this.y - this.radius <= 0) {
            this.velocityY = -this.velocityY;
            this.y = this.radius;
        } else if (this.y + this.radius >= canvas.height) {
            this.velocityY = -this.velocityY;
            this.y = canvas.height - this.radius;
        }
    }

    checkCollision(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const minDistance = this.radius + other.radius;

        // Check if balls are approaching each other
        const relativeVelocityX = this.velocityX - other.velocityX;
        const relativeVelocityY = this.velocityY - other.velocityY;
        const approaching = relativeVelocityX * dx + relativeVelocityY * dy < 0;

        if (distance < minDistance && approaching) {
            // Collision detected and balls are approaching
            const angle = Math.atan2(dy, dx);
            const overlap = minDistance - distance;
            const separationX = (dx / distance) * overlap * 0.5;
            const separationY = (dy / distance) * overlap * 0.5;
            this.x += separationX;
            this.y += separationY;
            other.x -= separationX;
            other.y -= separationY;

            // Elastic collision response using conservation of momentum and energy
            const mass1 = this.radius * this.radius; // Approximate mass proportional to area
            const mass2 = other.radius * other.radius;
            const totalMass = mass1 + mass2;

            // Normal vector
            const nx = dx / distance;
            const ny = dy / distance;

            // Relative velocity along normal
            const dvx = this.velocityX - other.velocityX;
            const dvy = this.velocityY - other.velocityY;
            const dvn = dvx * nx + dvy * ny;

            // Impulse scalar
            const impulse = (2 * dvn) / (1 / mass1 + 1 / mass2);

            // Update velocities
            this.velocityX -= (impulse / mass1) * nx;
            this.velocityY -= (impulse / mass1) * ny;
            other.velocityX += (impulse / mass2) * nx;
            other.velocityY += (impulse / mass2) * ny;
        }
    }
}

class MovingBall extends Ball {
    constructor(x, y, radius, color, velocityX, velocityY, accelerationX = 0, accelerationY = 0) {
        super(x, y, radius, color, velocityX, velocityY);
        this.accelerationX = accelerationX;
        this.accelerationY = accelerationY;
    }

    update(canvas) {
        this.velocityX += this.accelerationX;
        this.velocityY += this.accelerationY;
        super.update(canvas);
    }
}

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Set initial canvas size
function resizeCanvas() {
    const maxWidth = 800;
    const maxHeight = 600;
    const aspectRatio = maxWidth / maxHeight;

    let width = Math.min(window.innerWidth * 0.9, maxWidth);
    let height = width / aspectRatio;

    if (height > window.innerHeight * 0.6) {
        height = window.innerHeight * 0.6;
        width = height * aspectRatio;
    }

    canvas.width = width;
    canvas.height = height;
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

let balls = [];
const ballCountElement = document.getElementById('ballCount');
const gameOverElement = document.getElementById('gameOver');
const playAgainBtn = document.getElementById('playAgainBtn');

let gameOver = false;
const maxBalls = 100;

// Control variables
let speedMultiplier = 1;
let gravity = 0;
let initialVelocityX = 0;
let initialVelocityY = 0;

// Function to generate random color
function getRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}

// Create initial balls
for (let i = 0; i < 15; i++) {
    const radius = Math.random() * 20 + 10;
    const x = Math.random() * (canvas.width - 2 * radius) + radius;
    const y = Math.random() * (canvas.height - 2 * radius) + radius;
    const color = getRandomColor();
    const velocityX = (Math.random() - 0.5) * 4;
    const velocityY = (Math.random() - 0.5) * 4;
    balls.push(new Ball(x, y, radius, color, velocityX, velocityY));
}

// Add click event to add new ball
canvas.addEventListener('click', (event) => {
    if (gameOver) return;
    if (balls.length >= maxBalls) {
        gameOver = true;
        gameOverElement.style.display = 'flex';
        return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const radius = Math.random() * 20 + 10;
    const color = getRandomColor();
    const velocityX = initialVelocityX || (Math.random() - 0.5) * 4;
    const velocityY = initialVelocityY || (Math.random() - 0.5) * 4;
    balls.push(new Ball(x, y, radius, color, velocityX, velocityY));
});

// Reset balls button
document.getElementById('resetBtn').addEventListener('click', () => {
    balls = [];
    for (let i = 0; i < 15; i++) {
        const radius = Math.random() * 20 + 10;
        const x = Math.random() * (canvas.width - 2 * radius) + radius;
        const y = Math.random() * (canvas.height - 2 * radius) + radius;
        const color = getRandomColor();
        const velocityX = (Math.random() - 0.5) * 4;
        const velocityY = (Math.random() - 0.5) * 4;
        balls.push(new Ball(x, y, radius, color, velocityX, velocityY));
    }
});

// Add moving ball button
document.getElementById('addMovingBallBtn').addEventListener('click', () => {
    if (gameOver) return;
    if (balls.length >= maxBalls) {
        gameOver = true;
        gameOverElement.style.display = 'flex';
        return;
    }
    const radius = Math.random() * 20 + 10;
    const x = Math.random() * (canvas.width - 2 * radius) + radius;
    const y = Math.random() * (canvas.height - 2 * radius) + radius;
    const color = getRandomColor();
    const velocityX = (Math.random() - 0.5) * 4;
    const velocityY = (Math.random() - 0.5) * 4;
    const accelerationX = (Math.random() - 0.5) * 0.1;
    const accelerationY = (Math.random() - 0.5) * 0.1;
    balls.push(new MovingBall(x, y, radius, color, velocityX, velocityY, accelerationX, accelerationY));
});

// Animation loop
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Check collisions between balls
    for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
            balls[i].checkCollision(balls[j]);
        }
    }

    balls.forEach(ball => {
        ball.update(canvas);
        ball.draw(ctx);
    });

    ballCountElement.textContent = `Balls: ${balls.length}`;

    requestAnimationFrame(animate);
}

// Play again button
playAgainBtn.addEventListener('click', () => {
    gameOver = false;
    gameOverElement.style.display = 'none';
    balls = [];
    for (let i = 0; i < 15; i++) {
        const radius = Math.random() * 20 + 10;
        const x = Math.random() * (canvas.width - 2 * radius) + radius;
        const y = Math.random() * (canvas.height - 2 * radius) + radius;
        const color = getRandomColor();
        const velocityX = (Math.random() - 0.5) * 4;
        const velocityY = (Math.random() - 0.5) * 4;
        balls.push(new Ball(x, y, radius, color, velocityX, velocityY));
    }
});

// Event listeners for sliders
document.getElementById('speedSlider').addEventListener('input', (e) => {
    speedMultiplier = parseFloat(e.target.value);
    document.getElementById('speedValue').textContent = speedMultiplier;
});

document.getElementById('gravitySlider').addEventListener('input', (e) => {
    gravity = parseFloat(e.target.value);
    document.getElementById('gravityValue').textContent = gravity;
});

document.getElementById('velocityXSlider').addEventListener('input', (e) => {
    initialVelocityX = parseFloat(e.target.value);
    document.getElementById('velocityXValue').textContent = initialVelocityX;
});

document.getElementById('velocityYSlider').addEventListener('input', (e) => {
    initialVelocityY = parseFloat(e.target.value);
    document.getElementById('velocityYValue').textContent = initialVelocityY;
});

animate();
