// Items and Drop System for Ragnarok Leveling MMORPG

const ITEM_SLOTS = {
    HELM: 'helm',
    ARMOR: 'armor',
    GLOVES: 'gloves',
    WEAPON: 'weapon',
    RING: 'ring',
    PENDANT: 'pendant'
};

const RARITIES = {
    COMMON: { name: 'Common', color: '#b0b0b0', maxOptions: 0 },
    RARE: { name: 'Rare', color: '#3b82f6', maxOptions: 1 },
    EPIC: { name: 'Epic', color: '#a855f7', maxOptions: 2 },
    EXCELLENT: { name: 'Excellent', color: '#10b981', maxOptions: 3 }
};

// Possible random options as requested
const RANDOM_OPTIONS_POOL = [
    { type: 'critRate', text: 'Critical Rate +10%', value: 10, weight: 25 },
    { type: 'hpPercent', text: 'HP +50%', value: 50, weight: 25 },
    { type: 'excelDmg', text: 'Excellent Damage +20%', value: 20, weight: 25 },
    { type: 'atkPercent', text: 'Attack +200%', value: 200, weight: 25 }
];

// Super options pool for Level 50+ maps
const SUPER_OPTIONS_POOL = [
    { type: 'excelDmgPercent', text: 'Excellent Damage +100%', value: 100 },
    { type: 'critDmgPercent', text: 'Critical Damage +50%', value: 50 },
    { type: 'flatAtk', text: 'Physical Damage +3000', value: 3000 },
    { type: 'aspdPercent', text: 'Attack Speed +300%', value: 300 }
];

const ITEM_NAMES_BY_SLOT = {
    [ITEM_SLOTS.HELM]: [
        { name: 'Novice Hat', minLvl: 1 },
        { name: 'Circlet', minLvl: 10 },
        { name: 'Goggles', minLvl: 20 },
        { name: 'Magician Hat', minLvl: 30 },
        { name: 'Corsair Hat', minLvl: 40 },
        { name: 'Majestic Goat', minLvl: 50 },
        { name: 'Lord Crown', minLvl: 60 }
    ],
    [ITEM_SLOTS.ARMOR]: [
        { name: 'Cotton Shirt', minLvl: 1 },
        { name: 'Adventure Suit', minLvl: 10 },
        { name: 'Tights', minLvl: 20 },
        { name: 'Silver Robe', minLvl: 30 },
        { name: 'Chain Mail', minLvl: 40 },
        { name: 'Plate Mail', minLvl: 50 },
        { name: 'Valkyrie Armor', minLvl: 65 }
    ],
    [ITEM_SLOTS.GLOVES]: [
        { name: 'Cotton Gloves', minLvl: 1 },
        { name: 'Leather Gloves', minLvl: 10 },
        { name: 'Bracer', minLvl: 20 },
        { name: 'Wrist Band', minLvl: 30 },
        { name: 'Gauntlets', minLvl: 45 },
        { name: 'Valkyrie Gauntlets', minLvl: 60 }
    ],
    [ITEM_SLOTS.WEAPON]: [
        { name: 'Novice Cutter', minLvl: 1 },
        { name: 'Main Gauche', minLvl: 10 },
        { name: 'Gradius', minLvl: 20 },
        { name: 'Saber', minLvl: 30 },
        { name: 'Frostbite Rapier', minLvl: 35 },
        { name: 'Katana', minLvl: 40 },
        { name: 'Excalibur', minLvl: 45 },
        { name: 'Two-Handed Sword', minLvl: 50 },
        { name: 'Dragon Slayer', minLvl: 55 },
        { name: 'Muramasa', minLvl: 60 },
        { name: 'Demonic Cleaver', minLvl: 65 },
        { name: 'Staff of Destruction', minLvl: 70 },
        { name: 'Executioner Greatsword', minLvl: 75 },
        { name: 'Stormbringer Greatsword', minLvl: 50 },
        { name: 'Soul Reaper Katana', minLvl: 58 },
        { name: 'Vulcan Flame Cleaver', minLvl: 66 },
        { name: 'Void Star Blade', minLvl: 75 },
        { name: 'Astral Heavens Archblade', minLvl: 80 }
    ],
    [ITEM_SLOTS.RING]: [
        { name: 'Clip', minLvl: 1 },
        { name: 'Copper Ring', minLvl: 15 },
        { name: 'Silver Ring', minLvl: 30 },
        { name: 'Ruby Ring', minLvl: 45 },
        { name: 'Ring of Resonance', minLvl: 60 }
    ],
    [ITEM_SLOTS.PENDANT]: [
        { name: 'Necklace', minLvl: 1 },
        { name: 'Matyr Leash', minLvl: 15 },
        { name: 'Brooch', minLvl: 30 },
        { name: 'Glove Pendant', minLvl: 45 },
        { name: 'Pendant of Harmony', minLvl: 60 }
    ]
};

// Maximum upgrade level (virtually unlimited)
const MAX_UPGRADE_LEVEL = 999999;

