(function () {
    'use strict';

    const MAX_BUBBLES = 100;
    const BUBBLE_LIFETIME_MS = 6000;
    const POP_DURATION_MS = 200;

    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    const area = document.getElementById('bubble-area');

    let bubbles = [];
    let popParticles = [];
    let width = 0;
    let height = 0;
    let audioCtx = null;

    function getCanvasCoords(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }

    function playPopSound() {
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.frequency.setValueAtTime(800, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 0.08);
            osc.type = 'sine';
            gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
            osc.start(audioCtx.currentTime);
            osc.stop(audioCtx.currentTime + 0.1);
        } catch (e) {}
    }

    function spawnBubbles(x, y) {
        const count = 1 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
            if (bubbles.length >= MAX_BUBBLES) {
                bubbles.shift();
            }
            const radius = 15 + Math.random() * 25;
            const offsetX = (Math.random() - 0.5) * 40;
            const offsetY = (Math.random() - 0.5) * 40;
            bubbles.push({
                x: x + offsetX,
                y: y + offsetY,
                radius: radius,
                vx: (Math.random() - 0.5) * 0.4,
                vy: -1.2 - Math.random() * 0.8,
                createdAt: Date.now(),
                state: 'float'
            });
        }
    }

    function popBubble(bubble, index) {
        playPopSound();
        const now = Date.now();
        for (let i = 0; i < 5; i++) {
            const angle = (Math.PI * 2 * i) / 5 + Math.random();
            popParticles.push({
                x: bubble.x,
                y: bubble.y,
                vx: Math.cos(angle) * 3,
                vy: Math.sin(angle) * 3,
                radius: 4,
                opacity: 1,
                createdAt: now
            });
        }
        bubbles.splice(index, 1);
    }

    function drawBubble(bubble) {
        const r = bubble.radius;
        const x = bubble.x;
        const y = bubble.y;

        const gradient = ctx.createRadialGradient(
            x - r * 0.3, y - r * 0.3, 0,
            x, y, r
        );
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        gradient.addColorStop(0.4, 'rgba(200, 230, 255, 0.4)');
        gradient.addColorStop(1, 'rgba(150, 200, 255, 0.15)');

        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    function drawPopParticle(p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + p.opacity + ')';
        ctx.fill();
    }

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width;
        canvas.height = height;
    }

    function tick() {
        const now = Date.now();
        ctx.clearRect(0, 0, width, height);

        for (let i = bubbles.length - 1; i >= 0; i--) {
            const b = bubbles[i];
            b.x += b.vx;
            b.y += b.vy;
            b.vx += (Math.random() - 0.5) * 0.08;
            b.vx = Math.max(-0.8, Math.min(0.8, b.vx));

            if (b.y + b.radius < 0 || now - b.createdAt > BUBBLE_LIFETIME_MS) {
                popBubble(b, i);
            } else {
                drawBubble(b);
            }
        }

        for (let j = popParticles.length - 1; j >= 0; j--) {
            const p = popParticles[j];
            p.x += p.vx;
            p.y += p.vy;
            p.opacity -= 0.03;
            if (p.opacity <= 0) {
                popParticles.splice(j, 1);
            } else {
                drawPopParticle(p);
            }
        }

        requestAnimationFrame(tick);
    }

    function handlePoint(clientX, clientY) {
        const { x, y } = getCanvasCoords(clientX, clientY);
        spawnBubbles(x, y);
    }

    area.addEventListener('touchstart', function (e) {
        e.preventDefault();
        for (let i = 0; i < e.touches.length; i++) {
            handlePoint(e.touches[i].clientX, e.touches[i].clientY);
        }
    }, { passive: false });

    area.addEventListener('click', function (e) {
        handlePoint(e.clientX, e.clientY);
    });

    window.addEventListener('resize', resize);
    resize();
    requestAnimationFrame(tick);
})();
