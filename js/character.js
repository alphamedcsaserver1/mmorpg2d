// Character Management for Ragnarok Leveling MMORPG

class CharacterStats {
    constructor(baseLevel = 1, stats = { str: 10, agi: 10, vit: 10, dex: 10, luk: 10, int: 10 }) {
        this.base_level = baseLevel;
        this.str = stats.str || 10;
        this.agi = stats.agi || 10;
        this.vit = stats.vit || 10;
        this.dex = stats.dex || 10;
        this.luk = stats.luk || 10;
        this.int = stats.int || 10;
    }

    get attackSpeed() {
        return 200 - (this.agi * 1.5) + (this.dex * 0.2); 
    }

    get criticalRate() {
        return this.luk * 0.3; // LUK for critical chance
    }
}

class Character {
    constructor() {
        this.reset();
    }

    reset() {
        this.name = 'Ragnarok Hero';
        this.level = 1;
        this.job = 'Novice';
        this.exp = 0;
        this.zen = 100;
        this.statPoints = 0;
        this.claimedFreePoints = false;

        // Base attributes
        this.baseStats = {
            str: 10, // Increases physical attack
            agi: 10, // Increases attack speed (reduces attack delay)
            vit: 10, // Increases HP and HP regen
            dex: 10, // Increases hit rate and small attack
            luk: 10, // Increases critical strike rate
            int: 10  // Increases Magic Damage (MATK), skill damage & SP
        };

        // Equipment slots
        this.equipment = {
            [ITEM_SLOTS.HELM]: null,
            [ITEM_SLOTS.ARMOR]: null,
            [ITEM_SLOTS.GLOVES]: null,
            [ITEM_SLOTS.WEAPON]: null,
            [ITEM_SLOTS.RING]: null,
            [ITEM_SLOTS.PENDANT]: null
        };

        this.inventory = [];
        this.maxInventorySlots = 480; // 24 slots * 20 pages
        this.inventoryPage = 0;

        // Combat state
        this.hp = 200;
        this.sp = 50;
        this.activeBuffs = {
            power_up: 0
        };
        this.pvpStage = 1;
        this.pvpRank = 1000;
        this.activeExpBoostPercent = 0;
        this.activeExpBoostTimer = 0;
        
        // Calculated final stats
        this.maxHp = 200;
        this.maxSp = 50;
        this.attack = 20;
        this.magicDamage = 20;
        this.defense = 5;
        this.critRate = 5;      // In percent (starts at 5%)
        this.excelRate = 5;     // In percent (starts at 5%)
        this.excelDmgMult = 2.0; // Excellent damage base multiplier (200%)
        this.attackSpeed = 100; // Attack speed score (impacts delay)
        
        this.calculateStats();
        this.hp = this.maxHp;
        this.sp = this.maxSp;
    }

    getExpToNextLevel() {
        // Experience curve: Level 1 -> 100, Level 10 -> ~2000, Level 50 -> ~25000
        return Math.round(80 * Math.pow(this.level, 1.4) + this.level * 20);
    }

    gainEXP(amount) {
        const bonusMult = 1 + (this.activeExpBoostPercent || 0) / 100;
        const gained = Math.round((Number(amount) || 0) * bonusMult);
        this.exp += gained;
        let leveledUp = false;
        while (this.exp >= this.getExpToNextLevel()) {
            this.exp -= this.getExpToNextLevel();
            this.level++;
            this.statPoints += 5; // 5 stat points per level
            leveledUp = true;
            
            // Check for automatic class upgrades based on levels
            this.updateJobClass();
        }
        this.calculateStats();
        if (leveledUp) {
            this.hp = this.maxHp;
            this.sp = this.maxSp;
        }
        return leveledUp;
    }

    useExpCard() {
        const rolls = [5, 10, 15, 20];
        const boost = rolls[Math.floor(Math.random() * rolls.length)];
        this.activeExpBoostPercent = (this.activeExpBoostPercent || 0) + boost;
        this.activeExpBoostTimer = 3600; // 1 Hour (3600 seconds)
        return boost;
    }

