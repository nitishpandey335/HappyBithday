/* ═══════════════════════════════════════════════════
   BIRTHDAY APP — Pure Vanilla JS
═══════════════════════════════════════════════════ */

let currentPage = 0;
let musicPlaying = false;
const musicBtn = document.getElementById('musicBtn');
const volSlider = document.getElementById('volSlider');
const musicBars = document.getElementById('musicBars');

/* ══════════════════════════════════════════════════
   WEB AUDIO — Romantic piano/harp melody generator
   No external file needed — works everywhere!
══════════════════════════════════════════════════ */
let audioCtx = null;
let masterGain = null;
let musicNodes = [];
let musicTimer = null;

// Romantic melody — C major pentatonic notes (Hz)
const MELODY = [
    261.63, 329.63, 392.00, 329.63, 293.66, 261.63, // C E G E D C
    349.23, 392.00, 440.00, 392.00, 349.23, 329.63, // F G A G F E
    392.00, 440.00, 523.25, 440.00, 392.00, 349.23, // G A C5 A G F
    329.63, 293.66, 261.63, 220.00, 261.63, 293.66, // E D C A2 C D
];

// Chord pads (background harmony)
const CHORDS = [
    [261.63, 329.63, 392.00], // C maj
    [349.23, 440.00, 523.25], // F maj
    [392.00, 493.88, 587.33], // G maj
    [329.63, 415.30, 493.88], // E min
];

function initAudioCtx() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = (volSlider.value || 60) / 100 * 0.5;
    masterGain.connect(audioCtx.destination);
}

function playNote(freq, startTime, duration, type = 'sine', vol = 0.15) {
    if (!audioCtx) return null;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    // Gentle attack-decay-sustain-release envelope
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.08);
    gain.gain.setValueAtTime(vol * 0.7, startTime + duration * 0.4);
    gain.gain.linearRampToValueAtTime(0, startTime + duration);

    // Soft reverb via delay
    const delay = audioCtx.createDelay(0.5);
    delay.delayTime.value = 0.25;
    const delayGain = audioCtx.createGain();
    delayGain.gain.value = 0.18;

    osc.connect(gain);
    gain.connect(masterGain);
    gain.connect(delay);
    delay.connect(delayGain);
    delayGain.connect(masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.1);
    return osc;
}

function playChord(notes, startTime, duration) {
    notes.forEach(freq => playNote(freq, startTime, duration, 'triangle', 0.04));
}

function scheduleMelody() {
    if (!audioCtx || !musicPlaying) return;

    const now = audioCtx.currentTime;
    const noteDur = 0.55;
    const chordDur = noteDur * 4;

    MELODY.forEach((freq, i) => {
        playNote(freq, now + i * noteDur, noteDur * 1.4, 'sine', 0.18);
        // Add harmony note (third above)
        playNote(freq * 1.26, now + i * noteDur, noteDur * 1.2, 'sine', 0.06);
    });

    // Background chord pads
    CHORDS.forEach((chord, i) => {
        playChord(chord, now + i * chordDur * 1.5, chordDur * 1.4);
    });

    // Schedule next loop slightly before this one ends
    const totalDur = MELODY.length * noteDur * 1000;
    musicTimer = setTimeout(scheduleMelody, totalDur - 400);
}

function startMusic() {
    initAudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    musicPlaying = true;
    musicBtn.classList.add('playing');
    musicBtn.textContent = '🎵';
    musicBars.style.display = 'flex';
    scheduleMelody();
}

function stopMusic() {
    musicPlaying = false;
    clearTimeout(musicTimer);
    // Fade out gracefully
    if (masterGain && audioCtx) {
        masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
        setTimeout(() => {
            if (masterGain) masterGain.gain.value = (volSlider.value || 60) / 100 * 0.5;
        }, 400);
    }
    musicBtn.classList.remove('playing');
    musicBtn.textContent = '🔇';
    musicBars.style.display = 'none';
}

