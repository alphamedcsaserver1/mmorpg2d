// UI Controller and Loop Manager for Ragnarok Leveling MMORPG

// Global error boundary to capture and print console errors directly on screen
window.addEventListener('error', (e) => {
    const errorDiv = document.getElementById('debug-error-boundary') || document.createElement('div');
    errorDiv.id = 'debug-error-boundary';
    errorDiv.style.position = 'fixed';
    errorDiv.style.top = '0';
    errorDiv.style.left = '0';
    errorDiv.style.width = '100%';
    errorDiv.style.background = '#ef4444';
    errorDiv.style.color = '#fff';
    errorDiv.style.padding = '15px';
    errorDiv.style.zIndex = '99999';
    errorDiv.style.fontSize = '13px';
    errorDiv.style.fontFamily = 'monospace';
    errorDiv.style.whiteSpace = 'pre-wrap';
    errorDiv.style.boxShadow = '0 4px 10px rgba(0,0,0,0.5)';
    errorDiv.innerText = `[Unhandled JS Error] ${e.message}\nFile: ${e.filename} (Line ${e.lineno}:${e.colno})\nStack:\n${e.error ? e.error.stack : 'N/A'}`;
    if (!document.getElementById('debug-error-boundary')) {
        document.body.appendChild(errorDiv);
    }
});

