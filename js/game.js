// Core Game Engine for Ragnarok Leveling MMORPG

function formatDamageNumber(val) {
    val = Number(val) || 0;
    if (val < 1000000) return val.toLocaleString();
    const units = [
        { value: 1e15, symbol: 'D' },
        { value: 1e12, symbol: 'C' },
        { value: 1e9, symbol: 'B' },
        { value: 1e6, symbol: 'M' }
    ];
    for (let i = 0; i < units.length; i++) {
        if (val >= units[i].value) {
            const res = val / units[i].value;
            const formatted = res % 1 === 0 ? res.toFixed(0) : res.toFixed(1);
            return formatted + units[i].symbol;
        }
    }
    return val.toString();
}

class GameParticle {
    constructor() {
        this.active = false;
        this.x = 0;
        this.y = 0;
        this.arcOriginX = 0;
        this.arcOriginY = 0;
        this.text = '';
        this.color = '#ffffff';
        this.size = 14;
        this.life = 0;
        this.maxLife = 0;
        this.vx = 0;
        this.vy = 0;
        this.isCrit = false;
        this.isExcel = false;
        this.isArcParticle = false;
    }

    spawn(x, y, text, color, size = 16, lifeSecs = 1.0, isCrit = false, isExcel = false, isArcParticle = false) {
        this.x = x;
        this.y = y;
        this.arcOriginX = x;
        this.arcOriginY = y;
        this.text = text;
        this.color = color;
        this.size = size;
        this.life = lifeSecs;
        this.maxLife = lifeSecs;
        this.isCrit = isCrit;
        this.isExcel = isExcel;
        this.isArcParticle = isArcParticle;
        this.active = true;

        if (isArcParticle) {
            this.vx = 0;
            this.vy = 0;
        } else {
            this.vx = (Math.random() - 0.5) * 1.5;
            this.vy = -1.5 - Math.random() * 1.5;
        }

        // FORCE straight up animation (USER REQUEST: STRAIGHT PATAAS)
        this.vx = 0;
        this.vy = -1.5 - Math.random() * 0.5;
        this.isArcParticle = false; // Disable complex arcing math
    }

    update(dt) {
        if (!this.active) return;
        this.life -= dt;
        if (this.life <= 0) {
            this.active = false;
            return;
        }

        if (this.isArcParticle) {
            const lifeRatio = this.life / this.maxLife;
            if (lifeRatio < 0.35) {
                this.y -= 15 * dt;
                this.size = Math.max(6, this.size - 4 * dt);
            }
        } else {
            this.x += this.vx * dt * 60;
            this.y += this.vy * dt * 60;
        }
    }

    draw(ctx) {
        if (!this.active) return;
        ctx.save();
        
        const opacity = Math.min(1.0, this.life / 0.15);
        ctx.globalAlpha = opacity;
        
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 4;

        const size = Math.round(this.size);

        if (this.isExcel) {
            ctx.font = `italic bold ${size}px "Trebuchet MS", Arial, sans-serif`;
            ctx.fillStyle = this.color;
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 4;
            ctx.strokeText(this.text, this.x, this.y);
            ctx.fillText(this.text, this.x, this.y);
        } else if (this.isCrit) {
            ctx.font = `italic bold ${Math.round(size * 1.25)}px "Trebuchet MS", "Impact", sans-serif`;
            ctx.fillStyle = '#ffcc00';
            ctx.strokeStyle = '#ff0000';
            ctx.lineWidth = 5;
            ctx.strokeText(this.text, this.x, this.y);
            ctx.fillText(this.text, this.x, this.y);
        } else {
            ctx.font = `bold ${size}px Arial, sans-serif`;
            ctx.fillStyle = this.color;
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 2.5;
            ctx.strokeText(this.text, this.x, this.y);
            ctx.fillText(this.text, this.x, this.y);
        }
        ctx.restore();
    }
}

class Game {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.offscreenCanvas = null;
        this.webgl = null;
        this.player = null;
        this.currentMapName = MAP_TYPES.FOREST;
        this.mobs = [];
        this.loots = [];
        this.maxMobs = 20; // Increased mob density for all maps!
        this.screenShake = 0;
        this.respawnTimers = [];

        // Pre-allocate text particle pool
        this.particlePool = [];
        for (let i = 0; i < 100; i++) {
            this.particlePool.push(new GameParticle());
        }
        
        // World coordinates size
        this.worldWidth = 2400;
        this.worldHeight = 1500;
        
        // Scrolling Camera coordinates
        this.cameraX = 0;
        this.cameraY = 0;
        
        // Click movement indicators (green shrinking ring visual)
        this.clickIndicatorX = 0;
        this.clickIndicatorY = 0;
        this.clickIndicatorTimer = 0;

        // Auto play configuration
        this.isAutoPlay = false;
        this._autoPlayStayOnMap = false; // Prevents autoplay from walking to portals after manual warp
        this.isAutoPickup = false; // Set default hindi auto pick up
        
        // Camera configuration
        this.cameraZoom = 1.0;
        this.cameraOffsetX = 0;
        this.cameraOffsetY = 0;
        
        // Map Level modifier (scalable maps from level 1 to 100)
        this.currentMapLevel = 1;
        this.currentMapDifficulty = 'A'; // Difficulty A-Z
        
        // Player position & target
        this.playerX = 1200;
        this.playerY = 750;
        this.playerTargetX = 1200;
        this.playerTargetY = 750;
        
        // Combat target
        this.currentTarget = null;
        this.attackCooldown = 0;
        this.maxAttackCooldown = 0.5;
        this.playerSpeed = 3.5;
        this.playerRadius = 20; // Slightly larger collision radius for larger character
        
        // Animations
        this.playerWalkFrame = 0;
        this.playerActionState = 'idle'; // 'idle', 'walk', 'attack'
        this.playerActionTimer = 0;
        this.playerFacing = 'down'; // 'left', 'right', 'up', 'down'
        
        // Spritesheet rendering cache
        this.knightSprite = null;
        this.spriteCacheKey = '';

        // Tile images (loaded in init)
        this.tiles = {};
        this.tilesLoaded = false;
        
        // Active skill states
        this.activeThunderStrikes = [];
        this.playerCastTimer = 0;
        this.skillCooldowns = {
            thunder: 0,
            sword_shield: 0,
            evil_spirit: 0,
            meteors: 0,
            duplicate: 0,
            power_up: 0
        };
        this.activeSwordShield = null;
        this.activeSpirits = [];
        this.activeMeteors = [];
        this.clones = [];
        this.autoPlaySkillQueue = [null, null, null, null, null];
        this.autoPlaySkillIndex = 0;
        this.autoplayCastTimer = 0;

        // PvP Arena variables
        this.pvpBot = null;

        // Crystal Defense Game Mode variables
        this.gameMode = 'normal'; // 'normal', 'crystal_defense', or 'pvp_arena'
        this.crystalStage = 1;
        this.crystalMaxHp = 10000;
        this.crystalHp = 10000;
        this.crystalX = 1200;
        this.crystalY = 750;
        this.crystalFailed = false;
        this.crystalMobsRemaining = 0;
        this.onCrystalDefenseFailed = null;

