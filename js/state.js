// js/state.js

export const Game = {
    state: 'MENU', // MENU, PLAY, PAUSED, SETTINGS, ROULETTE, LEVELUP, GAMEOVER
    frame: 0,
    entities: [],
    player: null,
    camera: { x: 0, y: 0 },
    soulsRun: 0,
    kills: 0,
    paused: false,
    zenMode: false,
    currentDiffIdx: 1,
    tempCards: [],
    controlMode: 'KEYBOARD'
};

export const Nav = {
    active: true,
    menu: { r: 4, c: 0 }, // 默认停在 "开始游戏" (第4行)
    level: { idx: 1 },    // 升级卡片默认选中间 (索引1)
    // 定义菜单每一行有多少列，用于键盘导航计算
    // Row0:3个, Row1:1个, Row2:3个, Row3:3个, Row4:1个
    menuGrid: [3, 1, 3, 3, 1] 
};

export const Input = {
    keys: {},
    mouse: { x: 0, y: 0 }
};

export const FX = {
    particles: [],
    shake: 0,
    texts: [], 
    chromatic: 0
};

export const Canvas = document.getElementById('gameCanvas');
export const Ctx = Canvas.getContext('2d');