class Item {
    constructor(name, slot, rarity, baseAtk, baseDef, levelReq, options = [], upgradeLevel = 0) {
        this.id = 'item_' + Math.random().toString(36).substr(2, 9);
        this.name = name;
        this.slot = slot;
        this.rarity = rarity; // 'COMMON', 'RARE', 'EPIC', 'EXCELLENT'
        this.baseAtk = baseAtk;
        this.baseDef = baseDef;
        this.levelReq = levelReq;
        this.options = options || []; // array of options like {type: 'critRate', text: 'Critical Rate +10%', value: 10}
        this.upgradeLevel = upgradeLevel || 0; // +0 to +1000+
        // Store original base values for upgrade calculations
        this._origBaseAtk = baseAtk;
        this._origBaseDef = baseDef;
        this._origOptions = JSON.parse(JSON.stringify(options || []));
        // Apply existing upgrade level on construction
        if (this.upgradeLevel > 0) {
            this._applyUpgradeStats();
        }
    }

    // Get the display name with upgrade level suffix
    getDisplayName() {
        if (this.upgradeLevel > 0) {
            return `${this.name} +${this.upgradeLevel}`;
        }
        return this.name;
    }

    // Calculate Zeny cost for next upgrade
    getUpgradeCost() {
        if (this.upgradeLevel >= MAX_UPGRADE_LEVEL) return Infinity;
        const nextLevel = this.upgradeLevel + 1;
        let baseCost = (this.levelReq + 1) * 100;
        const rarityMult = this.rarity === 'EXCELLENT' ? 5 : this.rarity === 'EPIC' ? 3 : this.rarity === 'RARE' ? 2 : 1;
        
        // Exponential scaling up to level 40, capped at a moderate multiplier to avoid Infinity.
        // Above level 40, add a linear cost increment.
        const levelMult = Math.pow(1.45, Math.min(40, nextLevel));
        let cost = Math.round(baseCost * rarityMult * levelMult);
        
        if (nextLevel > 40) {
            cost += (nextLevel - 40) * 500000;
        }
        
        return Math.min(2000000000, cost); // Cap cost at 2 Billion Zeny to keep upgrades achievable
    }

    // Get a preview of stats at the next upgrade level
    getUpgradePreview() {
        if (this.upgradeLevel >= MAX_UPGRADE_LEVEL) return null;
        const nextLevel = this.upgradeLevel + 1;
        const atkBoost = Math.round(this._origBaseAtk * 0.15 * nextLevel);
        const defBoost = Math.round(this._origBaseDef * 0.15 * nextLevel);
        const optionBoostPct = nextLevel * 8; // 8% per level
        return {
            newAtk: this._origBaseAtk + atkBoost,
            newDef: this._origBaseDef + defBoost,
            optionBoostPct: optionBoostPct
        };
    }

    // Perform upgrade: returns true on success
    upgrade(player) {
        if (this.upgradeLevel >= MAX_UPGRADE_LEVEL) return false;
        const cost = this.getUpgradeCost();
        if (player.zen < cost) return false;

        player.zen -= cost;
        this.upgradeLevel++;
        this._applyUpgradeStats();
        return true;
    }

    // Internal: recalculate stats based on current upgrade level
    _applyUpgradeStats() {
        const lvl = this.upgradeLevel;
        // Boost base atk/def by 15% per upgrade level (additive from original)
        this.baseAtk = this._origBaseAtk + Math.round(this._origBaseAtk * 0.15 * lvl);
        this.baseDef = this._origBaseDef + Math.round(this._origBaseDef * 0.15 * lvl);

        // Boost option values by 8% per upgrade level
        const optBoostMult = 1 + (lvl * 0.08);
        this.options = this._origOptions.map(origOpt => {
            const newVal = Math.round(origOpt.value * optBoostMult);
            // Rebuild the text to reflect new value
            const newText = origOpt.text.replace(/[\d,]+/, newVal.toLocaleString());
            return {
                type: origOpt.type,
                text: newText,
                value: newVal
            };
        });
    }

    getOptionText() {
        return this.options.map(opt => opt.text).join(', ');
    }

    getRarityColor() {
        if (this.upgradeLevel >= 30) return '#ef4444'; // Red for Red and Black combo
        if (this.upgradeLevel === 15) return '#fbbf24'; // Gold
        return RARITIES[this.rarity].color;
    }

    // Get upgrade glow color (for visual enhancement at high upgrade levels)
    getUpgradeGlowColor() {
        if (this.upgradeLevel >= 30) return '#ef4444'; // Red & Black combo
        if (this.upgradeLevel === 15) return '#fbbf24'; // Gold
        if (this.upgradeLevel >= 13) return '#fbbf24'; // Gold glow +13-14
        if (this.upgradeLevel >= 10) return '#ef4444'; // Red glow +10-12
        if (this.upgradeLevel >= 7) return '#a855f7';  // Purple glow +7-9
        if (this.upgradeLevel >= 4) return '#3b82f6';  // Blue glow +4-6
        if (this.upgradeLevel >= 1) return '#22c55e';  // Green glow +1-3
        return null;
    }
}

