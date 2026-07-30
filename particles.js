/**
 * ==========================================================================
 * ANTIGRAVITY - CORE GAME ENGINE (GAME.JS)
 * ==========================================================================
 * Engine chính quản lý logic trò chơi: Vòng lặp Render/Update, Vật lý nhân vật,
 * Sinh chướng ngại vật ngẫu nhiên, Xử lý va chạm, Vật phẩm & Hệ thống điểm số.
 */

// ==========================================================================
// LỚP NHÂN VẬT CHÍNH (PLAYER CORE)
// ==========================================================================
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 18;
        this.vy = 0;
        this.gravity = 0.55;         // Gia tốc trọng lực cơ sở
        this.gravityDir = 1;         // 1: Trọng lực kéo xuống, -1: Trọng lực kéo lên
        this.maxVy = 11;             // Vận tốc rơi tối đa
        this.shieldActive = false;   // Trạng thái Giáp bảo vệ
        this.shieldDuration = 0;     // Thời gian giáp còn lại
        this.pulseAngle = 0;
    }

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.vy = 0;
        this.gravityDir = 1;
        this.shieldActive = false;
        this.shieldDuration = 0;
    }

    /**
     * Đảo ngược hướng trọng lực (Gravity Flip)
     */
    flipGravity(particles) {
        this.gravityDir *= -1;
        // Đảo ngược lực nẩy nhẹ để tạo cảm giác đổi phản xạ tức thì
        this.vy = this.gravityDir * 2;
        
        // Gọi âm thanh & tạo hiệu ứng sóng xung kích
        if (window.soundManager) {
            window.soundManager.playFlip(this.gravityDir < 0);
        }
        if (particles) {
            particles.createGravityFlipEffect(this.x, this.y, this.gravityDir < 0);
        }
    }

    update(canvasHeight, particles) {
        // Cập nhật gia tốc & vận tốc dọc
        this.vy += this.gravity * this.gravityDir;
        
        // Giới hạn vận tốc cực đại
        if (Math.abs(this.vy) > this.maxVy) {
            this.vy = Math.sign(this.vy) * this.maxVy;
        }

        this.y += this.vy;

        // Xử lý va chạm biên mép trên và dưới màn hình (Bounce rebound)
        if (this.y - this.radius < 0) {
            this.y = this.radius;
            this.vy = Math.abs(this.vy) * 0.4; // Đẩy nẩy nhẹ xuống
        } else if (this.y + this.radius > canvasHeight) {
            this.y = canvasHeight - this.radius;
            this.vy = -Math.abs(this.vy) * 0.4; // Đẩy nẩy nhẹ lên
        }

        // Tạo vệt khói hạt phía sau nhân vật
        if (particles && Math.random() < 0.8) {
            const trailColor = this.gravityDir < 0 ? '#9d4edd' : '#00f3ff';
            particles.createTrail(this.x - 10, this.y, trailColor);
        }

        // Cập nhật thời gian Giáp
        if (this.shieldActive && this.shieldDuration > 0) {
            this.shieldDuration--;
            if (this.shieldDuration <= 0) {
                this.shieldActive = false;
            }
        }

        this.pulseAngle += 0.05;
    }

    draw(ctx) {
        ctx.save();

        const glowColor = this.gravityDir < 0 ? '#9d4edd' : '#00f3ff';
        const pulseSize = Math.sin(this.pulseAngle) * 3;

        // Hào quang phát sáng xung quanh (Outer Aura Glow)
        ctx.shadowBlur = 20 + pulseSize;
        ctx.shadowColor = glowColor;

        // Giáp bảo vệ năng lượng (nếu đang hoạt động)
        if (this.shieldActive) {
            ctx.strokeStyle = '#00f3ff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 8 + pulseSize, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = 'rgba(0, 243, 255, 0.15)';
            ctx.fill();
        }

        // Vỏ ngoài vật thể
        const gradient = ctx.createRadialGradient(
            this.x - 4, this.y - 4, 2,
            this.x, this.y, this.radius
        );
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.4, glowColor);
        gradient.addColorStop(1, '#060612');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Lõi năng lượng nhấp nháy bên trong
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