    updateJobClass() {
        if (this.level >= 50 && this.job !== 'Lord Knight') {
            this.job = 'Lord Knight';
        } else if (this.level >= 30 && this.level < 50 && this.job !== 'Knight') {
            this.job = 'Knight';
        } else if (this.level >= 10 && this.level < 30 && this.job === 'Novice') {
            this.job = 'Swordsman';
        }
    }

    gainZen(amount) {
        this.zen += Math.round(amount);
    }

    distributeStat(statName, points = 1) {
        points = Math.max(1, Math.round(Number(points) || 1));
        if (this.statPoints >= points && this.baseStats[statName] !== undefined) {
            this.baseStats[statName] += points;
            this.statPoints -= points;
            this.calculateStats();
            // Scaling HP when distributing VIT
            if (statName === 'vit') {
                const prevMaxHp = this.maxHp;
                this.calculateStats();
                this.hp += (this.maxHp - prevMaxHp); // Heal the added HP
            }
            return true;
        }
        return false;
    }

    resetStats() {
        // Calculate total points invested (each stat above base 10)
        let totalRefunded = 0;
        for (const stat in this.baseStats) {
            const invested = this.baseStats[stat] - 10;
            if (invested > 0) {
                totalRefunded += invested;
                this.baseStats[stat] = 10;
            }
        }
        this.statPoints += totalRefunded;
        this.calculateStats();
        this.hp = this.maxHp;
        this.sp = this.maxSp;
        return totalRefunded;
    }

    calculateStats() {
        // Instantiate modular CharacterStats
        this.stats = new CharacterStats(this.level, this.baseStats);

        // 1. Calculate bases
        const baseMaxHp = 150 + (this.level * 15) + (this.baseStats.vit * 12);
        const baseMaxSp = 30 + (this.level * 3) + (this.baseStats.int * 2);
        
        let baseAtk = 10 + (this.level * 1.5) + (this.baseStats.str * 2.5) + (this.baseStats.dex * 0.5);
        let baseDef = 2 + (this.level * 0.5) + (this.baseStats.vit * 0.8);
        
        let critRateBonus = this.stats.criticalRate; 
        let excelRateBonus = 3 + (this.baseStats.int * 0.1); // 1% per 10 INT
        let excelDmgMultBonus = 2.0; // Base excellent damage is 2.0x (Excellent damage +200%)
        let critDmgMultBonus = 1.5;  // Base critical damage is 1.5x (Critical damage +150%)
        let flatAtkBonus = 0;
        let aspdMultiplier = 1.0;

        let hpMultiplier = 1.0;
        let atkMultiplier = 1.0;
        let speedBonus = this.baseStats.agi * 1.5; // Agility increases attack speed

        // 2. Add flat items stats and calculate multipliers
        for (const slot in this.equipment) {
            const item = this.equipment[slot];
            if (item) {
                baseAtk += Number(item.baseAtk) || 0;
                baseDef += Number(item.baseDef) || 0;

                // Process random options
                if (item.options) {
                    item.options.forEach(opt => {
                        const optVal = Number(opt.value) || 0;
                        if (opt.type === 'critRate') {
                            critRateBonus += optVal; // +10% Critical Rate
                        } else if (opt.type === 'hpPercent') {
                            hpMultiplier += (optVal / 100); // HP +50% -> +0.5 multiplier
                        } else if (opt.type === 'excelDmg') {
                            // Excellent Damage +20% (increases excellent damage multiplier and chance)
                            excelDmgMultBonus += (optVal / 100); // e.g. +0.2 to multiplier
                            excelRateBonus += 8; // Grant +8% excellent strike rate
                        } else if (opt.type === 'atkPercent') {
                            atkMultiplier += (optVal / 100); // Attack +200% -> +2.0 multiplier
                        } else if (opt.type === 'excelDmgPercent') {
                            excelDmgMultBonus += (optVal / 100); // Excellent damage +100% -> +1.0 multiplier
                            excelRateBonus += 20; // Boost Excellent rate
                        } else if (opt.type === 'critDmgPercent') {
                            critDmgMultBonus += (optVal / 100); // Critical damage +50% -> +0.5 multiplier
                            critRateBonus += 15; // Boost critical rate
                        } else if (opt.type === 'flatAtk') {
                            flatAtkBonus += optVal; // Physical damage +3000
                        } else if (opt.type === 'aspdPercent') {
                            aspdMultiplier += (optVal / 100); // Attack speed +300% -> +3.0 multiplier
                        }
                    });
                }
            }
        }

        // 3. Final calculations
        this.maxHp = Math.round(baseMaxHp * hpMultiplier);
        this.maxSp = Math.round(baseMaxSp);
        this.attack = Math.round(baseAtk * atkMultiplier) + flatAtkBonus;
        if (this.activeBuffs && this.activeBuffs.power_up > 0) {
            this.attack *= 2; // Doubled physical damage
        }
        this.magicDamage = Math.round((this.baseStats.int * 3.5) + (this.level * 1.5));
        this.defense = Math.round(baseDef);
        this.critRate = Math.min(75, Math.round(critRateBonus)); // Cap Crit Rate at 75%
        this.excelRate = Math.min(50, Math.round(excelRateBonus)); // Cap Excellent Rate at 50%
        this.excelDmgMult = excelDmgMultBonus;
        this.critDmgMult = critDmgMultBonus; // Save critical multiplier!
        this.evadeRate = Math.min(75, Math.round(5 + this.baseStats.agi * 0.15)); // Flee / Evade rate Cap at 75%
        
        // Attack speed score (determines attack delay in frames) — cap at 600
        const mappedAspd = 100 + (200 - this.stats.attackSpeed) * 2.5;
        this.attackSpeed = Math.min(600, Math.max(100, Math.round(mappedAspd * aspdMultiplier)));

        // Calculate dynamic PvP Rank
        this.pvpRank = Math.max(1, 500 - (this.pvpStage - 1) * 12 - Math.floor(this.level / 2) - Math.floor(this.zen / 500000));
    }