        // Stats update callback
        this.onStatsChanged = null;
        this.onInventoryChanged = null;
    }

    init(canvasId, playerInstance) {
        this.canvas = document.getElementById(canvasId);
        this.player = playerInstance;
        
        // Create WebGL coordinator
        this.webgl = new WebGLEffects();
        
        // Try getting WebGL context to verify support (bypass if running locally via file:// to prevent tainted canvas SecurityError)
        const options = { alpha: false, depth: false, antialias: false, premultipliedAlpha: false };
        const isLocalFile = window.location.protocol === 'file:';
        // Force 2D fallback to prevent black screen from WebGL pipeline issues
        const glTemp = null;
        
        if (glTemp) {
            // WebGL is supported! Create Offscreen 2D canvas for buffering
            this.offscreenCanvas = document.createElement('canvas');
            this.offscreenCanvas.width = this.canvas.width;
            this.offscreenCanvas.height = this.canvas.height;
            this.ctx = this.offscreenCanvas.getContext('2d');
            
            // Initialize WebGLEffects mapping
            this.webgl.init(this.canvas, this.offscreenCanvas);
        } else {
            // Fallback: WebGL not supported, draw 2D directly on the main canvas!
            console.warn("WebGL initialization failed. Operating in direct Canvas 2D fallback mode.");
            this.webgl.isEnabled = false;
            this.offscreenCanvas = null;
            this.ctx = this.canvas.getContext('2d');
        }
        
        // Event Listeners for canvas click
        this.canvas.addEventListener('mousedown', (e) => this.handleCanvasClick(e));

        // Load tile PNG images
        this._loadTileImages();
        
        // Load map and spawn mobs
        this.changeMap(this.currentMapName, false);
    }

    _loadTileImages() {
        const TILE_SRCS = {
            grass:    'tiles/grass.png',
            tree:     'tiles/tree.png',
            water:    'tiles/water.png',
            lava:     'tiles/lava.png',
            bridge:   'tiles/bridge.png',
            mountain: 'tiles/mountain.png',
            house:    'tiles/house.png'
        };
        let total = Object.keys(TILE_SRCS).length;
        let loaded = 0;
        for (const [key, src] of Object.entries(TILE_SRCS)) {
            const img = new Image();
            img.src = src;
            img.onload = () => { loaded++; if (loaded >= total) this.tilesLoaded = true; };
            img.onerror = () => { loaded++; if (loaded >= total) this.tilesLoaded = true; }; // graceful fallback
            this.tiles[key] = img;
        }
    }

    handleCanvasClick(e) {
        // Automatically turn off Auto Play if user takes manual control by clicking
        if (this.isAutoPlay) {
            this.isAutoPlay = false;
            // Trigger UI and stats update callbacks to sync Autoplay status button display
            if (this.onStatsChanged) this.onStatsChanged();
        }
        
        const rect = this.canvas.getBoundingClientRect();
        
        // Account for any CSS scaling applied to the canvas element on the monitor screen
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        const screenClickX = (e.clientX - rect.left) * scaleX;
        const screenClickY = (e.clientY - rect.top) * scaleY;
        
        // Offset click by camera scroll coordinates to get world position (taking zoom and manual pan offsets into account)
        const clickX = (screenClickX - this.canvas.width / 2) / this.cameraZoom + this.cameraX + this.canvas.width / 2;
        const clickY = (screenClickY - this.canvas.height / 2) / this.cameraZoom + this.cameraY + this.canvas.height / 2;
        
        // Check if player clicked a mob to target it
        let clickedMob = null;
        for (const mob of this.mobs) {
            const dx = mob.x - clickX;
            const dy = mob.y - clickY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < mob.size + 15) {
                clickedMob = mob;
                break;
            }
        }

        // Set green shrinking ring indicators where player clicked
        this.clickIndicatorX = clickX;
        this.clickIndicatorY = clickY;
        this.clickIndicatorTimer = 20; // Lasts 20 frames

        // PvP: check if clicked the bot
        if (this.gameMode === 'pvp_arena' && this.pvpBot && !clickedMob) {
            const bDx = this.pvpBot.x - clickX, bDy = this.pvpBot.y - clickY;
            if (Math.sqrt(bDx*bDx+bDy*bDy) < this.pvpBot.size + 15) clickedMob = this.pvpBot;
        }

        if (clickedMob) {
            this.currentTarget = clickedMob;
            this.playerTargetX = clickedMob.x;
            this.playerTargetY = clickedMob.y;
        } else {
            // Normal movement click
            this.currentTarget = null;
            this.playerTargetX = clickX;
            const minY = this.gameMode === 'pvp_arena' ? 220 : 120;
            this.playerTargetY = Math.max(minY, Math.min(this.worldHeight - 30, clickY)); // Restrict y to ground area of world map
        }
    }

    changeMap(mapName, spawnNearPortal = true) {
        const oldMap = this.currentMapName;
        this.currentMapName = mapName;
        const config = MAP_CONFIGS[mapName];
        
        // Looping map levels: Sky Map -> Grass Forest increases map level by 1
        if (oldMap === MAP_TYPES.SKY && mapName === MAP_TYPES.FOREST) {
            this.currentMapLevel = Math.min(100, this.currentMapLevel + 1);
        }
        
        // Position player near portal if requested
        if (spawnNearPortal && MAP_CONFIGS[oldMap]) {
            // Find portal in new map that points to old map
            const targetPortal = config.portals.find(p => p.targetMap === oldMap);
            if (targetPortal) {
                // Spawn player offset from target portal (in expanded 2400-width map)
                const dx = targetPortal.x < 1200 ? 120 : -120;
                this.playerX = targetPortal.x + dx;
                this.playerY = targetPortal.y;
            } else {
                this.playerX = 1200;
                this.playerY = 750;
            }
        } else {
            this.playerX = 1200;
            this.playerY = 750;
        }
        
        this.playerTargetX = this.playerX;
        this.playerTargetY = this.playerY;
        this.currentTarget = null;
        this.mobs = [];
        this.loots = [];
        // Clear all active pooled particles
        for (const p of this.particlePool) {
            p.active = false;
        }
        this.respawnTimers = [];

        // If this was a manual warp (not portal walk), tell autoplay to stay on this map
        if (!spawnNearPortal) {
            this._autoPlayStayOnMap = true;
        }
        
        // Initial spawn of mobs
        if (this.gameMode !== 'crystal_defense') {
            for (let i = 0; i < this.maxMobs; i++) {
                this.spawnMob();
            }
        }

        // Display floating text directly above player's spawn coordinates
        this.addTextParticle(this.playerX, this.playerY - 50, `Entered ${mapName}`, '#fef08a', 20, 90);
    }

    spawnMob() {
        if (this.gameMode === 'crystal_defense') return;
        // Spawn mobs across entire 2400x1500 world bounds
        const mob = spawnMobForMap(this.currentMapName, this.worldWidth, this.worldHeight);
        if (mob) {
            const mult = this.currentMapLevel;
            const diffIndex = (this.currentMapDifficulty || 'A').charCodeAt(0) - 65; // A=0, B=1, ... Z=25
            
            // Calculate difficulty scaling factors
            const diffHpMult = Math.pow(1.65, diffIndex);
            const diffAtkMult = Math.pow(1.4, diffIndex);
            const diffDefMult = Math.pow(1.2, diffIndex);
            const diffExpMult = Math.pow(1.4, diffIndex);
            const diffZenMult = Math.pow(1.35, diffIndex);

            // Check if we should spawn a Big Boss (Map Lvl >= 50, capped at 1 alive at a time)
            const hasBoss = this.mobs.some(m => m.isBoss);
            if (mult >= 50 && !hasBoss && Math.random() < 0.25) {
                // Determine boss details
                let bossName = "Golden Thief Bug";
                let bossColor = "#eab308";
                let bossShape = "poring";
                let baseSize = 35;
                
                if (this.currentMapName === MAP_TYPES.SEA) {
                    bossName = "Kraken";
                    bossColor = "#0369a1";
                    bossShape = "jelly";
                } else if (this.currentMapName === MAP_TYPES.VULCAN) {
                    bossName = "Ifrit";
                    bossColor = "#dc2626";
                    bossShape = "fire_spirit";
                } else if (this.currentMapName === MAP_TYPES.SKY) {
                    bossName = "Valkyrie Randgris";
                    bossColor = "#fef08a";
                    bossShape = "valkyrie";
                    baseSize = 42;
                }
                
                mob.name = `👑 ${bossName} [BOSS]`;
                if (diffIndex > 0) {
                    mob.name += ` [Diff ${this.currentMapDifficulty}]`;
                }
                mob.color = bossColor;
                mob.shape = bossShape;
                mob.size = baseSize;
                mob.isBoss = true;
                
                // Set randomized boss HP (1M to 10M HP)
                const hpMil = Math.floor(Math.random() * 10) + 1; // 1 to 10 million
                mob.maxHp = hpMil * 1000000;
                
                // Huge base defense
                mob.def = 1000 + (mult - 50) * 15;
                
                // Boost stats by map level
                mob.atk = Math.round(mob.atk * (1.5 + (mult - 50) * 0.15));
                mob.exp = Math.round(mob.exp * 10); // 10x exp
                mob.zen = Math.round(mob.zen * 15); // 15x zeny
                
                // Scale by difficulty
                mob.maxHp = Math.round(mob.maxHp * diffHpMult);
                mob.hp = mob.maxHp;
                mob.atk = Math.round(mob.atk * diffAtkMult);
                mob.def = Math.round(mob.def * diffDefMult);
                mob.exp = Math.round(mob.exp * diffExpMult);
                mob.zen = Math.round(mob.zen * diffZenMult);
                
                // Boss level is high for tier drops
                mob.level = mob.level + (mult - 1) * 10 + 20;
            } else if (mult > 1) {
                // Scale normal mobs
                mob.name = `${mob.name} [Lvl ${mult}]`;
                if (diffIndex > 0) {
                    mob.name += ` [Diff ${this.currentMapDifficulty}]`;
                }
                
                const hpMult = (1 + (mult - 1) * 1.5) * diffHpMult;     
                const atkMult = (1 + (mult - 1) * 0.9) * diffAtkMult;    
                const defMult = (1 + (mult - 1) * 0.8) * diffDefMult;    
                const expMult = (1 + (mult - 1) * 1.3) * diffExpMult;    
                const zenMult = (1 + (mult - 1) * 1.2) * diffZenMult;    
                
                mob.maxHp = Math.round(mob.maxHp * hpMult);
                mob.hp = mob.maxHp;
                mob.atk = Math.round(mob.atk * atkMult);
                mob.def = Math.round(mob.def * defMult);
                mob.exp = Math.round(mob.exp * expMult);
                mob.zen = Math.round(mob.zen * zenMult);
                
                // Scale dropped item level to map level (+10 levels per map level)
                mob.level = mob.level + (mult - 1) * 10;
            } else {
                // Map Level 1 — scale down DEF for early-game balance
                // High-tier maps (Vulcan, Sky) have base DEF too high for early players
                mob.name = `${mob.name}`;
                if (diffIndex > 0) {
                    mob.name += ` [Diff ${this.currentMapDifficulty}]`;
                }
                mob.maxHp = Math.round(mob.maxHp * diffHpMult);
                mob.hp = mob.maxHp;
                mob.atk = Math.round(mob.atk * diffAtkMult);
                mob.def = Math.round(mob.def * diffDefMult * 0.4);
                mob.exp = Math.round(mob.exp * diffExpMult);
                mob.zen = Math.round(mob.zen * diffZenMult);
            }
            this.mobs.push(mob);
        }
    }

    toggleAutoPlay() {
        this.isAutoPlay = !this.isAutoPlay;
        this.currentTarget = null;
        this.playerTargetX = this.playerX;
        this.playerTargetY = this.playerY;
        
        const statusText = this.isAutoPlay ? 'Auto Play Enabled' : 'Auto Play Disabled';
        const color = this.isAutoPlay ? '#10b981' : '#f43f5e';
        this.addTextParticle(this.playerX, this.playerY - 40, statusText, color, 16, 60);
    }

    toggleAutoPickup() {
        this.isAutoPickup = !this.isAutoPickup;
        const statusText = this.isAutoPickup ? 'Auto Pick Up: ON' : 'Auto Pick Up: OFF';
        const color = this.isAutoPickup ? '#10b981' : '#3b82f6';
        this.addTextParticle(this.playerX, this.playerY - 40, statusText, color, 16, 60);
    }

    getWorldToScreen(worldX, worldY) {
        const screenX = (worldX - this.cameraX - this.canvas.width / 2) * this.cameraZoom + this.canvas.width / 2;
        const screenY = (worldY - this.cameraY - this.canvas.height / 2) * this.cameraZoom + this.canvas.height / 2;
        return { x: screenX, y: screenY };
    }

    addTextParticle(x, y, text, color, size = 16, life = 45, isCrit = false, isExcel = false) {
        let textObj = this.particlePool.find(obj => !obj.active);
        if (!textObj) {
            // Overwrite oldest active particle
            let oldest = this.particlePool[0];
            for (const p of this.particlePool) {
                if (p.life < oldest.life) oldest = p;
            }
            textObj = oldest;
        }

        const lifeSecs = life / 60;
        const aspd = this.player ? this.player.attackSpeed : 100;
        const isRapidFire = aspd > 400;
        const adjustedLife = isRapidFire ? lifeSecs * 1.8 : lifeSecs;

        // Force false to disable arcing layout offsets (damage numbers rise straight up)
        const isArc = false;
        
        // Collect nearby active particles for arcing
        const nearbyParticles = [];
        if (isArc) {
            for (const p of this.particlePool) {
                if (p.active && p.isArcParticle && Math.abs(p.arcOriginX - x) < 50) {
                    nearbyParticles.push(p);
                }
            }
        }

        let cleanText = text !== undefined && text !== null ? text.toString() : '';
        // Automatically find and format any damage numbers in the floating text
        cleanText = cleanText.replace(/\d+/g, (match) => {
            const num = parseInt(match);
            if (num >= 1000000) {
                return formatDamageNumber(num);
            }
            return num.toLocaleString();
        });

        textObj.spawn(x, y, cleanText, color, size, adjustedLife, isCrit, isExcel, isArc);
        
        if (isArc) {
            nearbyParticles.push(textObj);
            const total = nearbyParticles.length;
            const arcRadius = 50;
            for (let i = 0; i < total; i++) {
                const p = nearbyParticles[i];
                if (i === total - 1) {
                    p.x = p.arcOriginX;
                    p.y = p.arcOriginY;
                } else {
                    const olderCount = total - 1;
                    let angle;
                    if (olderCount === 1) {
                        angle = Math.PI / 2;
                    } else {
                        const startAngle = Math.PI * 0.85;
                        const endAngle = Math.PI * 0.15;
                        const t = i / (olderCount - 1);
                        angle = startAngle + (endAngle - startAngle) * t;
                    }
                    p.x = p.arcOriginX + Math.cos(angle) * arcRadius;
                    p.y = p.arcOriginY - Math.sin(angle) * arcRadius;
                }
            }
        }
    }

    spawnLoot(x, y, mob) {
        // Drop Zeny (100% drop, scaled by mob zen)
        const zenAmount = Math.round(mob.zen * 0.8 + Math.random() * mob.zen * 0.4);
        this.loots.push({
            x: x + (Math.random() - 0.5) * 30,
            y: y + (Math.random() - 0.5) * 20,
            type: 'zeny',
            amount: zenAmount,
            life: 600, // 10 seconds
            radius: 12
        });

        // Drop Item (45% chance — boosted +20%)
        if (Math.random() < 0.45) {
            const item = generateRandomItem(mob.level, this.currentMapLevel);
            this.loots.push({
                x: x + (Math.random() - 0.5) * 30,
                y: y + (Math.random() - 0.5) * 20,
                type: 'item',
                item: item,
                life: 900, // 15 seconds
                radius: 14
            });
        }
    }

    update(dt = 1/60) {
        if (this.crystalFailed) {
            if (this.screenShake > 0) this.screenShake -= dt * 60;
            return;
        }

        if (this.gameMode === 'crystal_defense') {
            if (this.crystalHp <= 0) {
                this.crystalFailed = true;
                this.isAutoPlay = false;
                this.mobs = [];
                if (this.onCrystalDefenseFailed) {
                    this.onCrystalDefenseFailed();
                }
                return;
            }
        }

        if (this.screenShake > 0) this.screenShake -= dt * 60;

        // Regenerate player health/mana
        this.player.regenerate(dt * 60);
        if (this.onStatsChanged) this.onStatsChanged();

        // Check if player died
        if (this.player.hp <= 0) {
            this.handlePlayerDeath();
            return;
        }

        // Auto Map Progression when Auto-Play is active
        if (this.isAutoPlay) {
            this.runAutoPlayBot();

            // In PvP mode auto-target the bot
            if (this.gameMode === 'pvp_arena' && this.pvpBot && this.pvpBot.hp > 0 && !this.currentTarget) {
                this.currentTarget = this.pvpBot;
            }

            // Auto Cast Equipped Skill Queue Sequentially (Cycle)
            const hasTargets = this.gameMode === 'pvp_arena' ? (this.pvpBot && this.pvpBot.hp > 0) : (this.mobs.length > 0);
            if (hasTargets && this.autoplayCastTimer <= 0) {
                for (let i = 0; i < 5; i++) {
                    const qIdx = (this.autoPlaySkillIndex + i) % 5;
                    const skillName = this.autoPlaySkillQueue[qIdx];
                    if (skillName) {
                        if (this.skillCooldowns[skillName] <= 0) {
                            let cost = 15;
                            if (skillName === 'sword_shield') cost = 20;
                            else if (skillName === 'evil_spirit') cost = 25;
                            else if (skillName === 'meteors') cost = 35;
                            else if (skillName === 'duplicate') cost = 50;
                            
                            if (this.player.sp >= cost) {
                                const castSuccess = this.castSkill(skillName);
                                if (castSuccess) {
                                    this.autoPlaySkillIndex = (qIdx + 1) % 5; // Move to next slot
                                    this.autoplayCastTimer = 0.5; // Short delay between skill casts
                                    break;
                                }
                            }
                        }
                    }
                }
            }
        }

        // Move Player towards target based on dt
        const dx = this.playerTargetX - this.playerX;
        const dy = this.playerTargetY - this.playerY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 5) {
            this.playerActionState = 'walk';
            this.playerWalkFrame = (this.playerWalkFrame + 1) % 40;
            const moveStep = this.playerSpeed * dt * 60;
            
            if (moveStep >= dist) {
                this.playerX = this.playerTargetX;
                this.playerY = this.playerTargetY;
            } else {
                this.playerX += (dx / dist) * moveStep;
                this.playerY += (dy / dist) * moveStep;
            }
            
            const minY = this.gameMode === 'pvp_arena' ? 220 : 120;
            this.playerX = Math.max(30, Math.min(this.worldWidth - 30, this.playerX));
            this.playerY = Math.max(minY, Math.min(this.worldHeight - 30, this.playerY));

            // Determine facing direction
            if (Math.abs(dx) > Math.abs(dy)) {
                this.playerFacing = dx > 0 ? 'right' : 'left';
            } else {
                this.playerFacing = dy > 0 ? 'down' : 'up';
            }
        } else {
            if (this.playerActionState === 'walk') {
                this.playerActionState = 'idle';
            }
        }

        // Check portal collisions
        const config = MAP_CONFIGS[this.currentMapName];
        for (const portal of config.portals) {
            const pdx = portal.x - this.playerX;
            const pdy = portal.y - this.playerY;
            const pdist = Math.sqrt(pdx * pdx + pdy * pdy);
            if (pdist < portal.radius + this.playerRadius) {
                // Travel!
                this.changeMap(portal.targetMap, true);
                return;
            }
        }

        // Update mobs or PvP bot
        if (this.gameMode === 'pvp_arena') {
            this.updatePvpBot(dt);
            if (this.pvpBot && this.pvpBot.hp <= 0) { this.handlePvpWin(); return; }
        } else {
            this.mobs.forEach(mob => mob.update(dt, this.playerX, this.playerY, this.worldWidth, this.worldHeight, this.gameMode === 'crystal_defense', this.crystalX, this.crystalY));
        }

        // Combat triggers when target is defined
        if (this.currentTarget) {
            // If target is dead, clear target
            if (this.currentTarget.hp <= 0) {
                this.currentTarget = null;
            } else {
                // Check if in attack range
                const cdx = this.currentTarget.x - this.playerX;
                const cdy = this.currentTarget.y - this.playerY;
                const cdist = Math.sqrt(cdx * cdx + cdy * cdy);

                const range = 45; // Melee range
                if (cdist <= range) {
                    // Attack!
                    this.playerTargetX = this.playerX; // Stop moving
                    this.playerTargetY = this.playerY;
                    this.playerActionState = 'attack';
                    
                    if (this.attackCooldown <= 0) {
                        this.performPlayerAttack(this.currentTarget);
                        // Attack cooldown based on speed (delay in seconds)
                        const cooldown = Math.max(0.1, (55 - this.player.attackSpeed * 0.08) / 60);
                        this.attackCooldown = cooldown;
                        this.maxAttackCooldown = cooldown;
                    }
                } else {
                    // Move closer
                    this.playerTargetX = this.currentTarget.x;
                    this.playerTargetY = this.currentTarget.y;
                }
            }
        }

        if (this.attackCooldown > 0) this.attackCooldown -= dt;

        // Update all skill cooldowns
        for (const skill in this.skillCooldowns) {
            if (this.skillCooldowns[skill] > 0) {
                this.skillCooldowns[skill] -= dt;
            }
        }

        // Update power up buff duration
        if (this.player && this.player.activeBuffs && this.player.activeBuffs.power_up > 0) {
            this.player.activeBuffs.power_up -= dt;
            if (this.player.activeBuffs.power_up <= 0) {
                this.player.activeBuffs.power_up = 0;
                this.player.calculateStats();
                if (this.onStatsChanged) this.onStatsChanged();
            }
        }
        
        // Update EXP Boost timer duration
        if (this.player && this.player.activeExpBoostTimer > 0) {
            this.player.activeExpBoostTimer -= dt;
            if (this.player.activeExpBoostTimer <= 0) {
                this.player.activeExpBoostTimer = 0;
                this.player.activeExpBoostPercent = 0;
                if (this.onStatsChanged) this.onStatsChanged();
            }
        }

        // Update active thunder strikes animation decay
        if (this.activeThunderStrikes && this.activeThunderStrikes.length > 0) {
            this.activeThunderStrikes.forEach(s => s.life -= dt);
            this.activeThunderStrikes = this.activeThunderStrikes.filter(s => s.life > 0);
        }
        
        // Autoplay sequential casting delay
        if (this.autoplayCastTimer > 0) {
            this.autoplayCastTimer -= dt;
        }

        // 1. Update Sword Shield
        if (this.activeSwordShield) {
            this.activeSwordShield.timer -= dt;
            this.activeSwordShield.angle += dt * 4.0; // Rotate speed
            
            const numSwords = this.activeSwordShield.numSwords;
            const radius = this.activeSwordShield.radius;
            const angle = this.activeSwordShield.angle;
            
            if (!this.activeSwordShield.hitRegistry) {
                this.activeSwordShield.hitRegistry = {};
            }
            for (const mobId in this.activeSwordShield.hitRegistry) {
                if (this.activeSwordShield.hitRegistry[mobId] > 0) {
                    this.activeSwordShield.hitRegistry[mobId] -= dt;
                }
            }

            for (let i = 0; i < numSwords; i++) {
                const sx = this.playerX + Math.cos(angle + (i * Math.PI * 2 / numSwords)) * radius;
                const sy = this.playerY + Math.sin(angle + (i * Math.PI * 2 / numSwords)) * radius;
                
                const targetPool = this.gameMode === 'pvp_arena' ? (this.pvpBot ? [this.pvpBot, ...this.pvpBot.clones] : []) : this.mobs;
                for (const mob of targetPool) {
                    if (this.activeSwordShield.hitRegistry[mob.id] && this.activeSwordShield.hitRegistry[mob.id] > 0) {
                        continue;
                    }
                    
                    const dx = sx - mob.x;
                    const dy = sy - mob.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < mob.size + 10) {
                        // Collided! Deal damage
                        let baseDamage = Math.max(1, (this.player.attack * 1.0 + (this.player.magicDamage || 10) * 0.8) * 1.0 - mob.def);
                        baseDamage += Math.round((Math.random() - 0.5) * (this.player.attack * 0.15));
                        let damage = Math.round(baseDamage * (1 + this.player.level * 0.01 + ((this.player.baseStats.int || 10) - 10) * 0.012));
                        damage = Math.max(1, damage);
                        
                        const critRoll = Math.random() * 100;
                        const isCrit = critRoll < this.player.critRate;
                        let damageColor = '#a7f3d0'; // Emerald light green
                        if (isCrit) {
                            damage = Math.round(damage * 1.5);
                            damageColor = '#3b82f6'; // BLUE crit
                        }
                        
                        mob.hp -= damage;
                        mob.flashRedTimer = 10;
                        this.activeSwordShield.hitRegistry[mob.id] = 0.4; // 0.4s cooldown per mob
                        
                        this.addTextParticle(mob.x, mob.y - mob.size - 8, `${isCrit ? 'CRIT! ' : ''}${damage}`, damageColor, isCrit ? 24 : 18, 40, isCrit, false);
                        
                        if (this.webgl && this.webgl.isEnabled) {
                            const sPos = this.getWorldToScreen(mob.x, mob.y);
                            this.webgl.triggerShockwave(sPos.x, sPos.y);
                        }
                        
                        if (mob.hp <= 0) {
                            if (this.gameMode === 'pvp_arena') {
                                // Handled inside update loop
                            } else {
                                this.handleMobDeath(mob);
                            }
                        }
                    }
                }
            }
            
            if (this.activeSwordShield.timer <= 0) {
                this.activeSwordShield = null;
            }
        }

        // 2. Update Evil Spirits
        if (this.activeSpirits.length > 0) {
            this.activeSpirits.forEach(s => {
                s.x += s.vx * dt * 60;
                s.y += s.vy * dt * 60;
                s.life -= dt;
                
                if (Math.random() < 0.06) {
                    const ang = Math.random() * Math.PI * 2;
                    s.vx = Math.cos(ang) * 4.5;
                    s.vy = Math.sin(ang) * 4.5;
                }
                
                s.x = Math.max(10, Math.min(this.worldWidth - 10, s.x));
                s.y = Math.max(10, Math.min(this.worldHeight - 10, s.y));
                
                const targetPool = this.gameMode === 'pvp_arena' ? (this.pvpBot ? [this.pvpBot, ...this.pvpBot.clones] : []) : this.mobs;
                for (const mob of targetPool) {
                    const dx = s.x - mob.x;
                    const dy = s.y - mob.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < mob.size + 12) {
                        let baseDamage = Math.max(1, (this.player.attack * 0.8 + (this.player.magicDamage || 10) * 1.5) * 1.4 - mob.def);
                        baseDamage += Math.round((Math.random() - 0.5) * (this.player.attack * 0.2));
                        let damage = Math.round(baseDamage * (1 + this.player.level * 0.01 + ((this.player.baseStats.int || 10) - 10) * 0.018));
                        damage = Math.max(1, damage);
                        
                        const critRoll = Math.random() * 100;
                        const isCrit = critRoll < this.player.critRate;
                        let damageColor = '#e9d5ff'; // light purple
                        if (isCrit) {
                            damage = Math.round(damage * 1.5);
                            damageColor = '#3b82f6'; // BLUE crit
                        }
                        
                        mob.hp -= damage;
                        mob.flashRedTimer = 12;
                        s.life = -1; // Flag for deletion
                        
                        this.addTextParticle(mob.x, mob.y - mob.size - 8, `${isCrit ? 'CRIT! ' : ''}${damage}`, damageColor, isCrit ? 25 : 19, 45, isCrit, false);
                        
                        for (let k = 0; k < 6; k++) {
                            const pAng = Math.random() * Math.PI * 2;
                            const pSp = 1 + Math.random() * 2;
                            this.loots.push({
                                x: s.x,
                                y: s.y,
                                type: 'particle_cosmetic',
                                vx: Math.cos(pAng) * pSp,
                                vy: Math.sin(pAng) * pSp,
                                color: '#a855f7',
                                life: 15 + Math.random() * 15
                            });
                        }
                        
                        if (mob.hp <= 0) {
                            if (this.gameMode === 'pvp_arena') {
                                // Handled inside update loop
                            } else {
                                this.handleMobDeath(mob);
                            }
                        }
                        break; // Spirit consumed
                    }
                }
            });
            this.activeSpirits = this.activeSpirits.filter(s => s.life > 0);
        }

        // 3. Update Meteors
        if (this.activeMeteors.length > 0) {
            this.activeMeteors.forEach(m => {
                if (m.exploded) {
                    m.life -= dt;
                } else {
                    m.y += m.speed * dt;
                    m.x += (m.targetX - m.x) * dt * 5;
                    
                    if (m.y >= m.targetY) {
                        m.y = m.targetY;
                        m.x = m.targetX;
                        m.exploded = true;
                        m.life = 0.4;
                        const targetPool = this.gameMode === 'pvp_arena' ? (this.pvpBot ? [this.pvpBot, ...this.pvpBot.clones] : []) : this.mobs;
                        targetPool.forEach(mob => {
                            const dx = m.targetX - mob.x;
                            const dy = m.targetY - mob.y;
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            if (dist < mob.size + 40) {
                                // Collided! Deal damage
                                let baseDamage = Math.max(1, (this.player.attack * 0.4 + (this.player.magicDamage || 10) * 2.5) * 1.6 - mob.def);
                                baseDamage += Math.round((Math.random() - 0.5) * (this.player.attack * 0.25));
                                let damage = Math.round(baseDamage * (1 + this.player.level * 0.018 + ((this.player.baseStats.int || 10) - 10) * 0.022));
                                damage = Math.max(1, damage);
                                
                                const critRoll = Math.random() * 100;
                                const isCrit = critRoll < this.player.critRate;
                                let damageColor = '#fca5a5'; // Red-orange meteor fire
                                if (isCrit) {
                                    damage = Math.round(damage * 1.5);
                                    damageColor = '#3b82f6'; // BLUE critical
                                }
                                
                                mob.hp -= damage;
                                mob.flashRedTimer = 15;
                                
                                this.addTextParticle(mob.x, mob.y - mob.size - 8, `${isCrit ? 'CRIT! ' : ''}${damage}`, damageColor, isCrit ? 28 : 22, 50, isCrit, false);
                                
                                if (mob.hp <= 0) {
                                    if (this.gameMode === 'pvp_arena') {
                                        // Handled inside update loop
                                    } else {
                                        this.handleMobDeath(mob);
                                    }
                                }
                            }
                        });
                        
                        if (this.webgl && this.webgl.isEnabled) {
                            const sPos = this.getWorldToScreen(m.targetX, m.targetY);
                            this.webgl.triggerShockwave(sPos.x, sPos.y);
                        }
                    }
                }
            });
            this.activeMeteors = this.activeMeteors.filter(m => m.life > 0);
        }

        // 4. Update Clones
        if (this.clones.length > 0) {
            this.clones.forEach(c => {
                c.life -= dt;
                c.attackCooldown -= dt;
                
                // Track max cooldown for animation progress
                if (!c.maxAttackCooldown) c.maxAttackCooldown = 0.5;
                
                let targetX = this.playerX + c.offsetX;
                let targetY = this.playerY + c.offsetY;
                let isAttacking = false;
                
                // Guard: skip if currentTarget was nulled by a previous clone in this loop
                if (this.currentTarget && this.currentTarget.hp > 0) {
                    const dx = this.currentTarget.x - c.x;
                    const dy = this.currentTarget.y - c.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    
                    if (dist > 35) {
                        // Move toward the target mob
                        targetX = this.currentTarget.x + c.offsetX * 0.5;
                        targetY = this.currentTarget.y + c.offsetY * 0.5;
                        
                        // Face the direction of movement
                        if (Math.abs(dx) > Math.abs(dy)) {
                            c.facing = dx > 0 ? 'right' : 'left';
                        } else {
                            c.facing = dy > 0 ? 'down' : 'up';
                        }
                    } else {
                        isAttacking = true;
                        
                        // Face the mob while attacking
                        if (Math.abs(dx) > Math.abs(dy)) {
                            c.facing = dx > 0 ? 'right' : 'left';
                        } else {
                            c.facing = dy > 0 ? 'down' : 'up';
                        }
                        
                        if (c.attackCooldown <= 0) {
                            let baseDamage = Math.max(1, this.player.attack - this.currentTarget.def);
                            baseDamage += Math.round((Math.random() - 0.5) * (this.player.attack * 0.2));
                            let damage = Math.round(baseDamage * (1 + this.player.level * 0.01));
                            damage = Math.max(1, damage);
                            
                            const critRoll = Math.random() * 100;
                            const isCrit = critRoll < this.player.critRate;
                            let damageColor = '#ffffff';
                            if (isCrit) {
                                damage = Math.round(damage * 1.5);
                                damageColor = '#3b82f6'; // BLUE critical
                            }
                            
                            this.currentTarget.hp -= damage;
                            this.currentTarget.flashRedTimer = 10;
                            
                            const newCooldown = Math.max(0.2, (55 - this.player.attackSpeed * 0.08) / 60);
                            c.maxAttackCooldown = newCooldown;
                            c.attackCooldown = newCooldown;
                            
                            this.addTextParticle(this.currentTarget.x, this.currentTarget.y - this.currentTarget.size - 8, `${isCrit ? 'CRIT! ' : ''}${damage}`, damageColor, isCrit ? 22 : 16, 35, isCrit, false);
                            
                            if (this.currentTarget.hp <= 0) {
                                // Only call handleMobDeath if the mob is still in the mobs array
                                // (prevents double-death if player already killed it this frame)
                                if (this.mobs.some(m => m.id === this.currentTarget.id)) {
                                    this.handleMobDeath(this.currentTarget);
                                }
                                this.currentTarget = null;
                            }
                        }
                    }
                }
                
                // Only move the clone if NOT currently attacking (stand still while slashing)
                if (!isAttacking) {
                    const dx = targetX - c.x;
                    const dy = targetY - c.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist > 4) {
                        c.actionState = 'walk';
                        c.walkFrame = (c.walkFrame + 1) % 40;
                        const speed = this.playerSpeed * 1.1;
                        const step = speed * dt * 60;
                        c.x += (dx / dist) * Math.min(dist, step);
                        c.y += (dy / dist) * Math.min(dist, step);
                        
                        if (Math.abs(dx) > Math.abs(dy)) {
                            c.facing = dx > 0 ? 'right' : 'left';
                        } else {
                            c.facing = dy > 0 ? 'down' : 'up';
                        }
                    } else {
                        c.actionState = 'idle';
                    }
                } else {
                    c.actionState = 'attack';
                }
            });
            this.clones = this.clones.filter(c => c.life > 0);
        }

        // Update skill casting state
        if (this.playerActionState === 'cast') {
            this.playerCastTimer -= dt;
            if (this.playerCastTimer <= 0) {
                this.playerActionState = 'idle';
            }
        }

        // Mob attacking player or crystal if in proximity
        this.mobs.forEach(mob => {
            if (this.gameMode === 'crystal_defense') {
                const cdx = this.crystalX - mob.x;
                const cdy = this.crystalY - mob.y;
                const cdist = Math.sqrt(cdx * cdx + cdy * cdy);
                if (cdist < 60) {
                    if (!mob.attackCooldown) mob.attackCooldown = 0;
                    mob.attackCooldown -= dt;
                    if (mob.attackCooldown <= 0) {
                        this.performMobAttackOnCrystal(mob);
                        mob.attackCooldown = 1.0 + Math.random() * 0.5; // attack every 1.0 - 1.5s
                    }
                }
            } else {
                const mdx = this.playerX - mob.x;
                const mdy = this.playerY - mob.y;
                const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
                if (mdist < 45) {
                    if (!mob.attackCooldown) mob.attackCooldown = 0;
                    mob.attackCooldown -= dt;
                    if (mob.attackCooldown <= 0) {
                        this.performMobAttack(mob);
                        mob.attackCooldown = 1.0 + Math.random() * 0.5; // attack every 1.0 - 1.5s
                    }
                }
            }
        });

        // Collect loots
        for (let i = this.loots.length - 1; i >= 0; i--) {
            const loot = this.loots[i];
            loot.life -= dt * 60;
            
            // If Auto Pick Up is enabled, magnetically pull collectable drops towards character coordinates
            if (this.isAutoPickup) {
                const isZeny = loot.type === 'zeny';
                const canPickItem = loot.type === 'item' && this.player.inventory.length < this.player.maxInventorySlots;
                if (isZeny || canPickItem) {
                    const dx = this.playerX - loot.x;
                    const dy = this.playerY - loot.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist > 0) {
                        // Smoothly fly towards player
                        const pullSpeed = Math.max(300, dist * 5) * dt; 
                        loot.x += (dx / dist) * Math.min(dist, pullSpeed);
                        loot.y += (dy / dist) * Math.min(dist, pullSpeed);
                        
                        // Prevent loot from expiring/despawning while it is flying to the player
                        loot.life = Math.max(loot.life, 60);
                    }
                }
            }

            const ldx = loot.x - this.playerX;
            const ldy = loot.y - this.playerY;
            const ldist = Math.sqrt(ldx * ldx + ldy * ldy);

            if (ldist < this.playerRadius + loot.radius) {
                // Pick up!
                if (loot.type === 'zeny') {
                    this.player.gainZen(loot.amount);
                    this.addTextParticle(loot.x, loot.y - 10, `+${loot.amount} Zeny`, '#fbbf24', 12, 45);
                    this.loots.splice(i, 1);
                    if (this.onInventoryChanged) this.onInventoryChanged();
                } else if (loot.type === 'item') {
                    // Only loot items if Auto Pick Up is active!
                    if (!this.isAutoPickup) {
                        continue;
                    }
                    if (this.player.inventory.length < this.player.maxInventorySlots) {
                        this.player.inventory.push(loot.item);
                        const rarityColor = loot.item.getRarityColor();
                        this.addTextParticle(loot.x, loot.y - 15, `Picked: ${loot.item.getDisplayName()}`, rarityColor, 13, 60);
                        
                        // Show bag notification badge dot
                        const badge = document.getElementById('bag-notif');
                        if (badge) badge.style.display = 'block';

                        this.loots.splice(i, 1);
                        if (this.onInventoryChanged) this.onInventoryChanged();
                    } else {
                        // Inventory full warning
                        if (Math.random() < 0.05) {
                            this.addTextParticle(this.playerX, this.playerY - 30, 'Inventory Full!', '#ef4444', 12, 30);
                        }
                    }
                }
            } else if (loot.life <= 0) {
                this.loots.splice(i, 1);
            }
        }

        // Update active particles from pool
        for (const p of this.particlePool) {
            if (p.active) p.update(dt);
        }
 
        // Process mob respawn timers (in seconds)
        for (let i = this.respawnTimers.length - 1; i >= 0; i--) {
            this.respawnTimers[i] -= dt;
            if (this.respawnTimers[i] <= 0) {
                this.respawnTimers.splice(i, 1);
                this.spawnMob();
            }
        }

        // Update active thunder strikes visual duration
        if (this.activeThunderStrikes) {
            for (let i = this.activeThunderStrikes.length - 1; i >= 0; i--) {
                const strike = this.activeThunderStrikes[i];
                strike.life -= dt;
                if (strike.life <= 0) {
                    this.activeThunderStrikes.splice(i, 1);
                }
            }
        }

        // Center camera viewport on player plus manual offset
        this.cameraX = this.playerX - this.canvas.width / 2 + this.cameraOffsetX;
        this.cameraY = this.playerY - this.canvas.height / 2 + this.cameraOffsetY;
        
        // Clamp camera coordinates to world boundaries, adjusting for zoom level
        const halfW = this.canvas.width / 2;
        const halfH = this.canvas.height / 2;
        const minCamX = halfW / this.cameraZoom - halfW;
        const maxCamX = this.worldWidth - halfW / this.cameraZoom - halfW;
        const minCamY = halfH / this.cameraZoom - halfH;
        const maxCamY = this.worldHeight - halfH / this.cameraZoom - halfH;

        this.cameraX = Math.max(minCamX, Math.min(maxCamX, this.cameraX));
        this.cameraY = Math.max(minCamY, Math.min(maxCamY, this.cameraY));

        // Update WebGL post-processing elements
        if (this.webgl && this.webgl.isEnabled) {
            this.webgl.update(dt, this.currentMapName);
        }
    }

    performPlayerAttack(mob) {
        // Base damage calculation: Player ATK - Mob DEF
        // Guarantee minimum 10% of player ATK so you never deal just 1 damage
        let damage = this.player.attack - mob.def;
        const minDamage = Math.max(1, Math.round(this.player.attack * 0.1));
        damage += Math.round((Math.random() - 0.5) * (this.player.attack * 0.15)); // Add variance
        damage = Math.max(minDamage, Math.round(damage));

        let hitType = 'NORMAL';
        let damageColor = '#ffffff'; // White default
        let isCrit = false;
        let isExcel = false;
        
        // Roll strike types
        const excelRoll = Math.random() * 100;
        const critRoll = Math.random() * 100;

        if (excelRoll < this.player.excelRate) {
            // Excellent Strike (Green, 2x or options based multiplier)
            hitType = 'EXCELLENT';
            damage = Math.round(damage * this.player.excelDmgMult);
            damageColor = '#22c55e'; // GREEN damage text
            isExcel = true;
            this.screenShake = 6;
            if (this.webgl) {
                const sPos = this.getWorldToScreen(mob.x, mob.y);
                this.webgl.triggerShockwave(sPos.x, sPos.y);
            }
        } else if (critRoll < this.player.critRate) {
            // Critical Strike (Blue, uses character's critDmgMult)
            hitType = 'CRITICAL';
            damage = Math.round(damage * (this.player.critDmgMult || 1.5));
            damageColor = '#3b82f6'; // BLUE damage text
            isCrit = true;
            this.screenShake = 4;
            if (this.webgl) {
                const sPos = this.getWorldToScreen(mob.x, mob.y);
                this.webgl.triggerShockwave(sPos.x, sPos.y);
            }
        }

        // Apply damage
        mob.hp -= damage;
        mob.flashRedTimer = 10; // flash red for 10 frames

        let fontScale = isExcel ? 32 : (isCrit ? 26 : 20);
        // Spawn damage floating above the mob's size boundary
        this.addTextParticle(mob.x, mob.y - mob.size - 10, damage.toString(), damageColor, fontScale, 50, isCrit, isExcel);

        // Check if mob died
        if (mob.hp <= 0) {
            this.handleMobDeath(mob);
        }
    }

    performMobAttack(mob) {
        // Trigger lunge/bite animation on the attacking mob
        mob.attackAnimTimer = 15;

        // Evasion check based on AGI (Flee rate)
        const evadeRoll = Math.random() * 100;
        if (evadeRoll < this.player.evadeRate) {
            // Display "MISS" floating above the ENEMY, and "FLEE" above the player
            this.addTextParticle(mob.x, mob.y - mob.size - 15, 'MISS', '#cbd5e1', 18, 35);
            this.addTextParticle(this.playerX, this.playerY - 30, 'FLEE', '#94a3b8', 18, 35);
            return;
        }

        let dmg = mob.atk - this.player.defense;
        dmg += Math.round((Math.random() - 0.5) * (mob.atk * 0.15));
        dmg = Math.max(1, Math.round(dmg));

        this.player.hp = Math.max(0, this.player.hp - dmg);
        this.addTextParticle(this.playerX, this.playerY - 20, dmg.toString(), '#ef4444', 20, 40); // Solid RED for hit on player
    }

    // Generic Skill casting handler
    castSkill(skillName) {
        if (!skillName) return false;
        
        let spCost = 15;
        let baseCooldown = 3.0;
        
        switch (skillName) {
            case 'thunder':
                spCost = 15;
                baseCooldown = 3.0;
                break;
            case 'sword_shield':
                spCost = 20;
                baseCooldown = 4.0;
                break;
            case 'evil_spirit':
                spCost = 25;
                baseCooldown = 5.0;
                break;
            case 'meteors':
                spCost = 35;
                baseCooldown = 6.0;
                break;
            case 'duplicate':
                spCost = 50;
                baseCooldown = 12.0;
                break;
            case 'power_up':
                spCost = 30;
                baseCooldown = 15.0;
                break;
            default:
                return false;
        }

        if (this.skillCooldowns[skillName] > 0) {
            return false;
        }

        if (this.player.sp < spCost) {
            this.addTextParticle(this.playerX, this.playerY - 35, 'NO SP!', '#ef4444', 16, 45);
            return false;
        }

        // Consume SP
        this.player.sp -= spCost;
        if (this.onStatsChanged) this.onStatsChanged();

        // Change player state to casting pose
        this.playerActionState = 'cast';
        this.playerCastTimer = 0.4;
        this.playerTargetX = this.playerX;
        this.playerTargetY = this.playerY;

        this.screenShake = skillName === 'meteors' ? 18 : 10;

        // Perform specific skill visual action
        if (skillName === 'thunder') {
            this.triggerThunderEffect();
        } else if (skillName === 'sword_shield') {
            this.triggerSwordShield();
        } else if (skillName === 'evil_spirit') {
            this.triggerEvilSpirits();
        } else if (skillName === 'meteors') {
            this.triggerMeteors();
        } else if (skillName === 'duplicate') {
            this.triggerDuplicateSelf();
        } else if (skillName === 'power_up') {
            this.triggerPowerUp();
        }

        // AGI cooldown reduction: reduced by 1% per point of AGI above 10
        const agi = this.player.baseStats.agi || 10;
        const reductionFactor = Math.max(0, 1 - (agi - 10) / 100);
        this.skillCooldowns[skillName] = baseCooldown * reductionFactor;

        return true;
    }

    triggerThunderEffect() {
        if (this.webgl && this.webgl.isEnabled) {
            const sPos = this.getWorldToScreen(this.playerX, this.playerY);
            this.webgl.triggerShockwave(sPos.x, sPos.y);
        }

        this.activeThunderStrikes = [];

        const targets = this.gameMode === 'pvp_arena' ? (this.pvpBot ? [this.pvpBot, ...this.pvpBot.clones] : []) : this.mobs;

        targets.forEach(mob => {
            this.activeThunderStrikes.push({
                x: mob.x,
                y: mob.y,
                life: 0.35,
                maxLife: 0.35
            });

            // Damage scaling with INT and Magic Damage
            let baseDamage = Math.max(1, (this.player.attack * 0.5 + (this.player.magicDamage || 10) * 3.0) * 2.2 - mob.def);
            baseDamage += Math.round((Math.random() - 0.5) * (this.player.attack * 0.3));
            let damage = Math.round(baseDamage * (1 + this.player.level * 0.02 + ((this.player.baseStats.int || 10) - 10) * 0.025));
            damage = Math.max(1, damage);

            const critRoll = Math.random() * 100;
            const isCrit = critRoll < this.player.critRate;
            let damageColor = '#a5f3fc'; // Lightning blue-white
            if (isCrit) {
                damage = Math.round(damage * 1.5);
                damageColor = '#3b82f6'; // BLUE critical
            }

            mob.hp -= damage;
            mob.flashRedTimer = 15;

            this.addTextParticle(mob.x, mob.y - mob.size - 10, `${isCrit ? 'CRIT! ' : ''}${damage}`, damageColor, isCrit ? 28 : 22, 50, isCrit, false);

            if (mob.hp <= 0) {
                if (this.gameMode === 'pvp_arena') {
                    // Handled inside main update loop
                } else {
                    this.handleMobDeath(mob);
                }
            }
        });
    }

    triggerSwordShield() {
        this.activeSwordShield = {
            timer: 8.0,
            angle: 0.0,
            numSwords: 6,
            radius: 48,
            hitRegistry: {}
        };
        this.addTextParticle(this.playerX, this.playerY - 35, 'Sword Shield!', '#10b981', 18, 60, true);
    }

    triggerEvilSpirits() {
        this.addTextParticle(this.playerX, this.playerY - 35, 'Evil Spirits!', '#a855f7', 18, 60, true);
        
        for (let i = 0; i < 8; i++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = 3.5 + Math.random() * 2.0;
            this.activeSpirits.push({
                x: this.playerX,
                y: this.playerY,
                vx: Math.cos(ang) * sp,
                vy: Math.sin(ang) * sp,
                life: 7.0,
                size: 10
            });
        }
    }

    triggerMeteors() {
        this.addTextParticle(this.playerX, this.playerY - 35, 'Meteor Storm!', '#ef4444', 18, 60, true);
        
        for (let i = 0; i < 12; i++) {
            const offsetX = (Math.random() - 0.5) * 360;
            const offsetY = (Math.random() - 0.5) * 240;
            const tx = this.playerX + offsetX;
            const ty = this.playerY + offsetY;
            
            const fallDelay = Math.random() * 0.8;
            this.activeMeteors.push({
                x: tx - 100,
                y: ty - 450 - (fallDelay * 300), 
                startY: ty - 450,
                targetX: tx,
                targetY: ty,
                speed: 450 + Math.random() * 200,
                life: 1.0,
                exploded: false
            });
        }
    }

    triggerDuplicateSelf() {
        this.addTextParticle(this.playerX, this.playerY - 35, 'Duplicate Self!', '#f59e0b', 18, 60, true);
        this.clones = [];
        
        for (let i = 0; i < 5; i++) {
            const angle = (i * Math.PI * 2) / 5;
            const rx = Math.cos(angle) * 35;
            const ry = Math.sin(angle) * 35;
            
            this.clones.push({
                x: this.playerX + rx,
                y: this.playerY + ry,
                offsetX: rx,
                offsetY: ry,
                life: 10.0,
                attackCooldown: 0,
                walkFrame: 0,
                actionState: 'idle',
                facing: 'down'
            });
        }
    }

    handleMobDeath(mob) {
        // Remove from list
        this.mobs = this.mobs.filter(m => m.id !== mob.id);
        
        if (this.gameMode === 'crystal_defense') {
            this.crystalMobsRemaining--;
            if (this.crystalMobsRemaining <= 0 && this.mobs.length === 0) {
                this.startNextCrystalStage();
            }
        } else {
            // Start a 2-second respawn timer (using seconds now)
            this.respawnTimers.push(2.0);
        }
        
        // Experience gain
        const expGained = mob.exp;
        const leveledUp = this.player.gainEXP(expGained);
        
        this.addTextParticle(this.playerX, this.playerY - 25, `+${expGained} EXP`, '#38bdf8', 12, 45);

        if (leveledUp) {
            this.addTextParticle(this.playerX, this.playerY - 45, 'LEVEL UP!', '#fbbf24', 24, 90, true, true);
            if (this.onInventoryChanged) this.onInventoryChanged();
        }

        // Spawn Loot
        if (mob.isBoss) {
            // Drop 3-4 god-tier items and multiple Zeny coin piles!
            const dropCount = Math.floor(Math.random() * 2) + 3; // 3 or 4
            for (let i = 0; i < dropCount; i++) {
                const item = generateRandomItem(mob.level, this.currentMapLevel);
                this.loots.push({
                    x: mob.x + (Math.random() - 0.5) * 50,
                    y: mob.y + (Math.random() - 0.5) * 40,
                    type: 'item',
                    item: item,
                    life: 1800, // 30 seconds
                    radius: 14
                });
            }
            // Spawn 3 extra gold coin piles
            for (let i = 0; i < 3; i++) {
                this.spawnLoot(mob.x + (Math.random() - 0.5) * 40, mob.y + (Math.random() - 0.5) * 40, mob);
            }
            // Trigger floating text particles on death coordinates
            this.addTextParticle(mob.x, mob.y - 40, 'BOSS DEFEATED!', '#fbbf24', 22, 120, true, true);
        } else {
            this.spawnLoot(mob.x, mob.y, mob);
        }
    }

    handlePlayerDeath() {
        this.currentTarget = null;
        
        // Warp back to forest, full HP recovery, deduct 5% current EXP as penalty
        const penalty = Math.round(this.player.getExpToNextLevel() * 0.05);
        this.player.exp = Math.max(0, this.player.exp - penalty);
        this.player.hp = this.player.maxHp;
        this.player.sp = this.player.maxSp;
        
        if (this.gameMode === 'crystal_defense') {
            this.playerX = 1200;
            this.playerY = 820;
            this.playerTargetX = 1200;
            this.playerTargetY = 820;
            this.addTextParticle(this.playerX, this.playerY - 40, 'Revived at Crystal!', '#f43f5e', 20, 90, true, false);
        } else if (this.gameMode === 'pvp_arena') {
            this.gameMode = 'normal';
            this.pvpBot = null;
            this.changeMap(MAP_TYPES.FOREST, false);
            this.addTextParticle(this.playerX, this.playerY - 40, 'Duel Lost! Returning to Town', '#f43f5e', 20, 90, true, false);
        } else {
            // Save autoplay status to resume it
            const wasAutoPlay = this.isAutoPlay;
            this.changeMap(MAP_TYPES.FOREST, false);
            this.isAutoPlay = wasAutoPlay;
            this.addTextParticle(this.playerX, this.playerY - 40, 'Auto Revived!', '#f43f5e', 20, 90, true, false);
        }
        
        if (this.onInventoryChanged) this.onInventoryChanged();
    }

    runAutoPlayBot() {
        // 1. Target closest mob (or PvP bot in pvp_arena) as primary combat goal
        if (!this.currentTarget || this.currentTarget.hp <= 0) {
            if (this.gameMode === 'pvp_arena' && this.pvpBot && this.pvpBot.hp > 0) {
                this.currentTarget = this.pvpBot;
            } else {
                let closestMob = null;
                let minDist = Infinity;

                for (const mob of this.mobs) {
                    const dx = mob.x - this.playerX;
                    const dy = mob.y - this.playerY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < minDist) {
                        minDist = dist;
                        closestMob = mob;
                    }
                }

                if (closestMob) {
                    this.currentTarget = closestMob;
                }
            }
        }

        // If target is actively engaged, fighting takes precedence over wandering to loot!
        if (this.currentTarget && this.currentTarget.hp > 0) {
            return;
        }

        // 2. Prioritize nearby loot on floor only when no active mob targets exist nearby
        if (this.loots.length > 0) {
            let closestLoot = null;
            let minDist = Infinity;
            
            for (const loot of this.loots) {
                if (loot.type === 'item' && this.player.inventory.length >= this.player.maxInventorySlots) {
                    continue;
                }
                const dx = loot.x - this.playerX;
                const dy = loot.y - this.playerY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < minDist) {
                    minDist = dist;
                    closestLoot = loot;
                }
            }

            if (closestLoot) {
                this.playerTargetX = closestLoot.x;
                this.playerTargetY = closestLoot.y;
                return;
            }
        }

        // 3. Auto Portal Progression based on level
        if (!this._autoPlayStayOnMap) {
            const currentMapCfg = MAP_CONFIGS[this.currentMapName];
            if (this.player.level >= currentMapCfg.maxLevel) {
                let targetPortal = null;
                if (this.currentMapName === MAP_TYPES.FOREST) {
                    targetPortal = currentMapCfg.portals.find(p => p.targetMap === MAP_TYPES.SEA);
                } else if (this.currentMapName === MAP_TYPES.SEA) {
                    targetPortal = currentMapCfg.portals.find(p => p.targetMap === MAP_TYPES.VULCAN);
                } else if (this.currentMapName === MAP_TYPES.VULCAN) {
                    targetPortal = currentMapCfg.portals.find(p => p.targetMap === MAP_TYPES.SKY);
                }

                if (targetPortal) {
                    this._autoPlayStayOnMap = false;
                    this.playerTargetX = targetPortal.x;
                    this.playerTargetY = targetPortal.y;
                    return;
                }
            }
        }
    }

    draw() {
        const config = MAP_CONFIGS[this.currentMapName];
        
        // Clear dynamically registered WebGL foot auras
        if (this.webgl && this.webgl.isEnabled) {
            this.webgl.clearAuras();
            
            // Register player aura (blue)
            this.webgl.addAura(this.playerX, this.playerY + 12, this.playerRadius * 1.5, [0.38, 0.8, 1.0, 0.95], false);
            
            // Register monster auras
            for (const mob of this.mobs) {
                if (mob.isBoss) {
                    this.webgl.addAura(mob.x, mob.y + mob.size * 0.4, mob.size * 1.6, [0.96, 0.62, 0.04, 1.0], true);
                } else {
                    this.webgl.addAura(mob.x, mob.y + mob.size * 0.4, mob.size * 1.2, [0.94, 0.27, 0.37, 0.7], false);
                }
            }
        }

        this.ctx.save();
        
        // Apply zoom scale centered at screen midpoint
        this.ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.scale(this.cameraZoom, this.cameraZoom);
        this.ctx.translate(-this.canvas.width / 2, -this.canvas.height / 2);

        // Screen shake effect
        if (this.screenShake > 0) {
            const dx = (Math.random() - 0.5) * this.screenShake;
            const dy = (Math.random() - 0.5) * this.screenShake;
            this.ctx.translate(dx, dy);
        }

        // Translate the rendering context for coordinates in the giant scrolling map world
        this.ctx.translate(-this.cameraX, -this.cameraY);

        // Clear and draw background map texture using tiled PNG images
        this._drawTiledBackground(config);
        
        // Draw green shrinking click indicator ring if active
        if (this.clickIndicatorTimer > 0) {
            this.ctx.strokeStyle = 'rgba(34, 197, 94, 0.75)';
            this.ctx.lineWidth = 2.5;
            this.ctx.beginPath();
            const ringRadius = 4 + (this.clickIndicatorTimer / 20) * 16;
            this.ctx.arc(this.clickIndicatorX, this.clickIndicatorY, ringRadius, 0, Math.PI * 2);
            this.ctx.stroke();
            this.clickIndicatorTimer--;
        }

        // Draw scenery depending on map
        this.drawScenery();

        // Draw Portals
        for (const portal of config.portals) {
            this.drawPortal(portal);
        }

        // Draw Loot items on floor
        for (const loot of this.loots) {
            this.drawLoot(loot);
        }

        // Draw Crystal in Crystal Defense mode
        if (this.gameMode === 'crystal_defense') {
            this.drawCrystal();
        }

        // Draw Mobs (pass player or crystal location for attack lunge offsets)
        for (const mob of this.mobs) {
            let targetX = this.playerX;
            let targetY = this.playerY;
            if (this.gameMode === 'crystal_defense') {
                const cdx = this.crystalX - mob.x;
                const cdy = this.crystalY - mob.y;
                const cdist = Math.sqrt(cdx * cdx + cdy * cdy);
                if (cdist < 80) {
                    targetX = this.crystalX;
                    targetY = this.crystalY;
                }
            }
            mob.draw(this.ctx, targetX, targetY);
        }

        // Draw PvP Bot and its clones
        if (this.gameMode === 'pvp_arena' && this.pvpBot) {
            this.drawPvpBot();
            this.drawBotClones();
        }

        // Draw Player Character
        this.drawPlayer();

        // Draw duplicate clones
        this.drawClones();

        // Draw active skill visuals
        this.drawSwordShield();
        this.drawSpirits();
        this.drawMeteors();

        // Draw active thunder bolt visuals
        if (this.activeThunderStrikes && this.activeThunderStrikes.length > 0) {
            this.drawThunderStrikes();
        }

        // Draw active particles from pool
        for (const p of this.particlePool) {
            if (p.active) p.draw(this.ctx);
        }

        // Restore context to screen-relative coordinates
        this.ctx.restore();

        // Draw HUD controls, header text, and the Minimap overlay fixed to screen!
        this.drawScreenHUD(config);

        // WebGL render presentation
        if (this.webgl && this.webgl.isEnabled) {
            this.webgl.render(this.currentMapName, this.cameraX, this.cameraY, this.cameraZoom);
        }
    }

    drawScreenHUD(config) {
        this.ctx.save();
        
        if (this.gameMode === 'pvp_arena' && this.pvpBot) {
            // Draw custom header for PVP Arena
            this.ctx.fillStyle = '#450a0a';
            this.ctx.fillRect(0, 0, this.canvas.width, 90);
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 20px "Trebuchet MS", Arial, sans-serif';
            this.ctx.textAlign = 'left';
            this.ctx.fillText(`\u2694\uFE0F PVP Arena - Stage ${this.player.pvpStage || 1}`, 20, 40);
            this.ctx.font = '12px Arial, sans-serif';
            this.ctx.fillStyle = '#fca5a5';
            this.ctx.fillText(`Global Rank: #${this.player.pvpRank || 1000}`, 20, 60);
            const barW = 350, barH = 20, barX = (this.canvas.width - barW) / 2, barY = 35;
            this.ctx.fillStyle = '#1f2937'; this.ctx.fillRect(barX, barY, barW, barH);
            const ratio = Math.max(0, this.pvpBot.hp / this.pvpBot.maxHp);
            const pvpGrad = this.ctx.createLinearGradient(barX, barY, barX + barW, barY);
            pvpGrad.addColorStop(0, '#dc2626'); pvpGrad.addColorStop(1, '#ef4444');
            this.ctx.fillStyle = pvpGrad; this.ctx.fillRect(barX, barY, barW * ratio, barH);
            this.ctx.strokeStyle = '#fca5a5'; this.ctx.lineWidth = 1.5; this.ctx.strokeRect(barX, barY, barW, barH);
            this.ctx.fillStyle = '#ffffff'; this.ctx.font = 'bold 11px Arial, sans-serif'; this.ctx.textAlign = 'center';
            this.ctx.fillText(`OPPONENT: ${Math.round(ratio * 100)}% (${Math.round(this.pvpBot.hp)} / ${this.pvpBot.maxHp})`, barX + barW / 2, barY + 14);
        } else if (this.gameMode === 'crystal_defense') {
            // Draw custom header for Crystal Defense
            this.ctx.fillStyle = '#1e1b4b'; // Deep Indigo
            this.ctx.fillRect(0, 0, this.canvas.width, 90);
            
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 20px "Trebuchet MS", Arial, sans-serif';
            this.ctx.textAlign = 'left';
            this.ctx.fillText(`💎 Defense of Crystal - Stage ${this.crystalStage}`, 20, 40);
            this.ctx.font = '12px Arial, sans-serif';
            this.ctx.fillStyle = '#c4b5fd';
            this.ctx.fillText(`Mobs Remaining: ${this.crystalMobsRemaining}`, 20, 60);

            // Draw Crystal HP Bar in the center
            const barW = 350;
            const barH = 20;
            const barX = (this.canvas.width - barW) / 2;
            const barY = 35;
            
            // Bar Background
            this.ctx.fillStyle = '#1f2937';
            this.ctx.fillRect(barX, barY, barW, barH);
            
            // Fill
            const ratio = Math.max(0, this.crystalHp / this.crystalMaxHp);
            const crystalGrad = this.ctx.createLinearGradient(barX, barY, barX + barW, barY);
            crystalGrad.addColorStop(0, '#0891b2');
            crystalGrad.addColorStop(1, '#22d3ee');
            this.ctx.fillStyle = crystalGrad;
            this.ctx.fillRect(barX, barY, barW * ratio, barH);
            
            // Border
            this.ctx.strokeStyle = '#c4b5fd';
            this.ctx.lineWidth = 1.5;
            this.ctx.strokeRect(barX, barY, barW, barH);
            
            // Text overlay
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 11px Arial, sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`CRYSTAL LIFE: ${Math.round(ratio * 100)}% (${this.crystalHp} / ${this.crystalMaxHp}) | DEF: ${this.crystalDef || 0}`, barX + barW / 2, barY + 14);
        } else {
            // Draw top header bar
            this.ctx.fillStyle = config.accentColor;
            this.ctx.fillRect(0, 0, this.canvas.width, 90);
            
            // Map Name in Sky banner (displaying Map Level!)
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 20px "Trebuchet MS", Arial, sans-serif';
            this.ctx.textAlign = 'left';
            this.ctx.fillText(`${config.name} (Lvl ${this.currentMapLevel} - Diff ${this.currentMapDifficulty})`, 20, 40);
            this.ctx.font = '12px Arial, sans-serif';
            this.ctx.fillStyle = 'rgba(255,255,255,0.7)';
            this.ctx.fillText(`Recommended levels: ${config.minLevel} - ${config.maxLevel}`, 20, 60);
        }

        // Draw Minimap (Mirror Map) in top right corner
        this.drawMinimap();
        
        this.ctx.restore();
    }

    drawMinimap() {
        const miniW = 160;
        const miniH = 100;
        const miniX = this.canvas.width - miniW - 15;
        const miniY = 60;

        // Background box
        this.ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        this.ctx.fillRect(miniX, miniY, miniW, miniH);

        // Border outline
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        this.ctx.lineWidth = 1.5;
        this.ctx.strokeRect(miniX, miniY, miniW, miniH);

        // Map scale factors
        const scaleX = miniW / this.worldWidth;
        const scaleY = miniH / this.worldHeight;

        // 1. Draw portals as blue dots / Crystal as cyan dot
        if (this.gameMode === 'pvp_arena' && this.pvpBot) {
            const bx = miniX + this.pvpBot.x * scaleX;
            const by = miniY + this.pvpBot.y * scaleY;
            this.ctx.fillStyle = '#ef4444'; this.ctx.beginPath();
            this.ctx.arc(bx, by, 3, 0, Math.PI * 2); this.ctx.fill();
        } else if (this.gameMode === 'crystal_defense') {
            const cx = miniX + this.crystalX * scaleX;
            const cy = miniY + this.crystalY * scaleY;
            this.ctx.fillStyle = '#06b6d4';
            this.ctx.beginPath();
            this.ctx.arc(cx, cy, 4, 0, Math.PI * 2);
            this.ctx.fill();
        } else {
            const config = MAP_CONFIGS[this.currentMapName];
            this.ctx.fillStyle = '#3b82f6';
            for (const portal of config.portals) {
                const px = miniX + portal.x * scaleX;
                const py = miniY + portal.y * scaleY;
                this.ctx.beginPath();
                this.ctx.arc(px, py, 3, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }

        // 2. Draw drops on the floor
        for (const loot of this.loots) {
            const lx = miniX + loot.x * scaleX;
            const ly = miniY + loot.y * scaleY;
            this.ctx.fillStyle = loot.type === 'zeny' ? '#eab308' : '#c084fc';
            this.ctx.beginPath();
            this.ctx.arc(lx, ly, 1.5, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // 3. Draw monsters as red dots
        this.ctx.fillStyle = '#f43f5e';
        for (const mob of this.mobs) {
            const mx = miniX + mob.x * scaleX;
            const my = miniY + mob.y * scaleY;
            this.ctx.beginPath();
            this.ctx.arc(mx, my, 2, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // 4. Draw Camera viewport bounding rectangle (scaled to current zoom and pan offsets)
        const worldLeft = this.cameraX + (this.canvas.width / 2) - (this.canvas.width / 2) / this.cameraZoom;
        const worldTop = this.cameraY + (this.canvas.height / 2) - (this.canvas.height / 2) / this.cameraZoom;
        const camX = miniX + worldLeft * scaleX;
        const camY = miniY + worldTop * scaleY;
        const camW = (this.canvas.width / this.cameraZoom) * scaleX;
        const camH = (this.canvas.height / this.cameraZoom) * scaleY;
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(camX, camY, camW, camH);

        // 5. Draw Player as a blinking yellow dot
        const px = miniX + this.playerX * scaleX;
        const py = miniY + this.playerY * scaleY;
        this.ctx.fillStyle = (Date.now() / 250) % 2 < 1 ? '#fbbf24' : '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawThunderStrikes() {
        this.ctx.save();
        for (const strike of this.activeThunderStrikes) {
            const alpha = strike.life / strike.maxLife;
            
            // Draw jagged lightning path
            this.ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
            this.ctx.lineWidth = 4.5;
            this.ctx.lineCap = 'round';
            this.ctx.lineJoin = 'round';
            this.ctx.shadowColor = '#06b6d4';
            this.ctx.shadowBlur = 12;

            const startX = strike.x + (Math.random() - 0.5) * 10;
            const startY = strike.y - 450;
            const endX = strike.x;
            const endY = strike.y - 5;

            // Generate jagged points
            const segments = 10;
            let currentX = startX;
            let currentY = startY;

            this.ctx.beginPath();
            this.ctx.moveTo(currentX, currentY);

            for (let i = 1; i <= segments; i++) {
                const progress = i / segments;
                const targetY = startY + (endY - startY) * progress;
                // Displace X coordinates horizontally
                const targetX = startX + (endX - startX) * progress + (i === segments ? 0 : (Math.random() - 0.5) * 24);
                this.ctx.lineTo(targetX, targetY);
                currentX = targetX;
                currentY = targetY;
            }
            this.ctx.stroke();

            // Draw bright white inner core
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
            this.ctx.lineWidth = 1.8;
            this.ctx.shadowBlur = 0; // Disable shadow for clean core
            this.ctx.stroke();

            // Draw lightning impact explosion visual at ground
            this.ctx.fillStyle = `rgba(254, 240, 138, ${alpha * 0.85})`;
            this.ctx.beginPath();
            this.ctx.arc(strike.x, strike.y - 5, 8 + (1 - alpha) * 16, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.restore();
    }

    drawSwordShield() {
        if (!this.activeSwordShield) return;
        this.ctx.save();
        const numSwords = this.activeSwordShield.numSwords;
        const radius = this.activeSwordShield.radius;
        const angle = this.activeSwordShield.angle;
        
        for (let i = 0; i < numSwords; i++) {
            const sx = this.playerX + Math.cos(angle + (i * Math.PI * 2 / numSwords)) * radius;
            const sy = this.playerY + Math.sin(angle + (i * Math.PI * 2 / numSwords)) * radius;
            
            this.ctx.save();
            this.ctx.translate(sx, sy);
            this.ctx.rotate(angle + (i * Math.PI * 2 / numSwords) + Math.PI / 2);
            
            this.ctx.fillStyle = '#67e8f9'; // Cyan
            this.ctx.strokeStyle = '#0891b2';
            this.ctx.lineWidth = 1;
            
            this.ctx.beginPath();
            this.ctx.moveTo(-1, 0);
            this.ctx.lineTo(-1, -12);
            this.ctx.lineTo(0, -15);
            this.ctx.lineTo(1, -12);
            this.ctx.lineTo(1, 0);
            this.ctx.closePath();
            this.ctx.fill();
            this.ctx.stroke();
            
            this.ctx.fillStyle = '#eab308';
            this.ctx.fillRect(-3, 0, 6, 1.2);
            
            this.ctx.fillStyle = '#78350f';
            this.ctx.fillRect(-0.8, 1.2, 1.6, 3);
            
            this.ctx.restore();
        }
        this.ctx.restore();
    }

    drawSpirits() {
        this.ctx.save();
        this.activeSpirits.forEach(s => {
            const pulse = 1 + Math.sin(Date.now() / 80 + s.x) * 0.15;
            this.ctx.fillStyle = '#c084fc';
            this.ctx.shadowColor = '#a855f7';
            this.ctx.shadowBlur = 10;
            
            this.ctx.beginPath();
            this.ctx.arc(s.x, s.y, s.size * 0.7 * pulse, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.strokeStyle = 'rgba(168, 85, 247, 0.4)';
            this.ctx.lineWidth = 1.5;
            this.ctx.beginPath();
            this.ctx.arc(s.x, s.y, s.size * 1.1 * pulse, 0, Math.PI * 2);
            this.ctx.stroke();
        });
        this.ctx.restore();
    }

    drawMeteors() {
        this.ctx.save();
        this.activeMeteors.forEach(m => {
            if (m.exploded) {
                const progress = 1 - (m.life / 0.4);
                const radius = progress * 65;
                const alpha = m.life / 0.4;
                
                this.ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
                this.ctx.lineWidth = 4;
                this.ctx.shadowColor = '#f97316';
                this.ctx.shadowBlur = 15;
                this.ctx.beginPath();
                this.ctx.arc(m.targetX, m.targetY, radius, 0, Math.PI * 2);
                this.ctx.stroke();
                
                this.ctx.fillStyle = `rgba(254, 240, 138, ${alpha * 0.75})`;
                this.ctx.beginPath();
                this.ctx.arc(m.targetX, m.targetY, radius * 0.75, 0, Math.PI * 2);
                this.ctx.fill();
            } else {
                this.ctx.shadowColor = '#ea580c';
                this.ctx.shadowBlur = 12;
                
                const tailGrad = this.ctx.createLinearGradient(m.x - 30, m.y - 120, m.x, m.y);
                tailGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
                tailGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.4)');
                tailGrad.addColorStop(1, '#ea580c');
                
                this.ctx.strokeStyle = tailGrad;
                this.ctx.lineWidth = 12;
                this.ctx.lineCap = 'round';
                this.ctx.beginPath();
                this.ctx.moveTo(m.x - 35, m.y - 140);
                this.ctx.lineTo(m.x, m.y);
                this.ctx.stroke();
                
                this.ctx.fillStyle = '#450a0a';
                this.ctx.beginPath();
                this.ctx.arc(m.x, m.y, 9, 0, Math.PI * 2);
                this.ctx.fill();
                
                this.ctx.fillStyle = '#fbbf24';
                this.ctx.beginPath();
                this.ctx.arc(m.x, m.y, 6, 0, Math.PI * 2);
                this.ctx.fill();
            }
        });
        this.ctx.restore();
    }

    drawClones() {
        if (this.clones.length === 0) return;
        if (!this.knightSprite) return; // Guard: sprite not generated yet
        this.ctx.save();
        this.ctx.imageSmoothingEnabled = false;
        
        const CLONE_SCALE = 1.5;
        const frameSize = 64;
        const drawSize = frameSize * CLONE_SCALE;
        
        this.clones.forEach(c => {
            this.ctx.save();
            this.ctx.globalAlpha = 0.55;
            
            this.ctx.shadowColor = '#eab308';
            this.ctx.shadowBlur = 8;
            
            let dirRow = 0;
            if (c.facing === 'down') dirRow = 0;
            else if (c.facing === 'left') dirRow = 1;
            else if (c.facing === 'right') dirRow = 2;
            else if (c.facing === 'up') dirRow = 3;
            
            let colCol = 0;
            // Attack sway offset (same as player for visual consistency)
            let swayX = 0;
            let swayY = 0;
            
            if (c.actionState === 'walk') {
                colCol = Math.floor(c.walkFrame / 10) % 4;
                swayY = Math.sin(c.walkFrame * 0.3) * 2;
            } else if (c.actionState === 'attack') {
                // Smooth attack animation based on cooldown progress (mirroring player logic)
                const cdMax = c.maxAttackCooldown > 0 ? c.maxAttackCooldown : 0.5;
                const cdVal = c.attackCooldown > 0 ? c.attackCooldown : 0;
                const progress = cdMax > 0 ? (1 - (cdVal / cdMax)) : 0.99;
                colCol = 4 + Math.floor(progress * 4); // Columns 4-7
                if (colCol > 7) colCol = 7;
                
                // Attack sway/lunge offset
                swayX = c.facing === 'right' ? 8 : (c.facing === 'left' ? -8 : 0);
                swayY = c.facing === 'down' ? 6 : (c.facing === 'up' ? -6 : 0);
            }
            
            const frameX = colCol * frameSize;
            const frameY = dirRow * frameSize;
            
            // Ground shadow for clone
            this.ctx.save();
            this.ctx.globalAlpha = 0.2;
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
            this.ctx.beginPath();
            this.ctx.ellipse(c.x + swayX, c.y + 10, 18 * CLONE_SCALE, 6 * CLONE_SCALE, 0, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
            
            // Restore alpha for the clone sprite drawing
            this.ctx.globalAlpha = 0.55;
            
            this.ctx.drawImage(
                this.knightSprite,
                frameX, frameY, frameSize, frameSize,
                c.x - drawSize / 2 + swayX,
                c.y - drawSize * 0.75 + swayY,
                drawSize, drawSize
            );
            
            this.ctx.restore();
        });
        
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.restore();
    }

    // Draw a PNG tile image tiled across the full world
    _drawTiledBackground(config) {
        const TILE_SIZE = 128; // tile repeat size in world pixels

        if (this.tilesLoaded) {
            // Choose which tile to use as the base ground fill for each map
            let baseTile = null;
            if (this.currentMapName === MAP_TYPES.FOREST) baseTile = this.tiles.grass;
            else if (this.currentMapName === MAP_TYPES.SEA)    baseTile = this.tiles.water;
            else if (this.currentMapName === MAP_TYPES.VULCAN)  baseTile = this.tiles.lava;
            else if (this.currentMapName === MAP_TYPES.SKY || this.currentMapName === MAP_TYPES.CRYSTAL_DEFENSE || this.currentMapName === MAP_TYPES.PVP_ARENA)     baseTile = this.tiles.grass; // sky/crystal/pvp uses light grass tint

            if (baseTile && baseTile.complete && baseTile.naturalWidth > 0) {
                // Create a repeating tile pattern across the full world
                const pattern = this.ctx.createPattern(baseTile, 'repeat');
                if (pattern) {
                    // For Sky or Crystal Defense Map, tint to custom background colors
                    if (this.currentMapName === MAP_TYPES.SKY || this.currentMapName === MAP_TYPES.CRYSTAL_DEFENSE || this.currentMapName === MAP_TYPES.PVP_ARENA) {
                        this.ctx.fillStyle = config.bgColor;
                        this.ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);
                        this.ctx.globalAlpha = this.currentMapName === MAP_TYPES.PVP_ARENA ? 0.15 : (this.currentMapName === MAP_TYPES.CRYSTAL_DEFENSE ? 0.25 : 0.35);
                    }
                    this.ctx.fillStyle = pattern;
                    this.ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);
                    this.ctx.globalAlpha = 1.0;
                } else {
                    this.ctx.fillStyle = config.bgColor;
                    this.ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);
                }
            } else {
                this.ctx.fillStyle = config.bgColor;
                this.ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);
            }
        } else {
            // Tiles not yet loaded — fallback to solid color
            this.ctx.fillStyle = config.bgColor;
            this.ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);
        }
    }

    // Draw a single tile image centered at (x, y) with given size
    _drawTile(key, x, y, size = 96) {
        const img = this.tiles[key];
        if (img && img.complete && img.naturalWidth > 0) {
            this.ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
        }
    }

    drawScenery() {
        this.ctx.save();
        if (this.currentMapName === MAP_TYPES.FOREST) {
            // Forest: place tree tiles scattered around, with mountain border rocks
            const treePositions = [
                [120,200],[220,450],[500,150],[620,800],[900,220],
                [1050,600],[1300,180],[1420,920],[1700,250],[1950,500],
                [2100,160],[2250,750],[350,1100],[750,1250],[1600,1050],
                [2000,1200],[450,350],[800,650],[1150,900],[1800,700]
            ];
            const rockPositions = [
                [300,300],[420,680],[800,120],[950,850],
                [1200,400],[1550,720],[1850,190],[2000,980],
                [600,1150],[1100,200],[1700,1100],[2200,400]
            ];
            const housePositions = [
                [650, 450],[1500, 350],[1900, 850]
            ];

            for (const [x, y] of treePositions) {
                if (this.tilesLoaded) this._drawTile('tree', x, y, 96);
                else this.drawTree(x, y);
            }
            for (const [x, y] of rockPositions) {
                if (this.tilesLoaded) this._drawTile('mountain', x, y, 72);
                else this.drawRock(x, y);
            }
            for (const [x, y] of housePositions) {
                if (this.tilesLoaded) this._drawTile('house', x, y, 96);
            }

        } else if (this.currentMapName === MAP_TYPES.SEA) {
            // Sea: bridge crossing sections + animated bubble clusters
            const bridgePositions = [
                [400, 750],[600, 750],[800, 750],
                [1600, 750],[1800, 750],[2000, 750]
            ];
            for (const [x, y] of bridgePositions) {
                if (this.tilesLoaded) this._drawTile('bridge', x, y, 128);
            }

            // Animated water ripple bubbles
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            for (let i = 0; i < 8; i++) {
                this.ctx.beginPath();
                const bx = 150 + i * 280;
                const by = 300 - (Date.now() / 45 + i * 50) % 250;
                this.ctx.arc(bx, by, 6 + (i % 3) * 2, 0, Math.PI * 2);
                this.ctx.fill();
            }

        } else if (this.currentMapName === MAP_TYPES.VULCAN) {
            // Vulcan: mountain clusters on edges + lava fissure overlays
            const mountainPositions = [
                [150, 200],[400, 150],[700, 300],[1100, 180],
                [1500, 250],[1900, 200],[2200, 300],
                [200, 1200],[600, 1100],[1000, 1300],[1400, 1200],[1800, 1100],[2200, 1300]
            ];
            for (const [x, y] of mountainPositions) {
                if (this.tilesLoaded) this._drawTile('mountain', x, y, 112);
                else this.drawRock(x, y);
            }

            // Lava fissure glow overlays
            this.ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
            this.ctx.beginPath();
            this.ctx.ellipse(300, 220, 80, 8, 0, 0, Math.PI * 2);
            this.ctx.ellipse(1000, 260, 120, 6, 0, 0, Math.PI * 2);
            this.ctx.ellipse(1800, 240, 140, 8, 0, 0, Math.PI * 2);
            this.ctx.fill();

        } else if (this.currentMapName === MAP_TYPES.SKY || this.currentMapName === MAP_TYPES.CRYSTAL_DEFENSE) {
            // Sky: floating cloud clusters + bridge platforms
            const bridgePositions = [
                [300, 400],[600, 600],[900, 350],
                [1200, 550],[1500, 400],[1800, 620],[2100, 450]
            ];
            for (const [x, y] of bridgePositions) {
                if (this.tilesLoaded) this._drawTile('bridge', x, y, 128);
            }

            // Fluffy white clouds
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            for (let i = 0; i < 5; i++) {
                const cx = 200 + i * 450;
                const cy = 180 + (i % 2) * 60;
                this.ctx.beginPath();
                this.ctx.arc(cx, cy, 30, 0, Math.PI * 2);
                this.ctx.arc(cx + 30, cy - 5, 40, 0, Math.PI * 2);
                this.ctx.arc(cx + 60, cy, 30, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
        this.ctx.restore();
    }

    drawTree(x, y) {
        this.ctx.fillStyle = '#78350f'; // Trunk
        this.ctx.fillRect(x - 5, y - 10, 10, 20);
        this.ctx.fillStyle = '#166534'; // Leaves
        this.ctx.beginPath();
        this.ctx.arc(x, y - 20, 18, 0, Math.PI * 2);
        this.ctx.arc(x - 12, y - 15, 14, 0, Math.PI * 2);
        this.ctx.arc(x + 12, y - 15, 14, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawRock(x, y) {
        this.ctx.fillStyle = '#78716c'; // Rock slate stone grey
        this.ctx.strokeStyle = '#44403c';
        this.ctx.lineWidth = 2.5;
        this.ctx.beginPath();
        // A roundish polygonal outline
        this.ctx.moveTo(x - 12, y + 4);
        this.ctx.lineTo(x - 8, y - 6);
        this.ctx.lineTo(x + 4, y - 8);
        this.ctx.lineTo(x + 12, y - 2);
        this.ctx.lineTo(x + 10, y + 6);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
        
        // Internal specular highlight line
        this.ctx.strokeStyle = '#a8a29e';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.moveTo(x - 6, y - 2);
        this.ctx.lineTo(x + 2, y - 4);
        this.ctx.stroke();
    }

    drawPortal(portal) {
        this.ctx.save();
        
        // Swirling vortex animation based on time
        const time = Date.now() / 150;
        const gradient = this.ctx.createRadialGradient(portal.x, portal.y, 2, portal.x, portal.y, portal.radius);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.3, '#60a5fa');
        gradient.addColorStop(0.8, '#2563eb');
        gradient.addColorStop(1, 'rgba(37, 99, 235, 0)');

        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        
        // Pulsing radius
        const pulseRadius = portal.radius + Math.sin(time) * 3;
        this.ctx.arc(portal.x, portal.y, pulseRadius, 0, Math.PI * 2);
        this.ctx.fill();

        // Outer rings
        this.ctx.strokeStyle = 'rgba(96, 165, 250, 0.8)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([8, 4]);
        this.ctx.beginPath();
        this.ctx.arc(portal.x, portal.y, pulseRadius + 4, time, time + Math.PI * 2);
        this.ctx.stroke();

        // Label above portal
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '10px "Trebuchet MS", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        this.ctx.shadowBlur = 3;
        this.ctx.fillText(portal.label, portal.x, portal.y - portal.radius - 8);

        this.ctx.restore();
    }

    drawLoot(loot) {
        this.ctx.save();
        
        // Hovering bob animation
        const hoverOffset = Math.sin(Date.now() / 120) * 3;
        const ly = loot.y + hoverOffset;

        // Draw drop shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        this.ctx.beginPath();
        this.ctx.ellipse(loot.x, loot.y + 10, 8, 3, 0, 0, Math.PI * 2);
        this.ctx.fill();

        if (loot.type === 'zeny') {
            // Gold coin pile
            this.ctx.fillStyle = '#fbbf24';
            this.ctx.strokeStyle = '#d97706';
            this.ctx.lineWidth = 1.5;
            this.ctx.beginPath();
            // Draw 3 small circles stacked
            this.ctx.arc(loot.x - 2, ly, 4, 0, Math.PI * 2);
            this.ctx.arc(loot.x + 2, ly + 2, 4, 0, Math.PI * 2);
            this.ctx.arc(loot.x, ly - 2, 4, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();
        } else if (loot.type === 'item') {
            // Item chest/box representing weapons/armors
            const rarityColor = loot.item.getRarityColor();
            this.ctx.fillStyle = rarityColor;
            this.ctx.strokeStyle = '#1e293b';
            this.ctx.lineWidth = 2;
            
            // Draw a diamond shape box
            this.ctx.beginPath();
            this.ctx.moveTo(loot.x, ly - 9);
            this.ctx.lineTo(loot.x + 8, ly);
            this.ctx.lineTo(loot.x, ly + 9);
            this.ctx.lineTo(loot.x - 8, ly);
            this.ctx.closePath();
            this.ctx.fill();
            this.ctx.stroke();

            // Inner glowing dot
            this.ctx.fillStyle = '#ffffff';
            this.ctx.beginPath();
            this.ctx.arc(loot.x, ly, 2.5, 0, Math.PI * 2);
            this.ctx.fill();
        }

        this.ctx.restore();
    }

    drawPlayer() {
        // Caching key check to regenerate spritesheet only when outfit changes
        const equippedWeapon = this.player.equipment['weapon'];
        const equippedHelm = this.player.equipment['helm'];
        const equippedArmor = this.player.equipment['armor'];
        
        // Include weapon upgrade level in cache key so spritesheet regenerates with glow
        const weaponUpgLvl = equippedWeapon ? (equippedWeapon.upgradeLevel || 0) : 0;
        const cacheKey = `${this.player.job}_${equippedWeapon ? equippedWeapon.name : 'none'}_${equippedHelm ? equippedHelm.name : 'none'}_${equippedArmor ? equippedArmor.name : 'none'}_upg${weaponUpgLvl}`;
        if (!this.knightSprite || this.spriteCacheKey !== cacheKey) {
            this.spriteCacheKey = cacheKey;
            this.generateKnightSpriteSheet();
        }

        this.ctx.save();

        // ========== CHARACTER SCALE ==========
        const PLAYER_SCALE = 1.5;
        const frameSize = 64;
        const drawSize = frameSize * PLAYER_SCALE; // 96px

        // ========== DISABLE IMAGE SMOOTHING FOR CRISP PIXELS ==========
        this.ctx.imageSmoothingEnabled = false;

        // Walk sway and attack movement offsets
        let swayX = 0;
        let swayY = 0;
        
        if (this.playerActionState === 'walk') {
            swayY = Math.sin(this.playerWalkFrame * 0.3) * 2;
        } else if (this.playerActionState === 'attack') {
            swayX = this.playerFacing === 'right' ? 8 : (this.playerFacing === 'left' ? -8 : 0);
            swayY = this.playerFacing === 'down' ? 6 : (this.playerFacing === 'up' ? -6 : 0);
        } else if (this.playerActionState === 'cast') {
            // Casting pose: character raises hand upward
            swayY = -4;
        }

        // ========== IDLE BREATHING ANIMATION ==========
        let breathOffsetY = 0;
        if (this.playerActionState === 'idle' || this.playerActionState === 'stand') {
            breathOffsetY = Math.sin(Date.now() / 400) * 1.5;
        }

        // ========== IDLE WEAPON SWAY ==========
        let weaponSwayX = 0;
        if ((this.playerActionState === 'idle' || this.playerActionState === 'stand') && equippedWeapon) {
            weaponSwayX = Math.sin(Date.now() / 500) * 1.0;
        }

        // Determine spritesheet row and column
        let dirRow = 0;
        if (this.playerFacing === 'down') dirRow = 0;
        else if (this.playerFacing === 'left') dirRow = 1;
        else if (this.playerFacing === 'right') dirRow = 2;
        else if (this.playerFacing === 'up') dirRow = 3;

        let colCol = 0;
        if (this.playerActionState === 'walk') {
            colCol = Math.floor(this.playerWalkFrame / 10) % 4; // Columns 0-3
        } else if (this.playerActionState === 'attack') {
            const cdMax = this.maxAttackCooldown > 0 ? this.maxAttackCooldown : 0.5;
            const cdVal = this.attackCooldown > 0 ? this.attackCooldown : 0;
            const progress = cdMax > 0 ? (1 - (cdVal / cdMax)) : 0.99;
            colCol = 4 + Math.floor(progress * 4); // Columns 4-7
            if (colCol > 7) colCol = 7;
        } else {
            colCol = 0; // Standing/Idle
        }

        const frameX = colCol * frameSize;
        const frameY = dirRow * frameSize;

        // Combined offsets
        const totalSwayX = swayX + weaponSwayX;
        const totalSwayY = swayY + breathOffsetY;

        // Draw position (centered at playerX, feet at playerY)
        const drawX = this.playerX - drawSize / 2 + totalSwayX;
        const drawY = this.playerY - drawSize * 0.75 + totalSwayY;

        // ========== SOFT GROUND SHADOW ==========
        this.ctx.save();
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        this.ctx.beginPath();
        this.ctx.ellipse(
            this.playerX + totalSwayX,
            this.playerY + 10,
            18 * PLAYER_SCALE,
            6 * PLAYER_SCALE,
            0, 0, Math.PI * 2
        );
        this.ctx.fill();
        this.ctx.restore();

        // ========== WEAPON AURA EFFECT / SUPER SAIYAN AURA ==========
        if (this.player && this.player.activeBuffs && this.player.activeBuffs.power_up > 0) {
            this._drawPowerUpAura(totalSwayX, totalSwayY);
        }
        if (this.player && this.player.hasCompleteSet15 && this.player.hasCompleteSet15()) {
            this._drawSuperSaiyanAura(totalSwayX, totalSwayY);
        } else if (equippedWeapon && weaponUpgLvl >= 7) {
            this._drawWeaponAura(weaponUpgLvl, totalSwayX, totalSwayY);
        }

        // ========== OUTLINE / GLOW TO STAND OUT FROM BACKGROUND ==========
        // Draw the sprite 4 times with a 1px offset in each direction as a colored outline
        this.ctx.save();
        this.ctx.globalAlpha = 0.45;
        this.ctx.shadowColor = 'rgba(255, 215, 0, 0.8)';
        this.ctx.shadowBlur = 6;

        // Outline passes (1px offsets)
        const offsets = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [ox, oy] of offsets) {
            this.ctx.drawImage(
                this.knightSprite,
                frameX, frameY, frameSize, frameSize,
                drawX + ox, drawY + oy,
                drawSize, drawSize
            );
        }
        this.ctx.restore();

        // ========== DRAW MAIN CHARACTER SPRITE (SCALED UP) ==========
        this.ctx.save();
        this.ctx.shadowColor = 'rgba(255, 200, 50, 0.5)';
        this.ctx.shadowBlur = 10;
        this.ctx.drawImage(
            this.knightSprite,
            frameX, frameY, frameSize, frameSize,
            drawX, drawY,
            drawSize, drawSize
        );
        this.ctx.restore();

        // ========== +15 ELECTRIC WEAPON EFFECT ==========
        if (equippedWeapon && weaponUpgLvl === 15) {
            this._drawWeaponElectricEffects(weaponUpgLvl, totalSwayX, totalSwayY);
        }

        // Draw Player HP/SP bars under their feet (adjusted for larger sprite)
        const barW = 40;
        const barH = 3.5;
        const bx = this.playerX - barW / 2;
        const by = this.playerY + 18;

        // HP Background
        this.ctx.fillStyle = '#374151';
        this.ctx.fillRect(bx, by, barW, barH);
        
        // HP Green bar
        const hpRatio = Math.max(0, this.player.hp / this.player.maxHp);
        this.ctx.fillStyle = '#22c55e'; // Green HP for player
        this.ctx.fillRect(bx, by, barW * hpRatio, barH);

        this.ctx.strokeStyle = '#111827';
        this.ctx.strokeRect(bx, by, barW, barH);

        // Name Tag (adjusted for larger sprite)
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 11px Arial, sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        this.ctx.shadowBlur = 3;
        this.ctx.fillText(`${this.player.name} (${this.player.job})`, this.playerX, this.playerY - 52 + totalSwayY);

        // Re-enable image smoothing for the rest of the render pipeline
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.restore();
    }

    // Animated weapon aura drawn in world-space around the player
    _drawWeaponAura(upgLevel, swayX, swayY) {
        const time = Date.now() / 1000;
        const px = this.playerX + swayX;
        const py = this.playerY + swayY;

        // Determine aura color tiers
        let auraColor1, auraColor2, auraColor3, glowIntensity, particleCount;
        if (upgLevel === 15) {
            // +15: ELECTRIC CYAN aura with crackling lightning sparkles
            auraColor1 = 'rgba(34, 211, 238, ALPHA)';
            auraColor2 = 'rgba(103, 232, 249, ALPHA)';
            auraColor3 = 'rgba(236, 254, 255, ALPHA)';
            glowIntensity = 22 + Math.sin(time * 5) * 8;
            particleCount = 10;
        } else if (upgLevel >= 13) {
            // +13-14: DIVINE GOLD aura with white-gold sparkles
            auraColor1 = 'rgba(251, 191, 36, ALPHA)';
            auraColor2 = 'rgba(254, 240, 138, ALPHA)';
            auraColor3 = 'rgba(255, 255, 255, ALPHA)';
            glowIntensity = 18 + Math.sin(time * 4) * 6;
            particleCount = 8;
        } else if (upgLevel >= 10) {
            // +10-12: RED/ORANGE fiery aura
            auraColor1 = 'rgba(239, 68, 68, ALPHA)';
            auraColor2 = 'rgba(249, 115, 22, ALPHA)';
            auraColor3 = 'rgba(254, 240, 138, ALPHA)';
            glowIntensity = 14 + Math.sin(time * 3.5) * 5;
            particleCount = 6;
        } else {
            // +7-9: PURPLE mystical aura
            auraColor1 = 'rgba(168, 85, 247, ALPHA)';
            auraColor2 = 'rgba(192, 132, 252, ALPHA)';
            auraColor3 = 'rgba(232, 210, 255, ALPHA)';
            glowIntensity = 10 + Math.sin(time * 3) * 4;
            particleCount = 4;
        }

        this.ctx.save();

        // 1. Outer pulsing glow ring around character
        const pulseRadius = 22 + Math.sin(time * 2.5) * 5;
        const alpha1 = 0.15 + Math.sin(time * 3) * 0.08;
        const gradient = this.ctx.createRadialGradient(px, py - 10, 3, px, py - 10, pulseRadius);
        gradient.addColorStop(0, auraColor1.replace('ALPHA', (alpha1 + 0.15).toFixed(2)));
        gradient.addColorStop(0.5, auraColor2.replace('ALPHA', alpha1.toFixed(2)));
        gradient.addColorStop(1, auraColor1.replace('ALPHA', '0'));
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(px, py - 10, pulseRadius, 0, Math.PI * 2);
        this.ctx.fill();

        // 2. Inner bright core glow (smaller, brighter)
        const coreRadius = 8 + Math.sin(time * 4) * 2;
        const coreAlpha = 0.2 + Math.sin(time * 5) * 0.1;
        const coreGrad = this.ctx.createRadialGradient(px, py - 12, 1, px, py - 12, coreRadius);
        coreGrad.addColorStop(0, auraColor3.replace('ALPHA', (coreAlpha + 0.15).toFixed(2)));
        coreGrad.addColorStop(1, auraColor2.replace('ALPHA', '0'));
        this.ctx.fillStyle = coreGrad;
        this.ctx.beginPath();
        this.ctx.arc(px, py - 12, coreRadius, 0, Math.PI * 2);
        this.ctx.fill();

        // 3. Floating sparkle particles orbiting the character
        for (let i = 0; i < particleCount; i++) {
            const angle = time * (1.2 + i * 0.3) + (i * Math.PI * 2 / particleCount);
            const orbitRadius = 16 + Math.sin(time * 2 + i) * 6;
            const sparkX = px + Math.cos(angle) * orbitRadius;
            const sparkY = py - 10 + Math.sin(angle) * (orbitRadius * 0.5) - Math.sin(time * 3 + i * 1.5) * 8;
            const sparkAlpha = 0.5 + Math.sin(time * 4 + i * 2) * 0.3;
            const sparkSize = 1.5 + Math.sin(time * 5 + i) * 0.8;

            this.ctx.fillStyle = auraColor3.replace('ALPHA', sparkAlpha.toFixed(2));
            this.ctx.shadowColor = auraColor2.replace('ALPHA', '0.8');
            this.ctx.shadowBlur = glowIntensity * 0.5;
            this.ctx.beginPath();
            this.ctx.arc(sparkX, sparkY, sparkSize, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // 4. Vertical rising energy wisps (for +10 and above)
        if (upgLevel >= 10) {
            for (let i = 0; i < 3; i++) {
                const wispPhase = (time * 1.5 + i * 2.1) % 3;
                const wispAlpha = Math.max(0, 1 - wispPhase / 3) * 0.4;
                const wispY = py - wispPhase * 18;
                const wispX = px + Math.sin(time * 2 + i * 3) * 8;
                const wispSize = (1.5 - wispPhase * 0.3);

                if (wispAlpha > 0.02) {
                    this.ctx.fillStyle = auraColor2.replace('ALPHA', wispAlpha.toFixed(2));
                    this.ctx.shadowBlur = 6;
                    this.ctx.beginPath();
                    this.ctx.arc(wispX, wispY, Math.max(0.5, wispSize), 0, Math.PI * 2);
                    this.ctx.fill();
                }
            }
        }

        // 5. Ground aura circle (for +13 and above — divine halo underfoot)
        if (upgLevel >= 13) {
            const haloAlpha = 0.12 + Math.sin(time * 2) * 0.06;
            const haloRadius = 18 + Math.sin(time * 1.5) * 3;
            this.ctx.strokeStyle = auraColor2.replace('ALPHA', haloAlpha.toFixed(2));
            this.ctx.lineWidth = 1.5;
            this.ctx.shadowColor = auraColor1.replace('ALPHA', '0.5');
            this.ctx.shadowBlur = 10;
            this.ctx.beginPath();
            this.ctx.ellipse(px, py + 14, haloRadius, haloRadius * 0.35, 0, 0, Math.PI * 2);
            this.ctx.stroke();

            // Rotating cross-star sparkle
            const starAngle = time * 1.5;
            const starLen = 6 + Math.sin(time * 4) * 2;
            this.ctx.strokeStyle = auraColor3.replace('ALPHA', '0.5');
            this.ctx.lineWidth = 1.2;
            this.ctx.shadowBlur = 8;
            this.ctx.beginPath();
            this.ctx.moveTo(px - Math.cos(starAngle) * starLen, py - 35 - Math.sin(starAngle) * starLen);
            this.ctx.lineTo(px + Math.cos(starAngle) * starLen, py - 35 + Math.sin(starAngle) * starLen);
            this.ctx.moveTo(px - Math.sin(starAngle) * starLen, py - 35 + Math.cos(starAngle) * starLen);
            this.ctx.lineTo(px + Math.sin(starAngle) * starLen, py - 35 - Math.cos(starAngle) * starLen);
            this.ctx.stroke();
        }

        this.ctx.restore();
    }

    triggerPowerUp() {
        this.addTextParticle(this.playerX, this.playerY - 35, 'POWER UP!', '#ef4444', 20, 60, true, true);
        if (!this.player.activeBuffs) {
            this.player.activeBuffs = { power_up: 0 };
        }
        this.player.activeBuffs.power_up = 10.0;
        this.player.calculateStats();
        if (this.onStatsChanged) this.onStatsChanged();

        for (let i = 0; i < 15; i++) {
            const pX = this.playerX + (Math.random() - 0.5) * 40;
            const pY = this.playerY + (Math.random() - 0.5) * 60;
            this.addTextParticle(pX, pY, '🔥', '#f97316', 14, 45);
        }
    }

    _drawPowerUpAura(swayX, swayY) {
        const time = Date.now() / 1000;
        const px = this.playerX + swayX;
        const py = this.playerY + swayY;

        this.ctx.save();
        this.ctx.globalCompositeOperation = 'screen';

        const flameCount = 4;
        for (let i = 0; i < flameCount; i++) {
            const phase = (time * 2.2 + i * (Math.PI * 2 / flameCount)) % (Math.PI * 2);
            const wispHeight = 40 + Math.sin(phase) * 15;
            const wispWidth = 20 + Math.cos(phase * 1.2) * 5;
            const offsetX = Math.sin(time * 4 + i * 1.8) * 8;
            
            this.ctx.beginPath();
            const wGrad = this.ctx.createLinearGradient(px + offsetX, py + 15, px + offsetX * 0.5, py - wispHeight);
            wGrad.addColorStop(0, 'rgba(239, 68, 68, 0.0)');
            wGrad.addColorStop(0.2, 'rgba(239, 68, 68, 0.5)');
            wGrad.addColorStop(0.6, 'rgba(249, 115, 22, 0.8)');
            wGrad.addColorStop(0.9, 'rgba(253, 224, 71, 0.8)');
            wGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
            
            this.ctx.fillStyle = wGrad;
            
            this.ctx.moveTo(px - wispWidth + offsetX, py + 12);
            this.ctx.quadraticCurveTo(px - wispWidth * 1.5 + offsetX, py - wispHeight * 0.4, px + offsetX * 0.5, py - wispHeight);
            this.ctx.quadraticCurveTo(px + wispWidth * 1.5 + offsetX, py - wispHeight * 0.4, px + wispWidth + offsetX, py + 12);
            this.ctx.closePath();
            this.ctx.fill();
        }

        const haloAlpha = 0.3 + Math.sin(time * 4) * 0.15;
        const haloRadius = 26 + Math.sin(time * 3) * 3;
        this.ctx.strokeStyle = 'rgba(239, 68, 68, ' + haloAlpha + ')';
        this.ctx.lineWidth = 3;
        this.ctx.shadowColor = '#ef4444';
        this.ctx.shadowBlur = 8;
        
        this.ctx.beginPath();
        this.ctx.ellipse(px, py + 10, haloRadius * 1.2, haloRadius * 0.4, 0, 0, Math.PI * 2);
        this.ctx.stroke();

        this.ctx.restore();
    }

    _drawSuperSaiyanAura(swayX, swayY) {
        const time = Date.now() / 1000;
        const px = this.playerX + swayX;
        const py = this.playerY + swayY;

        this.ctx.save();

        // 1. Intense rising golden flames
        const flameCount = 5;
        for (let i = 0; i < flameCount; i++) {
            const phase = (time * 1.8 + i * (Math.PI * 2 / flameCount)) % (Math.PI * 2);
            const wispHeight = 35 + Math.sin(phase) * 12;
            const wispWidth = 18 + Math.cos(phase * 1.5) * 6;
            const offsetX = Math.sin(time * 3 + i * 2.5) * 10;
            
            this.ctx.beginPath();
            const wGrad = this.ctx.createLinearGradient(px + offsetX, py + 15, px + offsetX * 0.5, py - wispHeight);
            wGrad.addColorStop(0, 'rgba(234, 179, 8, 0.0)');
            wGrad.addColorStop(0.3, 'rgba(234, 179, 8, 0.4)');
            wGrad.addColorStop(0.6, 'rgba(253, 224, 71, 0.7)');
            wGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
            
            this.ctx.fillStyle = wGrad;
            
            this.ctx.moveTo(px - wispWidth + offsetX, py + 12);
            this.ctx.quadraticCurveTo(px - wispWidth * 1.4 + offsetX, py - wispHeight * 0.4, px + offsetX * 0.5, py - wispHeight);
            this.ctx.quadraticCurveTo(px + wispWidth * 1.4 + offsetX, py - wispHeight * 0.4, px + wispWidth + offsetX, py + 12);
            this.ctx.closePath();
            this.ctx.fill();
        }

        // 2. Large pulsing ground halo under feet
        const haloAlpha = 0.25 + Math.sin(time * 3) * 0.1;
        const haloRadius = 24 + Math.sin(time * 2) * 4;
        this.ctx.strokeStyle = 'rgba(253, 224, 71, ' + haloAlpha + ')';
        this.ctx.lineWidth = 2.5;
        this.ctx.shadowColor = '#eab308';
        this.ctx.shadowBlur = 15;
        
        this.ctx.beginPath();
        this.ctx.ellipse(px, py + 14, haloRadius, haloRadius * 0.35, 0, 0, Math.PI * 2);
        this.ctx.stroke();

        // 3. Golden electrical crackle arcs (Super Saiyan 2 style)
        const numSSArcs = Math.floor(Math.random() * 3) + 2;
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1.5;
        this.ctx.shadowColor = '#eab308';
        this.ctx.shadowBlur = 10;
        
        for (let a = 0; a < numSSArcs; a++) {
            const startAng = Math.random() * Math.PI * 2;
            const startDist = Math.random() * 20;
            const sx = px + Math.cos(startAng) * startDist;
            const sy = py + 12 - Math.random() * 15;
            
            const ex = sx + (Math.random() - 0.5) * 30;
            const ey = sy - 25 - Math.random() * 25;
            
            this.ctx.beginPath();
            const segments = 3;
            this.ctx.moveTo(sx, sy);
            for (let s = 1; s <= segments; s++) {
                const ratio = s / segments;
                const tx = sx + (ex - sx) * ratio;
                const ty = sy + (ey - sy) * ratio;
                
                let offset = (Math.random() - 0.5) * 8;
                const segX = s === segments ? ex : tx + offset;
                const segY = s === segments ? ey : ty + (Math.random() - 0.5) * 5;
                
                this.ctx.lineTo(segX, segY);
            }
            this.ctx.stroke();
        }

        // 4. Rising golden spark particles
        const sparkCount = 8;
        for (let i = 0; i < sparkCount; i++) {
            const speed = 1.0 + i * 0.2;
            const phase = (time * speed + i * (Math.PI * 2 / sparkCount)) % 3;
            const sparkAlpha = Math.max(0, 1 - phase / 3) * 0.8;
            const sparkY = py + 10 - phase * 22;
            const sparkX = px + Math.sin(time * 3 + i * 2) * 16;
            const sparkSize = 2.0 * (1 - phase / 3);

            this.ctx.fillStyle = `rgba(255, 255, 255, ${sparkAlpha})`;
            this.ctx.shadowColor = '#facc15';
            this.ctx.shadowBlur = 8;
            this.ctx.beginPath();
            this.ctx.arc(sparkX, sparkY, sparkSize, 0, Math.PI * 2);
            this.ctx.fill();
        }

        this.ctx.restore();
    }

    _drawWeaponElectricEffects(upgLevel, swayX, swayY) {
        if (!this.player || !this.player.equipment || !this.player.equipment['weapon']) return;
        if (upgLevel < 15) return;

        const weapon = this.player.equipment['weapon'];
        const wName = weapon.name.toLowerCase();
        // Check if weapon is a sword
        const isSword = wName.includes('sword') || wName.includes('blade') || wName.includes('greatsword') || wName.includes('katana') || wName.includes('slayer') || wName.includes('saber') || wName.includes('rapier');
        
        // Compute hand position and weapon rotation
        const px = this.playerX + swayX;
        const py = this.playerY + swayY;
        
        // Match spritesheet rows (facing direction)
        const row = this.playerFacing === 'down' ? 0 :
                    this.playerFacing === 'left' ? 1 :
                    this.playerFacing === 'right' ? 2 : 3;

        // Match spritesheet columns (action frame)
        let col = 0;
        if (this.playerActionState === 'walk') {
            col = Math.floor(this.playerWalkFrame / 10) % 4;
        } else if (this.playerActionState === 'attack') {
            const cdMax = this.maxAttackCooldown > 0 ? this.maxAttackCooldown : 0.5;
            const cdVal = this.attackCooldown > 0 ? this.attackCooldown : 0;
            const progress = cdMax > 0 ? (1 - (cdVal / cdMax)) : 0.99;
            col = 4 + Math.floor(progress * 4);
            if (col > 7) col = 7;
        }

        // Bobbing Y offset
        let bobY = 0;
        if (col >= 1 && col <= 3) {
            if (col === 1 || col === 3) bobY = 2;
        } else if (col >= 4) {
            bobY = 1;
        }
        
        const bodyY = py - 48 + 36 + bobY;
        const cx = px - 32 + 32; // px

        let handX = cx + 8;
        let handY = bodyY + 2;

        if (row === 0) { // Down
            handX = cx + 8;
        } else if (row === 1) { // Left
            handX = cx - 4;
        } else if (row === 2) { // Right
            handX = cx + 4;
        } else { // Up
            handX = cx - 8;
        }

        // Slash offsets
        if (col === 4) {
            handY -= 7;
            handX += (row === 1 ? 3 : (row === 2 ? -3 : 0));
        } else if (col === 5) {
            handY += 1;
            handX += (row === 1 ? -4 : (row === 2 ? 4 : 0));
        } else if (col === 6) {
            handY += (row === 0 ? 6 : (row === 3 ? -6 : 0));
            handX += (row === 1 ? -9 : (row === 2 ? 9 : 0));
        } else if (col === 7) {
            handY += 3;
            handX += (row === 1 ? -2 : (row === 2 ? 2 : 0));
        }

        // Weapon rotation angle
        let wAngle = Math.PI / 4;
        if (row === 0) wAngle = Math.PI / 4;
        else if (row === 1) wAngle = -Math.PI / 4;
        else if (row === 2) wAngle = Math.PI / 4;
        else wAngle = -Math.PI * 0.75;

        if (col === 4) {
            wAngle = (row === 0 ? -Math.PI * 0.7 : (row === 1 ? Math.PI * 0.7 : (row === 2 ? -Math.PI * 0.7 : Math.PI * 0.3)));
        } else if (col === 5) {
            wAngle = (row === 0 ? 0 : (row === 1 ? Math.PI * 0.2 : (row === 2 ? -Math.PI * 0.2 : Math.PI)));
        } else if (col === 6) {
            wAngle = (row === 0 ? Math.PI * 0.55 : (row === 1 ? -Math.PI * 0.55 : (row === 2 ? Math.PI * 0.55 : -Math.PI * 0.4)));
        } else if (col === 7) {
            wAngle = (row === 0 ? Math.PI * 0.5 : (row === 1 ? -Math.PI * 0.5 : (row === 2 ? Math.PI * 0.5 : -Math.PI * 0.5)));
        }

        // Weapon length
        let weaponLen = 22;
        if (wName.includes('staff')) weaponLen = 28;
        else if (wName.includes('greatsword') || wName.includes('cleaver') || wName.includes('archblade') || wName.includes('two-handed') || wName.includes('slayer')) weaponLen = 33;
        else if (wName.includes('katana') || wName.includes('blade') || wName.includes('rapier') || wName.includes('saber') || wName.includes('gradius') || wName.includes('gauche')) weaponLen = 26;

        if (col >= 4) weaponLen *= 1.4;

        // Weapon tip coordinates (rotated negative Y axis)
        const tipX = handX + Math.cos(wAngle - Math.PI / 2) * weaponLen;
        const tipY = handY + Math.sin(wAngle - Math.PI / 2) * weaponLen;

        // Draw electrical crackle!
        this.ctx.save();
        this.ctx.strokeStyle = '#e0f7fa'; // Ice white/cyan core
        this.ctx.lineWidth = isSword ? 1.6 : 1.0;
        this.ctx.shadowColor = '#22d3ee'; // Bright cyan glow
        this.ctx.shadowBlur = isSword ? 15 : 8;
        
        // Generate electrical arc from hand to tip
        this.ctx.beginPath();
        const segments = 4;
        this.ctx.moveTo(handX, handY);
        for (let i = 1; i <= segments; i++) {
            const ratio = i / segments;
            const targetSegX = handX + (tipX - handX) * ratio;
            const targetSegY = handY + (tipY - handY) * ratio;
            
            // Random offset perpendicular to weapon line
            let offset = (Math.random() - 0.5) * (isSword ? 7 : 4);
            const perpX = -Math.sin(wAngle - Math.PI / 2) * offset;
            const perpY = Math.cos(wAngle - Math.PI / 2) * offset;
            
            const segX = i === segments ? tipX : targetSegX + perpX;
            const segY = i === segments ? tipY : targetSegY + perpY;
            
            this.ctx.lineTo(segX, segY);
        }
        this.ctx.stroke();

        // Extra branching electric arcs and sparks for swords
        if (isSword) {
            const numBranches = Math.floor(Math.random() * 2) + 1;
            for (let b = 0; b < numBranches; b++) {
                const brRatio = 0.3 + Math.random() * 0.5;
                const bx = handX + (tipX - handX) * brRatio;
                const by = handY + (tipY - handY) * brRatio;
                
                this.ctx.beginPath();
                this.ctx.moveTo(bx, by);
                
                let curX = bx;
                let curY = by;
                const brSegments = 3;
                for (let j = 1; j <= brSegments; j++) {
                    const angleOffset = (Math.random() - 0.5) * 1.5;
                    const len = (weaponLen * 0.25) / brSegments;
                    curX += Math.cos(wAngle - Math.PI / 2 + angleOffset) * len;
                    curY += Math.sin(wAngle - Math.PI / 2 + angleOffset) * len;
                    this.ctx.lineTo(curX, curY);
                }
                this.ctx.strokeStyle = '#cffafe';
                this.ctx.lineWidth = 0.8;
                this.ctx.shadowBlur = 6;
                this.ctx.stroke();
            }

            // Draw some tiny lightning spark dots around the tip
            const numSparks = Math.floor(Math.random() * 3) + 2;
            this.ctx.fillStyle = '#ffffff';
            this.ctx.shadowBlur = 8;
            for (let s = 0; s < numSparks; s++) {
                const spAngle = Math.random() * Math.PI * 2;
                const spDist = Math.random() * 12 + 2;
                const sx = tipX + Math.cos(spAngle) * spDist;
                const sy = tipY + Math.sin(spAngle) * spDist;
                
                this.ctx.beginPath();
                this.ctx.arc(sx, sy, Math.random() * 1.2 + 0.5, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
        this.ctx.restore();
    }

    generateKnightSpriteSheet() {
        const sheet = document.createElement('canvas');
        sheet.width = 512;
        sheet.height = 256;
        const sctx = sheet.getContext('2d');

        // Render each frame of animation on the sheet
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 8; col++) {
                this.drawKnightFrame(sctx, col * 64, row * 64, col, row);
            }
        }

        this.knightSprite = sheet;
    }

    drawKnightFrame(sctx, x, y, col, row) {
        const cx = x + 32;
        const fy = y + 48; // Feet baseline
        const job = this.player.job;
        const equippedWeapon = this.player.equipment['weapon'];
        const equippedHelm = this.player.equipment['helm'];
        const equippedArmor = this.player.equipment['armor'];

        // Sway/bobbing offset
        let bobY = 0;
        if (col >= 1 && col <= 3) {
            if (col === 1 || col === 3) bobY = 2; // Walk bob down
        } else if (col >= 4) {
            bobY = 1; // Attack crouch
        }
        const bodyY = y + 36 + bobY;
        const headY = y + 24 + bobY;

        // 1. Draw Shadow
        sctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        sctx.beginPath();
        sctx.ellipse(cx, fy, 13, 4, 0, 0, Math.PI * 2);
        sctx.fill();

        // 2. Cape (behind body) - for Knight and Lord Knight
        if (job === 'Knight' || job === 'Lord Knight') {
            sctx.fillStyle = job === 'Knight' ? '#dc2626' : '#f8fafc'; // Red cape for Knight, white for Lord Knight
            sctx.strokeStyle = '#1e293b';
            sctx.lineWidth = 1.5;
            sctx.beginPath();
            if (row === 0) { // Facing Down: cape peaks on sides
                sctx.moveTo(cx - 7, bodyY);
                sctx.lineTo(cx - 11, bodyY + 11);
                sctx.lineTo(cx + 11, bodyY + 11);
                sctx.lineTo(cx + 7, bodyY);
            } else if (row === 1) { // Facing Left: cape flows to the right (backwards)
                sctx.moveTo(cx + 2, bodyY - 3);
                sctx.quadraticCurveTo(cx + 12, bodyY - 1, cx + 14 + (col % 4) * 2, bodyY + 11);
                sctx.lineTo(cx + 6, bodyY + 13);
                sctx.lineTo(cx + 1, bodyY + 6);
            } else if (row === 2) { // Facing Right: cape flows to the left (backwards)
                sctx.moveTo(cx - 2, bodyY - 3);
                sctx.quadraticCurveTo(cx - 12, bodyY - 1, cx - 14 - (col % 4) * 2, bodyY + 11);
                sctx.lineTo(cx - 6, bodyY + 13);
                sctx.lineTo(cx - 1, bodyY + 6);
            } else if (row === 3) { // Facing Up: cape fully covers back
                sctx.moveTo(cx - 8, bodyY - 4);
                sctx.lineTo(cx - 9, bodyY + 12);
                sctx.lineTo(cx + 9, bodyY + 12);
                sctx.lineTo(cx + 8, bodyY - 4);
            }
            sctx.closePath();
            sctx.fill();
            sctx.stroke();
            
            // Gold trim for Lord Knight cape
            if (job === 'Lord Knight') {
                sctx.strokeStyle = '#eab308';
                sctx.lineWidth = 1.0;
                sctx.stroke();
            }
        }

        // 3. Legs and Boots
        let shoeColor = '#5c2d12'; // Brown for Novice/Swordsman
        if (job === 'Knight') shoeColor = '#475569'; // Silver steel
        if (job === 'Lord Knight') shoeColor = '#ca8a04'; // Gold steel
        
        sctx.fillStyle = shoeColor;
        sctx.strokeStyle = '#1e293b';
        sctx.lineWidth = 1.5;

        let lx = cx - 4;
        let rx = cx + 4;
        let ly = fy;
        let ry = fy;

        if (col === 1) { // walk step A
            lx -= 2; ly += 0;
            rx += 1; ry -= 2;
        } else if (col === 3) { // walk step B
            lx += 1; ly -= 2;
            rx += 2; ry += 0;
        } else if (col >= 4) { // attack stance (wider)
            lx -= 3;
            rx += 3;
        }

        // Draw left shoe
        sctx.beginPath();
        sctx.roundRect(lx - 2.5, ly - 3, 5, 3, 1);
        sctx.fill();
        sctx.stroke();

        // Draw right shoe
        sctx.beginPath();
        sctx.roundRect(rx - 2.5, ry - 3, 5, 3, 1);
        sctx.fill();
        sctx.stroke();

        // 4. Torso Body
        let bodyColor = '#7f1d1d'; // Dark red robe
        let armorColor = '#9a3412'; // Brownish leather armor
        if (job === 'Lord Knight') {
            armorColor = '#fbbf24'; // Ornate gold
        }

        sctx.fillStyle = bodyColor;
        sctx.strokeStyle = '#1e293b';
        sctx.lineWidth = 2;
        sctx.beginPath();
        sctx.roundRect(cx - 7, bodyY - 5, 14, 11, 3);
        sctx.fill();
        sctx.stroke();

        // Draw armor plates
        sctx.fillStyle = armorColor;
        sctx.beginPath();
        sctx.roundRect(cx - 5, bodyY - 4, 10, 8, 2);
        sctx.fill();

        // Draw armor chest emblem/lines
        sctx.strokeStyle = '#1e293b';
        sctx.lineWidth = 1;
        sctx.beginPath();
        if (row === 0) { // Down
            sctx.moveTo(cx, bodyY - 4);
            sctx.lineTo(cx, bodyY + 4);
            sctx.moveTo(cx - 3, bodyY - 1);
            sctx.lineTo(cx + 3, bodyY - 1);
        } else if (row === 1) { // Left
            sctx.moveTo(cx - 2, bodyY - 4);
            sctx.lineTo(cx - 2, bodyY + 4);
        } else if (row === 2) { // Right
            sctx.moveTo(cx + 2, bodyY - 4);
            sctx.lineTo(cx + 2, bodyY + 4);
        }
        sctx.stroke();

        // 5. Shield on off-hand (opposite side of weapon)
        let shieldX = cx - 8;
        let shieldY = bodyY;
        let drawShield = (job !== 'Novice'); // Swordsman, Knight, Lord Knight hold shield

        if (drawShield) {
            sctx.save();
            if (row === 0) { // Down
                shieldX = cx - 9;
            } else if (row === 1) { // Left
                shieldX = cx - 4; shieldY = bodyY + 1; // covers front torso
            } else if (row === 2) { // Right
                shieldX = cx + 4; shieldY = bodyY + 1;
            } else { // Up
                shieldX = cx + 9;
            }
            sctx.translate(shieldX, shieldY);
            
            // Draw a shield shape
            sctx.fillStyle = job === 'Lord Knight' ? '#fbbf24' : (job === 'Knight' ? '#dc2626' : '#2563eb');
            sctx.strokeStyle = '#1e293b';
            sctx.lineWidth = 1.5;
            sctx.beginPath();
            sctx.moveTo(-4, -5);
            sctx.lineTo(4, -5);
            sctx.lineTo(4, 1);
            sctx.lineTo(0, 6);
            sctx.lineTo(-4, 1);
            sctx.closePath();
            sctx.fill();
            sctx.stroke();
            
            // Inner cross ornament
            sctx.fillStyle = '#fef08a';
            sctx.fillRect(-1, -3, 2, 6);
            sctx.fillRect(-3, -1, 6, 2);
            sctx.restore();
        }

        // 6. Head and Face
        sctx.fillStyle = '#fed7aa'; // Peach skin
        sctx.strokeStyle = '#1e293b';
        sctx.lineWidth = 1.8;
        sctx.beginPath();
        sctx.arc(cx, headY, 7, 0, Math.PI * 2);
        sctx.fill();
        sctx.stroke();

        // Eyes
        sctx.fillStyle = '#1e293b';
        if (row === 0) { // Down
            sctx.fillRect(cx - 3, headY - 1, 1.5, 2.5);
            sctx.fillRect(cx + 1.5, headY - 1, 1.5, 2.5);
        } else if (row === 1) { // Left
            sctx.fillRect(cx - 5, headY - 1, 1.5, 2.5);
        } else if (row === 2) { // Right
            sctx.fillRect(cx + 3.5, headY - 1, 1.5, 2.5);
        }

        // Hair
        let hairColor = '#be123c'; // Rose red hair
        
        sctx.fillStyle = hairColor;
        sctx.strokeStyle = '#1e293b';
        sctx.lineWidth = 1.5;
        sctx.beginPath();
        if (row === 0) { // Down
            sctx.moveTo(cx - 8, headY - 2);
            sctx.lineTo(cx - 6, headY - 9);
            sctx.lineTo(cx - 3, headY - 6);
            sctx.lineTo(cx, headY - 10);
            sctx.lineTo(cx + 3, headY - 6);
            sctx.lineTo(cx + 6, headY - 9);
            sctx.lineTo(cx + 8, headY - 2);
            sctx.lineTo(cx + 6, headY + 1);
            sctx.lineTo(cx - 6, headY + 1);
        } else if (row === 1) { // Left
            sctx.moveTo(cx + 4, headY + 2);
            sctx.lineTo(cx + 8, headY - 4);
            sctx.lineTo(cx + 4, headY - 3);
            sctx.lineTo(cx + 6, headY - 8);
            sctx.lineTo(cx, headY - 6);
            sctx.lineTo(cx - 5, headY - 7);
            sctx.lineTo(cx - 7, headY - 2);
            sctx.lineTo(cx - 4, headY + 1);
        } else if (row === 2) { // Right
            sctx.moveTo(cx - 4, headY + 2);
            sctx.lineTo(cx - 8, headY - 4);
            sctx.lineTo(cx - 4, headY - 3);
            sctx.lineTo(cx - 6, headY - 8);
            sctx.lineTo(cx, headY - 6);
            sctx.lineTo(cx + 5, headY - 7);
            sctx.lineTo(cx + 7, headY - 2);
            sctx.lineTo(cx + 4, headY + 1);
        } else { // Up
            sctx.arc(cx, headY - 2, 7.5, Math.PI, 0);
            sctx.lineTo(cx + 7, headY + 3);
            sctx.lineTo(cx - 7, headY + 3);
        }
        sctx.closePath();
        sctx.fill();
        sctx.stroke();

        // 7. Helm visual overlay
        if (equippedHelm) {
            const hName = equippedHelm.name.toLowerCase();
            sctx.strokeStyle = '#1e293b';
            sctx.lineWidth = 1.8;
            
            if (hName.includes('hat') || hName.includes('cap') || hName.includes('novice hat')) {
                sctx.fillStyle = '#16a34a'; // Green cap
                sctx.beginPath();
                sctx.ellipse(cx, headY - 5, 8, 4, 0, 0, Math.PI * 2);
                sctx.fill();
                sctx.stroke();
                
                // Red feather
                sctx.fillStyle = '#ef4444';
                sctx.beginPath();
                sctx.moveTo(cx + 3, headY - 8);
                sctx.lineTo(cx + 7, headY - 13);
                sctx.lineTo(cx + 5, headY - 7);
                sctx.closePath();
                sctx.fill();
            } else if (hName.includes('circlet')) {
                sctx.fillStyle = '#fbbf24'; // Gold circlet band
                sctx.beginPath();
                sctx.rect(cx - 7, headY - 6, 14, 3);
                sctx.fill();
                sctx.stroke();
                
                sctx.fillStyle = '#3b82f6'; // Blue gem
                sctx.beginPath();
                sctx.arc(cx, headY - 4.5, 1.8, 0, Math.PI * 2);
                sctx.fill();
            } else if (hName.includes('goggles')) {
                sctx.fillStyle = '#334155'; // Dark goggles
                sctx.beginPath();
                sctx.roundRect(cx - 7, headY - 4, 14, 4, 1.5);
                sctx.fill();
                sctx.stroke();
                
                sctx.fillStyle = '#22d3ee'; // Glowing cyan lenses
                sctx.fillRect(cx - 5, headY - 3, 3, 2);
                sctx.fillRect(cx + 2, headY - 3, 3, 2);
            } else if (hName.includes('magician hat') || hName.includes('wizard')) {
                sctx.fillStyle = '#581c87'; // Magician Hat (purple)
                sctx.beginPath();
                sctx.moveTo(cx - 9, headY - 4);
                sctx.lineTo(cx + 9, headY - 4);
                sctx.lineTo(cx + 4, headY - 8);
                sctx.lineTo(cx + 1, headY - 17);
                sctx.lineTo(cx - 3, headY - 15);
                sctx.lineTo(cx - 4, headY - 8);
                sctx.closePath();
                sctx.fill();
                sctx.stroke();
                
                sctx.fillStyle = '#eab308'; // Gold band
                sctx.fillRect(cx - 4, headY - 7, 8, 2.5);
            } else if (hName.includes('corsair')) {
                sctx.fillStyle = '#0f172a'; // Black Pirate Corsair hat
                sctx.beginPath();
                sctx.moveTo(cx - 10, headY - 3);
                sctx.quadraticCurveTo(cx, headY - 12, cx + 10, headY - 3);
                sctx.quadraticCurveTo(cx, headY - 5, cx - 10, headY - 3);
                sctx.fill();
                sctx.stroke();
                
                sctx.fillStyle = '#ffffff'; // White skull symbol
                sctx.beginPath();
                sctx.arc(cx, headY - 6, 2, 0, Math.PI * 2);
                sctx.fill();
            } else if (hName.includes('majestic') || hName.includes('goat')) {
                sctx.fillStyle = '#cbd5e1'; // Heavy steel helm
                sctx.beginPath();
                sctx.arc(cx, headY - 3, 7.5, Math.PI, 0);
                sctx.lineTo(cx + 7, headY + 1);
                sctx.lineTo(cx - 7, headY + 1);
                sctx.closePath();
                sctx.fill();
                sctx.stroke();
                
                sctx.fillStyle = '#64748b'; // Large ram horns
                sctx.beginPath();
                // Left horn
                sctx.moveTo(cx - 6, headY - 5);
                sctx.bezierCurveTo(cx - 14, headY - 11, cx - 13, headY, cx - 8, headY + 2);
                sctx.lineTo(cx - 6, headY - 1);
                // Right horn
                sctx.moveTo(cx + 6, headY - 5);
                sctx.bezierCurveTo(cx + 14, headY - 11, cx + 13, headY, cx + 8, headY + 2);
                sctx.lineTo(cx + 6, headY - 1);
                sctx.fill();
                sctx.stroke();
            } else if (hName.includes('crown') || hName.includes('lord crown')) {
                sctx.fillStyle = '#eab308'; // Gold Crown
                sctx.beginPath();
                sctx.moveTo(cx - 8, headY - 3);
                sctx.lineTo(cx - 7, headY - 9);
                sctx.lineTo(cx - 3, headY - 6);
                sctx.lineTo(cx, headY - 11);
                sctx.lineTo(cx + 3, headY - 6);
                sctx.lineTo(cx + 7, headY - 9);
                sctx.lineTo(cx + 8, headY - 3);
                sctx.closePath();
                sctx.fill();
                sctx.stroke();
                
                sctx.fillStyle = '#ef4444'; // Red velvet inside
                sctx.fillRect(cx - 5, headY - 5, 10, 2);
                
                sctx.fillStyle = '#2563eb'; // Blue gem
                sctx.beginPath();
                sctx.arc(cx, headY - 8, 1.5, 0, Math.PI * 2);
                sctx.fill();
            } else {
                // Valkyrie Helm / General Steel Helmet
                sctx.fillStyle = '#e2e8f0';
                sctx.beginPath();
                sctx.arc(cx, headY - 3, 7.5, Math.PI, 0);
                sctx.lineTo(cx + 7, headY + 1);
                sctx.lineTo(cx - 7, headY + 1);
                sctx.closePath();
                sctx.fill();
                sctx.stroke();
                
                // Wing decals on side
                sctx.fillStyle = '#f8fafc';
                sctx.beginPath();
                sctx.moveTo(cx - 6, headY - 5);
                sctx.lineTo(cx - 12, headY - 11);
                sctx.lineTo(cx - 9, headY - 2);
                sctx.closePath();
                sctx.moveTo(cx + 6, headY - 5);
                sctx.lineTo(cx + 12, headY - 11);
                sctx.lineTo(cx + 9, headY - 2);
                sctx.closePath();
                sctx.fill();
                sctx.stroke();
            }
        }

        // 8. Hands & Weapon Rendering (sheathed or active swinging)
        let handX = cx + 8;
        let handY = bodyY + 2;
        
        if (row === 0) { // Down
            handX = cx + 8;
        } else if (row === 1) { // Left
            handX = cx - 4; // Held forward
        } else if (row === 2) { // Right
            handX = cx + 4;
        } else { // Up
            handX = cx - 8; // Held on right hand (reversed since seen from back)
        }

        // Modify hand positions during slash animations
        if (col === 4) { // Wind up
            handY -= 7;
            handX += (row === 1 ? 3 : (row === 2 ? -3 : 0));
        } else if (col === 5) { // Mid swing
            handY += 1;
            handX += (row === 1 ? -4 : (row === 2 ? 4 : 0));
        } else if (col === 6) { // Strike frame
            handY += (row === 0 ? 6 : (row === 3 ? -6 : 0));
            handX += (row === 1 ? -9 : (row === 2 ? 9 : 0));
        } else if (col === 7) { // Follow through
            handY += 3;
            handX += (row === 1 ? -2 : (row === 2 ? 2 : 0));
        }

        // Render hand circle
        sctx.fillStyle = '#fed7aa';
        sctx.strokeStyle = '#1e293b';
        sctx.lineWidth = 1.5;
        sctx.beginPath();
        sctx.arc(handX, handY, 2.5, 0, Math.PI * 2);
        sctx.fill();
        sctx.stroke();

        // Draw weapon if player has one or is attacking
        let drawSword = (equippedWeapon !== null) || (col >= 4);
        if (drawSword) {
            sctx.save();
            sctx.translate(handX, handY);

            // Compute rotation angle based on state and direction
            let wAngle = Math.PI / 4; // sheathed down
            if (row === 0) wAngle = Math.PI / 4;
            else if (row === 1) wAngle = -Math.PI / 4;
            else if (row === 2) wAngle = Math.PI / 4;
            else wAngle = -Math.PI * 0.75;

            if (col === 4) { // Wind up
                wAngle = (row === 0 ? -Math.PI * 0.7 : (row === 1 ? Math.PI * 0.7 : (row === 2 ? -Math.PI * 0.7 : Math.PI * 0.3)));
            } else if (col === 5) { // Mid swing
                wAngle = (row === 0 ? 0 : (row === 1 ? Math.PI * 0.2 : (row === 2 ? -Math.PI * 0.2 : Math.PI)));
            } else if (col === 6) { // Active strike
                wAngle = (row === 0 ? Math.PI * 0.55 : (row === 1 ? -Math.PI * 0.55 : (row === 2 ? Math.PI * 0.55 : -Math.PI * 0.4)));
            } else if (col === 7) { // Follow through
                wAngle = (row === 0 ? Math.PI * 0.5 : (row === 1 ? -Math.PI * 0.5 : (row === 2 ? Math.PI * 0.5 : -Math.PI * 0.5)));
            }

            sctx.rotate(wAngle);

            // Get weapon visual stats
            let bladeColor = '#cbd5e1'; // Default silver
            if (equippedWeapon) {
                bladeColor = equippedWeapon.getRarityColor();
            }

            let weaponLen = 22;
            let bladeWidth = 1.2;
            let isStaff = false;
            let isGiantSword = false;
            let isBladeType = false;
            
            let wName = equippedWeapon ? equippedWeapon.name.toLowerCase() : '';
            
            if (wName.includes('staff')) {
                isStaff = true;
                weaponLen = 28;
            } else if (wName.includes('greatsword') || wName.includes('cleaver') || wName.includes('archblade') || wName.includes('two-handed') || wName.includes('slayer')) {
                isGiantSword = true;
                weaponLen = 33;
                bladeWidth = 2.6;
            } else if (wName.includes('katana') || wName.includes('blade') || wName.includes('rapier') || wName.includes('saber') || wName.includes('gradius') || wName.includes('gauche') || wName.includes('cutter')) {
                isBladeType = true;
                weaponLen = 26;
                bladeWidth = 0.8;
            }

            if (col >= 4) weaponLen *= 1.4; // Scaled slightly during attack swing for impact

            // Customize designs for the 5 new legendary swords
            let customBladeFill = null;
            let customCenterLineColor = '#ffffff';
            let customGlow = null;

            if (wName.includes('stormbringer')) {
                customBladeFill = 'linear-gradient(to top, #7c3aed, #22d3ee)';
                bladeColor = '#7c3aed';
                customCenterLineColor = '#22d3ee'; // Lightning cyan
                customGlow = '#06b6d4';
            } else if (wName.includes('soul reaper')) {
                customBladeFill = 'linear-gradient(to top, #311042, #8b5cf6)';
                bladeColor = '#4c1d95';
                customCenterLineColor = '#c084fc'; // Glowing purple
                customGlow = '#a855f7';
            } else if (wName.includes('vulcan flame')) {
                customBladeFill = 'linear-gradient(to top, #7f1d1d, #ea580c)';
                bladeColor = '#ea580c';
                customCenterLineColor = '#fbbf24'; // Fire yellow
                customGlow = '#f97316';
            } else if (wName.includes('void star')) {
                customBladeFill = 'linear-gradient(to top, #0f172a, #3b82f6)';
                bladeColor = '#1d4ed8';
                customCenterLineColor = '#60a5fa'; // Blue star
                customGlow = '#3b82f6';
            } else if (wName.includes('astral heavens')) {
                customBladeFill = 'linear-gradient(to top, #b45309, #fef08a)';
                bladeColor = '#fbbf24';
                customCenterLineColor = '#ffffff'; // Astral white
                customGlow = '#fbbf24';
            }

            // Draw handle/hilt
            sctx.fillStyle = isGiantSword ? '#334155' : '#5c2d12'; // Iron/Wood hilt
            sctx.fillRect(-1.2, 0, 2.4, 5);

            // Guard crossbar
            sctx.fillStyle = isGiantSword ? '#94a3b8' : '#d97706'; // Iron/Gold guard
            const guardWidth = isGiantSword ? 8 : 5;
            sctx.fillRect(-guardWidth / 2, -1, guardWidth, 1.8);

            if (isStaff) {
                // Staff rod
                sctx.fillStyle = '#78350f';
                sctx.fillRect(-1, -weaponLen, 2, weaponLen);
                // Glowing ruby orb at top
                sctx.fillStyle = '#ef4444';
                sctx.strokeStyle = '#f87171';
                sctx.beginPath();
                sctx.arc(0, -weaponLen - 2, 4.5, 0, Math.PI * 2);
                sctx.fill();
                sctx.stroke();
            } else {
                // Determine weapon upgrade level for aura glow on blade
                const weapUpgLvl = equippedWeapon ? (equippedWeapon.upgradeLevel || 0) : 0;

                // Apply custom glowing shadow if legendary
                if (customGlow) {
                    sctx.shadowColor = customGlow;
                    sctx.shadowBlur = 8;
                }

                // +7 and above: Apply upgrade-tier blade glow shadow
                if (weapUpgLvl >= 7 && !customGlow) {
                    if (weapUpgLvl === 15) {
                        sctx.shadowColor = '#22d3ee';
                        sctx.shadowBlur = 18;
                    } else if (weapUpgLvl >= 13) {
                        sctx.shadowColor = '#fbbf24';
                        sctx.shadowBlur = 14;
                    } else if (weapUpgLvl >= 10) {
                        sctx.shadowColor = '#ef4444';
                        sctx.shadowBlur = 11;
                    } else {
                        sctx.shadowColor = '#a855f7';
                        sctx.shadowBlur = 9;
                    }
                }

                // Sword blade (drawing UP along negative Y-axis since rotated)
                if (customBladeFill) {
                    const grad = sctx.createLinearGradient(0, 0, 0, -weaponLen);
                    // Parse our color markers
                    if (wName.includes('stormbringer')) {
                        grad.addColorStop(0, '#7c3aed');
                        grad.addColorStop(1, '#22d3ee');
                    } else if (wName.includes('soul reaper')) {
                        grad.addColorStop(0, '#311042');
                        grad.addColorStop(1, '#8b5cf6');
                    } else if (wName.includes('vulcan flame')) {
                        grad.addColorStop(0, '#7f1d1d');
                        grad.addColorStop(1, '#ea580c');
                    } else if (wName.includes('void star')) {
                        grad.addColorStop(0, '#0f172a');
                        grad.addColorStop(1, '#3b82f6');
                    } else if (wName.includes('astral heavens')) {
                        grad.addColorStop(0, '#b45309');
                        grad.addColorStop(1, '#fef08a');
                    }
                    sctx.fillStyle = grad;
                } else if (weapUpgLvl >= 7) {
                    // Override blade color with upgrade-tier gradient for non-legendary weapons
                    const upgradeGrad = sctx.createLinearGradient(0, 0, 0, -weaponLen);
                    if (weapUpgLvl === 15) {
                        upgradeGrad.addColorStop(0, '#0891b2');
                        upgradeGrad.addColorStop(0.5, '#22d3ee');
                        upgradeGrad.addColorStop(1, '#ecfeff');
                    } else if (weapUpgLvl >= 13) {
                        upgradeGrad.addColorStop(0, '#d97706');
                        upgradeGrad.addColorStop(0.5, '#fbbf24');
                        upgradeGrad.addColorStop(1, '#fef08a');
                    } else if (weapUpgLvl >= 10) {
                        upgradeGrad.addColorStop(0, '#991b1b');
                        upgradeGrad.addColorStop(0.5, '#ef4444');
                        upgradeGrad.addColorStop(1, '#fca5a5');
                    } else {
                        upgradeGrad.addColorStop(0, '#4c1d95');
                        upgradeGrad.addColorStop(0.5, '#a855f7');
                        upgradeGrad.addColorStop(1, '#e9d5ff');
                    }
                    sctx.fillStyle = upgradeGrad;
                } else {
                    sctx.fillStyle = bladeColor;
                }

                sctx.strokeStyle = '#1e293b';
                sctx.lineWidth = isGiantSword ? 1.6 : 1.1;
                sctx.beginPath();
                
                // Draw blade shape
                if (isGiantSword) {
                    // Massive blocky broadsword design!
                    sctx.moveTo(-bladeWidth, 0);
                    sctx.lineTo(-bladeWidth, -weaponLen + 5);
                    sctx.lineTo(0, -weaponLen); // Sharp pointed tip
                    sctx.lineTo(bladeWidth, -weaponLen + 5);
                    sctx.lineTo(bladeWidth, 0);
                } else if (isBladeType && wName.includes('katana')) {
                    // Curved sleek Katana blade!
                    sctx.moveTo(-bladeWidth, 0);
                    sctx.quadraticCurveTo(-bladeWidth - 1.5, -weaponLen / 2, -1, -weaponLen + 2);
                    sctx.lineTo(0, -weaponLen); // Off-center sharp point
                    sctx.quadraticCurveTo(bladeWidth - 0.5, -weaponLen / 2, bladeWidth, 0);
                } else {
                    // Standard blade shape
                    sctx.moveTo(-bladeWidth, 0);
                    sctx.lineTo(-bladeWidth * 0.7, -weaponLen + 3);
                    sctx.lineTo(0, -weaponLen);
                    sctx.lineTo(bladeWidth * 0.7, -weaponLen + 3);
                    sctx.lineTo(bladeWidth, 0);
                }
                sctx.closePath();
                sctx.fill();
                sctx.stroke();
                
                // Add a shining center line on blade
                if (weapUpgLvl >= 7) {
                    // Upgraded weapon: bright white/gold center line
                    if (weapUpgLvl === 15) {
                        sctx.strokeStyle = '#ecfeff'; // Electric white-cyan
                        sctx.lineWidth = isGiantSword ? 1.6 : 1.1;
                    } else if (weapUpgLvl >= 13) {
                        sctx.strokeStyle = '#ffffff';
                        sctx.lineWidth = isGiantSword ? 1.4 : 1.0;
                    } else if (weapUpgLvl >= 10) {
                        sctx.strokeStyle = '#fef08a';
                        sctx.lineWidth = isGiantSword ? 1.2 : 0.9;
                    } else {
                        sctx.strokeStyle = '#e9d5ff';
                        sctx.lineWidth = isGiantSword ? 1.1 : 0.8;
                    }
                } else {
                    sctx.strokeStyle = customCenterLineColor;
                    sctx.lineWidth = isGiantSword ? 1.0 : 0.7;
                }
                sctx.beginPath();
                sctx.moveTo(0, -1);
                sctx.lineTo(0, -weaponLen + 2.5);
                sctx.stroke();
            }

            sctx.restore();

            // 9. Slash effect overlays (drawn in frame columns 5 and 6)
            if (col === 5 || col === 6) {
                sctx.save();
                
                // KITANG KITA slash trail arc
                sctx.strokeStyle = col === 5 ? 'rgba(255, 255, 255, 0.6)' : 'rgba(255, 255, 255, 0.95)';
                sctx.lineWidth = col === 5 ? 6 : 10;
                sctx.lineCap = 'round';
                sctx.shadowColor = bladeColor;
                sctx.shadowBlur = col === 6 ? 15 : 8;
                
                sctx.beginPath();
                let arcRadius = col === 5 ? 24 : 34; // Much wider arc
                let startAng = 0;
                let endAng = Math.PI;
                
                if (row === 0) { // Down swing: sweeping downward arc
                    startAng = -Math.PI * 0.1;
                    endAng = Math.PI * 1.1;
                    sctx.arc(cx - 2, bodyY + 3, arcRadius, startAng, endAng, false);
                } else if (row === 1) { // Left swing: sweeping leftward arc
                    startAng = Math.PI * 0.4;
                    endAng = Math.PI * 1.6;
                    sctx.arc(cx - 6, bodyY, arcRadius, startAng, endAng, false);
                } else if (row === 2) { // Right swing: sweeping rightward arc
                    startAng = -Math.PI * 0.6;
                    endAng = Math.PI * 0.6;
                    sctx.arc(cx + 6, bodyY, arcRadius, startAng, endAng, false);
                } else { // Up swing: sweeping upward arc
                    startAng = Math.PI * 0.9;
                    endAng = -Math.PI * 0.1;
                    sctx.arc(cx + 2, bodyY - 5, arcRadius, startAng, endAng, false);
                }
                sctx.stroke();
                sctx.restore();
            }
        }
    }

    startCrystalDefense() {
        this.gameMode = 'crystal_defense';
        this.crystalStage = 1;
        this.crystalMaxHp = 10000;
        this.crystalHp = 10000;
        this.crystalDef = 10;
        this.crystalFailed = false;
        
        // Hide the failed overlay if it was open
        const failedOverlay = document.getElementById('crystal-failed-overlay');
        if (failedOverlay) failedOverlay.style.display = 'none';

        // Warp player to Crystal Defense map
        this.changeMap(MAP_TYPES.CRYSTAL_DEFENSE, false);
        
        // Center player slightly below crystal
        this.playerX = 1200;
        this.playerY = 820;
        this.playerTargetX = 1200;
        this.playerTargetY = 820;
        
        // Spawn the first wave
        this.spawnCrystalDefenseWave();
        
        this.addTextParticle(this.crystalX, this.crystalY - 80, "STAGE 1", '#a78bfa', 32, 120, true, true);
    }

    goHome() {
        this.gameMode = 'normal';
        this.crystalFailed = false;
        
        // Hide failed overlay
        const failedOverlay = document.getElementById('crystal-failed-overlay');
        if (failedOverlay) failedOverlay.style.display = 'none';
        
        this.changeMap(MAP_TYPES.FOREST, false);
    }

    startNextCrystalStage() {
        this.crystalStage++;
        this.addTextParticle(this.crystalX, this.crystalY - 80, `STAGE ${this.crystalStage}`, '#a78bfa', 32, 120, true, true);
        
        // Upgrade crystal stats based on stage level to match scaling mob damage
        this.crystalMaxHp = Math.round(10000 * Math.pow(1.3, this.crystalStage - 1));
        this.crystalDef = Math.round(10 * Math.pow(1.25, this.crystalStage - 1) + (this.crystalStage - 1) * 20);
        
        // Heal the crystal slightly (e.g., 50% of the new max HP)
        this.crystalHp = Math.min(this.crystalMaxHp, this.crystalHp + Math.round(this.crystalMaxHp * 0.5));
        
        // Heal player slightly to reward stage progression
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.5));
        this.player.sp = Math.min(this.player.maxSp, this.player.sp + Math.round(this.player.maxSp * 0.5));
        if (this.onStatsChanged) this.onStatsChanged();

        // Spawn the next wave
        this.spawnCrystalDefenseWave();
    }

    spawnCrystalDefenseWave() {
        const waveCount = 10 + this.crystalStage * 5; // e.g. 15, 20, 25...
        this.crystalMobsRemaining = waveCount;
        this.mobs = []; // Clear remaining
        
        for (let i = 0; i < waveCount; i++) {
            this.spawnCrystalDefenseMob();
        }
    }

    spawnCrystalDefenseMob() {
        // Select a random template from existing maps
        const mapKeys = [MAP_TYPES.FOREST, MAP_TYPES.SEA, MAP_TYPES.VULCAN, MAP_TYPES.SKY];
        const randomMap = mapKeys[Math.floor(Math.random() * mapKeys.length)];
        const templates = MOB_TEMPLATES[randomMap];
        const template = templates[Math.floor(Math.random() * templates.length)];
        
        // Spawn at map borders
        let x, y;
        const border = Math.floor(Math.random() * 4);
        if (border === 0) { // Top
            x = Math.random() * this.worldWidth;
            y = 50;
        } else if (border === 1) { // Bottom
            x = Math.random() * this.worldWidth;
            y = this.worldHeight - 50;
        } else if (border === 2) { // Left
            x = 50;
            y = Math.random() * this.worldHeight;
        } else { // Right
            x = this.worldWidth - 50;
            y = Math.random() * this.worldHeight;
        }
        
        const id = 'crystal_mob_' + Math.random().toString(36).substr(2, 9);
        const mob = new Mob(template, id, x, y);
        
        // Scale stats based on crystalStage
        const mult = this.crystalStage;
        const hpMult = Math.pow(1.35, mult - 1);
        const atkMult = Math.pow(1.22, mult - 1);
        const defMult = Math.pow(1.15, mult - 1);
        const expMult = Math.pow(1.25, mult - 1);
        const zenMult = Math.pow(1.22, mult - 1);
        
        mob.maxHp = Math.round(mob.maxHp * hpMult);
        mob.hp = mob.maxHp;
        mob.atk = Math.round(mob.atk * atkMult);
        mob.def = Math.round(mob.def * defMult);
        mob.exp = Math.round(mob.exp * expMult);
        mob.zen = Math.round(mob.zen * zenMult);
        mob.level = mob.level + (mult - 1) * 3;
        mob.name = `${mob.name} [Stg ${mult}]`;
        
        // Set speed slightly faster so they rush to crystal
        mob.speed = 1.2 + Math.random() * 1.0;
        
        this.mobs.push(mob);
    }

    performMobAttackOnCrystal(mob) {
        // Trigger lunge/bite animation on the attacking mob
        mob.attackAnimTimer = 15;

        const defense = this.crystalDef || 0;
        let dmg = mob.atk - defense;
        const minDamage = Math.max(1, Math.round(mob.atk * 0.1));
        dmg += Math.round((Math.random() - 0.5) * (mob.atk * 0.15));
        dmg = Math.max(minDamage, Math.round(dmg));

        this.crystalHp = Math.max(0, this.crystalHp - dmg);
        this.addTextParticle(this.crystalX, this.crystalY - 30, dmg.toString(), '#f43f5e', 22, 40); // Cyan/red for hit on crystal
        this.screenShake = 3;
    }

    drawCrystal() {
        const ctx = this.ctx;
        ctx.save();
        
        // Draw pulsating aura
        const pulse = 1 + Math.sin(Date.now() / 200) * 0.1;
        const radius = 35 * pulse;
        
        const grad = ctx.createRadialGradient(this.crystalX, this.crystalY, 5, this.crystalX, this.crystalY, radius * 1.5);
        grad.addColorStop(0, 'rgba(6, 182, 212, 0.4)');
        grad.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(this.crystalX, this.crystalY, radius * 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw crystal diamond
        ctx.fillStyle = '#22d3ee';
        ctx.strokeStyle = '#0891b2';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(this.crystalX, this.crystalY - 40 * pulse); // top
        ctx.lineTo(this.crystalX + 25 * pulse, this.crystalY); // right
        ctx.lineTo(this.crystalX, this.crystalY + 40 * pulse); // bottom
        ctx.lineTo(this.crystalX - 25 * pulse, this.crystalY); // left
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Inner highlights
        ctx.fillStyle = '#e0f7fa';
        ctx.beginPath();
        ctx.moveTo(this.crystalX, this.crystalY - 35 * pulse);
        ctx.lineTo(this.crystalX + 18 * pulse, this.crystalY);
        ctx.lineTo(this.crystalX, this.crystalY);
        ctx.closePath();
        ctx.fill();

        // Crystal HP bar above it
        const hpBarW = 80;
        const hpBarH = 6;
        const hpBarX = this.crystalX - hpBarW / 2;
        const hpBarY = this.crystalY - 55 * pulse;
        
        ctx.fillStyle = '#374151';
        ctx.fillRect(hpBarX, hpBarY, hpBarW, hpBarH);
        
        const hpRatio = Math.max(0, this.crystalHp / this.crystalMaxHp);
        ctx.fillStyle = '#06b6d4'; // Cyan
        ctx.fillRect(hpBarX, hpBarY, hpBarW * hpRatio, hpBarH);
        
        ctx.strokeStyle = '#e0f7fa';
        ctx.lineWidth = 1;
        ctx.strokeRect(hpBarX, hpBarY, hpBarW, hpBarH);
        
        // Label
        ctx.fillStyle = '#e0f7fa';
        ctx.font = 'bold 10px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Crystal (${Math.round(hpRatio * 100)}%)`, this.crystalX, hpBarY - 5);
        
        ctx.restore();
    }

    // Note: drawParticle(p) is deprecated; GameParticle objects draw themselves.
}

// ==================== PVP BOT CLASS ====================
class PvpBot {
    constructor(stage, playerLvl) {
        this.id = 'pvp_bot';
        this.stage = stage;
        this.level = Math.max(playerLvl, stage * 5);
        const names = ["Novice Bot","Squire Bot","Acolyte Bot","Mercenary Bot","Knight Bot","Gladiator Bot","Vanguard Bot","Paladin Bot","Templar Bot","Champion Bot","Warlord Bot","Conqueror Bot","Overlord Bot","Immortal Bot","Grandmaster Bot"];
        const idx = Math.min(names.length - 1, Math.floor((stage - 1) / 2));
        this.name = `${names[idx]} (Stage ${stage})`;
        this.job = stage < 3 ? 'Novice' : stage < 8 ? 'Swordsman' : stage < 15 ? 'Knight' : 'Lord Knight';
        this.str = 10 + stage * 6; this.agi = 10 + stage * 5; this.vit = 10 + stage * 7;
        this.dex = 10 + stage * 5; this.luk = 10 + stage * 4; this.int = 10 + stage * 6;
        this.maxHp = 200 + this.vit * 12 + this.level * 18;
        this.maxSp = 50 + this.int * 3.5 + this.level * 4;
        this.hp = this.maxHp; this.sp = this.maxSp;
        this.atk = 20 + this.str * 2.5 + Math.floor(this.stage * 10);
        this.def = 5 + this.vit * 0.8 + Math.floor(this.stage * 3);
        this.magicDamage = 20 + this.int * 3.5 + this.level * 1.5;
        this.critRate = Math.min(60, 5 + this.luk * 0.15);
        this.evadeRate = Math.min(50, 5 + this.agi * 0.12);
        this.x = 1200; this.y = 500; this.targetX = 1200; this.targetY = 500;
        this.size = 36; this.facing = 'down'; this.actionState = 'idle'; this.walkFrame = 0;
        this.attackCooldown = 0; this.castTimer = 0; this.flashRedTimer = 0;
        this.activeBuffs = { power_up: 0 };
        this.skillCooldowns = { thunder: 3, sword_shield: 5, evil_spirit: 4, meteors: 6, duplicate: 7, power_up: 8 };
        this.activeSwordShield = null; this.clones = [];
    }
    regenerate(dt) {
        this.hp = Math.min(this.maxHp, this.hp + (5 + this.vit * 0.15) * dt);
        this.sp = Math.min(this.maxSp, this.sp + (2 + this.int * 0.08) * dt);
    }
}

// ==================== PVP ARENA METHODS ====================
Game.prototype.startPvpArena = function() {
    this.gameMode = 'pvp_arena';
    this.pvpBot = new PvpBot(this.player.pvpStage || 1, this.player.level);
    const failedOverlay = document.getElementById('crystal-failed-overlay');
    if (failedOverlay) failedOverlay.style.display = 'none';
    this.changeMap(MAP_TYPES.PVP_ARENA, false);
    this.playerX = 1200; this.playerY = 800;
    this.playerTargetX = 1200; this.playerTargetY = 800;
    this.pvpBot.x = 1200; this.pvpBot.y = 400;
    this.addTextParticle(1200, 650, `DUEL START: vs ${this.pvpBot.name}`, '#f43f5e', 24, 120, true, true);
};

Game.prototype.updatePvpBot = function(dt) {
    if (!this.pvpBot || this.pvpBot.hp <= 0) return;
    const bot = this.pvpBot;
    bot.regenerate(dt);
    // Tick buff
    if (bot.activeBuffs.power_up > 0) {
        bot.activeBuffs.power_up -= dt;
        if (bot.activeBuffs.power_up <= 0) {
            bot.activeBuffs.power_up = 0;
            bot.atk = 20 + bot.str * 2.5 + Math.floor(bot.stage * 10);
        }
    }
    // Tick cooldowns
    for (const skill in bot.skillCooldowns) { if (bot.skillCooldowns[skill] > 0) bot.skillCooldowns[skill] -= dt; }
    if (bot.attackCooldown > 0) bot.attackCooldown -= dt;
    if (bot.flashRedTimer > 0) bot.flashRedTimer--;
    if (bot.actionState === 'cast') { bot.castTimer -= dt; if (bot.castTimer <= 0) bot.actionState = 'idle'; }

    // Bot Sword Shield hits player
    if (bot.activeSwordShield) {
        bot.activeSwordShield.timer -= dt;
        bot.activeSwordShield.angle += dt * 4.0;
        if (!bot.activeSwordShield.hitRegistry) bot.activeSwordShield.hitRegistry = {};
        for (const key in bot.activeSwordShield.hitRegistry) { if (bot.activeSwordShield.hitRegistry[key] > 0) bot.activeSwordShield.hitRegistry[key] -= dt; }
        const ns = bot.activeSwordShield.numSwords, rad = bot.activeSwordShield.radius, ang = bot.activeSwordShield.angle;
        for (let i = 0; i < ns; i++) {
            const sx = bot.x + Math.cos(ang + (i * Math.PI * 2 / ns)) * rad;
            const sy = bot.y + Math.sin(ang + (i * Math.PI * 2 / ns)) * rad;
            if (!(bot.activeSwordShield.hitRegistry['player'] > 0)) {
                const dx = sx - this.playerX, dy = sy - this.playerY;
                if (Math.sqrt(dx*dx+dy*dy) < this.playerRadius + 10) {
                    let dmg = Math.max(1, Math.round((bot.atk * 1.0 + bot.magicDamage * 0.8) - this.player.defense));
                    this.player.hp = Math.max(0, this.player.hp - dmg);
                    bot.activeSwordShield.hitRegistry['player'] = 0.4;
                    this.addTextParticle(this.playerX, this.playerY - 20, dmg.toString(), '#ef4444', 20, 40);
                }
            }
        }
        if (bot.activeSwordShield.timer <= 0) bot.activeSwordShield = null;
    }

    // Bot Clones attack player
    if (bot.clones && bot.clones.length > 0) {
        bot.clones.forEach(c => {
            c.life -= dt; c.attackCooldown -= dt;
            const dx = this.playerX - c.x, dy = this.playerY - c.y, dist = Math.sqrt(dx*dx+dy*dy);
            if (dist > 35) {
                c.actionState = 'walk'; c.walkFrame = (c.walkFrame + 1) % 40;
                c.x += (dx/dist) * Math.min(dist, this.playerSpeed * dt * 60);
                c.y += (dy/dist) * Math.min(dist, this.playerSpeed * dt * 60);
                c.x = Math.max(30, Math.min(this.worldWidth - 30, c.x));
                c.y = Math.max(220, Math.min(this.worldHeight - 30, c.y));
                c.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            } else {
                c.actionState = 'attack';
                c.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
                if (c.attackCooldown <= 0) {
                    let dmg = Math.max(1, Math.round(bot.atk * 0.7 - this.player.defense));
                    this.player.hp = Math.max(0, this.player.hp - dmg);
                    c.attackCooldown = 0.5;
                    this.addTextParticle(this.playerX, this.playerY - 20, dmg.toString(), '#ef4444', 18, 35);
                }
            }
        });
        bot.clones = bot.clones.filter(c => c.life > 0);
    }

    // AI: Move & Attack
    if (bot.actionState === 'cast') return;
    const bdx = this.playerX - bot.x, bdy = this.playerY - bot.y, bdist = Math.sqrt(bdx*bdx+bdy*bdy);
    if (bdist > 45) {
        bot.actionState = 'walk'; bot.walkFrame = (bot.walkFrame + 1) % 40;
        const step = this.playerSpeed * 0.85 * dt * 60;
        bot.x += (bdx/bdist) * Math.min(bdist, step);
        bot.y += (bdy/bdist) * Math.min(bdist, step);
        bot.x = Math.max(30, Math.min(this.worldWidth - 30, bot.x));
        bot.y = Math.max(220, Math.min(this.worldHeight - 30, bot.y));
        bot.facing = Math.abs(bdx) > Math.abs(bdy) ? (bdx > 0 ? 'right' : 'left') : (bdy > 0 ? 'down' : 'up');
    } else {
        bot.actionState = 'attack';
        bot.facing = Math.abs(bdx) > Math.abs(bdy) ? (bdx > 0 ? 'right' : 'left') : (bdy > 0 ? 'down' : 'up');
        if (bot.attackCooldown <= 0) {
            if (Math.random() * 100 < this.player.evadeRate) {
                this.addTextParticle(bot.x, bot.y - bot.size - 15, 'MISS', '#cbd5e1', 18, 35);
                this.addTextParticle(this.playerX, this.playerY - 30, 'FLEE', '#94a3b8', 18, 35);
            } else {
                let dmg = Math.max(1, Math.round(bot.atk - this.player.defense + (Math.random()-0.5) * bot.atk * 0.15));
                this.player.hp = Math.max(0, this.player.hp - dmg);
                this.addTextParticle(this.playerX, this.playerY - 20, dmg.toString(), '#ef4444', 20, 40);
            }
            bot.attackCooldown = 0.6;
        }
    }

    // Cast random skill
    if (Math.random() < 0.012) {
        const avail = [];
        for (const sk in bot.skillCooldowns) { if (bot.skillCooldowns[sk] <= 0) avail.push(sk); }
        if (avail.length > 0) {
            const chosen = avail[Math.floor(Math.random() * avail.length)];
            bot.actionState = 'cast'; bot.castTimer = 0.4;
            if (chosen === 'power_up') {
                bot.activeBuffs.power_up = 10; bot.atk *= 2; bot.skillCooldowns.power_up = 15;
                this.addTextParticle(bot.x, bot.y - 35, 'POWER UP!', '#f97316', 18, 60, true);
            } else if (chosen === 'sword_shield') {
                bot.activeSwordShield = { timer: 8, angle: 0, numSwords: 6, radius: 48, hitRegistry: {} };
                bot.skillCooldowns.sword_shield = 12;
                this.addTextParticle(bot.x, bot.y - 35, 'Sword Shield!', '#10b981', 18, 60, true);
            } else if (chosen === 'duplicate') {
                bot.clones = [];
                for (let i = 0; i < 5; i++) {
                    const a = (i * Math.PI * 2) / 5, rx = Math.cos(a)*35, ry = Math.sin(a)*35;
                    bot.clones.push({ x: bot.x+rx, y: bot.y+ry, offsetX: rx, offsetY: ry, life: 10, attackCooldown: 0, walkFrame: 0, actionState: 'idle', facing: 'down' });
                }
                bot.skillCooldowns.duplicate = 15;
                this.addTextParticle(bot.x, bot.y - 35, 'Shadow Clones!', '#f59e0b', 18, 60, true);
            } else if (chosen === 'thunder') {
                let dmg = Math.max(1, Math.round((bot.atk * 0.5 + bot.magicDamage * 3.0) * 1.5 - this.player.defense));
                this.player.hp = Math.max(0, this.player.hp - dmg);
                bot.skillCooldowns.thunder = 8;
                this.addTextParticle(this.playerX, this.playerY - 25, `Thunder: ${dmg}`, '#38bdf8', 22, 50, true);
                this.activeThunderStrikes = [{ x: this.playerX, y: this.playerY, life: 0.35, maxLife: 0.35 }];
            } else if (chosen === 'meteors') {
                bot.skillCooldowns.meteors = 10;
                this.addTextParticle(bot.x, bot.y - 35, 'Meteor Storm!', '#ef4444', 18, 60, true);
                for (let i = 0; i < 8; i++) {
                    const tx = this.playerX + (Math.random()-0.5)*200, ty = this.playerY + (Math.random()-0.5)*150;
                    this.activeMeteors.push({ x: tx-100, y: ty-450-(Math.random()*240), startY: ty-450, targetX: tx, targetY: ty, speed: 450+Math.random()*200, life: 1.0, exploded: false, isBotMeteor: true });
                }
            } else if (chosen === 'evil_spirit') {
                bot.skillCooldowns.evil_spirit = 9;
                this.addTextParticle(bot.x, bot.y - 35, 'Evil Spirits!', '#a855f7', 18, 60, true);
                for (let i = 0; i < 6; i++) {
                    const a = Math.random()*Math.PI*2, sp = 3.5+Math.random()*2;
                    this.activeSpirits.push({ x: bot.x, y: bot.y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 7, size: 10, isBotSpirit: true });
                }
            }
        }
    }
};

Game.prototype.drawPvpBot = function() {
    if (!this.pvpBot || this.pvpBot.hp <= 0) return;
    const bot = this.pvpBot, frameSize = 64, drawSize = bot.size * 2.2;
    let swayX = 0, swayY = 0, breathY = 0;
    if (bot.actionState === 'walk') { swayX = Math.sin(bot.walkFrame*0.25)*1.5; swayY = Math.abs(Math.cos(bot.walkFrame*0.25))*-2; }
    else { breathY = Math.sin(Date.now()/320)*0.6; }
    let dirRow = bot.facing === 'left' ? 1 : bot.facing === 'right' ? 2 : bot.facing === 'up' ? 3 : 0;
    let colCol = bot.actionState === 'walk' ? Math.floor(bot.walkFrame/10)%4 : bot.actionState === 'attack' ? 4+Math.floor(Date.now()/150)%4 : 0;
    const fX = colCol*frameSize, fY = dirRow*frameSize;
    const tX = swayX, tY = swayY + breathY;
    const dX = bot.x - drawSize/2 + tX, dY = bot.y - drawSize*0.75 + tY;
    // Shadow
    this.ctx.save(); this.ctx.fillStyle = 'rgba(0,0,0,0.25)'; this.ctx.beginPath();
    this.ctx.ellipse(bot.x+tX, bot.y+10, 18, 6, 0, 0, Math.PI*2); this.ctx.fill(); this.ctx.restore();
    // Power up aura
    if (bot.activeBuffs.power_up > 0) {
        this.ctx.save();
        const g = this.ctx.createRadialGradient(bot.x+tX, bot.y+tY-15, 10, bot.x+tX, bot.y+tY-15, 45);
        g.addColorStop(0, 'rgba(239,68,68,0.6)'); g.addColorStop(0.5, 'rgba(249,115,22,0.3)'); g.addColorStop(1, 'rgba(239,68,68,0)');
        this.ctx.fillStyle = g; this.ctx.beginPath(); this.ctx.arc(bot.x+tX, bot.y+tY-15, 45, 0, Math.PI*2); this.ctx.fill(); this.ctx.restore();
    }
    // Red outline glow
    this.ctx.save(); this.ctx.globalAlpha = 0.5; this.ctx.shadowColor = 'rgba(239,68,68,0.9)'; this.ctx.shadowBlur = 8;
    for (const [ox,oy] of [[-1,0],[1,0],[0,-1],[0,1]]) { this.ctx.drawImage(this.knightSprite, fX, fY, frameSize, frameSize, dX+ox, dY+oy, drawSize, drawSize); }
    this.ctx.restore();
    // Main sprite
    this.ctx.save(); this.ctx.drawImage(this.knightSprite, fX, fY, frameSize, frameSize, dX, dY, drawSize, drawSize); this.ctx.restore();
    // Sword Shield visual
    if (bot.activeSwordShield) {
        const ns = bot.activeSwordShield.numSwords, rad = bot.activeSwordShield.radius, ang = bot.activeSwordShield.angle;
        this.ctx.save();
        for (let i = 0; i < ns; i++) {
            const sx = bot.x + Math.cos(ang + i*Math.PI*2/ns)*rad + tX;
            const sy = bot.y + Math.sin(ang + i*Math.PI*2/ns)*rad + tY;
            this.ctx.fillStyle = '#ef4444'; this.ctx.shadowColor = 'rgba(239,68,68,0.8)'; this.ctx.shadowBlur = 6;
            this.ctx.beginPath(); this.ctx.moveTo(sx, sy-8); this.ctx.lineTo(sx+4, sy+4); this.ctx.lineTo(sx-4, sy+4); this.ctx.closePath(); this.ctx.fill();
        }
        this.ctx.restore();
    }
    // HP bar
    const barW = 40, barH = 3.5, bx = bot.x-barW/2, by = bot.y+18;
    this.ctx.fillStyle = '#374151'; this.ctx.fillRect(bx, by, barW, barH);
    this.ctx.fillStyle = '#ef4444'; this.ctx.fillRect(bx, by, barW * Math.max(0, bot.hp/bot.maxHp), barH);
    this.ctx.strokeStyle = '#111827'; this.ctx.strokeRect(bx, by, barW, barH);
    // Name tag
    this.ctx.fillStyle = '#f87171'; this.ctx.font = 'bold 11px Arial, sans-serif'; this.ctx.textAlign = 'center';
    this.ctx.shadowColor = 'rgba(0,0,0,0.85)'; this.ctx.shadowBlur = 3;
    this.ctx.fillText(`${bot.name} (${bot.job})`, bot.x, bot.y - 52 + tY);
    this.ctx.shadowBlur = 0;
};

Game.prototype.drawBotClones = function() {
    if (!this.pvpBot || !this.pvpBot.clones) return;
    const frameSize = 64, drawSize = 24 * 2.2;
    this.pvpBot.clones.forEach(c => {
        let dirRow = c.facing === 'left' ? 1 : c.facing === 'right' ? 2 : c.facing === 'up' ? 3 : 0;
        let colCol = c.actionState === 'walk' ? Math.floor(c.walkFrame/10)%4 : c.actionState === 'attack' ? 4+Math.floor(Date.now()/150)%4 : 0;
        const dX = c.x - drawSize/2, dY = c.y - drawSize*0.75;
        this.ctx.save(); this.ctx.globalAlpha = 0.5;
        this.ctx.drawImage(this.knightSprite, colCol*frameSize, dirRow*frameSize, frameSize, frameSize, dX, dY, drawSize, drawSize);
        this.ctx.restore();
        this.ctx.fillStyle = 'rgba(248,113,113,0.7)'; this.ctx.font = '9px Arial'; this.ctx.textAlign = 'center';
        this.ctx.fillText('Shadow Clone', c.x, c.y - 30);
    });
};

Game.prototype.handlePvpWin = function() {
    const bot = this.pvpBot;
    this.pvpBot = null;
    this.addTextParticle(1200, 650, 'DUEL VICTORY!', '#10b981', 32, 180, true, true);
    
    // Rewards: EXP & Zeny
    const rExp = Math.round(250 * Math.pow(1.3, this.player.pvpStage));
    const rZen = Math.round(1000 * Math.pow(1.4, this.player.pvpStage));
    this.player.gainEXP(rExp);
    this.player.gainZen(rZen);
    this.addTextParticle(this.playerX, this.playerY - 20, `+${rExp} EXP`, '#38bdf8', 14, 60);
    this.addTextParticle(this.playerX, this.playerY - 35, `+${rZen} Zeny`, '#fbbf24', 14, 60);
    
    // Drop gold piles
    for (let i = 0; i < 5; i++) {
        this.loots.push({ x: bot.x+(Math.random()-0.5)*80, y: bot.y+(Math.random()-0.5)*60, type: 'zeny', amount: Math.round(rZen/5), life: 600, radius: 12 });
    }
    
    // Guaranteed EXP Boost Card Drop!
    const expCardItem = generateExpCard();
    this.loots.push({ x: bot.x, y: bot.y, type: 'item', item: expCardItem, life: 1200, radius: 16 });
    this.addTextParticle(bot.x, bot.y - 15, '📜 EXP Boost Card Dropped!', '#a855f7', 16, 80, true);
    
    // 60% chance for extra gear item
    if (Math.random() < 0.6) {
        const gearItem = generateRandomItem(bot.level, this.currentMapLevel);
        this.loots.push({ x: bot.x + 20, y: bot.y, type: 'item', item: gearItem, life: 900, radius: 14 });
    }
    
    // Increment PvP Stage & Rank
    const oldRank = this.player.pvpRank;
    this.player.pvpStage++;
    this.player.calculateStats();
    const newRank = this.player.pvpRank;
    if (oldRank !== newRank) this.addTextParticle(this.playerX, this.playerY - 55, `🏆 Rank #${oldRank} -> #${newRank}`, '#fbbf24', 18, 90, true, true);
    
    if (this.onStatsChanged) this.onStatsChanged();
    if (this.onInventoryChanged) this.onInventoryChanged();
    this.player.saveCharacter();
    
    // CONTINUOUS STAGE PROGRESSION: Spawn next stage bot immediately!
    const nextStage = this.player.pvpStage;
    this.addTextParticle(1200, 650, `DUEL START: STAGE ${nextStage}!`, '#38bdf8', 26, 120, true, true);
    this.pvpBot = new PvpBot(nextStage, this.player.level);
    this.pvpBot.x = 1200;
    this.pvpBot.y = 400;
    this.playerX = 1200;
    this.playerY = 800;
    this.playerTargetX = 1200;
    this.playerTargetY = 800;
};