musicBtn.addEventListener('click', () => {
    if (musicPlaying) {
        stopMusic();
    } else {
        startMusic();
    }
});

volSlider.addEventListener('input', () => {
    if (masterGain && audioCtx) {
        masterGain.gain.value = volSlider.value / 100 * 0.5;
    }
});

/* ── PAGE NAVIGATION ── */
function goToPage(n) {
    const prev = document.getElementById('page' + currentPage);
    const next = document.getElementById('page' + n);
    if (!next || n === currentPage) return;

    prev.classList.remove('active');
    setTimeout(() => {
        next.classList.add('active');
        currentPage = n;
        updateDots();
        initPageEffects(n);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 300);

    // Show UI elements from page 1 onwards
    if (n >= 1) {
        document.getElementById('musicPlayer').style.display = 'flex';
        document.getElementById('pageDots').style.display = 'flex';
        if (!musicPlaying) startMusic();
    }
}

function updateDots() {
    document.querySelectorAll('.dot').forEach(d => {
        d.classList.toggle('active', parseInt(d.dataset.page) === currentPage);
    });
}

document.querySelectorAll('.dot').forEach(d => {
    d.addEventListener('click', () => goToPage(parseInt(d.dataset.page)));
});

/* ── STARS CANVAS ── */
function initStars(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;

    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 130 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: .5 + Math.random() * 1.8,
        alpha: Math.random(),
        speed: .003 + Math.random() * .005,
        dir: Math.random() > .5 ? 1 : -1,
    }));

    const draw = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        stars.forEach(s => {
            s.alpha += s.speed * s.dir;
            if (s.alpha >= 1 || s.alpha <= 0.1) s.dir *= -1;
            ctx.save();
            ctx.globalAlpha = s.alpha;
            ctx.fillStyle = '#fff';
            ctx.shadowBlur = 5; ctx.shadowColor = '#fff';
            ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });
        raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
}

/* ── PARTICLES CANVAS ── */
function initParticles(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;
    const COLORS = ['rgba(255,215,0,', 'rgba(255,105,157,', 'rgba(255,255,255,'];
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 140 }, () => createParticle(canvas));

    function createParticle(c) {
        return {
            x: Math.random() * c.width, y: c.height + 10,
            vx: (Math.random() - .5) * .6, vy: -.4 - Math.random() * .6,
            alpha: .3 + Math.random() * .7,
            size: .8 + Math.random() * 2.2,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
        };
    }

    const draw = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => {
            p.x += p.vx; p.y += p.vy; p.alpha -= .003;
            if (p.alpha <= 0 || p.y < -10) Object.assign(p, createParticle(canvas), { y: canvas.height + 10, alpha: .3 + Math.random() * .7 });
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.fillStyle = p.color + p.alpha + ')';
            ctx.shadowBlur = 6; ctx.shadowColor = p.color + '.8)';
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });
        raf = requestAnimationFrame(draw);
    };
    draw();
}

/* ── FLOATING EMOJIS ── */
const EMOJI_SETS = {
    0: ['🌹', '💖', '✨', '🎀', '🦋', '💕', '⭐', '🌸'],
    1: ['❤️', '💕', '💖', '💗', '🦋', '✨', '🌸', '💝'],
    2: ['💌', '❤️', '💕', '✨', '🌹', '💖'],
    4: ['🎆', '💖', '🎊', '✨', '❤️', '🎉', '💫', '🌹', '💕', '🎈'],
};

function initFloaters(containerId, page) {
    const c = document.getElementById(containerId);
    if (!c) return;
    c.innerHTML = '';
    const emojis = EMOJI_SETS[page] || EMOJI_SETS[1];
    emojis.forEach((e, i) => {
        const span = document.createElement('span');
        span.className = 'floater';
        span.textContent = e;
        span.style.cssText = `left:${8 + i * (85 / emojis.length)}%;animation-duration:${6 + Math.random() * 4}s;animation-delay:${i * .6}s;font-size:${1 + Math.random() * .6}rem`;
        c.appendChild(span);
    });
}