    equipItem(itemIndex) {
        if (itemIndex < 0 || itemIndex >= this.inventory.length) return false;
        const item = this.inventory[itemIndex];

        // Check level requirement
        if (this.level < item.levelReq) {
            return false;
        }

        // Remove item from inventory
        this.inventory.splice(itemIndex, 1);

        // If something was already equipped in that slot, unequip it
        const slot = item.slot;
        const oldEquip = this.equipment[slot];
        if (oldEquip) {
            this.inventory.push(oldEquip);
        }

        // Place in slot
        this.equipment[slot] = item;
        this.calculateStats();
        
        // Ensure HP/SP doesn't overflow
        this.hp = Math.min(this.hp, this.maxHp);
        this.sp = Math.min(this.sp, this.maxSp);
        return true;
    }

    unequipItem(slot) {
        const item = this.equipment[slot];
        if (!item) return false;

        // Check inventory space
        if (this.inventory.length >= this.maxInventorySlots) {
            return false; // Inventory full
        }

        this.equipment[slot] = null;
        this.inventory.push(item);
        this.calculateStats();

        // Adjust health if needed
        this.hp = Math.min(this.hp, this.maxHp);
        this.sp = Math.min(this.sp, this.maxSp);
        return true;
    }

    sellItem(itemIndex) {
        if (itemIndex < 0 || itemIndex >= this.inventory.length) return false;
        const item = this.inventory[itemIndex];
        
        // Calculate price based on item level and rarity
        let price = item.levelReq * 15 + 10;
        if (item.rarity === 'RARE') price *= 2;
        else if (item.rarity === 'EPIC') price *= 5;
        else if (item.rarity === 'EXCELLENT') price *= 12;

        // Upgraded items sell for more (+50% per upgrade level)
        if (item.upgradeLevel > 0) {
            price = Math.round(price * (1 + item.upgradeLevel * 0.5));
        }

        this.zen += Math.round(price);
        this.inventory.splice(itemIndex, 1);
        return true;
    }

