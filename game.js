/**
 * ==========================================================================
 * ANTIGRAVITY - WEB AUDIO API SOUND SYNTHESIZER (AUDIO.JS)
 * ==========================================================================
 * Lớp SoundManager tạo các hiệu ứng âm thanh tổng hợp (procedural audio)
 * bằng Web Audio API mà không cần tải bất kỳ tệp audio bên ngoài nào.
 */

class SoundManager {
    constructor() {
        this.ctx = null;
        this.isMuted = false;
        
        // Khôi phục trạng thái bật/tắt âm thanh từ localStorage
        const savedMute = localStorage.getItem('antigravity_muted');
        if (savedMute !== null) {
            this.isMuted = savedMute === 'true';
        }
    }

    /**
     * Khởi tạo AudioContext (Bắt buộc gọi sau khi người dùng tương tác click/tap)
     */
    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    /**
     * Đảo ngược trạng thái Âm thanh (Mute/Unmute)
     */
    toggleMute() {
        this.isMuted = !this.isMuted;
        localStorage.setItem('antigravity_muted', this.isMuted);
        return this.isMuted;
    }

    /**
     * Hiệu ứng âm thanh khi Lật trọng lực (Gravity Flip)
     * Pitch bend: Chuyển đổi tần số nhanh chóng để tạo cảm giác lật ngược không gian
     */
    playFlip(isUpward = true) {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        
        const startFreq = isUpward ? 180 : 540;
        const endFreq = isUpward ? 540 : 180;

        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.15);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.15);
    }

    /**
     * Hiệu ứng âm thanh khi Ăn Tinh Thể / Thu thập Power-up
     * Hợp âm Arpeggio vui tươi phát sáng
     */
    playCollect() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const freqs = [523.25, 659.25, 783.99, 1046.50]; // Hợp âm C Major (C5 - E5 - G5 - C6)

        freqs.forEach((freq, index) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + index * 0.04);

            gain.gain.setValueAtTime(0.2, now + index * 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.04 + 0.1);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now + index * 0.04);
            osc.stop(now + index * 0.04 + 0.1);
        });
    }

    /**
     * Hiệu ứng âm thanh khi Kích hoạt Giáp Năng Lượng (Shield)
     */
    playShield() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.3);

        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.35);
    }

    /**
     * Hiệu ứng âm thanh khi Va chạm / Thua (Explosion / Game Over)
     * Tiếng nổ tần số thấp kết hợp sóng Sawtooth và Noise
     */
    playExplosion() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;

        // Tần số trầm cơ sở
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.5);

        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.5);
    }

    /**
     * Hiệu ứng làm chậm thời gian (Chronos Surge / Slow Motion)
     */
    playSlowMo() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.4);

        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.4);
    }
}

// Khởi tạo instance toàn cục
window.soundManager = new SoundManager();