/* ── FAIRY LIGHTS ── */
function initFairyLights(containerId, count = 22) {
    const c = document.getElementById(containerId);
    if (!c) return;
    c.innerHTML = '';
    for (let i = 0; i < count; i++) {
        const d = document.createElement('div');
        d.className = 'fl-light';
        d.style.animationDelay = (i * .18) + 's';
        c.appendChild(d);
    }
}

/* ── CONFETTI ── */
function initConfetti(containerId) {
    const c = document.getElementById(containerId);
    if (!c) return;
    const COLORS = ['#ff1744', '#ff69b4', '#ffd700', '#ff6b9d', '#e91e63', '#ba68c8', '#ffb3d1', '#fff'];
    const create = () => {
        const el = document.createElement('div');
        const size = 5 + Math.random() * 8;
        const color = COLORS[Math.floor(Math.random() * COLORS.length)];
        const round = Math.random() > .5;
        el.style.cssText = `
      position:absolute;top:-15px;left:${Math.random() * 100}%;
      width:${size}px;height:${round ? size : size * .5}px;
      background:${color};border-radius:${round ? '50%' : '2px'};
      opacity:1;animation:confettiFall ${3 + Math.random() * 4}s linear forwards;
      animation-delay:${Math.random() * 1.5}s
    `;
        c.appendChild(el);
        el.addEventListener('animationend', () => el.remove());
    };
    // Burst then drizzle
    for (let i = 0; i < 70; i++) setTimeout(create, i * 40);
    return setInterval(create, 250);
}

/* Add confetti keyframe dynamically */
const confettiStyle = document.createElement('style');
confettiStyle.textContent = `
@keyframes confettiFall{
  0%  {top:-15px;transform:translateX(0) rotate(0deg) scale(1);opacity:1}
  25% {transform:translateX(25px) rotate(90deg) scale(1.05)}
  50% {transform:translateX(-18px) rotate(180deg) scale(.95)}
  75% {transform:translateX(32px) rotate(270deg) scale(1.02);opacity:.8}
  100%{top:110%;transform:translateX(-10px) rotate(360deg) scale(.7);opacity:0}
}`;
document.head.appendChild(confettiStyle);

/* ── BALLOONS (page 1) ── */
function initBalloons() {
    const c = document.getElementById('balloons1');
    if (!c) return;
    c.innerHTML = '';
    const colors = ['#ff6b9d', '#ff1744', '#ff69b4', '#e91e63', '#ff85b3'];
    colors.forEach((col, i) => {
        const b = document.createElement('div');
        b.className = 'balloon';
        b.style.cssText = `background:${col};left:${10 + i * 18}%;animation-delay:${i * .5}s`;
        const s = document.createElement('div');
        s.className = 'balloon-string';
        b.appendChild(s);
        c.appendChild(b);
    });
}

/* ── FIREWORKS (page 4) ── */
let fwRaf, fwInterval;
function initFireworks() {
    const canvas = document.getElementById('fireworksCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const COLORS = ['#ffd700', '#ff6b9d', '#ff1744', '#ff69b4', '#ffb3d1', '#fff', '#e91e63', '#ba68c8'];
    const particles = [];

    class FW {
        constructor(x, y) {
            this.x = x; this.y = y;
            this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
            this.vx = (Math.random() - .5) * 7; this.vy = (Math.random() - .5) * 7 - 2.5;
            this.alpha = 1; this.r = 2 + Math.random() * 3; this.g = .09;
        }
        update() { this.x += this.vx; this.y += this.vy; this.vy += this.g; this.alpha -= .018; }
        draw() {
            ctx.save(); ctx.globalAlpha = Math.max(0, this.alpha);
            ctx.fillStyle = this.color; ctx.shadowBlur = 8; ctx.shadowColor = this.color;
            ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
    }

    const burst = (x, y) => {
        for (let i = 0; i < 65; i++) particles.push(new FW(x, y));
    };

    fwInterval = setInterval(() => burst(Math.random() * canvas.width, Math.random() * canvas.height * .6), 700);

    canvas.addEventListener('click', e => burst(e.clientX, e.clientY));
    canvas.addEventListener('touchstart', e => {
        const t = e.touches[0]; burst(t.clientX, t.clientY);
    }, { passive: true });

    const draw = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = particles.length - 1; i >= 0; i--) {
            particles[i].update(); particles[i].draw();
            if (particles[i].alpha <= 0) particles.splice(i, 1);
        }
        fwRaf = requestAnimationFrame(draw);
    };
    draw();
}