document.addEventListener('DOMContentLoaded', async () => {
    const player = new Character();
    const game = new Game();

    // Initialize Game engine with canvas and character
    game.init('gameCanvas', player);

    // Crystal defense failed callback
    game.onCrystalDefenseFailed = () => {
        const failedOverlay = document.getElementById('crystal-failed-overlay');
        const failedStages = document.getElementById('failed-stages-cleared');
        if (failedOverlay) failedOverlay.style.display = 'flex';
        if (failedStages) failedStages.innerText = (game.crystalStage - 1).toString();
    };

    // Load saved progress automatically at startup
    if (await player.loadCharacter()) {
        // Try to load map config from GameDB (IndexedDB)
        let savedMap = await GameDB.get('ro_leveling_current_map');
        let savedLevel = 1;
        let savedDifficulty = 'A';
        
        // Fallback and migration for map data
        if (!savedMap) {
            const oldMap = localStorage.getItem('ro_leveling_current_map');
            if (oldMap) {
                savedMap = oldMap;
                await GameDB.set('ro_leveling_current_map', oldMap);
                const oldLvl = parseInt(localStorage.getItem('ro_leveling_current_map_level')) || 1;
                await GameDB.set('ro_leveling_current_map_level', oldLvl);
                await GameDB.set('ro_leveling_current_map_difficulty', 'A');
            }
        }
        
        if (savedMap && MAP_CONFIGS[savedMap]) {
            savedLevel = parseInt(await GameDB.get('ro_leveling_current_map_level')) || 1;
            savedDifficulty = (await GameDB.get('ro_leveling_current_map_difficulty')) || 'A';
            game.currentMapLevel = savedLevel;
            game.currentMapDifficulty = savedDifficulty;
            game.changeMap(savedMap, false);
        }
        
        // Load autoplay skill state on startup
        const savedQueueStr = await GameDB.get('ro_leveling_autoplay_skill_queue');
        if (savedQueueStr) {
            game.autoPlaySkillQueue = JSON.parse(savedQueueStr);
        } else {
            const savedSkill = await GameDB.get('ro_leveling_autoplay_skill');
            if (savedSkill === 'thunder') {
                game.autoPlaySkillQueue = ['thunder', null, null, null, null];
            } else {
                game.autoPlaySkillQueue = [null, null, null, null, null];
            }
        }
        
        const savedAutoPickup = await GameDB.get('ro_leveling_is_autopickup');
        game.isAutoPickup = savedAutoPickup === 'true';

        updateAutoSkillSlotsUI();

        showSystemNotification('Welcome back! Progress loaded.');
    }

    // Modal state
    let selectedInventoryIndex = null;

    // Dom elements
    const elHpBar = document.getElementById('bar-hp-inner');
    const elHpText = document.getElementById('hp-text');
    const elSpBar = document.getElementById('bar-sp-inner');
    const elSpText = document.getElementById('sp-text');
    const elXpBar = document.getElementById('bar-xp-inner');
    const elXpText = document.getElementById('xp-text');
    
    const elCharName = document.getElementById('char-name');
    const elCharJob = document.getElementById('char-job');
    const elCharLevel = document.getElementById('char-level');
    const elCharZeny = document.getElementById('char-zeny');
    
    const elStatPoints = document.getElementById('stat-points');
    const elStatPointsGlow = document.getElementById('stat-points-glow');

    // Secondary stats
    const elSecondaryAtk = document.getElementById('sec-atk');
    const elSecondaryMatk = document.getElementById('sec-matk');
    const elSecondaryDef = document.getElementById('sec-def');
    const elSecondaryCrit = document.getElementById('sec-crit');
    const elSecondaryExcel = document.getElementById('sec-excel');
    const elSecondaryEvade = document.getElementById('sec-evade');
    const elSecondaryAspd = document.getElementById('sec-aspd');

    // Buttons
    const btnSave = document.getElementById('btn-save');
    const btnLoad = document.getElementById('btn-load');
    const btnAutoplay = document.getElementById('btn-autoplay');
    const btnAutopickup = document.getElementById('btn-autopickup');
    const btnReset = document.getElementById('btn-reset');
    
    // Camera View elements
    const btnZoomIn = document.getElementById('btn-zoom-in');
    const btnZoomOut = document.getElementById('btn-zoom-out');
    const txtZoomLvl = document.getElementById('txt-zoom-lvl');
    const btnPanUp = document.getElementById('btn-pan-up');
    const btnPanDown = document.getElementById('btn-pan-down');
    const btnPanLeft = document.getElementById('btn-pan-left');
    const btnPanRight = document.getElementById('btn-pan-right');
    const btnPanReset = document.getElementById('btn-pan-reset');
    const btnCameraToggle = document.getElementById('btn-camera-toggle');
    const cameraCtrlPanel = document.getElementById('camera-ctrl-panel');
    const btnSkillThunder = document.getElementById('btn-skill-thunder');
    const btnClaimPoints = document.getElementById('btn-claim-points');
    const autoSlots = document.querySelectorAll('.auto-skill-slot');

    // Teleport dropdowns and buttons
    const selectForestLvl = document.getElementById('tele-lvl-forest');
    const selectForestDiff = document.getElementById('tele-diff-forest');
    const selectSeaLvl = document.getElementById('tele-lvl-sea');
    const selectSeaDiff = document.getElementById('tele-diff-sea');
    const selectVulcanLvl = document.getElementById('tele-lvl-vulcan');
    const selectVulcanDiff = document.getElementById('tele-diff-vulcan');
    const selectSkyLvl = document.getElementById('tele-lvl-sky');
    const selectSkyDiff = document.getElementById('tele-diff-sky');
    
    const btnTeleForest = document.getElementById('btn-tele-forest');
    const btnTeleSea = document.getElementById('btn-tele-sea');
    const btnTeleVulcan = document.getElementById('btn-tele-vulcan');
    const btnTeleSky = document.getElementById('btn-tele-sky');

    // Pagination and fast-sell elements
    const btnPrevPage = document.getElementById('btn-prev-page');
    const btnNextPage = document.getElementById('btn-next-page');
    const txtPageNum = document.getElementById('txt-page-num');
    const chkSelectAll = document.getElementById('chk-select-all');
    const btnSellSelected = document.getElementById('btn-sell-selected');
    
    // Track selected items to sell
    const selectedSellIndices = new Set();

    // Modals
    const modalOverlay = document.getElementById('modal-overlay');
    const modalItemName = document.getElementById('modal-item-name');
    const modalItemStats = document.getElementById('modal-item-stats');
    const btnModalEquip = document.getElementById('btn-modal-equip');
    const btnModalSell = document.getElementById('btn-modal-sell');
    const btnModalClose = document.getElementById('btn-modal-close');
    const btnModalUpgrade = document.getElementById('btn-modal-upgrade');
    const modalUpgradeSection = document.getElementById('modal-upgrade-section');
    const modalUpgradeLevel = document.getElementById('modal-upgrade-level');
    const modalUpgradePreview = document.getElementById('modal-upgrade-preview');
    const modalUpgradeCostVal = document.getElementById('modal-upgrade-cost-val');
    const modalUpgradeCost = document.getElementById('modal-upgrade-cost');
    const modalUpgradeMaxed = document.getElementById('modal-upgrade-maxed');
    const modalUpgradeBadge = document.getElementById('modal-upgrade-badge');

    // Tooltip
    const tooltip = document.getElementById('item-tooltip');

    // Stat distribution buttons setup
    const statsList = ['str', 'agi', 'vit', 'dex', 'luk', 'int'];
    
    // Bind change hook
    game.onStatsChanged = () => {
        updateStatusBarOnly();
    };

    game.onInventoryChanged = () => {
        updateUI();
    };

    // SKILLS CYCLE CONFIGURATION
    const SKILLS_CYCLE = [
        { id: null, label: 'EMPTY', icon: '❓' },
        { id: 'thunder', label: 'THUNDER', icon: '⚡' },
        { id: 'sword_shield', label: 'SHIELD', icon: '⚔️' },
        { id: 'evil_spirit', label: 'SPIRITS', icon: '👻' },
        { id: 'meteors', label: 'METEORS', icon: '☄️' },
        { id: 'duplicate', label: 'CLONES', icon: '👥' },
        { id: 'power_up', label: 'POWERUP', icon: '🔥' }
    ];

    function updateAutoSkillSlotsUI() {
        const slots = document.querySelectorAll('.auto-skill-slot');
        slots.forEach(slot => {
            const index = parseInt(slot.getAttribute('data-slot-index'));
            const skillId = game.autoPlaySkillQueue[index];
            const skillInfo = SKILLS_CYCLE.find(s => s.id === skillId) || SKILLS_CYCLE[0];
            
            const iconBg = slot.querySelector('.auto-skill-slot-bg');
            const statusText = slot.querySelector('.auto-skill-slot-status');
            
            if (skillInfo.id) {
                slot.classList.add('equipped');
                if (iconBg) iconBg.innerText = skillInfo.icon;
                if (statusText) statusText.innerText = skillInfo.label;
            } else {
                slot.classList.remove('equipped');
                const indexNum = index + 1;
                if (iconBg) iconBg.innerText = indexNum.toString();
                if (statusText) statusText.innerText = 'EMPTY';
            }
        });
    }

    // Save/Load binds
    btnSave.addEventListener('click', async () => {
        await player.saveCharacter();
        await GameDB.set('ro_leveling_current_map', game.currentMapName);
        await GameDB.set('ro_leveling_current_map_level', game.currentMapLevel);
        await GameDB.set('ro_leveling_current_map_difficulty', game.currentMapDifficulty || 'A');
        await GameDB.set('ro_leveling_autoplay_skill_queue', JSON.stringify(game.autoPlaySkillQueue));
        await GameDB.set('ro_leveling_is_autopickup', game.isAutoPickup ? 'true' : 'false');
        game.addTextParticle(game.playerX, game.playerY - 30, 'Game Saved!', '#fbbf24', 16, 60);
        showSystemNotification('Game saved successfully!');
    });

    btnLoad.addEventListener('click', async () => {
        if (await player.loadCharacter()) {
            let savedMap = await GameDB.get('ro_leveling_current_map');
            if (savedMap && MAP_CONFIGS[savedMap]) {
                const savedLevel = parseInt(await GameDB.get('ro_leveling_current_map_level')) || 1;
                const savedDifficulty = (await GameDB.get('ro_leveling_current_map_difficulty')) || 'A';
                game.currentMapLevel = savedLevel;
                game.currentMapDifficulty = savedDifficulty;
                game.changeMap(savedMap, false);
            }
            
            const savedQueueStr = await GameDB.get('ro_leveling_autoplay_skill_queue');
            if (savedQueueStr) {
                game.autoPlaySkillQueue = JSON.parse(savedQueueStr);
            } else {
                game.autoPlaySkillQueue = [null, null, null, null, null];
            }
            updateAutoSkillSlotsUI();

            const savedAutoPickup = await GameDB.get('ro_leveling_is_autopickup');
            game.isAutoPickup = savedAutoPickup === 'true';

            game.addTextParticle(game.playerX, game.playerY - 30, 'Game Loaded!', '#fbbf24', 16, 60);
            updateUI();
            showSystemNotification('Game loaded successfully!');
        } else {
            alert('No save game found!');
        }
    });

    btnAutoplay.addEventListener('click', () => {
        game.toggleAutoPlay();
        updateUI();
    });

    btnAutopickup.addEventListener('click', () => {
        game.toggleAutoPickup();
        updateUI();
    });

    btnZoomIn.addEventListener('click', () => {
        game.cameraZoom = Math.min(2.0, game.cameraZoom + 0.1);
        updateUI();
        game.addTextParticle(game.playerX, game.playerY - 35, `Zoom In: ${Math.round(game.cameraZoom * 100)}%`, '#38bdf8', 13, 40);
    });

    btnZoomOut.addEventListener('click', () => {
        game.cameraZoom = Math.max(0.5, game.cameraZoom - 0.1);
        updateUI();
        game.addTextParticle(game.playerX, game.playerY - 35, `Zoom Out: ${Math.round(game.cameraZoom * 100)}%`, '#38bdf8', 13, 40);
    });

    btnPanUp.addEventListener('click', () => {
        game.cameraOffsetY -= 50;
    });

    btnPanDown.addEventListener('click', () => {
        game.cameraOffsetY += 50;
    });

    btnPanLeft.addEventListener('click', () => {
        game.cameraOffsetX -= 50;
    });

    btnPanRight.addEventListener('click', () => {
        game.cameraOffsetX += 50;
    });

    btnPanReset.addEventListener('click', () => {
        game.cameraOffsetX = 0;
        game.cameraOffsetY = 0;
        game.addTextParticle(game.playerX, game.playerY - 35, 'Camera Centered', '#10b981', 13, 40);
    });

    if (btnCameraToggle && cameraCtrlPanel) {
        btnCameraToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const isCollapsed = cameraCtrlPanel.classList.toggle('collapsed');
            btnCameraToggle.innerHTML = isCollapsed ? '➕' : '➖';
        });
    }

    // === NEW MODALS & HUD INTERACTION BINDINGS ===

    // Map Select Modal
    const btnMapSelectToggle = document.getElementById('btn-map-select-toggle');
    const btnMapSelectClose = document.getElementById('btn-map-select-close');
    const mapSelectModal = document.getElementById('map-select-modal');
    if (btnMapSelectToggle && mapSelectModal) {
        btnMapSelectToggle.addEventListener('click', () => {
            mapSelectModal.style.display = 'flex';
        });
    }
    if (btnMapSelectClose && mapSelectModal) {
        btnMapSelectClose.addEventListener('click', () => {
            mapSelectModal.style.display = 'none';
        });
    }

    // Stats Modal
    const btnStatsToggle = document.getElementById('btn-stats-toggle');
    const btnStatsClose = document.getElementById('btn-stats-close');
    const statsSelectModal = document.getElementById('stats-select-modal');
    if (btnStatsToggle && statsSelectModal) {
        btnStatsToggle.addEventListener('click', () => {
            statsSelectModal.style.display = 'flex';
        });
    }
    if (btnStatsClose && statsSelectModal) {
        btnStatsClose.addEventListener('click', () => {
            statsSelectModal.style.display = 'none';
        });
    }

    // Settings Modal
    const btnSettingsToggle = document.getElementById('btn-settings-toggle');
    const btnSettingsClose = document.getElementById('btn-settings-close');
    const settingsModal = document.getElementById('settings-modal');
    if (btnSettingsToggle && settingsModal) {
        btnSettingsToggle.addEventListener('click', () => {
            settingsModal.style.display = 'flex';
        });
    }
    if (btnSettingsClose && settingsModal) {
        btnSettingsClose.addEventListener('click', () => {
            settingsModal.style.display = 'none';
        });
    }

    // Fullscreen Toggle
    const btnFullscreenToggle = document.getElementById('btn-fullscreen-toggle');
    const gameViewportContainer = document.getElementById('game-viewport-container');
    if (btnFullscreenToggle && gameViewportContainer) {
        btnFullscreenToggle.addEventListener('click', () => {
            if (!document.fullscreenElement) {
                gameViewportContainer.requestFullscreen().catch(err => {
                    console.error("Error attempting to enable fullscreen mode:", err.message);
                });
            } else {
                document.exitFullscreen();
            }
        });
    }

    // Skills Overlay
    const btnSkillsToggle = document.getElementById('btn-skills-toggle');
    const btnSkillsClose = document.getElementById('btn-skills-close');
    const skillsOverlay = document.getElementById('skills-overlay');
    if (btnSkillsToggle && skillsOverlay) {
        btnSkillsToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            skillsOverlay.style.display = skillsOverlay.style.display === 'none' ? 'block' : 'none';
        });
    }
    if (btnSkillsClose && skillsOverlay) {
        btnSkillsClose.addEventListener('click', () => {
            skillsOverlay.style.display = 'none';
        });
    }
    // Clicking outside skills overlay closes it
    document.addEventListener('click', (e) => {
        if (skillsOverlay && skillsOverlay.style.display === 'block') {
            if (!skillsOverlay.contains(e.target) && e.target !== btnSkillsToggle) {
                skillsOverlay.style.display = 'none';
            }
        }
    });

    // Skills Tab toggles
    const tabSwordBtn = document.getElementById('btn-skills-tab-sword');
    const tabMagicBtn = document.getElementById('btn-skills-tab-magic');
    const contentSword = document.getElementById('skills-content-sword');
    const contentMagic = document.getElementById('skills-content-magic');

    if (tabSwordBtn && tabMagicBtn && contentSword && contentMagic) {
        tabSwordBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            tabSwordBtn.classList.add('active');
            tabMagicBtn.classList.remove('active');
            contentSword.style.display = 'block';
            contentMagic.style.display = 'none';
        });
        tabMagicBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            tabMagicBtn.classList.add('active');
            tabSwordBtn.classList.remove('active');
            contentMagic.style.display = 'block';
            contentSword.style.display = 'none';
        });
    }

    // Edit character name inline
    const btnEditCharName = document.getElementById('btn-edit-char-name');
    if (btnEditCharName) {
        btnEditCharName.addEventListener('click', (e) => {
            e.stopPropagation();
            const nameSpan = document.getElementById('char-name');
            if (!nameSpan || nameSpan.tagName === 'INPUT') return;
            
            const currentName = player.name;
            const input = document.createElement('input');
            input.type = 'text';
            input.value = currentName;
            input.maxLength = 15;
            input.className = 'edit-char-name-input';
            
            nameSpan.replaceWith(input);
            input.focus();
            
            let isSaved = false;
            const saveName = () => {
                if (isSaved) return;
                isSaved = true;
                const newName = input.value.trim();
                if (newName.length > 0) {
                    player.name = newName;
                }
                const restoredSpan = document.createElement('span');
                restoredSpan.id = 'char-name';
                restoredSpan.className = 'val';
                restoredSpan.innerText = player.name;
                input.replaceWith(restoredSpan);
                updateUI();
            };
            
            input.addEventListener('blur', saveName);
            input.addEventListener('keydown', (evt) => {
                if (evt.key === 'Enter') {
                    saveName();
                }
            });
        });
    }

    // Quickcast buttons
    document.querySelectorAll('.btn-skill-cast').forEach(btn => {
        btn.addEventListener('click', () => {
            const skill = btn.getAttribute('data-skill');
            game.castSkill(skill);
        });
    });

    // Sidebar cast buttons
    document.querySelectorAll('.btn-use-skill-sidebar').forEach(btn => {
        btn.addEventListener('click', () => {
            const skill = btn.getAttribute('data-skill');
            game.castSkill(skill);
        });
    });

    // Equip / unequip auto slots cycling
    if (autoSlots.length > 0) {
        autoSlots.forEach(slot => {
            slot.addEventListener('click', () => {
                const index = parseInt(slot.getAttribute('data-slot-index'));
                const currentSkillId = game.autoPlaySkillQueue[index];
                
                let cycleIdx = SKILLS_CYCLE.findIndex(s => s.id === currentSkillId);
                if (cycleIdx === -1) cycleIdx = 0;
                
                const nextIdx = (cycleIdx + 1) % SKILLS_CYCLE.length;
                const nextSkill = SKILLS_CYCLE[nextIdx];
                
                game.autoPlaySkillQueue[index] = nextSkill.id;
                
                const iconBg = slot.querySelector('.auto-skill-slot-bg');
                const statusText = slot.querySelector('.auto-skill-slot-status');
                
                if (nextSkill.id) {
                    slot.classList.add('equipped');
                    if (iconBg) iconBg.innerText = nextSkill.icon;
                    if (statusText) statusText.innerText = nextSkill.label;
                    game.addTextParticle(game.playerX, game.playerY - 30, `${nextSkill.icon} ${nextSkill.label} Equipped`, '#a78bfa', 14, 45);
                } else {
                    slot.classList.remove('equipped');
                    const indexNum = index + 1;
                    if (iconBg) iconBg.innerText = indexNum.toString();
                    if (statusText) statusText.innerText = 'EMPTY';
                    game.addTextParticle(game.playerX, game.playerY - 30, 'Slot Cleared', '#ef4444', 14, 45);
                }
            });
        });
    }

    // Modal Bag inventory toggle bindings
    const btnBag = document.getElementById('btn-inventory-bag');
    const modalInventory = document.getElementById('inventory-modal');
    const btnInventoryClose = document.getElementById('btn-inventory-close');

    if (btnBag && modalInventory) {
        btnBag.addEventListener('click', () => {
            modalInventory.classList.add('active');
            const badge = document.getElementById('bag-notif');
            if (badge) badge.style.display = 'none';
        });
    }

    if (btnInventoryClose && modalInventory) {
        btnInventoryClose.addEventListener('click', () => {
            modalInventory.classList.remove('active');
        });
    }

    if (modalInventory) {
        modalInventory.addEventListener('click', (e) => {
            if (e.target === modalInventory) {
                modalInventory.classList.remove('active');
            }
        });
    }

    // Game Mode Modal bindings
    const btnGameMode = document.getElementById('btn-game-mode');
    const modalGameMode = document.getElementById('gamemode-modal');
    const btnGameModeClose = document.getElementById('btn-gamemode-close');
    const btnCrystalDefense = document.getElementById('btn-crystal-defense');
    const crystalFailedOverlay = document.getElementById('crystal-failed-overlay');
    const btnFailedHome = document.getElementById('btn-failed-home');

    if (btnGameMode && modalGameMode) {
        btnGameMode.addEventListener('click', () => {
            modalGameMode.classList.add('active');
        });
    }

    if (btnGameModeClose && modalGameMode) {
        btnGameModeClose.addEventListener('click', () => {
            modalGameMode.classList.remove('active');
        });
    }

    if (modalGameMode) {
        modalGameMode.addEventListener('click', (e) => {
            if (e.target === modalGameMode) {
                modalGameMode.classList.remove('active');
            }
        });
    }

    if (btnCrystalDefense) {
        btnCrystalDefense.addEventListener('click', () => {
            modalGameMode.classList.remove('active');
            game.startCrystalDefense();
        });
    }

    const btnPvpArena = document.getElementById('btn-pvp-arena');
    if (btnPvpArena) {
        btnPvpArena.addEventListener('click', () => {
            modalGameMode.classList.remove('active');
            game.startPvpArena();
        });
    }

    const btnExitPvp = document.getElementById('btn-exit-pvp');
    if (btnExitPvp) {
        btnExitPvp.addEventListener('click', () => {
            if (confirm('Are you sure you want to forfeit and exit the PVP Arena?')) {
                game.gameMode = 'normal';
                game.pvpBot = null;
                game.changeMap(MAP_TYPES.FOREST, false);
                updateUI();
            }
        });
    }

    if (btnFailedHome) {
        btnFailedHome.addEventListener('click', () => {
            if (crystalFailedOverlay) crystalFailedOverlay.style.display = 'none';
            game.goHome();
        });
    }

    // Keyboard Shortcuts for manual cast
    document.addEventListener('keydown', (e) => {
        if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
            return;
        }
        const key = e.key.toLowerCase();
        if (key === '1') {
            game.castSkill('thunder');
        } else if (key === '2') {
            game.castSkill('sword_shield');
        } else if (key === '3') {
            game.castSkill('evil_spirit');
        } else if (key === '4') {
            game.castSkill('meteors');
        } else if (key === '5') {
            game.castSkill('duplicate');
        } else if (key === '6') {
            game.castSkill('power_up');
        }
    });

    btnReset.addEventListener('click', async () => {
        if (confirm('Are you sure you want to reset all progress? This will delete your character.')) {
            // Delete from IndexedDB
            await GameDB.remove('ro_leveling_character');
            await GameDB.remove('ro_leveling_current_map');
            await GameDB.remove('ro_leveling_current_map_level');
            await GameDB.remove('ro_leveling_current_map_difficulty');
            await GameDB.remove('ro_leveling_is_autopickup');
            
            // Clean localStorage to prevent migrating obsolete values
            localStorage.removeItem('ro_leveling_character');
            localStorage.removeItem('ro_leveling_current_map');
            localStorage.removeItem('ro_leveling_current_map_level');
            localStorage.removeItem('ro_leveling_current_map_difficulty');

            player.reset();
            game.isAutoPickup = false;
            game.cameraZoom = 1.0;
            game.cameraOffsetX = 0;
            game.cameraOffsetY = 0;
            game.changeMap(MAP_TYPES.FOREST, false);
            updateUI();
            showSystemNotification('Character reset.');
        }
    });

    if (btnClaimPoints) {
        btnClaimPoints.addEventListener('click', () => {
            player.statPoints += 1000;
            player.claimedFreePoints = true;
            player.calculateStats();
            updateUI();
            showSystemNotification('1,000 Stat Points claimed!');
        });
    }

    // GM Tools: Add custom points
    const btnGmAddPoints = document.getElementById('btn-gm-add-points');
    const inputGmPoints = document.getElementById('gm-points-amount');
    if (btnGmAddPoints) {
        btnGmAddPoints.addEventListener('click', () => {
            const amount = parseInt(inputGmPoints.value) || 10000;
            if (amount > 0) {
                player.statPoints += amount;
                player.calculateStats();
                updateUI();
                game.addTextParticle(game.playerX, game.playerY - 30, `+${amount.toLocaleString()} Points!`, '#eab308', 18, 70);
                showSystemNotification(`GM: Added ${amount.toLocaleString()} stat points!`);
            }
        });
    }

    // GM Tools: Reset all stats
    const btnGmResetStats = document.getElementById('btn-gm-reset-stats');
    if (btnGmResetStats) {
        btnGmResetStats.addEventListener('click', () => {
            const refunded = player.resetStats();
            updateUI();
            game.addTextParticle(game.playerX, game.playerY - 30, `Stats Reset! +${refunded} pts`, '#ef4444', 18, 70);
            showSystemNotification(`GM: All stats reset to 10. ${refunded} points refunded!`);
        });
    }

    // Hook up stats increase buttons
    statsList.forEach(stat => {
        const btn = document.getElementById(`btn-add-${stat}`);
        const input = document.getElementById(`input-add-${stat}`);
        btn.addEventListener('click', () => {
            const points = parseInt(input.value) || 1;
            if (points > 0 && player.distributeStat(stat, points)) {
                input.value = 1; // Reset back to default
                updateUI();
            } else if (points > player.statPoints) {
                alert('Not enough stat points!');
            }
        });
    });

    // Initialize map teleport levels select options (Level 1 to 100)
    const selectDropdowns = [selectForestLvl, selectSeaLvl, selectVulcanLvl, selectSkyLvl];
    selectDropdowns.forEach(sel => {
        if (sel) {
            for (let i = 1; i <= 100; i++) {
                const opt = document.createElement('option');
                opt.value = i;
                opt.innerText = `Lvl ${i}`;
                sel.appendChild(opt);
            }
        }
    });

    // Initialize difficulty select options (Diff A to Diff Z)
    const selectDiffDropdowns = [selectForestDiff, selectSeaDiff, selectVulcanDiff, selectSkyDiff];
    selectDiffDropdowns.forEach(sel => {
        if (sel) {
            for (let i = 0; i < 26; i++) {
                const char = String.fromCharCode(65 + i);
                const opt = document.createElement('option');
                opt.value = char;
                opt.innerText = `Diff ${char}`;
                sel.appendChild(opt);
            }
        }
    });

    // Helper warp trigger
    const registerWarpButton = (btn, selLvl, selDiff, mapName) => {
        if (btn && selLvl && selDiff) {
            btn.addEventListener('click', () => {
                const lvl = parseInt(selLvl.value) || 1;
                const diff = selDiff.value || 'A';
                game.currentMapLevel = lvl;
                game.currentMapDifficulty = diff;
                game.changeMap(mapName, false);
                updateUI();
                showSystemNotification(`Teleported to ${mapName} Level ${lvl} [${diff}]!`);
            });
        }
    };
    
    registerWarpButton(btnTeleForest, selectForestLvl, selectForestDiff, MAP_TYPES.FOREST);
    registerWarpButton(btnTeleSea, selectSeaLvl, selectSeaDiff, MAP_TYPES.SEA);
    registerWarpButton(btnTeleVulcan, selectVulcanLvl, selectVulcanDiff, MAP_TYPES.VULCAN);
    registerWarpButton(btnTeleSky, selectSkyLvl, selectSkyDiff, MAP_TYPES.SKY);

    // Prev Page click listener
    if (btnPrevPage) {
        btnPrevPage.addEventListener('click', () => {
            if (player.inventoryPage > 0) {
                player.inventoryPage--;
                if (chkSelectAll) chkSelectAll.checked = false;
                updateUI();
            }
        });
    }

    // Next Page click listener
    if (btnNextPage) {
        btnNextPage.addEventListener('click', () => {
            if (player.inventoryPage < 19) {
                player.inventoryPage++;
                if (chkSelectAll) chkSelectAll.checked = false;
                updateUI();
            }
        });
    }

    // Select All checkbox listener
    if (chkSelectAll) {
        chkSelectAll.addEventListener('change', (e) => {
            const isChecked = e.target.checked;
            const startIdx = player.inventoryPage * 24;
            for (let i = 0; i < 24; i++) {
                const idx = startIdx + i;
                if (player.inventory[idx]) {
                    if (isChecked) {
                        selectedSellIndices.add(idx);
                    } else {
                        selectedSellIndices.delete(idx);
                    }
                }
            }
            renderInventory(); // Redraw checkmark states
        });
    }

    // Sell Selected button listener
    if (btnSellSelected) {
        btnSellSelected.addEventListener('click', () => {
            if (selectedSellIndices.size === 0) {
                alert('No items selected!');
                return;
            }
            
            if (confirm(`Are you sure you want to sell all ${selectedSellIndices.size} selected items?`)) {
                // Sort descending so splicing indices doesn't shift items we haven't deleted yet
                const sortedIndices = Array.from(selectedSellIndices).sort((a, b) => b - a);
                
                let totalZenGained = 0;
                sortedIndices.forEach(idx => {
                    const item = player.inventory[idx];
                    if (item) {
                        let price = Math.round(item.levelReq * 5 + 10);
                        if (item.rarity === 'EXCELLENT') price = Math.round(price * 4);
                        else if (item.rarity === 'EPIC') price = Math.round(price * 2.5);
                        else if (item.rarity === 'RARE') price = Math.round(price * 1.5);
                        
                        // Upgraded items sell for more
                        if (item.upgradeLevel > 0) {
                            price = Math.round(price * (1 + item.upgradeLevel * 0.5));
                        }
                        
                        player.gainZen(price);
                        totalZenGained += price;
                        player.inventory.splice(idx, 1);
                    }
                });
                
                selectedSellIndices.clear();
                if (chkSelectAll) chkSelectAll.checked = false;
                
                updateUI();
                showSystemNotification(`Sold selected items for +${totalZenGained} Zeny!`);
            }
        });
    }

    // Close Modals
    btnModalClose.addEventListener('click', hideModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) hideModal();
    });

    btnModalEquip.addEventListener('click', () => {
        if (selectedInventoryIndex !== null) {
            const item = player.inventory[selectedInventoryIndex];
            if (item) {
                if (item.slot === 'consumable') {
                    // Consumable item (EXP Boost Card)
                    const rolledBoost = player.useExpCard();
                    const totalBoost = player.activeExpBoostPercent;
                    player.inventory.splice(selectedInventoryIndex, 1);
                    hideModal();
                    updateUI();
                    game.addTextParticle(game.playerX, game.playerY - 35, `📜 +${rolledBoost}% EXP Boost! (Total: +${totalBoost}%)`, '#c084fc', 20, 80, true, true);
                    showSystemNotification(`EXP Boost Card Used! +${rolledBoost}% EXP Boost active! Total: +${totalBoost}%`);
                    return;
                }
                const success = player.equipItem(selectedInventoryIndex);
                if (success) {
                    hideModal();
                    updateUI();
                } else {
                    alert('Level requirement not met!');
                }
            }
        }
    });

    btnModalSell.addEventListener('click', () => {
        if (selectedInventoryIndex !== null) {
            player.sellItem(selectedInventoryIndex);
            hideModal();
            updateUI();
        }
    });

    // Upgrade button handler
    btnModalUpgrade.addEventListener('click', () => {
        if (selectedInventoryIndex !== null) {
            const item = player.inventory[selectedInventoryIndex];
            if (item) {
                const cost = item.getUpgradeCost();
                if (player.zen < cost) {
                    game.addTextParticle(game.playerX, game.playerY - 30, 'Not enough Zeny!', '#ef4444', 16, 60);
                    return;
                }
                const success = item.upgrade(player);
                if (success) {
                    // Recalculate character stats if this item is somehow equipped
                    player.calculateStats();
                    // Flash effect on modal
                    const modalContent = document.querySelector('.modal-content');
                    if (modalContent) {
                        modalContent.classList.remove('upgrade-flash');
                        void modalContent.offsetWidth; // Force reflow
                        modalContent.classList.add('upgrade-flash');
                    }
                    // Show success particle
                    game.addTextParticle(game.playerX, game.playerY - 30, `Upgraded to +${item.upgradeLevel}!`, '#fbbf24', 20, 70, true);
                    // Refresh modal with new stats (stay open for continued upgrading)
                    openItemModal(selectedInventoryIndex, item);
                    updateUI();
                }
            }
        }
    });

    // Main UI updates
    function updateUI() {
        // Stats text
        const nameEl = document.getElementById('char-name');
        if (nameEl && nameEl.tagName !== 'INPUT') {
            nameEl.innerText = player.name;
        }
        elCharJob.innerText = player.job;
        elCharLevel.innerText = player.level;
        elCharZeny.innerText = Number(player.zen).toLocaleString();
        
        const rankEl = document.getElementById('char-rank');
        if (rankEl) {
            rankEl.innerText = player.pvpRank || 1000;
        }

        const expBoostEl = document.getElementById('char-exp-boost');
        const expValEl = document.getElementById('char-exp-boost-val');
        const expTimerEl = document.getElementById('char-exp-boost-timer');
        if (expBoostEl && expValEl && expTimerEl) {
            if (player.activeExpBoostTimer > 0 && player.activeExpBoostPercent > 0) {
                expBoostEl.style.display = 'inline-block';
                expValEl.innerText = `+${player.activeExpBoostPercent}%`;
                const mins = Math.ceil(player.activeExpBoostTimer / 60);
                expTimerEl.innerText = `${mins}m`;
            } else {
                expBoostEl.style.display = 'none';
            }
        }

        // Stat points available
        elStatPoints.innerText = player.statPoints;
        if (player.statPoints > 0) {
            elStatPointsGlow.style.display = 'inline-block';
            elStatPointsGlow.innerText = `+${player.statPoints} Points!`;
        } else {
            elStatPointsGlow.style.display = 'none';
        }

        const statDot = document.getElementById('hud-stat-points-dot');
        if (statDot) {
            statDot.style.display = player.statPoints > 0 ? 'inline' : 'none';
        }

        // Claim points button status
        if (btnClaimPoints) {
            btnClaimPoints.disabled = player.claimedFreePoints;
            if (player.claimedFreePoints) {
                btnClaimPoints.innerText = '✅ Points Claimed';
            } else {
                btnClaimPoints.innerText = '🎁 Claim 1,000 Free Points';
            }
        }

        // Base attributes
        statsList.forEach(stat => {
            const valSpan = document.getElementById(`val-${stat}`);
            valSpan.innerText = player.baseStats[stat];
            
            const btn = document.getElementById(`btn-add-${stat}`);
            btn.disabled = player.statPoints <= 0;

            const input = document.getElementById(`input-add-${stat}`);
            if (input) {
                input.max = player.statPoints;
                input.disabled = player.statPoints <= 0;
            }
        });

        // Secondary calculated attributes
        elSecondaryAtk.innerText = player.attack;
        if (elSecondaryMatk) elSecondaryMatk.innerText = player.magicDamage;
        elSecondaryDef.innerText = player.defense;
        elSecondaryCrit.innerText = `${player.critRate}%`;
        elSecondaryExcel.innerText = `${player.excelRate}%`;
        elSecondaryEvade.innerText = `${player.evadeRate}%`;
        elSecondaryAspd.innerText = player.attackSpeed;

        // Update difficulty/level select elements in UI to match current game map
        if (game.currentMapName === MAP_TYPES.FOREST) {
            if (selectForestLvl) selectForestLvl.value = game.currentMapLevel;
            if (selectForestDiff) selectForestDiff.value = game.currentMapDifficulty || 'A';
        } else if (game.currentMapName === MAP_TYPES.SEA) {
            if (selectSeaLvl) selectSeaLvl.value = game.currentMapLevel;
            if (selectSeaDiff) selectSeaDiff.value = game.currentMapDifficulty || 'A';
        } else if (game.currentMapName === MAP_TYPES.VULCAN) {
            if (selectVulcanLvl) selectVulcanLvl.value = game.currentMapLevel;
            if (selectVulcanDiff) selectVulcanDiff.value = game.currentMapDifficulty || 'A';
        } else if (game.currentMapName === MAP_TYPES.SKY) {
            if (selectSkyLvl) selectSkyLvl.value = game.currentMapLevel;
            if (selectSkyDiff) selectSkyDiff.value = game.currentMapDifficulty || 'A';
        }

        // Progress bars
        updateStatusBarOnly();

        // Autoplay active class
        if (game.isAutoPlay) {
            btnAutoplay.classList.add('btn-success');
            btnAutoplay.classList.add('autoplay-active');
            btnAutoplay.innerHTML = '🤖 Auto Play: ON';
        } else {
            btnAutoplay.classList.remove('btn-success');
            btnAutoplay.classList.remove('autoplay-active');
            btnAutoplay.innerHTML = '🤖 Auto Play: OFF';
        }

        // Autopickup active class
        if (btnAutopickup) {
            if (game.isAutoPickup) {
                btnAutopickup.classList.add('btn-success');
                btnAutopickup.classList.add('autopickup-active');
                btnAutopickup.innerHTML = '🧲 Auto Pick Up: ON';
            } else {
                btnAutopickup.classList.remove('btn-success');
                btnAutopickup.classList.remove('autopickup-active');
                btnAutopickup.innerHTML = '🧲 Auto Pick Up: OFF';
            }
        }

        // Also update zoom text in UI
        if (txtZoomLvl) {
            txtZoomLvl.innerText = Math.round(game.cameraZoom * 100) + '%';
        }

        // Render equipment items
        renderEquipment();

        // Render inventory slots
        renderInventory();

        const btnExitPvp = document.getElementById('btn-exit-pvp');
        if (btnExitPvp) {
            btnExitPvp.style.display = game.gameMode === 'pvp_arena' ? 'inline-flex' : 'none';
        }
    }

    function updateStatusBarOnly() {
        // HP Bar
        const hpPerc = Math.max(0, (player.hp / player.maxHp) * 100);
        elHpBar.style.width = `${hpPerc}%`;
        elHpText.innerText = `${Math.ceil(player.hp)} / ${player.maxHp}`;

        // SP Bar
        const spPerc = Math.max(0, (player.sp / player.maxSp) * 100);
        elSpBar.style.width = `${spPerc}%`;
        elSpText.innerText = `${Math.ceil(player.sp)} / ${player.maxSp}`;

        // XP Bar
        const xpRequired = player.getExpToNextLevel();
        const xpPerc = Math.max(0, (player.exp / xpRequired) * 100);
        elXpBar.style.width = `${xpPerc}%`;
        elXpText.innerText = `${player.exp} / ${xpRequired} (${Math.round(xpPerc)}%)`;
    }

    function renderEquipment() {
        for (const slotName in player.equipment) {
            const item = player.equipment[slotName];
            const slotEl = document.getElementById(`equip-${slotName}`);
            
            // Clear content of slot elements except labeling text
            slotEl.innerHTML = '';
            slotEl.classList.remove('upgraded-green', 'upgraded-blue', 'upgraded-purple', 'upgraded-red', 'upgraded-gold', 'upgraded-electric', 'upgraded-redblack');
            
            if (item) {
                slotEl.classList.add('equip-item-active');
                slotEl.style.borderColor = item.getRarityColor();
                
                // Add upgrade glow class based on upgrade level
                if (item.upgradeLevel >= 30) slotEl.classList.add('upgraded-redblack');
                else if (item.upgradeLevel >= 16) slotEl.classList.add('upgraded-electric');
                else if (item.upgradeLevel === 15) slotEl.classList.add('upgraded-gold'); // +15 is GOLD
                else if (item.upgradeLevel >= 13) slotEl.classList.add('upgraded-gold');
                else if (item.upgradeLevel >= 10) slotEl.classList.add('upgraded-red');
                else if (item.upgradeLevel >= 7) slotEl.classList.add('upgraded-purple');
                else if (item.upgradeLevel >= 4) slotEl.classList.add('upgraded-blue');
                else if (item.upgradeLevel >= 1) slotEl.classList.add('upgraded-green');
                
                // Set unicode icons depending on item slots
                let icon = getSlotIcon(slotName);
                
                // Upgrade badge for equipment
                let equipUpgradeBadge = '';
                if (item.upgradeLevel > 0) {
                    equipUpgradeBadge = `<div class="equip-upgrade-badge" style="color: ${item.getUpgradeGlowColor() || '#4ade80'}">+${item.upgradeLevel}</div>`;
                }
                
                slotEl.innerHTML = `
                    <div class="equip-icon" style="color: ${item.getRarityColor()}">${icon}</div>
                    <div class="equip-slot-name" style="font-weight: 600; color: ${item.getRarityColor()}">${item.getDisplayName()}</div>
                    ${equipUpgradeBadge}
                `;

                // Add click listener to unequip immediately
                slotEl.onclick = () => {
                    if (player.unequipItem(slotName)) {
                        hideTooltip();
                        updateUI();
                    } else {
                        alert('Inventory is full!');
                    }
                };

                // Add Hover tooltip listeners
                slotEl.onmouseenter = (e) => showItemTooltip(e, item);
                slotEl.onmouseleave = hideTooltip;
            } else {
                slotEl.classList.remove('equip-item-active');
                slotEl.style.borderColor = 'rgba(255, 255, 255, 0.15)';
                slotEl.innerHTML = `
                    <div class="equip-icon" style="opacity: 0.35">${getSlotIcon(slotName)}</div>
                    <div class="equip-slot-name">${slotName}</div>
                `;
                slotEl.onclick = null;
                slotEl.onmouseenter = null;
                slotEl.onmouseleave = null;
            }
        }
    }

    function getSlotIcon(slot) {
        switch (slot) {
            case ITEM_SLOTS.HELM: return '🪖';
            case ITEM_SLOTS.ARMOR: return '🛡️';
            case ITEM_SLOTS.GLOVES: return '🧤';
            case ITEM_SLOTS.WEAPON: return '⚔️';
            case ITEM_SLOTS.RING: return '💍';
            case ITEM_SLOTS.PENDANT: return '📿';
            case 'consumable': return '📜';
            default: return '❓';
        }
    }

    function renderInventory() {
        const grid = document.getElementById('inventory-grid');
        grid.innerHTML = '';

        // Update page text
        if (txtPageNum) {
            txtPageNum.innerText = `Page ${player.inventoryPage + 1} / 20`;
        }

        // Update title inventory count
        document.getElementById('inventory-header-count').innerText = `(${player.inventory.length}/${player.maxInventorySlots})`;

        const pageOffset = player.inventoryPage * 24;

        // Build active inventory items for the current page
        for (let i = 0; i < 24; i++) {
            const slotEl = document.createElement('div');
            slotEl.className = 'inventory-slot';
            slotEl.style.position = 'relative'; // Ensure layout anchoring
            
            const slotIndex = pageOffset + i;
            const item = player.inventory[slotIndex];
            
            if (item) {
                slotEl.style.borderColor = item.getRarityColor();
                
                // Add upgrade glow class based on upgrade level
                if (item.upgradeLevel >= 30) slotEl.classList.add('upgraded-redblack');
                else if (item.upgradeLevel >= 16) slotEl.classList.add('upgraded-electric');
                else if (item.upgradeLevel === 15) slotEl.classList.add('upgraded-gold'); // +15 is GOLD
                else if (item.upgradeLevel >= 13) slotEl.classList.add('upgraded-gold');
                else if (item.upgradeLevel >= 10) slotEl.classList.add('upgraded-red');
                else if (item.upgradeLevel >= 7) slotEl.classList.add('upgraded-purple');
                else if (item.upgradeLevel >= 4) slotEl.classList.add('upgraded-blue');
                else if (item.upgradeLevel >= 1) slotEl.classList.add('upgraded-green');
                
                // Render slot icon and a small checkbox in the corner for fast-sell select
                const isChecked = selectedSellIndices.has(slotIndex) ? 'checked' : '';
                let upgradeBadgeHtml = '';
                if (item.upgradeLevel > 0) {
                    let badgeClass = '';
                    if (item.upgradeLevel >= 30) badgeClass = 'badge-redblack';
                    else if (item.upgradeLevel >= 16) badgeClass = 'badge-electric';
                    else if (item.upgradeLevel === 15) badgeClass = 'badge-gold';
                    else if (item.upgradeLevel >= 13) badgeClass = 'badge-gold';
                    else if (item.upgradeLevel >= 10) badgeClass = 'badge-red';
                    else if (item.upgradeLevel >= 7) badgeClass = 'badge-purple';
                    else if (item.upgradeLevel >= 4) badgeClass = 'badge-blue';
                    upgradeBadgeHtml = `<div class="upgrade-level-badge ${badgeClass}">+${item.upgradeLevel}</div>`;
                }
                slotEl.innerHTML = `
                    <span style="pointer-events: none;">${getSlotIcon(item.slot)}</span>
                    <input type="checkbox" class="item-select-chk" data-index="${slotIndex}" ${isChecked} style="position: absolute; top: 3px; right: 3px; margin: 0; cursor: pointer; z-index: 5; width: 14px; height: 14px;">
                    ${upgradeBadgeHtml}
                `;

                // Bind checkbox events (stop propagation so clicking the checkbox doesn't trigger openItemModal)
                const chk = slotEl.querySelector('.item-select-chk');
                chk.addEventListener('click', (e) => {
                    e.stopPropagation();
                });
                chk.addEventListener('change', (e) => {
                    const idx = parseInt(e.target.dataset.index);
                    if (e.target.checked) {
                        selectedSellIndices.add(idx);
                    } else {
                        selectedSellIndices.delete(idx);
                        if (chkSelectAll) chkSelectAll.checked = false;
                    }
                });

                // Add clickable item modal opener on the rest of the slot click
                slotEl.addEventListener('click', (e) => {
                    if (e.target.classList.contains('item-select-chk')) return;
                    openItemModal(slotIndex, item);
                });

                // Add hover tooltip
                slotEl.addEventListener('mouseenter', (e) => showItemTooltip(e, item));
                slotEl.addEventListener('mouseleave', hideTooltip);
            } else {
                // Empty inventory slot
                slotEl.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                slotEl.innerHTML = '';
            }
            grid.appendChild(slotEl);
        }
    }

    // Modal popup options
    function openItemModal(index, item) {
        if (game.isAutoPlay) return; // Prevent menu clicks during Auto Play
        
        selectedInventoryIndex = index;
        
        // Display name with upgrade level
        modalItemName.innerText = item.getDisplayName();
        modalItemName.style.color = item.getRarityColor();
        
        // Upgrade badge
        if (item.upgradeLevel > 0) {
            modalUpgradeBadge.innerText = `+${item.upgradeLevel}`;
            modalUpgradeBadge.classList.add('visible');
        } else {
            modalUpgradeBadge.classList.remove('visible');
        }
        
        let statsStr = `Rarity: ${item.rarity}<br>Type: ${item.slot.toUpperCase()}<br>Level Req: ${item.levelReq}`;
        if (item.baseAtk > 0) statsStr += `<br>Attack: +${item.baseAtk}`;
        if (item.baseDef > 0) statsStr += `<br>Defense: +${item.baseDef}`;
        
        if (item.options.length > 0) {
            statsStr += '<br><br><b>Random Options:</b>';
            item.options.forEach(opt => {
                statsStr += `<br>• ${opt.text}`;
            });
        }
        
        modalItemStats.innerHTML = statsStr;
        
        if (item.slot === 'consumable') {
            btnModalEquip.innerText = '✨ Use Card';
            if (modalUpgradeSection) modalUpgradeSection.style.display = 'none';
        } else {
            btnModalEquip.innerText = '⚡ Equip';
            if (modalUpgradeSection) modalUpgradeSection.style.display = 'block';
        }
        
        // --- Upgrade Section ---
        const isMaxed = item.upgradeLevel >= MAX_UPGRADE_LEVEL;
        
        // Update upgrade level display with color class
        modalUpgradeLevel.innerText = `+${item.upgradeLevel}`;
        modalUpgradeLevel.className = 'modal-upgrade-level';
        if (item.upgradeLevel >= 13) modalUpgradeLevel.classList.add('lvl-max');
        else if (item.upgradeLevel >= 10) modalUpgradeLevel.classList.add('lvl-elite');
        else if (item.upgradeLevel >= 7) modalUpgradeLevel.classList.add('lvl-high');
        
        if (isMaxed) {
            // Max level reached
            btnModalUpgrade.style.display = 'none';
            modalUpgradeCost.style.display = 'none';
            modalUpgradePreview.style.display = 'none';
            modalUpgradeMaxed.style.display = 'block';
        } else {
            btnModalUpgrade.style.display = 'block';
            modalUpgradeCost.style.display = 'block';
            modalUpgradePreview.style.display = 'block';
            modalUpgradeMaxed.style.display = 'none';
            
            // Show cost
            const cost = item.getUpgradeCost();
            modalUpgradeCostVal.innerText = cost.toLocaleString();
            
            // Disable button if not enough Zeny
            btnModalUpgrade.disabled = player.zen < cost;
            if (player.zen < cost) {
                btnModalUpgrade.innerText = '💰 Not Enough Zeny';
            } else {
                btnModalUpgrade.innerText = `⬆️ Upgrade to +${item.upgradeLevel + 1}`;
            }
            
            // Show stat preview comparison
            const preview = item.getUpgradePreview();
            let previewHtml = '';
            if (preview) {
                if (item._origBaseAtk > 0) {
                    previewHtml += `<div class="preview-stat"><span class="current-val">ATK: ${item.baseAtk}</span><span class="arrow">→</span><span class="new-val">${preview.newAtk}</span></div>`;
                }
                if (item._origBaseDef > 0) {
                    previewHtml += `<div class="preview-stat"><span class="current-val">DEF: ${item.baseDef}</span><span class="arrow">→</span><span class="new-val">${preview.newDef}</span></div>`;
                }
                if (item.options.length > 0) {
                    previewHtml += `<div class="preview-stat"><span class="current-val">Options Boost</span><span class="arrow">→</span><span class="new-val">+${preview.optionBoostPct}%</span></div>`;
                }
            }
            modalUpgradePreview.innerHTML = previewHtml || '<div style="color: var(--text-secondary); text-align: center;">No stat changes</div>';
        }
        
        modalOverlay.classList.add('active');
    }

    function hideModal() {
        modalOverlay.classList.remove('active');
        selectedInventoryIndex = null;
    }

    // Custom UI Notification banner
    function showSystemNotification(msg) {
        const notif = document.createElement('div');
        notif.style.position = 'fixed';
        notif.style.bottom = '20px';
        notif.style.right = '20px';
        notif.style.background = 'rgba(15, 23, 42, 0.9)';
        notif.style.border = '1px solid rgba(251, 191, 36, 0.5)';
        notif.style.borderRadius = '8px';
        notif.style.padding = '8px 16px';
        notif.style.zIndex = '1000';
        notif.style.color = '#fff';
        notif.style.fontSize = '12px';
        notif.style.animation = 'flash 1.5s forwards';
        notif.innerText = msg;
        
        document.body.appendChild(notif);
        setTimeout(() => {
            notif.remove();
        }, 3000);
    }

    // Tooltip trigger
    function showItemTooltip(e, item) {
        tooltip.innerHTML = '';
        
        let optionHtml = '';
        if (item.options.length > 0) {
            optionHtml = '<div class="tooltip-options">';
            item.options.forEach(opt => {
                let optClass = 'option-crit';
                if (opt.type === 'hpPercent') optClass = 'option-hp';
                if (opt.type === 'excelDmg') optClass = 'option-excel';
                if (opt.type === 'atkPercent') optClass = 'option-atk';
                optionHtml += `<div class="${optClass}">${opt.text}</div>`;
            });
            optionHtml += '</div>';
        }

        let statStr = '';
        if (item.baseAtk > 0) statStr += `<div class="tooltip-stat">Attack: +${item.baseAtk}</div>`;
        if (item.baseDef > 0) statStr += `<div class="tooltip-stat">Defense: +${item.baseDef}</div>`;

        let upgradeStr = '';
        if (item.upgradeLevel > 0) {
            const glowColor = item.getUpgradeGlowColor() || '#4ade80';
            upgradeStr = `<div class="tooltip-stat" style="color: ${glowColor}; font-weight: 900;">Upgrade: +${item.upgradeLevel}</div>`;
        }

        tooltip.innerHTML = `
            <div class="tooltip-title" style="color: ${item.getRarityColor()}">${item.getDisplayName()}</div>
            <div class="tooltip-type">${item.rarity} ${item.slot}</div>
            ${upgradeStr}
            ${statStr}
            <div class="tooltip-stat" style="color: #cbd5e1">Required Lv: ${item.levelReq}</div>
            ${optionHtml}
        `;
        
        tooltip.style.display = 'block';
        positionTooltip(e);
    }

    function positionTooltip(e) {
        const mouseX = e.pageX;
        const mouseY = e.pageY;
        
        // Offset
        const tooltipW = tooltip.offsetWidth;
        const tooltipH = tooltip.offsetHeight;
        
        let tx = mouseX + 15;
        let ty = mouseY + 15;
        
        // Prevent going offscreen
        if (tx + tooltipW > window.innerWidth + window.pageXOffset) {
            tx = mouseX - tooltipW - 15;
        }
        if (ty + tooltipH > window.innerHeight + window.pageYOffset) {
            ty = mouseY - tooltipH - 15;
        }
        
        tooltip.style.left = `${tx}px`;
        tooltip.style.top = `${ty}px`;
    }

    function hideTooltip() {
        tooltip.style.display = 'none';
    }

    // Keep tooltip tracking cursor
    document.addEventListener('mousemove', (e) => {
        if (tooltip.style.display === 'block') {
            positionTooltip(e);
        }
    });

    // WebGL Controls Binding
    const chkMaster = document.getElementById('chk-webgl-master');
    const chkCrt = document.getElementById('chk-webgl-crt');
    const chkBloom = document.getElementById('chk-webgl-bloom');
    const chkWeather = document.getElementById('chk-webgl-weather');
    const chkAuras = document.getElementById('chk-webgl-auras');
    const chkShockwaves = document.getElementById('chk-webgl-shockwaves');

    const updateWebGLSettings = () => {
        if (game.webgl) {
            // Enforce false and disable controls if WebGL context is not active
            if (!game.webgl.gl) {
                game.webgl.isEnabled = false;
                if (chkMaster) {
                    chkMaster.checked = false;
                    chkMaster.disabled = true;
                }
                return;
            }
            game.webgl.isEnabled = chkMaster ? chkMaster.checked : true;
            game.webgl.isCrtEnabled = chkCrt ? chkCrt.checked : true;
            game.webgl.isBloomEnabled = chkBloom ? chkBloom.checked : true;
            game.webgl.isWeatherEnabled = chkWeather ? chkWeather.checked : true;
            game.webgl.isAuraEnabled = chkAuras ? chkAuras.checked : true;
            game.webgl.isShockwaveEnabled = chkShockwaves ? chkShockwaves.checked : true;
        }
    };

    [chkMaster, chkCrt, chkBloom, chkWeather, chkAuras, chkShockwaves].forEach(chk => {
        if (chk) {
            chk.addEventListener('change', updateWebGLSettings);
        }
    });

    // Run first UI layout fill and align webgl
    updateWebGLSettings();
    updateUI();

    // Main running game loop with variable Delta Time (dt)
    let lastTime = 0;

    function updateCooldowns() {
        const quickcastIdMap = {
            thunder: 'btn-skill-thunder',
            sword_shield: 'btn-skill-shield',
            evil_spirit: 'btn-skill-spirit',
            meteors: 'btn-skill-meteors',
            duplicate: 'btn-skill-duplicate',
            power_up: 'btn-skill-powerup'
        };

        const labelMap = {
            thunder: '⚡ Thunder (15 SP)',
            sword_shield: '⚔️ Shield (20 SP)',
            evil_spirit: '👻 Spirit (25 SP)',
            meteors: '☄️ Meteor (35 SP)',
            duplicate: '👥 Clones (50 SP)',
            power_up: '🔥 Power Up (30 SP)'
        };

        const keyHintMap = {
            thunder: '1',
            sword_shield: '2',
            evil_spirit: '3',
            meteors: '4',
            duplicate: '5',
            power_up: '6'
        };

        for (const skillId in quickcastIdMap) {
            const cd = game.skillCooldowns[skillId] || 0;
            const cdText = cd > 0 ? `${cd.toFixed(1)}s` : '';
            
            const btnMain = document.getElementById(quickcastIdMap[skillId]);
            if (btnMain) {
                if (cd > 0) {
                    btnMain.disabled = true;
                    const emoji = labelMap[skillId].split(' ')[0];
                    btnMain.innerText = `${emoji} Cooldown (${cdText})`;
                    btnMain.style.opacity = '0.6';
                } else {
                    btnMain.disabled = false;
                    btnMain.innerText = labelMap[skillId];
                    btnMain.style.opacity = '1.0';
                }
            }

            const btnSidebar = document.getElementById(`btn-use-skill-${skillId}`);
            if (btnSidebar) {
                if (cd > 0) {
                    btnSidebar.disabled = true;
                    btnSidebar.innerText = cdText;
                    btnSidebar.style.opacity = '0.6';
                } else {
                    btnSidebar.disabled = false;
                    btnSidebar.innerText = `Cast (${keyHintMap[skillId]})`;
                    btnSidebar.style.opacity = '1.0';
                }
            }
        }

        const slots = document.querySelectorAll('.auto-skill-slot');
        slots.forEach(slot => {
            const index = parseInt(slot.getAttribute('data-slot-index'));
            const skillId = game.autoPlaySkillQueue[index];
            let cdText = '';
            
            if (skillId) {
                const cd = game.skillCooldowns[skillId] || 0;
                if (cd > 0) {
                    cdText = `${cd.toFixed(1)}s`;
                }
            }
            
            let cdOverlay = slot.querySelector('.auto-skill-slot-cooldown');
            if (cdText) {
                if (!cdOverlay) {
                    cdOverlay = document.createElement('div');
                    cdOverlay.className = 'auto-skill-slot-cooldown';
                    slot.appendChild(cdOverlay);
                }
                cdOverlay.innerText = cdText;
                cdOverlay.style.display = 'flex';
            } else {
                if (cdOverlay) {
                    cdOverlay.style.display = 'none';
                }
            }
        });
    }

    function gameLoop(timestamp) {
        if (!lastTime) lastTime = timestamp;
        let dt = (timestamp - lastTime) / 1000;
        
        // Cap dt to 0.1s to avoid physics breaks or catch-up spirals
        if (dt > 0.1) dt = 0.1;
        
        lastTime = timestamp;

        try {
            game.update(dt);
        } catch (e) {
            console.error('Game update error:', e);
            const d = document.getElementById('debug-error-boundary') || document.createElement('div');
            d.id = 'debug-error-boundary';
            d.style.cssText = 'position:fixed;top:0;left:0;width:100%;background:#ef4444;color:#fff;padding:15px;z-index:99999;font:13px monospace;white-space:pre-wrap';
            d.innerText = '[UPDATE ERROR] ' + e.message + '\n' + (e.stack || '');
            if (!d.parentNode) document.body.appendChild(d);
        }
        try {
            game.draw();
        } catch (e) {
            console.error('Game draw error:', e);
            const d = document.getElementById('debug-error-boundary') || document.createElement('div');
            d.id = 'debug-error-boundary';
            d.style.cssText = 'position:fixed;top:0;left:0;width:100%;background:#ef4444;color:#fff;padding:15px;z-index:99999;font:13px monospace;white-space:pre-wrap';
            d.innerText = '[DRAW ERROR] ' + e.message + '\n' + (e.stack || '');
            if (!d.parentNode) document.body.appendChild(d);
        }
        updateCooldowns();
        
        requestAnimationFrame(gameLoop);
    }

    requestAnimationFrame(gameLoop);

    let hiddenIntervalId = null;
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (!hiddenIntervalId) {
                let lastHiddenTime = performance.now();
                hiddenIntervalId = setInterval(() => {
                    const now = performance.now();
                    let dt = (now - lastHiddenTime) / 1000;
                    if (dt > 0.1) dt = 0.1;
                    lastHiddenTime = now;
                    try {
                        game.update(dt);
                    } catch (e) {
                        console.error('Game update error (hidden):', e);
                    }
                    updateCooldowns();
                }, 1000 / 60);
            }
        } else {
            if (hiddenIntervalId) {
                clearInterval(hiddenIntervalId);
                hiddenIntervalId = null;
            }
            lastTime = performance.now();
        }
    });
});
