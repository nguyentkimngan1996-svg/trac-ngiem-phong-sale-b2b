<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Antigravity - Trò Chơi Vật Lý Đảo Ngược Trọng Lực Cyberpunk</title>
    <meta name="description" content="Trải nghiệm game 2D Arcade Antigravity với đồ họa Neon Space quyến rũ, hiệu ứng hạt sống động và cơ chế lật trọng lực độc đáo!">
    <meta name="keywords" content="antigravity, game html5, 2d physics game, canvas game, cyberpunk, neon game">
    <meta name="author" content="Senior Developer">

    <!-- Open Graph for Social Sharing -->
    <meta property="og:title" content="Antigravity - Neon Physics Arcade Game">
    <meta property="og:description" content="Né chướng ngại vật, lật ngược trọng lực và chinh phục kỷ lục điểm số!">
    <meta property="og:type" content="website">

    <!-- Google Fonts: Orbitron (Futuristic Titles) & Inter (Clean UI) -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&family=Orbitron:wght@500;700;900&display=swap" rel="stylesheet">

    <!-- Main Stylesheet -->
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <!-- Container chính chứa Canvas và UI overlay -->
    <div id="game-container">
        <!-- Canvas hiển thị đồ họa game 2D -->
        <canvas id="game-canvas"></canvas>

        <!-- Thống kê UI trên màn hình chơi (HUD - Heads Up Display) -->
        <header id="hud-overlay" class="hidden">
            <div class="hud-panel score-panel">
                <span class="hud-label">ĐIỂM SỐ</span>
                <span id="current-score" class="hud-value">0</span>
            </div>

            <div class="hud-panel high-score-panel">
                <span class="hud-label">KỶ LỤC</span>
                <span id="hud-high-score" class="hud-value">0</span>
            </div>

            <div class="hud-panel status-panel">
                <!-- Chỉ báo Giáp năng lượng (Energy Shield) -->
                <div id="shield-indicator" class="status-badge inactive" title="Giáp năng lượng">
                    <span class="badge-icon">🛡️</span>
                    <span class="badge-text">SHIELD</span>
                </div>
                <!-- Chỉ báo Chronos Surge (Làm chậm thời gian) -->
                <div id="slow-indicator" class="status-badge inactive" title="Làm chậm thời gian">
                    <span class="badge-icon">⏱️</span>
                    <span class="badge-text">CHRONOS</span>
                </div>
            </div>

            <div class="hud-controls">
                <!-- Nút bật/tắt Âm thanh -->
                <button id="btn-audio" class="hud-btn" aria-label="Bật/Tắt âm thanh" title="Âm thanh (M)">
                    <span id="audio-icon">🔊</span>
                </button>
                <!-- Nút Tạm dừng -->
                <button id="btn-pause" class="hud-btn" aria-label="Tạm dừng game" title="Tạm dừng (P)">
                    <span>⏸️</span>
                </button>
            </div>
        </header>

        <!-- Màn hình bắt đầu (Start Screen Modal) -->
        <section id="start-screen" class="overlay-modal">
            <div class="glass-card main-card">
                <div class="brand-badge">NEON PHYSICS ARCADE</div>
                <h1 class="game-title">ANTI<span class="highlight">GRAVITY</span></h1>
                <p class="game-subtitle">Đảo ngược trọng lực - Né chướng ngại - Chinh phục không gian</p>

                <div class="instructions-box">
                    <h3>💡 Hướng dẫn chơi:</h3>
                    <ul>
                        <li><strong>Chạm / Click / Phím Space</strong>: Đảo ngược Trọng lực (Lật lên / xuống).</li>
                        <li><strong>Né chướng ngại vật</strong>: Thiên thạch, chùm Laser & Hố đen vũ trụ.</li>
                        <li><strong>Thu thập Power-ups</strong>: 🛡️ Giáp (Shield), ⏱️ Làm chậm (Time Slow), 💥 Xung phản vật chất & 💎 Tinh thể điểm.</li>
                    </ul>
                </div>

                <div class="high-score-banner">
                    🏆 Kỷ lục cao nhất: <span id="start-high-score">0</span> điểm
                </div>

                <button id="btn-start" class="btn-glow btn-primary">
                    <span class="btn-text">BẮT ĐẦU CHƠI</span>
                    <span class="btn-icon">🚀</span>
                </button>
            </div>
        </section>

        <!-- Màn hình tạm dừng (Pause Screen Modal) -->
        <section id="pause-screen" class="overlay-modal hidden">
            <div class="glass-card modal-sm">
                <h2>GAME TẠM DỪNG</h2>
                <p>Bấm phím <strong>P</strong> hoặc nút tiếp tục để quay lại trò chơi</p>
                <div class="modal-actions">
                    <button id="btn-resume" class="btn-glow btn-primary">TIẾP TỤC</button>
                    <button id="btn-restart-pause" class="btn-glow btn-secondary">CHƠI LẠI</button>
                </div>
            </div>
        </section>

        <!-- Màn hình Thua / Game Over (Game Over Modal) -->
        <section id="game-over-screen" class="overlay-modal hidden">
            <div class="glass-card main-card">
                <div class="game-over-badge">MISSION FAILED</div>
                <h2 class="game-over-title">KẾT THÚC LƯỢT CHƠI</h2>

                <div class="stats-grid">
                    <div class="stat-card primary-stat">
                        <span class="stat-label">Tổng Điểm Số</span>
                        <span id="final-score" class="stat-value highlight-cyan">0</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-label">Điểm Cao Nhất</span>
                        <span id="game-over-high-score" class="stat-value highlight-gold">0</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-label">Thời Gian Sống Sót</span>
                        <span id="stat-time" class="stat-value">0s</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-label">Số Lần Lật Trọng Lực</span>
                        <span id="stat-flips" class="stat-value">0</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-label">Tinh Thể Thu Thu thập</span>
                        <span id="stat-crystals" class="stat-value">0</span>
                    </div>
                </div>

                <div id="new-high-score-msg" class="new-record-banner hidden">
                    🎉 KỶ LỤC MỚI ĐÃ ĐƯỢC THIẾT LẬP! 🎉
                </div>

                <button id="btn-restart" class="btn-glow btn-primary">
                    <span class="btn-text">CHƠI LẠI NGAY</span>
                    <span class="btn-icon">🔄</span>
                </button>
            </div>
        </section>
    </div>

    <!-- Nạp mã nguồn Javascript theo thứ tự module -->
    <script src="js/audio.js"></script>
    <script src="js/particles.js"></script>
    <script src="js/game.js"></script>
</body>
</html>