function stopFireworks() {
    clearInterval(fwInterval);
    cancelAnimationFrame(fwRaf);
}

/* ── LOVE LETTER — staggered line reveal ── */
function revealLetterLines() {
    const lines = document.querySelectorAll('.letter-line');
    lines.forEach((l, i) => {
        setTimeout(() => l.classList.add('visible'), 300 + i * 180);
    });
}

/* ── GALLERY — keyboard accessibility ── */
document.querySelectorAll('.gallery-card').forEach(card => {
    card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') card.click();
    });
});

/* ── LIGHTBOX ── */
function openLightbox(src, caption) {
    document.getElementById('lbImg').src = src;
    document.getElementById('lbCaption').textContent = caption;
    const lb = document.getElementById('lightbox');
    lb.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    // Close on ESC
    document.addEventListener('keydown', lbKeyHandler);
}

function closeLightbox() {
    document.getElementById('lightbox').style.display = 'none';
    document.body.style.overflow = '';
    document.removeEventListener('keydown', lbKeyHandler);
}

function lbKeyHandler(e) {
    if (e.key === 'Escape') closeLightbox();
}

/* ── PAGE-SPECIFIC INIT ── */
function initPageEffects(n) {
    initStars('stars' + n);
    initFloaters('floaters' + n, n);

    if (n === 0) {
        // hint text fade in
        setTimeout(() => {
            const h = document.getElementById('hintText');
            if (h) { h.style.transition = 'opacity .8s'; h.style.opacity = '1'; }
        }, 1500);
    }
    if (n === 1) {
        initParticles('particles1');
        initConfetti('confetti1');
        initBalloons();
        initFairyLights('fairyLights1');
    }
    if (n === 2) {
        revealLetterLines();
    }
    if (n === 3) {
        initFairyLights('fairyLights3');
    }
    if (n === 4) {
        initFireworks();
    } else {
        stopFireworks();
    }
}

/* ── PAGE 0 — ENVELOPE CLICK ── */
(function initEnvelope() {
    const env = document.getElementById('envelope');
    const wrap = document.getElementById('envWrap');
    const flap = document.getElementById('envFlap');
    const burst = document.getElementById('sparkleBurst');
    const hint = document.getElementById('hintText');
    const opening = document.getElementById('openingText');
    let opened = false;

    const open = () => {
        if (opened) return;
        opened = true;
        env.classList.add('opened');
        flap.style.transform = 'rotateX(-180deg)';
        hint.style.display = 'none';
        opening.style.display = 'block';

        // Sparkle rays
        burst.style.display = 'block';
        for (let i = 0; i < 12; i++) {
            const ray = document.createElement('div');
            ray.className = 'sparkle-ray';
            ray.style.transform = `rotate(${i * 30}deg)`;
            burst.appendChild(ray);
        }
        // Letter peek
        const peek = document.createElement('div');
        peek.className = 'letter-peek';
        peek.textContent = '🎂';
        env.appendChild(peek);

        setTimeout(() => goToPage(1), 1800);
    };

    env.addEventListener('click', open);
    env.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') open(); });
})();