    regenerate(ticks) {
        // Passive regeneration: HP based on VIT, SP based on INT
        const hpRegen = (1 + this.baseStats.vit * 0.15) * ticks * 0.1;
        const spRegen = (0.5 + this.baseStats.int * 0.1) * ticks * 0.1;

        this.hp = Math.min(this.maxHp, this.hp + hpRegen);
        this.sp = Math.min(this.maxSp, this.sp + spRegen);
    }

    async saveCharacter() {
        // Helper to serialize item including upgrade data
        const serializeItem = (item) => {
            if (!item) return null;
            return {
                name: item.name,
                slot: item.slot,
                rarity: item.rarity,
                baseAtk: item.baseAtk,
                baseDef: item.baseDef,
                levelReq: item.levelReq,
                options: item.options,
                upgradeLevel: item.upgradeLevel || 0,
                _origBaseAtk: item._origBaseAtk,
                _origBaseDef: item._origBaseDef,
                _origOptions: item._origOptions
            };
        };

        const serializedEquipment = {};
        for (const slot in this.equipment) {
            serializedEquipment[slot] = serializeItem(this.equipment[slot]);
        }

        const data = {
            name: this.name,
            level: this.level,
            job: this.job,
            exp: this.exp,
            zen: this.zen,
            statPoints: this.statPoints,
            baseStats: this.baseStats,
            equipment: serializedEquipment,
            inventory: this.inventory.map(item => serializeItem(item)),
            hp: this.hp,
            sp: this.sp,
            claimedFreePoints: this.claimedFreePoints,
            inventoryPage: this.inventoryPage,
            pvpStage: this.pvpStage,
            activeExpBoostPercent: this.activeExpBoostPercent || 0,
            activeExpBoostTimer: this.activeExpBoostTimer || 0
        };
        await GameDB.set('ro_leveling_character', data);
    }

    async loadCharacter() {
        try {
            // Try loading from IndexedDB first
            let data = await GameDB.get('ro_leveling_character');
            
            // Fallback & Migration: if not in IndexedDB, check localStorage
            if (!data) {
                const rawData = localStorage.getItem('ro_leveling_character');
                if (rawData) {
                    try {
                        data = JSON.parse(rawData);
                        // Save it to IndexedDB to migrate
                        await GameDB.set('ro_leveling_character', data);
                        console.log("Migrated character save data from localStorage to IndexedDB");
                    } catch (e) {
                        console.error('Failed to parse localStorage data', e);
                    }
                }
            }

            if (!data) return false;

            this.name = data.name || 'Ragnarok Hero';
            this.level = data.level || 1;
            this.job = data.job || 'Novice';
            this.exp = data.exp || 0;
            this.zen = data.zen || 0;
            this.statPoints = data.statPoints || 0;
            this.baseStats = data.baseStats || { str: 10, agi: 10, vit: 10, dex: 10, luk: 10, int: 10 };
            this.claimedFreePoints = data.claimedFreePoints || false;
            this.inventoryPage = data.inventoryPage || 0;
            this.pvpStage = data.pvpStage || 1;
            this.activeExpBoostPercent = data.activeExpBoostPercent || 0;
            this.activeExpBoostTimer = data.activeExpBoostTimer || 0;
            
            // Re-instantiate items
            for (const slot in this.equipment) {
                this.equipment[slot] = recreateItem(data.equipment[slot]);
            }

            this.inventory = (data.inventory || []).map(itemData => recreateItem(itemData));
            this.calculateStats();

            this.hp = data.hp !== undefined ? Math.min(data.hp, this.maxHp) : this.maxHp;
            this.sp = data.sp !== undefined ? Math.min(data.sp, this.maxSp) : this.maxSp;
            return true;
        } catch (e) {
            console.error('Failed to load character data', e);
            return false;
        }
    }

    hasCompleteSet15() {
        const slots = ['helm', 'armor', 'gloves', 'weapon', 'ring', 'pendant'];
        for (const slot of slots) {
            const item = this.equipment[slot];
            if (!item || item.upgradeLevel < 15) {
                return false;
            }
        }
        return true;
    }
}