// Function to generate an item
function generateRandomItem(level, mapLevel = 1) {
    // Pick a slot
    const slots = Object.values(ITEM_SLOTS);
    const slot = slots[Math.floor(Math.random() * slots.length)];

    // Get item templates for this slot available at or below this level
    const templates = ITEM_NAMES_BY_SLOT[slot].filter(t => t.minLvl <= level);
    // Pick the highest level template or random template from available
    const template = templates.length > 0 ? templates[Math.floor(Math.random() * templates.length)] : ITEM_NAMES_BY_SLOT[slot][0];

    // Determine rarity based on probability
    // Common: 60%, Rare: 25%, Epic: 10%, Excellent: 5%
    const randRarity = Math.random() * 100;
    let rarity = 'COMMON';
    if (randRarity < 8) {
        rarity = 'EXCELLENT';
    } else if (randRarity < 20) {
        rarity = 'EPIC';
    } else if (randRarity < 45) {
        rarity = 'RARE';
    }

    // Base attack/defense scaling with level
    let baseAtk = 0;
    let baseDef = 0;
    
    if (slot === ITEM_SLOTS.WEAPON) {
        baseAtk = Math.round((level * 3) + Math.random() * 5 + 5);
    } else if (slot === ITEM_SLOTS.ARMOR) {
        baseDef = Math.round((level * 2) + Math.random() * 3 + 4);
    } else if (slot === ITEM_SLOTS.HELM) {
        baseDef = Math.round((level * 1) + Math.random() * 2 + 2);
    } else if (slot === ITEM_SLOTS.GLOVES) {
        baseDef = Math.round((level * 0.8) + Math.random() * 2 + 1);
        baseAtk = Math.round((level * 0.5) + 1);
    } else if (slot === ITEM_SLOTS.RING || slot === ITEM_SLOTS.PENDANT) {
        // Accessories have small base stats but can trigger high options
        baseAtk = Math.round(level * 0.2);
        baseDef = Math.round(level * 0.1);
    }

    // Multiply stats depending on rarity
    const rarityMultiplier = rarity === 'EXCELLENT' ? 1.5 : rarity === 'EPIC' ? 1.3 : rarity === 'RARE' ? 1.15 : 1.0;
    baseAtk = Math.round(baseAtk * rarityMultiplier);
    baseDef = Math.round(baseDef * rarityMultiplier);

    const options = [];

    // Set options count and pool depending on mapLevel
    if (mapLevel >= 50) {
        // 3 to 4 options from the super options pool (Excellent Damage +100%, Critical +50%, etc.)
        const numOpts = Math.floor(Math.random() * 2) + 3; // 3 or 4 options
        const pool = [...SUPER_OPTIONS_POOL];
        
        for (let i = 0; i < numOpts; i++) {
            if (pool.length === 0) break;
            const optIdx = Math.floor(Math.random() * pool.length);
            const rolledOpt = pool.splice(optIdx, 1)[0];
            options.push({
                type: rolledOpt.type,
                text: rolledOpt.text,
                value: rolledOpt.value
            });
        }
        
        // Boost rarity status visually to Epic/Excellent to reflect god-tier options!
        if (rarity === 'COMMON' || rarity === 'RARE') {
            rarity = 'EPIC';
        }
    } else {
        // 1 to 2 options from the normal options pool
        const numOpts = Math.floor(Math.random() * 2) + 1; // 1 or 2 options
        const pool = [...RANDOM_OPTIONS_POOL];
        
        for (let i = 0; i < numOpts; i++) {
            if (pool.length === 0) break;
            const optIdx = Math.floor(Math.random() * pool.length);
            const rolledOpt = pool.splice(optIdx, 1)[0];
            options.push({
                type: rolledOpt.type,
                text: rolledOpt.text,
                value: rolledOpt.value
            });
        }
    }

    // Create item name
    let itemName = template.name;
    if (rarity === 'EXCELLENT') {
        itemName = 'Excellent ' + itemName;
    } else if (rarity === 'EPIC') {
        itemName = 'Ancient ' + itemName;
    } else if (rarity === 'RARE') {
        itemName = 'Fine ' + itemName;
    }

    return new Item(
        itemName,
        slot,
        rarity,
        baseAtk,
        baseDef,
        template.minLvl,
        options
    );
}

// Helper function to generate an EXP Boost Card consumable item
function generateExpCard() {
    return new Item(
        "EXP Boost Card",
        "consumable",
        "EPIC",
        0,
        0,
        1,
        [{ type: 'exp_boost', text: 'Random +5% to +20% EXP Boost (1 Hr)', value: 0 }]
    );
}

// Helper to rebuild item instances from saved JSON data
function recreateItem(data) {
    if (!data) return null;
    const item = new Item(
        data.name,
        data.slot,
        data.rarity,
        data._origBaseAtk !== undefined ? data._origBaseAtk : (data.baseAtk || 0),
        data._origBaseDef !== undefined ? data._origBaseDef : (data.baseDef || 0),
        data.levelReq || 1,
        data._origOptions || data.options || [],
        data.upgradeLevel || 0
    );
    return item;
}