// ==========================================================================
// LỚP CHƯỚNG NGẠI VẬT (OBSTACLE)
// ==========================================================================
class Obstacle {
    constructor(canvasWidth, canvasHeight, speedMultiplier = 1) {
        this.type = Math.random() < 0.5 ? 'ASTEROID' : (Math.random() < 0.8 ? 'LASER' : 'BLACK_HOLE');
        this.x = canvasWidth + 50;
        this.speed = (Math.random() * 2.5 + 3.5) * speedMultiplier;
        this.markedForDeletion = false;

        if (this.type === 'ASTEROID') {
            this.radius = Math.random() * 18 + 18;
            this.y = Math.random() * (canvasHeight - 120) + 60;
            this.rotation = 0;
            this.rotSpeed = (Math.random() - 0.5) * 0.05;
            this.vertices = [];
            const numVerts = Math.floor(Math.random() * 3) + 5;
            for (let i = 0; i < numVerts; i++) {
                const angle = (i / numVerts) * Math.PI * 2;
                const dist = this.radius * (Math.random() * 0.4 + 0.8);
                this.vertices.push({ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist });
            }
        } else if (this.type === 'LASER') {
            this.width = 24;
            this.height = Math.random() * 120 + 100;
            this.y = Math.random() < 0.5 ? 0 : canvasHeight - this.height; // Gắn mép trên hoặc dưới
            this.radius = Math.min(this.width, this.height) / 2; // Cho va chạm
        } else if (this.type === 'BLACK_HOLE') {
            this.radius = 28;
            this.y = Math.random() * (canvasHeight - 160) + 80;
            this.pullRadius = 180; // Bán kính lực hút
            this.pulse = 0;
        }
    }

    update(dt = 1, player = null) {
        this.x -= this.speed * dt;

        if (this.type === 'ASTEROID') {
            this.rotation += this.rotSpeed;
        } else if (this.type === 'BLACK_HOLE') {
            this.pulse += 0.08;
            // Hút nhẹ người chơi khi lại gần Hố đen
            if (player) {
                const dx = this.x - player.x;
                const dy = this.y - player.y;
                const dist = Math.hypot(dx, dy);
                if (dist < this.pullRadius && dist > 10) {
                    const pullForce = (1 - dist / this.pullRadius) * 0.35;
                    player.vy += Math.sign(dy) * pullForce;
                }
            }
        }

        if (this.x < -100) {
            this.markedForDeletion = true;
        }
    }

    draw(ctx) {
        ctx.save();

        if (this.type === 'ASTEROID') {
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation);
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#ff007f';
            ctx.fillStyle = '#1c1b2e';
            ctx.strokeStyle = '#ff007f';
            ctx.lineWidth = 2;

            ctx.beginPath();
            this.vertices.forEach((v, idx) => {
                if (idx === 0) ctx.moveTo(v.x, v.y);
                else ctx.lineTo(v.x, v.y);
            });
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

        } else if (this.type === 'LASER') {
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#ff0055';
            ctx.fillStyle = 'rgba(255, 0, 85, 0.2)';
            ctx.strokeStyle = '#ff0055';
            ctx.lineWidth = 3;

            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.strokeRect(this.x, this.y, this.width, this.height);

            // Tia sáng đỏ nhấp nháy ở giữa
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(this.x + this.width / 2 - 2, this.y, 4, this.height);

        } else if (this.type === 'BLACK_HOLE') {
            const pulseRadius = this.radius + Math.sin(this.pulse) * 3;
            ctx.shadowBlur = 25;
            ctx.shadowColor = '#9d4edd';

            // Vòng xoáy hút bên ngoài
            ctx.strokeStyle = 'rgba(157, 78, 221, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, pulseRadius + 12, 0, Math.PI * 2);
            ctx.stroke();

            // Lõi hố đen tối
            const grad = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, pulseRadius);
            grad.addColorStop(0, '#000000');
            grad.addColorStop(0.7, '#100520');
            grad.addColorStop(1, '#9d4edd');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(this.x, this.y, pulseRadius, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}

// ==========================================================================
// LỚP VẬT PHẨM BỔ TRỢ (POWER-UP)
// ==========================================================================
class PowerUp {
    constructor(canvasWidth, canvasHeight) {
        const types = ['SHIELD', 'SLOW_MO', 'ANTI_MATTER', 'CRYSTAL'];
        // Tỷ lệ xuất hiện Tinh thể điểm cao hơn
        this.type = Math.random() < 0.4 ? 'CRYSTAL' : types[Math.floor(Math.random() * types.length)];
        
        this.x = canvasWidth + 40;
        this.y = Math.random() * (canvasHeight - 160) + 80;
        this.radius = 16;
        this.speed = 3;
        this.markedForDeletion = false;
        this.bobAngle = Math.random() * Math.PI * 2;
        this.initialY = this.y;
    }