/* ── INIT on load ── */
window.addEventListener('DOMContentLoaded', () => {
    initPageEffects(0);
    startCountdown();
});
/* ══════════════════════════════════════════════════
   COUNTDOWN TIMER  —  24 August 2026
══════════════════════════════════════════════════ */
function startCountdown() {
    const target = new Date('2026-08-24T00:00:00').getTime();

    const elDays = document.getElementById('cdDays');
    const elHours = document.getElementById('cdHours');
    const elMins = document.getElementById('cdMins');
    const elSecs = document.getElementById('cdSecs');
    const wrap = document.getElementById('countdownWrap');
    if (!wrap) return;

    function pad(n) { return String(n).padStart(2, '0'); }

    function animateTick(el, newVal) {
        const cur = el.textContent;
        if (cur === newVal) return;
        el.style.animation = 'none';
        el.textContent = newVal;
        // force reflow then re-apply animation
        void el.offsetWidth;
        el.style.animation = 'numPop .15s ease';
    }

    function tick() {
        const now = Date.now();
        const diff = target - now;

        if (diff <= 0) {
            // Birthday has arrived!
            wrap.innerHTML = `<p class="cd-birthday-msg">🎂 Happy Birthday My Bubu! 💖🎂</p>`;
            return;
        }

        const days = Math.floor(diff / 86400000);
        const hours = Math.floor((diff % 86400000) / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);

        animateTick(elDays, pad(days));
        animateTick(elHours, pad(hours));
        animateTick(elMins, pad(mins));
        animateTick(elSecs, pad(secs));
    }

    tick();
    setInterval(tick, 1000);
}

/* ══════════════════════════════════════════════════
   CAKE CUTTING
══════════════════════════════════════════════════ */
let cakeCut = false;

function cutCake() {
    if (cakeCut) return;
    cakeCut = true;

    initAudioCtx(); // ensure audio context ready

    const cake = document.getElementById('cakeEl');
    const knife = document.getElementById('cakeKnife');
    const cutLine = document.getElementById('cutLine');
    const slice = document.getElementById('cakeSlice');
    const msg = document.getElementById('cutMsg');
    const hint = document.getElementById('cakeHint');
    const flames = document.querySelectorAll('#cakeEl .flame');

    // Hide hint
    if (hint) hint.style.opacity = '0';

    // 1. Show knife swooping down
    knife.style.opacity = '1';
    knife.classList.add('cutting');

    // 2. Cut line slides across
    setTimeout(() => cutLine.classList.add('slicing'), 250);

    // 3. Blow out candles
    setTimeout(() => {
        flames.forEach((f, i) => setTimeout(() => f.classList.add('blown'), i * 80));
    }, 300);

    // 4. Play cutting sound (two quick notes)
    setTimeout(() => playCutSound(), 400);

    // 5. Slice pops out
    setTimeout(() => {
        slice.style.opacity = '1';
        slice.classList.add('pop');
    }, 550);

    // 6. Shake cake
    setTimeout(() => {
        cake.style.animation = 'cakeShake .4s ease';
        cake.style.cursor = 'default';
    }, 500);

    // 7. Confetti burst
    setTimeout(() => cakeCutConfetti(), 600);

    // 8. Happy Birthday message
    setTimeout(() => {
        msg.style.display = 'block';
    }, 900);

    // 9. Play birthday sound melody
    setTimeout(() => playBirthdaySound(), 700);
}

function playCutSound() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    // Quick "swoosh" — descending notes
    [600, 450, 350].forEach((freq, i) => {
        playNote(freq, now + i * 0.06, 0.12, 'sawtooth', 0.08);
    });
}

function playBirthdaySound() {
    if (!audioCtx) return;
    // "Happy Birthday" first 4 notes: G G A G C B
    const notes = [392, 392, 440, 392, 523.25, 493.88];
    const durs = [0.3, 0.3, 0.6, 0.6, 0.6, 1.0];
    let t = audioCtx.currentTime;
    notes.forEach((freq, i) => {
        playNote(freq, t, durs[i], 'sine', 0.22);
        playNote(freq / 2, t, durs[i], 'triangle', 0.06); // bass octave
        t += durs[i] + 0.05;
    });
}

