// Mobs and Map Configurations for Ragnarok Leveling MMORPG

const MAP_TYPES = {
    FOREST: 'Grass Forest',
    SEA: 'Sea Map',
    VULCAN: 'Vulcan Map',
    SKY: 'Sky Map',
    CRYSTAL_DEFENSE: 'Crystal Defense',
    PVP_ARENA: 'PVP Arena'
};

const MAP_CONFIGS = {
    [MAP_TYPES.FOREST]: {
        name: 'Grass Forest',
        bgColor: '#4ade80', // Greenish forest
        accentColor: '#16a34a',
        gridColor: '#22c55e',
        ambientSound: 'forest',
        minLevel: 1,
        maxLevel: 15,
        portals: [
            { targetMap: MAP_TYPES.SEA, x: 2300, y: 750, radius: 25, label: 'Portal to Sea Map' }
        ]
    },
    [MAP_TYPES.SEA]: {
        name: 'Sea Map',
        bgColor: '#38bdf8', // Light blue ocean
        accentColor: '#0284c7',
        gridColor: '#0ea5e9',
        ambientSound: 'sea',
        minLevel: 15,
        maxLevel: 30,
        portals: [
            { targetMap: MAP_TYPES.FOREST, x: 100, y: 750, radius: 25, label: 'Portal to Forest' },
            { targetMap: MAP_TYPES.VULCAN, x: 2300, y: 750, radius: 25, label: 'Portal to Vulcan' }
        ]
    },
    [MAP_TYPES.VULCAN]: {
        name: 'Vulcan Map',
        bgColor: '#f97316', // Fiery orange
        accentColor: '#ea580c',
        gridColor: '#dd570c',
        ambientSound: 'lava',
        minLevel: 30,
        maxLevel: 50,
        portals: [
            { targetMap: MAP_TYPES.SEA, x: 100, y: 750, radius: 25, label: 'Portal to Sea Map' },
            { targetMap: MAP_TYPES.SKY, x: 2300, y: 750, radius: 25, label: 'Portal to Sky Map' }
        ]
    },
    [MAP_TYPES.SKY]: {
        name: 'Sky Map',
        bgColor: '#e0f2fe', // Bright sky blue/white clouds
        accentColor: '#0284c7',
        gridColor: '#bae6fd',
        ambientSound: 'wind',
        minLevel: 50,
        maxLevel: 100,
        portals: [
            { targetMap: MAP_TYPES.VULCAN, x: 100, y: 750, radius: 25, label: 'Portal to Vulcan' },
            { targetMap: MAP_TYPES.FOREST, x: 2300, y: 750, radius: 25, label: 'Portal to Forest (Level +1)' }
        ]
    },
    [MAP_TYPES.CRYSTAL_DEFENSE]: {
        name: 'Crystal Defense',
        bgColor: '#e0f2fe', // Bright sky blue/white clouds
        accentColor: '#0284c7',
        gridColor: '#bae6fd',
        ambientSound: 'wind',
        minLevel: 1,
        maxLevel: 100,
        portals: [] // No portals
    },
    [MAP_TYPES.PVP_ARENA]: {
        name: 'PVP Arena',
        bgColor: '#cbd5e1', // Slate arena
        accentColor: '#64748b',
        gridColor: '#94a3b8',
        ambientSound: 'arena',
        minLevel: 1,
        maxLevel: 100,
        portals: []
    }
};

const MOB_TEMPLATES = {
    [MAP_TYPES.FOREST]: [
        { name: 'Poring', level: 1, maxHp: 50, atk: 5, def: 2, exp: 12, zen: 8, color: '#f87171', size: 15, shape: 'poring' },
        { name: 'Fabre', level: 3, maxHp: 80, atk: 8, def: 4, exp: 25, zen: 15, color: '#84cc16', size: 12, shape: 'fabre' },
        { name: 'Lunatic', level: 5, maxHp: 120, atk: 12, def: 6, exp: 45, zen: 22, color: '#e2e8f0', size: 14, shape: 'lunatic' },
        { name: 'Savage Babe', level: 10, maxHp: 280, atk: 22, def: 12, exp: 120, zen: 50, color: '#b45309', size: 18, shape: 'beast' }
    ],
    [MAP_TYPES.SEA]: [
        { name: 'Plankton', level: 15, maxHp: 400, atk: 35, def: 18, exp: 280, zen: 90, color: '#22d3ee', size: 14, shape: 'jelly' },
        { name: 'Kukre', level: 18, maxHp: 550, atk: 45, def: 25, exp: 420, zen: 120, color: '#fbbf24', size: 16, shape: 'shell' },
        { name: 'Marina', level: 22, maxHp: 750, atk: 58, def: 32, exp: 680, zen: 180, color: '#60a5fa', size: 17, shape: 'jelly' },
        { name: 'Marc', level: 28, maxHp: 1200, atk: 80, def: 45, exp: 1100, zen: 290, color: '#1d4ed8', size: 22, shape: 'fish' }
    ],
    [MAP_TYPES.VULCAN]: [
        { name: 'Fire Imp', level: 30, maxHp: 1800, atk: 120, def: 55, exp: 2100, zen: 420, color: '#f97316', size: 15, shape: 'imp' },
        { name: 'Lava Golem', level: 35, maxHp: 3000, atk: 180, def: 90, exp: 3500, zen: 600, color: '#7c2d12', size: 25, shape: 'golem' },
        { name: 'Magmaring', level: 40, maxHp: 4200, atk: 230, def: 110, exp: 5200, zen: 800, color: '#ea580c', size: 16, shape: 'poring' },
        { name: 'Kasa', level: 47, maxHp: 7500, atk: 340, def: 160, exp: 9800, zen: 1400, color: '#dc2626', size: 23, shape: 'fire_spirit' }
    ],
    [MAP_TYPES.SKY]: [
        { name: 'Whisper', level: 50, maxHp: 9000, atk: 420, def: 200, exp: 13000, zen: 1800, color: '#cbd5e1', size: 18, shape: 'ghost' },
        { name: 'Harpy', level: 58, maxHp: 14000, atk: 580, def: 280, exp: 22000, zen: 2700, color: '#d946ef', size: 20, shape: 'bird' },
        { name: 'Gargoyle', level: 66, maxHp: 22000, atk: 750, def: 380, exp: 38000, zen: 4100, color: '#475569', size: 22, shape: 'golem' },
        { name: 'Valkyrie Randgris', level: 80, maxHp: 65000, atk: 1400, def: 600, exp: 120000, zen: 12000, color: '#fef08a', size: 30, shape: 'valkyrie' }
    ]
};

