// js/config.js
export const SAVE_KEY = 'ego_lamp_v65_save'; // 保持版本号以便兼容

export let SaveData = JSON.parse(localStorage.getItem(SAVE_KEY)) || { 
    souls: 0, 
    isFirstTime: true,
    upgrades: { dmg: 0, hp: 0, greed: 0 },
    settings: { volume: 30, shake: 100 }
};

export const Save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(SaveData));

export const Config = {
    upgrades: {
        dmg: { base: 100, mult: 1.6, val: 3 },
        hp: { base: 100, mult: 1.6, val: 15 },
        greed: { base: 100, mult: 1.6, val: 15 }
    },
    diffs: [
        { name: 'easy', dmgMod: 0.5, hpMod: 0.7, goldMod: 0.5 },
        { name: 'normal', dmgMod: 1.0, hpMod: 1.0, goldMod: 1.0 },
        { name: 'hard', dmgMod: 2.0, hpMod: 1.5, goldMod: 1.5 }
    ]
};

export const WheelData = {
    active: false, angle: 0, speed: 0, state: 'IDLE',
    prizes: [
        {txt:"☠",val:0,color:"#333"}, {txt:"200",val:200,color:"#0a0"},
        {txt:"☠",val:0,color:"#333"}, {txt:"500",val:500,color:"#0af"},
        {txt:"☠",val:0,color:"#333"}, {txt:"100",val:100,color:"#888"},
        {txt:"JACKPOT",val:2000,color:"#fb0"}, {txt:"50",val:50,color:"#555"}
    ],
    cost: 200
};

// --- 新增：赌徒契约数据 ---
export const WagerData = {
    active: false,
    amount: 0,
    targetValue: 0,
    rewardMult: 2.0
};

export const UpgradeCards = [
    { id: 'multi', name: '分裂人格', desc: '子弹数量 +1', fn: p => p.multiShot++ },
    { id: 'speed', name: '神经加速', desc: '攻速 +20%', fn: p => p.wpnRate *= 0.8 },
    { id: 'dmg', name: '愤怒释放', desc: '伤害 +25%', fn: p => p.dmg *= 1.25 },
    { id: 'pierce', name: '洞察本质', desc: '穿透 +1', fn: p => p.pierce++ },
    { id: 'range', name: '贪婪扩张', desc: '拾取范围 +30%', fn: p => p.pickupRange *= 1.3 },
    { id: 'max_hp', name: '强韧心智', desc: '生命上限 +30%', fn: p => { p.maxHp = Math.floor(p.maxHp * 1.3); p.hp = Math.floor(p.hp * 1.3); } }
];

export const Words = ["GREED", "PAIN", "HOPE", "VOID", "MORE", "LOSS", "FEAR"];