function cakeCutConfetti() {
    // Create a temp container
    const c = document.createElement('div');
    c.className = 'cake-confetti';
    document.body.appendChild(c);

    const COLORS = ['#ffd700', '#ff6b9d', '#ff1744', '#ff69b4', '#fff', '#e91e63', '#ba68c8', '#ffb3d1'];
    // Burst from center
    for (let i = 0; i < 120; i++) {
        const el = document.createElement('div');
        const size = 5 + Math.random() * 9;
        const color = COLORS[Math.floor(Math.random() * COLORS.length)];
        const round = Math.random() > .4;
        const startX = 40 + Math.random() * 20; // burst from ~center
        el.style.cssText = `
            position:absolute;
            top:40%;
            left:${startX}%;
            width:${size}px;
            height:${round ? size : size * .5}px;
            background:${color};
            border-radius:${round ? '50%' : '2px'};
            opacity:1;
            animation:cakeBurst ${1.2 + Math.random() * 1.5}s ease-out forwards;
            animation-delay:${Math.random() * .3}s;
        `;
        c.appendChild(el);
    }

    // Add burst keyframe once
    if (!document.getElementById('cakeBurstStyle')) {
        const s = document.createElement('style');
        s.id = 'cakeBurstStyle';
        s.textContent = `
        @keyframes cakeBurst {
            0%   { transform: translate(0,0) rotate(0deg) scale(1); opacity: 1; }
            100% {
                transform:
                    translate(
                        calc((var(--rx,1) - .5) * 400px),
                        calc(-200px - var(--ry,0) * 300px)
                    )
                    rotate(calc(var(--rr,1) * 540deg))
                    scale(.4);
                opacity: 0;
            }
        }`;
        document.head.appendChild(s);
    }

    // Assign random CSS vars for direction
    c.querySelectorAll('div').forEach(el => {
        el.style.setProperty('--rx', Math.random());
        el.style.setProperty('--ry', Math.random());
        el.style.setProperty('--rr', Math.random() > .5 ? 1 : -1);
    });

    // Clean up after animation
    setTimeout(() => c.remove(), 3000);
}

/* Cake shake keyframe */
const cakeShakeStyle = document.createElement('style');
cakeShakeStyle.textContent = `
@keyframes cakeShake {
    0%,100% { transform: translateY(0) rotate(0deg); }
    20%      { transform: translateY(-8px) rotate(-3deg); }
    40%      { transform: translateY(4px) rotate(3deg); }
    60%      { transform: translateY(-5px) rotate(-2deg); }
    80%      { transform: translateY(2px) rotate(1deg); }
}`;
document.head.appendChild(cakeShakeStyle);

/* ══════════════════════════════════════════════════
   PAGE 5  —  CELEBRATE: Dance Music + Particles
══════════════════════════════════════════════════ */

// ── Dance / party music (upbeat synth beat) ──
let danceTimer = null;
let danceBeating = false;

// BPM = 128, beat every ~0.47s
const DANCE_BPM = 128;
const BEAT_INTERVAL = 60 / DANCE_BPM;   // seconds

// Upbeat party melody (C major, bouncy)
const PARTY_MELODY = [
    523.25, 659.25, 783.99, 659.25,   // C5 E5 G5 E5
    698.46, 783.99, 880.00, 783.99,   // F5 G5 A5 G5
    523.25, 587.33, 659.25, 587.33,   // C5 D5 E5 D5
    523.25, 440.00, 392.00, 440.00,   // C5 A4 G4 A4
];

function playDrumKick(t) {
    if (!audioCtx) return;
    // Sub-bass thump
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain); gain.connect(masterGain);
    osc.start(t); osc.stop(t + 0.18);
}

function playHiHat(t, vol = 0.06) {
    if (!audioCtx) return;
    const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.05, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const src = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    const filt = audioCtx.createBiquadFilter();
    filt.type = 'highpass'; filt.frequency.value = 8000;
    src.buffer = buf;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    src.connect(filt); filt.connect(gain); gain.connect(masterGain);
    src.start(t); src.stop(t + 0.06);
}