    update(dt = 1) {
        this.x -= this.speed * dt;
        // Chuyển động lượn sóng hình sine mượt mà
        this.bobAngle += 0.05;
        this.y = this.initialY + Math.sin(this.bobAngle) * 15;

        if (this.x < -50) {
            this.markedForDeletion = true;
        }
    }

    draw(ctx) {
        ctx.save();

        let color = '#ffd700';
        let icon = '💎';

        if (this.type === 'SHIELD') { color = '#00f3ff'; icon = '🛡️'; }
        else if (this.type === 'SLOW_MO') { color = '#9d4edd'; icon = '⏱️'; }
        else if (this.type === 'ANTI_MATTER') { color = '#ff007f'; icon = '💥'; }

        ctx.shadowBlur = 15;
        ctx.shadowColor = color;

        // Vỏ quả cầu phát sáng
        ctx.fillStyle = 'rgba(12, 12, 32, 0.8)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Biểu tượng icon bên trong
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, this.x, this.y);

        ctx.restore();
    }
}

// ==========================================================================
// ENGINE TRÒ CHƠI CHÍNH (GAME CLASS)
// ==========================================================================
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        this.width = 0;
        this.height = 0;

        this.player = null;
        this.particles = new ParticleSystem();
        this.obstacles = [];
        this.powerUps = [];

        this.state = 'START'; // 'START', 'PLAYING', 'PAUSED', 'GAMEOVER'

        // Thống kê & Điểm số
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('antigravity_highscore')) || 0;
        this.startTime = 0;
        this.survivalTime = 0;
        this.flipCount = 0;
        this.crystalsCollected = 0;

        // Thời gian hoãn & Hệ số làm chậm
        this.slowMoTimer = 0;
        this.timeScale = 1;

        // Bộ đếm thời gian sinh vật thể
        this.obstacleTimer = 0;
        this.obstacleInterval = 100;
        this.powerUpTimer = 0;
        this.powerUpInterval = 320;

        this.resize();
        this.initDOMReferences();
        this.bindEvents();

        // Cập nhật điểm cao hiển thị ở Menu
        this.updateHighScoreDisplays();

        // Bắt đầu vòng lặp game
        this.lastTime = performance.now();
        requestAnimationFrame(this.loop.bind(this));
    }

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        this.particles.initStars(this.width, this.height, 90);

        if (this.player) {
            this.player.x = Math.min(this.player.x, this.width * 0.25);
        } else {
            this.player = new Player(this.width * 0.2, this.height / 2);
        }
    }

    initDOMReferences() {
        this.hudOverlay = document.getElementById('hud-overlay');
        this.currentScoreEl = document.getElementById('current-score');
        this.hudHighScoreEl = document.getElementById('hud-high-score');
        this.shieldIndicator = document.getElementById('shield-indicator');
        this.slowIndicator = document.getElementById('slow-indicator');

        this.startScreen = document.getElementById('start-screen');
        this.pauseScreen = document.getElementById('pause-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');

        this.startHighScoreEl = document.getElementById('start-high-score');
        this.gameOverHighScoreEl = document.getElementById('game-over-high-score');
        this.finalScoreEl = document.getElementById('final-score');

        this.statTimeEl = document.getElementById('stat-time');
        this.statFlipsEl = document.getElementById('stat-flips');
        this.statCrystalsEl = document.getElementById('stat-crystals');
        this.newRecordBanner = document.getElementById('new-high-score-msg');

        this.btnAudio = document.getElementById('btn-audio');
        this.audioIcon = document.getElementById('audio-icon');
    }

    updateHighScoreDisplays() {
        this.startHighScoreEl.textContent = this.highScore;
        this.hudHighScoreEl.textContent = this.highScore;
        this.gameOverHighScoreEl.textContent = this.highScore;
    }

    bindEvents() {
        window.addEventListener('resize', () => this.resize());

        // Đòn bẩy lật trọng lực bằng Chuột & Chạm màn hình
        const handleTrigger = (e) => {
            // Không lật nếu click vào nút bấm UI
            if (e.target.closest('button') || e.target.closest('.hud-panel')) return;
            
            if (this.state === 'PLAYING') {
                this.player.flipGravity(this.particles);
                this.flipCount++;
            }
        };

        window.addEventListener('mousedown', handleTrigger);
        window.addEventListener('touchstart', (e) => {
            if (this.state === 'PLAYING' && !e.target.closest('button')) {
                e.preventDefault();
                handleTrigger(e);
            }
        }, { passive: false });

        // Bàn phím: Spacebar (Lật), P (Tạm dừng), M (Tắt/Bật âm)
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                if (this.state === 'PLAYING') {
                    this.player.flipGravity(this.particles);
                    this.flipCount++;
                } else if (this.state === 'START') {
                    this.startGame();
                } else if (this.state === 'GAMEOVER') {
                    this.startGame();
                }
            } else if (e.code === 'KeyP') {
                this.togglePause();
            } else if (e.code === 'KeyM') {
                this.toggleAudio();
            }
        });

        // Đăng ký nút bấm UI
        document.getElementById('btn-start').addEventListener('click', () => this.startGame());
        document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
        document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
        document.getElementById('btn-restart-pause').addEventListener('click', () => this.startGame());
        document.getElementById('btn-restart').addEventListener('click', () => this.startGame());

        this.btnAudio.addEventListener('click', () => this.toggleAudio());
    }

    toggleAudio() {
        if (window.soundManager) {
            const muted = window.soundManager.toggleMute();
            this.audioIcon.textContent = muted ? '🔇' : '🔊';
        }
    }

    startGame() {
        this.state = 'PLAYING';
        this.score = 0;
        this.flipCount = 0;
        this.crystalsCollected = 0;
        this.survivalTime = 0;
        this.startTime = performance.now();
        this.slowMoTimer = 0;
        this.timeScale = 1;

        this.player.reset(this.width * 0.2, this.height / 2);
        this.obstacles = [];
        this.powerUps = [];
        this.particles.clear();

        // Cập nhật UI modal
        this.startScreen.classList.add('hidden');
        this.pauseScreen.classList.add('hidden');
        this.gameOverScreen.classList.add('hidden');
        this.hudOverlay.classList.remove('hidden');

        this.updateHighScoreDisplays();
    }

    togglePause() {
        if (this.state === 'PLAYING') {
            this.state = 'PAUSED';
            this.pauseScreen.classList.remove('hidden');
        } else if (this.state === 'PAUSED') {
            this.state = 'PLAYING';
            this.pauseScreen.classList.add('hidden');
        }
    }

    gameOver() {
        this.state = 'GAMEOVER';
        this.survivalTime = Math.floor((performance.now() - this.startTime) / 1000);

        if (window.soundManager) {
            window.soundManager.playExplosion();
        }
        this.particles.createExplosion(this.player.x, this.player.y, '#ff007f', 50);

        // Kiểm tra kỷ lục mới
        let isNewRecord = false;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('antigravity_highscore', this.highScore);
            isNewRecord = true;
        }

        // Cập nhật thông số kết quả
        this.finalScoreEl.textContent = this.score;
        this.updateHighScoreDisplays();
        this.statTimeEl.textContent = `${this.survivalTime}s`;
        this.statFlipsEl.textContent = this.flipCount;
        this.statCrystalsEl.textContent = this.crystalsCollected;

        if (isNewRecord) {
            this.newRecordBanner.classList.remove('hidden');
        } else {
            this.newRecordBanner.classList.add('hidden');
        }

        this.hudOverlay.classList.add('hidden');
        this.gameOverScreen.classList.remove('hidden');
    }

    /**
     * Kiểm tra va chạm hình tròn với hình tròn / hình hộp (AABB)
     */
    checkCollisions() {
        // 1. Kiểm tra Va chạm với Chướng ngại vật
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obs = this.obstacles[i];

            let collided = false;

            if (obs.type === 'LASER') {
                // Collision Circle vs AABB Box
                const closestX = Math.max(obs.x, Math.min(this.player.x, obs.x + obs.width));
                const closestY = Math.max(obs.y, Math.min(this.player.y, obs.y + obs.height));
                const distance = Math.hypot(this.player.x - closestX, this.player.y - closestY);
                if (distance < this.player.radius) {
                    collided = true;
                }
            } else {
                // Circle vs Circle
                const dist = Math.hypot(this.player.x - obs.x, this.player.y - obs.y);
                if (dist < this.player.radius + obs.radius) {
                    collided = true;
                }
            }

            if (collided) {
                if (this.player.shieldActive) {
                    // Khi có Giáp bảo vệ: Phá hủy chướng ngại vật & tiêu hao giáp
                    this.player.shieldActive = false;
                    obs.markedForDeletion = true;
                    if (window.soundManager) window.soundManager.playShield();
                    this.particles.createExplosion(obs.x, obs.y, '#00f3ff', 30);
                } else {
                    // Thua game
                    this.gameOver();
                    return;
                }
            }
        }

        // 2. Kiểm tra Va chạm với Vật phẩm (Power-ups)
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const p = this.powerUps[i];
            const dist = Math.hypot(this.player.x - p.x, this.player.y - p.y);

            if (dist < this.player.radius + p.radius) {
                p.markedForDeletion = true;

                if (p.type === 'CRYSTAL') {
                    this.score += 250;
                    this.crystalsCollected++;
                    if (window.soundManager) window.soundManager.playCollect();
                    this.particles.createExplosion(p.x, p.y, '#ffd700', 15);
                } else if (p.type === 'SHIELD') {
                    this.player.shieldActive = true;
                    this.player.shieldDuration = 600; // 10 giây
                    if (window.soundManager) window.soundManager.playShield();
                    this.particles.createExplosion(p.x, p.y, '#00f3ff', 20);
                } else if (p.type === 'SLOW_MO') {
                    this.slowMoTimer = 300; // 5 giây làm chậm
                    if (window.soundManager) window.soundManager.playSlowMo();
                    this.particles.createExplosion(p.x, p.y, '#9d4edd', 20);
                } else if (p.type === 'ANTI_MATTER') {
                    // Tiêu diệt toàn bộ chướng ngại vật trên màn hình
                    this.obstacles.forEach(o => {
                        o.markedForDeletion = true;
                        this.particles.createExplosion(o.x, o.y, '#ff007f', 20);
                    });
                    this.score += 500;
                    if (window.soundManager) window.soundManager.playExplosion();
                }
            }
        }
    }

    update(dt) {
        if (this.state !== 'PLAYING') return;

        // Tăng điểm tự động theo thời gian sống sót
        this.score += 1;
        this.currentScoreEl.textContent = this.score;

        // Xử lý làm chậm thời gian (Slow Mo)
        if (this.slowMoTimer > 0) {
            this.slowMoTimer--;
            this.timeScale = 0.45;
            this.slowIndicator.classList.remove('inactive');
        } else {
            this.timeScale = 1.0;
            this.slowIndicator.classList.add('inactive');
        }

        // Cập nhật trạng thái Giáp UI
        if (this.player.shieldActive) {
            this.shieldIndicator.classList.remove('inactive');
        } else {
            this.shieldIndicator.classList.add('inactive');
        }

        // Độ khó tăng dần theo điểm số
        const speedMultiplier = (1 + Math.min(this.score / 3500, 2.5)) * this.timeScale;

        // Cập nhật nhân vật & chướng ngại vật
        this.player.update(this.height, this.particles);

        // Sinh chướng ngại vật định kỳ
        this.obstacleTimer += this.timeScale;
        if (this.obstacleTimer > Math.max(35, this.obstacleInterval - this.score / 80)) {
            this.obstacleTimer = 0;
            this.obstacles.push(new Obstacle(this.width, this.height, speedMultiplier));
        }

        // Sinh Vật phẩm (Power-up) định kỳ
        this.powerUpTimer += this.timeScale;
        if (this.powerUpTimer > this.powerUpInterval) {
            this.powerUpTimer = 0;
            this.powerUps.push(new PowerUp(this.width, this.height));
        }

        // Cập nhật danh sách vật thể
        this.obstacles.forEach(obs => obs.update(this.timeScale, this.player));
        this.powerUps.forEach(p => p.update(this.timeScale));

        // Lọc bỏ vật thể ra khỏi màn hình
        this.obstacles = this.obstacles.filter(obs => !obs.markedForDeletion);
        this.powerUps = this.powerUps.filter(p => !p.markedForDeletion);

        // Kiểm tra va chạm
        this.checkCollisions();

        // Cập nhật hạt phát sáng
        this.particles.update(this.width, this.height, speedMultiplier);
    }

    draw() {
        this.ctx.clearRect(0, 0, this.width, this.height);

        // 1. Vẽ sao nền vũ trụ
        this.particles.drawBackground(this.ctx);

        // 2. Vẽ vật phẩm & chướng ngại vật
        this.powerUps.forEach(p => p.draw(this.ctx));
        this.obstacles.forEach(obs => obs.draw(this.ctx));

        // 3. Vẽ hạt phát sáng
        this.particles.drawForeground(this.ctx);

        // 4. Vẽ nhân vật
        if (this.state === 'PLAYING' || this.state === 'PAUSED') {
            this.player.draw(this.ctx);
        }
    }

    loop(timestamp) {
        const dt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        this.update(dt);
        this.draw();

        requestAnimationFrame(this.loop.bind(this));
    }
}

// Khởi chạy Game khi trang load hoàn tất
window.addEventListener('DOMContentLoaded', () => {
    window.gameApp = new Game();
});