// ============================================================
// MONSTER SPRITESHEET CACHE
// Each unique shape+color combo gets a 4-frame (256x64) offscreen
// canvas generated once and reused by all mobs of that type.
// Layout: | Idle1 | Idle2 | Idle3 | Idle4 |  (each 64x64)
// ============================================================
const _mobSpriteCache = {};

function _getMobSpriteCacheKey(shape, color) {
    return `${shape}_${color}`;
}

function _getMobSprite(shape, color, size) {
    const key = _getMobSpriteCacheKey(shape, color);
    if (_mobSpriteCache[key]) return _mobSpriteCache[key];

    const FRAME_W = 64;
    const FRAME_H = 64;
    const FRAMES = 4;
    const sheet = document.createElement('canvas');
    sheet.width = FRAME_W * FRAMES;
    sheet.height = FRAME_H;
    const s = sheet.getContext('2d');

    for (let f = 0; f < FRAMES; f++) {
        _drawMobFrame(s, f * FRAME_W, 0, FRAME_W, FRAME_H, f, shape, color, size);
    }

    _mobSpriteCache[key] = sheet;
    return sheet;
}

function _drawMobFrame(s, ox, oy, fw, fh, frame, shape, color, size) {
    const cx = ox + fw / 2;
    const cy = oy + fh / 2 + 4; // Center shifted down slightly so head has room

    // Per-frame idle bob offsets (bouncy breathing)
    const bobTable = [0, -2, 0, 2];
    const bob = bobTable[frame];
    const squash = frame === 3 ? 0.94 : (frame === 1 ? 1.06 : 1.0);

    // Normalized draw size (clamped so it fits in the 64x64 frame)
    const ds = Math.min(size * 1.8, 28);

    // Shadow
    s.fillStyle = 'rgba(0, 0, 0, 0.18)';
    s.beginPath();
    s.ellipse(cx, cy + ds * 0.8, ds * 1.1, ds * 0.3, 0, 0, Math.PI * 2);
    s.fill();

    s.save();
    s.translate(cx, cy + bob);
    s.scale(1, squash);

    s.fillStyle = color;
    s.strokeStyle = '#1e293b';
    s.lineWidth = 2;

    if (shape === 'poring') {
        // Cute jelly blob with bounce
        s.beginPath();
        s.moveTo(-ds, ds * 0.3);
        s.bezierCurveTo(-ds, -ds * 0.8, ds, -ds * 0.8, ds, ds * 0.3);
        s.bezierCurveTo(ds, ds * 0.9, -ds, ds * 0.9, -ds, ds * 0.3);
        s.fill();
        s.stroke();

        // Highlight shine
        s.fillStyle = 'rgba(255,255,255,0.35)';
        s.beginPath();
        s.ellipse(-ds * 0.3, -ds * 0.3, ds * 0.25, ds * 0.15, -0.4, 0, Math.PI * 2);
        s.fill();

        // Eyes
        s.fillStyle = '#1e293b';
        s.beginPath();
        s.arc(-ds * 0.28, ds * 0.05, 2.5, 0, Math.PI * 2);
        s.arc(ds * 0.28, ds * 0.05, 2.5, 0, Math.PI * 2);
        s.fill();

        // Mouth
        s.strokeStyle = '#1e293b';
        s.lineWidth = 1;
        s.beginPath();
        s.arc(0, ds * 0.2, 3, 0, Math.PI);
        s.stroke();

        // Blush
        s.fillStyle = 'rgba(251,113,133,0.5)';
        s.beginPath();
        s.arc(-ds * 0.5, ds * 0.25, 3, 0, Math.PI * 2);
        s.arc(ds * 0.5, ds * 0.25, 3, 0, Math.PI * 2);
        s.fill();

    } else if (shape === 'lunatic') {
        // Bunny body
        s.beginPath();
        s.arc(0, ds * 0.15, ds * 0.8, 0, Math.PI * 2);
        s.fill();
        s.stroke();

        // Left ear
        s.beginPath();
        s.ellipse(-ds * 0.35, -ds * 0.85, ds * 0.22, ds * 0.65, -0.15, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        // Inner ear
        s.fillStyle = '#fecdd3';
        s.beginPath();
        s.ellipse(-ds * 0.35, -ds * 0.85, ds * 0.12, ds * 0.45, -0.15, 0, Math.PI * 2);
        s.fill();

        // Right ear
        s.fillStyle = color;
        s.beginPath();
        s.ellipse(ds * 0.35, -ds * 0.85, ds * 0.22, ds * 0.65, 0.15, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        // Inner ear
        s.fillStyle = '#fecdd3';
        s.beginPath();
        s.ellipse(ds * 0.35, -ds * 0.85, ds * 0.12, ds * 0.45, 0.15, 0, Math.PI * 2);
        s.fill();

        // Ribbon
        s.fillStyle = '#fbbf24';
        s.beginPath();
        s.arc(0, ds * 0.65, ds * 0.22, 0, Math.PI * 2);
        s.fill();

        // Red eyes
        s.fillStyle = '#ef4444';
        s.beginPath();
        s.arc(-ds * 0.22, ds * 0.05, 2.5, 0, Math.PI * 2);
        s.arc(ds * 0.22, ds * 0.05, 2.5, 0, Math.PI * 2);
        s.fill();

        // Whiskers
        s.strokeStyle = '#94a3b8';
        s.lineWidth = 0.8;
        s.beginPath();
        s.moveTo(-ds * 0.45, ds * 0.15); s.lineTo(-ds * 0.9, ds * 0.05);
        s.moveTo(-ds * 0.45, ds * 0.25); s.lineTo(-ds * 0.9, ds * 0.3);
        s.moveTo(ds * 0.45, ds * 0.15); s.lineTo(ds * 0.9, ds * 0.05);
        s.moveTo(ds * 0.45, ds * 0.25); s.lineTo(ds * 0.9, ds * 0.3);
        s.stroke();

    } else if (shape === 'fabre') {
        // Caterpillar with segments
        const segs = 4;
        const segR = ds * 0.42;
        for (let i = segs - 1; i >= 0; i--) {
            const sx = -(i - 1.5) * (ds * 0.62);
            const sy = Math.sin(i * 1.2 + frame * 0.5) * 2;
            // Gradient shade per segment
            s.fillStyle = i === 0 ? color : _shadeColor(color, -i * 8);
            s.beginPath();
            s.arc(sx, sy, segR, 0, Math.PI * 2);
            s.fill();
            s.stroke();
        }
        // Head eye
        s.fillStyle = '#1e293b';
        s.beginPath();
        s.arc(ds * 0.8, -3, 2.5, 0, Math.PI * 2);
        s.fill();
        // Antenna
        s.strokeStyle = '#1e293b';
        s.lineWidth = 1.2;
        s.beginPath();
        s.moveTo(ds * 0.8, -segR * 0.8);
        s.lineTo(ds * 1.0, -segR * 1.6);
        s.moveTo(ds * 0.6, -segR * 0.8);
        s.lineTo(ds * 0.4, -segR * 1.6);
        s.stroke();
        // Antenna tips
        s.fillStyle = '#fbbf24';
        s.beginPath();
        s.arc(ds * 1.0, -segR * 1.6, 1.5, 0, Math.PI * 2);
        s.arc(ds * 0.4, -segR * 1.6, 1.5, 0, Math.PI * 2);
        s.fill();

    } else if (shape === 'beast') {
        // Savage Babe - boar shape
        // Body oval
        s.beginPath();
        s.ellipse(0, ds * 0.1, ds * 0.9, ds * 0.7, 0, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        // Snout
        s.fillStyle = _shadeColor(color, 20);
        s.beginPath();
        s.ellipse(ds * 0.55, ds * 0.15, ds * 0.35, ds * 0.3, 0, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        // Nostrils
        s.fillStyle = '#1e293b';
        s.beginPath();
        s.arc(ds * 0.6, ds * 0.1, 1.5, 0, Math.PI * 2);
        s.arc(ds * 0.6, ds * 0.22, 1.5, 0, Math.PI * 2);
        s.fill();
        // Eyes
        s.fillStyle = '#1e293b';
        s.beginPath();
        s.arc(-ds * 0.1, -ds * 0.15, 2.5, 0, Math.PI * 2);
        s.fill();
        // Tusks
        s.fillStyle = '#f8fafc';
        s.strokeStyle = '#94a3b8';
        s.lineWidth = 1;
        s.beginPath();
        s.moveTo(ds * 0.4, ds * 0.35);
        s.lineTo(ds * 0.55, ds * 0.55);
        s.lineTo(ds * 0.35, ds * 0.45);
        s.closePath();
        s.fill();
        s.stroke();
        // Ears
        s.fillStyle = color;
        s.strokeStyle = '#1e293b';
        s.lineWidth = 1.5;
        s.beginPath();
        s.ellipse(-ds * 0.35, -ds * 0.55, ds * 0.2, ds * 0.3, -0.3, 0, Math.PI * 2);
        s.fill();
        s.stroke();

    } else if (shape === 'jelly') {
        // Jellyfish dome + tentacles
        s.beginPath();
        s.arc(0, -ds * 0.1, ds * 0.75, Math.PI, 0);
        s.quadraticCurveTo(ds * 0.75, ds * 0.3, 0, ds * 0.35);
        s.quadraticCurveTo(-ds * 0.75, ds * 0.3, -ds * 0.75, -ds * 0.1);
        s.fill();
        s.stroke();
        // Translucent shine
        s.fillStyle = 'rgba(255,255,255,0.3)';
        s.beginPath();
        s.ellipse(-ds * 0.2, -ds * 0.3, ds * 0.2, ds * 0.12, -0.3, 0, Math.PI * 2);
        s.fill();
        // Tentacles (wavy per frame)
        s.strokeStyle = _shadeColor(color, -15);
        s.lineWidth = 1.5;
        s.lineCap = 'round';
        for (let t = -2; t <= 2; t++) {
            s.beginPath();
            const tx = t * ds * 0.28;
            s.moveTo(tx, ds * 0.3);
            const waveOff = frame * 0.8;
            s.quadraticCurveTo(tx + Math.sin(t + waveOff) * 4, ds * 0.55, tx + Math.sin(t * 2 + waveOff) * 5, ds * 0.8);
            s.stroke();
        }
        // Eye
        s.fillStyle = '#1e293b';
        s.beginPath();
        s.arc(ds * 0.15, 0, 2.5, 0, Math.PI * 2);
        s.fill();

    } else if (shape === 'shell') {
        // Shell/crab
        s.beginPath();
        s.arc(0, 0, ds * 0.7, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        // Shell spiral lines
        s.strokeStyle = _shadeColor(color, -25);
        s.lineWidth = 1.2;
        s.beginPath();
        s.arc(ds * 0.05, -ds * 0.05, ds * 0.35, 0.3, Math.PI * 1.5);
        s.stroke();
        s.beginPath();
        s.arc(ds * 0.05, -ds * 0.05, ds * 0.2, 0.5, Math.PI * 1.3);
        s.stroke();
        // Claws
        s.fillStyle = _shadeColor(color, 10);
        s.strokeStyle = '#1e293b';
        s.lineWidth = 1.5;
        const clawAngle = frame % 2 === 0 ? 0.15 : -0.15;
        s.save();
        s.translate(-ds * 0.75, ds * 0.1);
        s.rotate(clawAngle);
        s.beginPath();
        s.moveTo(0, -4); s.lineTo(-8, -6); s.lineTo(-6, 0);
        s.lineTo(-8, 6); s.lineTo(0, 4);
        s.closePath();
        s.fill(); s.stroke();
        s.restore();
        s.save();
        s.translate(ds * 0.75, ds * 0.1);
        s.rotate(-clawAngle);
        s.beginPath();
        s.moveTo(0, -4); s.lineTo(8, -6); s.lineTo(6, 0);
        s.lineTo(8, 6); s.lineTo(0, 4);
        s.closePath();
        s.fill(); s.stroke();
        s.restore();
        // Eyes
        s.fillStyle = '#1e293b';
        s.beginPath();
        s.arc(-ds * 0.2, -ds * 0.15, 2, 0, Math.PI * 2);
        s.arc(ds * 0.2, -ds * 0.15, 2, 0, Math.PI * 2);
        s.fill();

    } else if (shape === 'fish') {
        // Fish body
        s.beginPath();
        s.ellipse(0, 0, ds * 0.9, ds * 0.55, 0, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        // Tail fin
        s.fillStyle = _shadeColor(color, -20);
        s.beginPath();
        s.moveTo(-ds * 0.75, 0);
        s.lineTo(-ds * 1.2, -ds * 0.45);
        s.lineTo(-ds * 1.2, ds * 0.45);
        s.closePath();
        s.fill();
        s.stroke();
        // Dorsal fin
        s.fillStyle = _shadeColor(color, 15);
        s.beginPath();
        s.moveTo(-ds * 0.2, -ds * 0.5);
        s.lineTo(0, -ds * 0.9);
        s.lineTo(ds * 0.3, -ds * 0.45);
        s.closePath();
        s.fill();
        s.stroke();
        // Eye
        s.fillStyle = '#ffffff';
        s.beginPath();
        s.arc(ds * 0.4, -ds * 0.1, 4, 0, Math.PI * 2);
        s.fill();
        s.fillStyle = '#1e293b';
        s.beginPath();
        s.arc(ds * 0.42, -ds * 0.1, 2.5, 0, Math.PI * 2);
        s.fill();
        // Scales shimmer
        s.fillStyle = 'rgba(255,255,255,0.2)';
        for (let i = 0; i < 3; i++) {
            s.beginPath();
            s.arc(-ds * 0.15 + i * ds * 0.25, ds * 0.05, ds * 0.12, 0, Math.PI * 2);
            s.fill();
        }

    } else if (shape === 'golem') {
        // Blocky stone golem
        const gw = ds * 0.85;
        const gh = ds * 0.95;
        // Body
        s.beginPath();
        s.roundRect(-gw, -gh, gw * 2, gh * 2, 4);
        s.fill();
        s.stroke();
        // Stone cracks
        s.strokeStyle = _shadeColor(color, -30);
        s.lineWidth = 1.2;
        s.beginPath();
        s.moveTo(-gw * 0.5, -gh * 0.6);
        s.lineTo(-gw * 0.1, -gh * 0.2);
        s.lineTo(-gw * 0.4, gh * 0.3);
        s.moveTo(gw * 0.3, -gh * 0.4);
        s.lineTo(gw * 0.6, gh * 0.1);
        s.stroke();
        // Arms
        s.fillStyle = _shadeColor(color, -10);
        s.strokeStyle = '#1e293b';
        s.lineWidth = 1.8;
        const armSwing = frame % 2 === 0 ? 3 : -3;
        s.fillRect(-gw - 6, -gh * 0.3 + armSwing, 6, gh);
        s.strokeRect(-gw - 6, -gh * 0.3 + armSwing, 6, gh);
        s.fillRect(gw, -gh * 0.3 - armSwing, 6, gh);
        s.strokeRect(gw, -gh * 0.3 - armSwing, 6, gh);
        // Glowing eyes
        s.fillStyle = '#f87171';
        s.shadowColor = '#ef4444';
        s.shadowBlur = 6;
        s.beginPath();
        s.arc(-gw * 0.35, -gh * 0.25, 3.5, 0, Math.PI * 2);
        s.arc(gw * 0.35, -gh * 0.25, 3.5, 0, Math.PI * 2);
        s.fill();
        s.shadowBlur = 0;

    } else if (shape === 'imp') {
        // Fire imp — small, impish
        // Body
        s.beginPath();
        s.arc(0, ds * 0.1, ds * 0.6, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        // Horns
        s.fillStyle = '#7c2d12';
        s.beginPath();
        s.moveTo(-ds * 0.3, -ds * 0.4);
        s.lineTo(-ds * 0.5, -ds * 0.95);
        s.lineTo(-ds * 0.15, -ds * 0.5);
        s.closePath();
        s.fill();
        s.beginPath();
        s.moveTo(ds * 0.3, -ds * 0.4);
        s.lineTo(ds * 0.5, -ds * 0.95);
        s.lineTo(ds * 0.15, -ds * 0.5);
        s.closePath();
        s.fill();
        // Eyes (evil yellow glow)
        s.fillStyle = '#fbbf24';
        s.shadowColor = '#f59e0b';
        s.shadowBlur = 5;
        s.beginPath();
        s.arc(-ds * 0.2, ds * 0.0, 2.5, 0, Math.PI * 2);
        s.arc(ds * 0.2, ds * 0.0, 2.5, 0, Math.PI * 2);
        s.fill();
        s.shadowBlur = 0;
        // Mouth
        s.strokeStyle = '#fbbf24';
        s.lineWidth = 1;
        s.beginPath();
        s.arc(0, ds * 0.2, 4, 0.2, Math.PI - 0.2);
        s.stroke();
        // Tail
        s.strokeStyle = color;
        s.lineWidth = 2;
        s.beginPath();
        s.moveTo(-ds * 0.5, ds * 0.35);
        s.quadraticCurveTo(-ds * 0.9, ds * 0.1, -ds * 0.7, -ds * 0.3);
        s.stroke();
        // Tail tip (arrow)
        s.fillStyle = '#dc2626';
        s.beginPath();
        s.moveTo(-ds * 0.7, -ds * 0.3);
        s.lineTo(-ds * 0.85, -ds * 0.2);
        s.lineTo(-ds * 0.65, -ds * 0.15);
        s.closePath();
        s.fill();

    } else if (shape === 'fire_spirit') {
        // Kasa / Fire spirit - flickering flame shape
        const flicker = frame * 0.7;
        s.fillStyle = color;
        s.beginPath();
        s.moveTo(-ds * 0.6, ds * 0.5);
        s.quadraticCurveTo(-ds * 0.8, -ds * 0.3, -ds * 0.2 + Math.sin(flicker) * 3, -ds * 0.9);
        s.quadraticCurveTo(0, -ds * 0.4, ds * 0.2 + Math.sin(flicker + 1) * 3, -ds * 0.95);
        s.quadraticCurveTo(ds * 0.8, -ds * 0.3, ds * 0.6, ds * 0.5);
        s.closePath();
        s.fill();
        s.stroke();
        // Inner flame
        s.fillStyle = '#fbbf24';
        s.beginPath();
        s.moveTo(-ds * 0.3, ds * 0.4);
        s.quadraticCurveTo(-ds * 0.4, -ds * 0.1, 0, -ds * 0.5 + Math.sin(flicker) * 2);
        s.quadraticCurveTo(ds * 0.4, -ds * 0.1, ds * 0.3, ds * 0.4);
        s.closePath();
        s.fill();
        // Core
        s.fillStyle = '#ffffff';
        s.beginPath();
        s.ellipse(0, ds * 0.1, ds * 0.15, ds * 0.25, 0, 0, Math.PI * 2);
        s.fill();
        // Eyes in core
        s.fillStyle = '#1e293b';
        s.beginPath();
        s.arc(-ds * 0.08, ds * 0.05, 2, 0, Math.PI * 2);
        s.arc(ds * 0.08, ds * 0.05, 2, 0, Math.PI * 2);
        s.fill();

    } else if (shape === 'ghost') {
        // Floating ghost / whisper
        s.fillStyle = 'rgba(203,213,225,0.7)';
        s.beginPath();
        s.moveTo(-ds * 0.7, ds * 0.4);
        s.bezierCurveTo(-ds * 0.7, -ds * 0.9, ds * 0.7, -ds * 0.9, ds * 0.7, ds * 0.4);
        // Wavy bottom tail per frame
        const wave = frame * 0.8;
        s.lineTo(ds * 0.5, ds * 0.8 + Math.sin(wave) * 2);
        s.lineTo(ds * 0.15, ds * 0.55);
        s.lineTo(-ds * 0.15, ds * 0.8 + Math.sin(wave + 1) * 2);
        s.lineTo(-ds * 0.5, ds * 0.55);
        s.closePath();
        s.fill();
        s.stroke();
        // Eyes (large, hollow)
        s.fillStyle = '#0f172a';
        s.beginPath();
        s.ellipse(-ds * 0.25, -ds * 0.05, 4, 5, 0, 0, Math.PI * 2);
        s.ellipse(ds * 0.25, -ds * 0.05, 4, 5, 0, 0, Math.PI * 2);
        s.fill();
        // Pupils
        s.fillStyle = '#ef4444';
        s.beginPath();
        s.arc(-ds * 0.25, -ds * 0.03, 1.5, 0, Math.PI * 2);
        s.arc(ds * 0.25, -ds * 0.03, 1.5, 0, Math.PI * 2);
        s.fill();

    } else if (shape === 'bird') {
        // Harpy — bird-woman
        // Body
        s.beginPath();
        s.ellipse(0, ds * 0.1, ds * 0.5, ds * 0.6, 0, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        // Wings
        s.fillStyle = _shadeColor(color, 15);
        const wingFlap = Math.sin(frame * 1.2) * 0.25;
        // Left wing
        s.save();
        s.rotate(-0.3 + wingFlap);
        s.beginPath();
        s.moveTo(-ds * 0.4, -ds * 0.1);
        s.bezierCurveTo(-ds * 1.4, -ds * 0.9, -ds * 1.3, ds * 0.3, -ds * 0.5, ds * 0.3);
        s.closePath();
        s.fill();
        s.stroke();
        s.restore();
        // Right wing
        s.save();
        s.rotate(0.3 - wingFlap);
        s.beginPath();
        s.moveTo(ds * 0.4, -ds * 0.1);
        s.bezierCurveTo(ds * 1.4, -ds * 0.9, ds * 1.3, ds * 0.3, ds * 0.5, ds * 0.3);
        s.closePath();
        s.fill();
        s.stroke();
        s.restore();
        // Head
        s.fillStyle = '#fed7aa';
        s.beginPath();
        s.arc(0, -ds * 0.5, ds * 0.32, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        // Hair
        s.fillStyle = color;
        s.beginPath();
        s.arc(0, -ds * 0.6, ds * 0.33, Math.PI, 0);
        s.fill();
        // Eyes
        s.fillStyle = '#1e293b';
        s.beginPath();
        s.arc(-ds * 0.12, -ds * 0.5, 1.8, 0, Math.PI * 2);
        s.arc(ds * 0.12, -ds * 0.5, 1.8, 0, Math.PI * 2);
        s.fill();
        // Talons
        s.strokeStyle = '#78350f';
        s.lineWidth = 1.5;
        s.beginPath();
        s.moveTo(-ds * 0.15, ds * 0.65);
        s.lineTo(-ds * 0.25, ds * 0.9);
        s.moveTo(ds * 0.15, ds * 0.65);
        s.lineTo(ds * 0.25, ds * 0.9);
        s.stroke();

    } else if (shape === 'valkyrie') {
        // Grand boss: Valkyrie — golden armor + massive wings
        // Wings behind
        s.fillStyle = 'rgba(255,255,255,0.85)';
        s.strokeStyle = '#cbd5e1';
        s.lineWidth = 1.5;
        const wFlap = Math.sin(frame * 0.9) * 0.15;
        // Left wing
        s.save();
        s.rotate(wFlap);
        s.beginPath();
        s.moveTo(-ds * 0.3, -ds * 0.2);
        s.bezierCurveTo(-ds * 1.6, -ds * 1.3, -ds * 1.5, ds * 0.4, -ds * 0.4, ds * 0.4);
        s.closePath();
        s.fill();
        s.stroke();
        s.restore();
        // Right wing
        s.save();
        s.rotate(-wFlap);
        s.beginPath();
        s.moveTo(ds * 0.3, -ds * 0.2);
        s.bezierCurveTo(ds * 1.6, -ds * 1.3, ds * 1.5, ds * 0.4, ds * 0.4, ds * 0.4);
        s.closePath();
        s.fill();
        s.stroke();
        s.restore();
        // Golden armored body
        s.fillStyle = '#fef08a';
        s.strokeStyle = '#1e293b';
        s.lineWidth = 2;
        s.beginPath();
        s.roundRect(-ds * 0.45, -ds * 0.35, ds * 0.9, ds * 0.8, 5);
        s.fill();
        s.stroke();
        // Armor cross
        s.strokeStyle = '#eab308';
        s.lineWidth = 1.5;
        s.beginPath();
        s.moveTo(0, -ds * 0.35);
        s.lineTo(0, ds * 0.45);
        s.moveTo(-ds * 0.35, ds * 0.05);
        s.lineTo(ds * 0.35, ds * 0.05);
        s.stroke();
        // Head
        s.fillStyle = '#fed7aa';
        s.strokeStyle = '#1e293b';
        s.lineWidth = 1.5;
        s.beginPath();
        s.arc(0, -ds * 0.55, ds * 0.28, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        // Crown/tiara
        s.fillStyle = '#eab308';
        s.beginPath();
        s.moveTo(-ds * 0.25, -ds * 0.7);
        s.lineTo(-ds * 0.2, -ds * 0.9);
        s.lineTo(-ds * 0.1, -ds * 0.75);
        s.lineTo(0, -ds * 0.95);
        s.lineTo(ds * 0.1, -ds * 0.75);
        s.lineTo(ds * 0.2, -ds * 0.9);
        s.lineTo(ds * 0.25, -ds * 0.7);
        s.closePath();
        s.fill();
        s.stroke();
        // Eyes
        s.fillStyle = '#3b82f6';
        s.beginPath();
        s.arc(-ds * 0.1, -ds * 0.55, 2, 0, Math.PI * 2);
        s.arc(ds * 0.1, -ds * 0.55, 2, 0, Math.PI * 2);
        s.fill();
        // Sword
        s.fillStyle = '#94a3b8';
        s.strokeStyle = '#1e293b';
        s.lineWidth = 1.2;
        s.fillRect(ds * 0.5, -ds * 0.6, 3, ds * 1.2);
        s.strokeRect(ds * 0.5, -ds * 0.6, 3, ds * 1.2);
        // Shield
        s.fillStyle = '#eab308';
        s.beginPath();
        s.moveTo(-ds * 0.6, -ds * 0.35);
        s.lineTo(-ds * 0.5, -ds * 0.35);
        s.lineTo(-ds * 0.5, ds * 0.1);
        s.lineTo(-ds * 0.55, ds * 0.25);
        s.lineTo(-ds * 0.6, ds * 0.1);
        s.closePath();
        s.fill();
        s.stroke();

    } else {
        // Fallback circle
        s.beginPath();
        s.arc(0, 0, ds * 0.7, 0, Math.PI * 2);
        s.fill();
        s.stroke();
        s.fillStyle = '#1e293b';
        s.beginPath();
        s.arc(-ds * 0.2, -ds * 0.1, 2.5, 0, Math.PI * 2);
        s.arc(ds * 0.2, -ds * 0.1, 2.5, 0, Math.PI * 2);
        s.fill();
    }

    s.restore();
}

// Helper: lighten or darken a hex color
function _shadeColor(hex, amount) {
    let col = hex.replace('#', '');
    if (col.length === 3) col = col[0]+col[0]+col[1]+col[1]+col[2]+col[2];
    const num = parseInt(col, 16);
    let r = Math.min(255, Math.max(0, (num >> 16) + amount));
    let g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
    let b = Math.min(255, Math.max(0, (num & 0xff) + amount));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}


// ============================================================
// MOB CLASS
// ============================================================
class Mob {
    constructor(template, id, spawnX, spawnY) {
        this.id = id;
        this.name = template.name;
        this.level = template.level;
        this.maxHp = template.maxHp;
        this.hp = template.maxHp;
        this.atk = template.atk;
        this.def = template.def;
        this.exp = template.exp;
        this.zen = template.zen;
        this.color = template.color;
        this.size = template.size;
        this.shape = template.shape;
        
        // Spawn positions
        this.x = spawnX;
        this.y = spawnY;
        
        // Wandering logic
        this.targetX = spawnX;
        this.targetY = spawnY;
        this.speed = 1.0 + Math.random() * 0.8;
        this.wanderTimer = 0;

        // Combat state
        this.isAggro = false;
        this.flashRedTimer = 0;
        this.attackAnimTimer = 0;

        // Animation frame counter (4-frame idle cycle, ~150ms per frame at 60fps)
        this.animFrame = 0;
        this.animTick = 0;
        this.animSpeed = 9; // advance frame every 9 game ticks (~150ms at 60fps)
    }

    update(dt, playerX, playerY, boundsWidth, boundsHeight, isCrystalMode = false, crystalX = 0, crystalY = 0) {
        if (this.flashRedTimer > 0) {
            this.flashRedTimer -= dt * 60;
        }
        if (this.attackAnimTimer > 0) {
            this.attackAnimTimer -= dt * 60;
        }

        // Advance idle animation frame
        this.animTick += dt * 60;
        if (this.animTick >= this.animSpeed) {
            this.animTick = 0;
            this.animFrame++;
            if (this.animFrame > 3) this.animFrame = 0;
        }

        // Target override in Crystal Defense mode
        if (isCrystalMode) {
            this.targetX = crystalX;
            this.targetY = crystalY;
        }

        // Simple wandering or target chasing behavior
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 5) {
            // Move toward target
            const moveStep = this.speed * dt * 60;
            if (moveStep >= dist) {
                this.x = this.targetX;
                this.y = this.targetY;
            } else {
                this.x += (dx / dist) * moveStep;
                this.y += (dy / dist) * moveStep;
            }
        } else if (!isCrystalMode) {
            // Pick a new wander target occasionally
            this.wanderTimer -= dt * 60;
            if (this.wanderTimer <= 0) {
                const wanderRange = 80;
                this.targetX = Math.max(50, Math.min(boundsWidth - 50, this.x + (Math.random() - 0.5) * wanderRange * 2));
                this.targetY = Math.max(100, Math.min(boundsHeight - 50, this.y + (Math.random() - 0.5) * wanderRange * 2));
                this.wanderTimer = 100 + Math.random() * 200; // frames
            }
        }
    }

    draw(ctx, playerX = 0, playerY = 0) {
        ctx.save();

        // Attack lunge animation translation (bouncing lunge/bite towards player)
        let isLunging = false;
        if (this.attackAnimTimer > 0 && playerX && playerY) {
            isLunging = true;
            const progress = (15 - this.attackAnimTimer) / 15;
            const lungeDist = Math.sin(progress * Math.PI) * 25;
            
            const dx = playerX - this.x;
            const dy = playerY - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 0) {
                ctx.translate((dx / dist) * lungeDist, (dy / dist) * lungeDist);
            }
        }

        // Get the cached spritesheet for this mob's shape+color
        const sprite = _getMobSprite(this.shape, this.color, this.size);
        const FRAME_W = 64;
        const FRAME_H = 64;

        // Choose frame column
        const frameX = this.animFrame * FRAME_W;

        // Determine draw size (scale sprite to match mob's actual size)
        const drawSize = Math.max(this.size * 3.2, 48);

        // Hit flash: lower opacity when mob is flashing red after being hit
        if (this.flashRedTimer > 0) {
            // Alternate between red tint and low opacity per frame for a flickering hit effect
            if (this.flashRedTimer % 2 === 0) {
                ctx.globalAlpha = 0.4;
            }
        }

        // Draw the mob sprite using ctx.drawImage from the cached spritesheet
        ctx.drawImage(
            sprite,
            frameX,
            0,
            FRAME_W,
            FRAME_H,
            this.x - drawSize / 2,
            this.y - drawSize / 2,
            drawSize,
            drawSize
        );

        // Reset alpha
        ctx.globalAlpha = 1.0;

        // Red tint overlay when hit (drawn on top for the colored flash)
        if (this.flashRedTimer > 0 && this.flashRedTimer % 2 !== 0) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, drawSize * 0.35, 0, Math.PI * 2);
            ctx.fill();
        }

        // Attack impact burst effect 💥
        if (isLunging && this.attackAnimTimer < 8 && this.attackAnimTimer > 3) {
            ctx.save();
            const burstAlpha = (this.attackAnimTimer - 3) / 5;
            ctx.globalAlpha = burstAlpha * 0.7;
            ctx.fillStyle = '#fbbf24';
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2;
            
            // Draw a starburst at the attack point
            const burstX = this.x + (playerX - this.x) * 0.6;
            const burstY = this.y + (playerY - this.y) * 0.6;
            const spikes = 6;
            const outerR = 12;
            const innerR = 5;
            ctx.beginPath();
            for (let i = 0; i < spikes * 2; i++) {
                const angle = (i * Math.PI) / spikes - Math.PI / 2;
                const r = i % 2 === 0 ? outerR : innerR;
                if (i === 0) ctx.moveTo(burstX + Math.cos(angle) * r, burstY + Math.sin(angle) * r);
                else ctx.lineTo(burstX + Math.cos(angle) * r, burstY + Math.sin(angle) * r);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // HP bar above head
        const isBoss = this.isBoss;
        const hpBarW = isBoss ? this.size * 3.5 : this.size * 2.2;
        const hpBarH = isBoss ? 7 : 4;
        const hpBarX = this.x - hpBarW / 2;
        const hpBarY = this.y - drawSize / 2 - (isBoss ? 10 : 6);

        ctx.fillStyle = '#374151'; // Background
        ctx.fillRect(hpBarX, hpBarY, hpBarW, hpBarH);

        const hpRatio = Math.max(0, this.hp / this.maxHp);
        ctx.fillStyle = isBoss ? '#f59e0b' : '#ef4444'; // Gold for Boss, Red for standard
        ctx.fillRect(hpBarX, hpBarY, hpBarW * hpRatio, hpBarH);

        ctx.strokeStyle = isBoss ? '#fbbf24' : '#111827';
        ctx.lineWidth = isBoss ? 1.5 : 1;
        ctx.strokeRect(hpBarX, hpBarY, hpBarW, hpBarH);
        ctx.lineWidth = 1; // reset

        // Name and Level above HP bar
        ctx.fillStyle = isBoss ? '#fbbf24' : '#ffffff';
        ctx.font = isBoss ? 'bold 12px "Trebuchet MS", sans-serif' : '10px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 3;
        
        let hpLabel = '';
        if (isBoss) {
            const currentHpM = (this.hp / 1000000).toFixed(2);
            const maxHpM = (this.maxHp / 1000000).toFixed(0);
            hpLabel = ` (${currentHpM}M / ${maxHpM}M HP)`;
        }
        ctx.fillText(`Lv.${this.level} ${this.name}${hpLabel}`, this.x, hpBarY - 5);

        ctx.restore();
    }
}

// Spawn a mob template on a map randomly
function spawnMobForMap(mapType, boundsWidth, boundsHeight) {
    const templates = MOB_TEMPLATES[mapType];
    if (!templates) return null;
    const template = templates[Math.floor(Math.random() * templates.length)];

    // Spawn away from portals and boundaries
    const spawnX = 100 + Math.random() * (boundsWidth - 200);
    const spawnY = 120 + Math.random() * (boundsHeight - 200);
    const id = 'mob_' + Math.random().toString(36).substr(2, 9);

    return new Mob(template, id, spawnX, spawnY);
}