function playDanceSnare(t) {
    if (!audioCtx) return;
    // White noise burst
    const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.12, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1);
    const src = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    src.buffer = buf;
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    src.connect(gain); gain.connect(masterGain);
    src.start(t); src.stop(t + 0.13);
}

function scheduleDanceLoop() {
    if (!audioCtx || !danceBeating) return;

    const now = audioCtx.currentTime;
    const B = BEAT_INTERVAL;

    // 4-beat bar: kick snare kick snare
    playDrumKick(now);           // beat 1 — kick
    playHiHat(now + B * 0.5);   // off-beat hi-hat
    playDanceSnare(now + B);     // beat 2 — snare
    playHiHat(now + B * 1.5);
    playDrumKick(now + B * 2);   // beat 3 — kick
    playHiHat(now + B * 2.5);
    playDanceSnare(now + B * 3); // beat 4 — snare
    playHiHat(now + B * 3.5);

    // Melody notes on top
    PARTY_MELODY.forEach((freq, i) => {
        const t = now + (i * B * 0.5);
        playNote(freq, t, B * 0.45, 'square', 0.1);
        // bass octave
        playNote(freq / 2, t, B * 0.45, 'triangle', 0.04);
    });

    // Chord stabs every 2 beats
    [[523.25, 659.25, 783.99], [698.46, 880.00, 1046.5]].forEach((chord, i) => {
        playChord(chord, now + i * B * 2, B * 0.3);
    });

    const barDur = B * 4 * 1000;
    danceTimer = setTimeout(scheduleDanceLoop, barDur - 80);
}

function startDanceMusic() {
    // Stop romantic music first
    if (musicPlaying) stopMusic();
    initAudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    danceBeating = true;
    // Slightly louder master
    if (masterGain) masterGain.gain.value = (volSlider.value || 60) / 100 * 0.65;
    scheduleDanceLoop();
}

function stopDanceMusic() {
    danceBeating = false;
    clearTimeout(danceTimer);
    if (masterGain && audioCtx) {
        masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
        setTimeout(() => {
            if (masterGain) masterGain.gain.value = (volSlider.value || 60) / 100 * 0.5;
        }, 400);
    }
}

// ── Celebrate particle canvas (colorful confetti stream) ──
let celebRaf;
function initCelebrateCanvas() {
    const canvas = document.getElementById('celebrateCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const COLORS = ['#ffd700', '#ff1744', '#ff6b9d', '#00e5ff', '#69f0ae', '#ea80fc', '#fff', '#ff69b4'];
    const items = Array.from({ length: 80 }, () => makeCelebItem(canvas));

    function makeCelebItem(c) {
        return {
            x: Math.random() * c.width,
            y: -20 - Math.random() * c.height,
            vx: (Math.random() - 0.5) * 2,
            vy: 1.5 + Math.random() * 2.5,
            size: 4 + Math.random() * 8,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            shape: Math.random() > 0.5 ? 'circle' : 'rect',
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.15,
            alpha: 0.7 + Math.random() * 0.3,
        };
    }

    const draw = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        items.forEach(p => {
            p.x += p.vx; p.y += p.vy; p.rot += p.rotSpeed;
            if (p.y > canvas.height + 20) Object.assign(p, makeCelebItem(canvas), { y: -20 });
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.shadowBlur = 6; ctx.shadowColor = p.color;
            ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            if (p.shape === 'circle') {
                ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
            }
            ctx.restore();
        });
        celebRaf = requestAnimationFrame(draw);
    };
    draw();
}

function stopCelebrateCanvas() {
    cancelAnimationFrame(celebRaf);
}

// ── Hook into initPageEffects & goToPage ──
// Extend existing initPageEffects
const _origInitPageEffects = initPageEffects;
initPageEffects = function (n) {
    _origInitPageEffects(n);
    if (n === 5) {
        initStars('stars5');
        initCelebrateCanvas();
        startDanceMusic();
    } else {
        stopCelebrateCanvas();
        stopDanceMusic();
        // Restart romantic music if going back from page 5
        if (n >= 1 && !musicPlaying && !danceBeating) startMusic();
    }
};
