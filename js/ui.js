import { Game, Nav, Canvas } from './state.js';
import { SaveData, Config, Save, WheelData, UpgradeCards, WagerData } from './config.js';
import { AudioEngine } from './audio.js';

let previousState = '';

export function spawnFloatingText(x, y, t, c, d = 800) {
    const e = document.createElement('div'); e.className = 'damage-text'; e.style.color = c; e.innerText = t;
    if (c === '#222') { e.style.fontSize = '40px'; e.style.opacity = 0.1; e.style.zIndex = 0; }
    const sx = x - Game.camera.x + Canvas.width / 2, sy = y - Game.camera.y + Canvas.height / 2;
    e.style.left = `${sx}px`; e.style.top = `${sy}px`;
    document.getElementById('hud').appendChild(e);
    setTimeout(() => e.remove(), d);
}

export const UI = {
    moveMenuFocus: function(dr, dc) {
        Nav.active = true; Nav.menu.r += dr;
        // 更新行数限制，因为现在有 Row 0, 1, 2, 3, 4(Wager), 5(Start)
        if (Nav.menu.r < 0) Nav.menu.r = 0; 
        if (Nav.menu.r >= Nav.menuGrid.length) Nav.menu.r = Nav.menuGrid.length - 1;
        
        const maxCols = Nav.menuGrid[Nav.menu.r];
        if (dc !== 0) { Nav.menu.c += dc; if (Nav.menu.c < 0) Nav.menu.c = maxCols - 1; if (Nav.menu.c >= maxCols) Nav.menu.c = 0; }
        if (Nav.menu.c >= maxCols) Nav.menu.c = 0;
        this.renderMenuFocus();
    },
    renderMenuFocus: function() {
        document.querySelectorAll('.key-focus').forEach(el => el.classList.remove('key-focus'));
        const el = document.getElementById(`row-${Nav.menu.r}-col-${Nav.menu.c}`);
        if (el) el.classList.add('key-focus');
    },
    clickFocusedElement: function() {
        const el = document.getElementById(`row-${Nav.menu.r}-col-${Nav.menu.c}`);
        if (el) { el.click(); el.style.transform = "scale(0.95)"; setTimeout(() => el.style.transform = "", 100); }
    },
    
    // --- 赌徒契约逻辑 (NEW) ---
    toggleWager: function() {
        if (SaveData.souls < 100) {
            // 简单视觉反馈：余额闪烁
            const bal = document.getElementById('menu-souls');
            bal.style.color = "#f33"; setTimeout(()=>bal.style.color="#fb0", 200);
            return;
        }

        WagerData.active = !WagerData.active;
        const statusEl = document.getElementById('wager-status');
        const infoEl = document.getElementById('wager-info');
        const btnEl = statusEl.parentElement;
        
        if (WagerData.active) {
            // 生成契约
            WagerData.amount = Math.floor(SaveData.souls * 0.5); // 赌一半
            WagerData.targetValue = 50 + Math.floor(Math.random() * 50); // 目标：50-100杀
            
            statusEl.innerText = "已签署 (高风险)";
            statusEl.style.color = "#f33";
            btnEl.style.borderColor = "#f33";
            
            infoEl.style.display = "block";
            document.getElementById('wager-target').innerText = WagerData.targetValue;
            document.getElementById('wager-cost').innerText = WagerData.amount;
            document.getElementById('wager-reward').innerText = Math.floor(WagerData.amount * WagerData.rewardMult);
            
            if(AudioEngine.ctx) AudioEngine.playTone(100, 'sawtooth', 0.3, 0.2);
        } else {
            // 取消契约
            statusEl.innerText = "未签署 (点击下注 50%)";
            statusEl.style.color = "#ccc";
            btnEl.style.borderColor = "#444";
            infoEl.style.display = "none";
        }
    },

    moveLevelFocus: function(dir) { Nav.active = true; Nav.level.idx += dir; if (Nav.level.idx < 0) Nav.level.idx = 0; if (Nav.level.idx > 2) Nav.level.idx = 2; this.updateLevelFocus(); },
    updateLevelFocus: function() { document.querySelectorAll('.card').forEach((el, i) => { if (i === Nav.level.idx) { el.classList.add('key-focus'); el.classList.add('selected'); } else { el.classList.remove('key-focus'); el.classList.remove('selected'); } }); },
    toggleControlMode: function() { Game.controlMode = Game.controlMode === 'KEYBOARD' ? 'MOUSE' : 'KEYBOARD'; document.getElementById('ctrl-text').innerText = Game.controlMode === 'MOUSE' ? "操作: 鼠标跟随" : "操作: 键盘 (WASD)"; document.body.style.cursor = Game.controlMode === 'MOUSE' ? "crosshair" : "default"; },
    toggleZenMode: function() { Game.zenMode = !Game.zenMode; const btn = document.getElementById('zen-text'); const parent = btn.parentElement; if (Game.zenMode) { btn.innerText = "心流: 开启 (宁静)"; parent.style.borderColor = "#fff"; parent.style.color = "#fff"; parent.style.boxShadow = "0 0 15px rgba(255,255,255,0.3)"; document.body.style.background = "#111"; AudioEngine.mode = 'ZEN'; } else { btn.innerText = "心流: 关闭 (焦虑)"; parent.style.borderColor = "#888"; parent.style.color = "#aaa"; parent.style.boxShadow = "none"; document.body.style.background = "#050505"; AudioEngine.mode = 'NORMAL'; } },
    setDiff: function(idx) { Game.currentDiffIdx = parseInt(idx); document.querySelectorAll('.diff-btn').forEach((el, i) => el.classList.toggle('active', i === parseInt(idx))); },
    updateMenuUI: function() { document.getElementById('menu-souls').innerText = SaveData.souls; ['dmg', 'hp', 'greed'].forEach(k => { document.getElementById(`lvl-${k}`).innerText = SaveData.upgrades[k]; document.getElementById(`cost-${k}`).innerText = Math.floor(Config.upgrades[k].base * Math.pow(Config.upgrades[k].mult, SaveData.upgrades[k])); }); if (Nav.active && Game.state === 'MENU') this.renderMenuFocus(); },
    buy: function(type) { const cost = Math.floor(Config.upgrades[type].base * Math.pow(Config.upgrades[type].mult, SaveData.upgrades[type])); if (SaveData.souls >= cost) { SaveData.souls -= cost; SaveData.upgrades[type]++; Save(); this.updateMenuUI(); } },
    enterRoulette: function() { Game.state = 'ROULETTE'; document.getElementById('roulette-overlay').style.display = 'flex'; WheelData.angle = 0; WheelData.speed = 0; WheelData.state = 'IDLE'; window.dispatchEvent(new CustomEvent('spinReq')); },
    exitRoulette: function() { Game.state = 'MENU'; document.getElementById('roulette-overlay').style.display = 'none'; this.updateMenuUI(); },
    spinWheel: function() { if (WheelData.state === 'SPINNING') return; if (SaveData.souls < WheelData.cost) { document.getElementById('roulette-msg').innerHTML = "<span style='color:#f33'>灵魂不足</span>"; return; } SaveData.souls -= WheelData.cost; Save(); this.updateMenuUI(); WheelData.state = 'SPINNING'; WheelData.speed = 0.4 + Math.random() * 0.4; document.getElementById('roulette-msg').innerHTML = "命运正在坍缩..."; },
    togglePause: function() { if (Game.state === 'PLAY') { Game.state = 'PAUSED'; Game.paused = true; document.getElementById('pause-screen').style.display = 'flex'; if (AudioEngine.ctx) AudioEngine.filterNode.frequency.setTargetAtTime(200, AudioEngine.ctx.currentTime, 0.2); } else if (Game.state === 'PAUSED') { Game.state = 'PLAY'; Game.paused = false; document.getElementById('pause-screen').style.display = 'none'; if (AudioEngine.ctx) AudioEngine.filterNode.frequency.setTargetAtTime(Game.zenMode ? 1000 : 800, AudioEngine.ctx.currentTime, 0.2); window.dispatchEvent(new CustomEvent('resumeGame')); } },
    openSettings: function() { previousState = Game.state; Game.state = 'SETTINGS'; document.getElementById('pause-screen').style.display = 'none'; document.getElementById('settings-screen').style.display = 'flex'; document.getElementById('opt-vol').value = SaveData.settings.volume; document.getElementById('val-vol').innerText = SaveData.settings.volume + '%'; document.getElementById('opt-shake').value = SaveData.settings.shake; document.getElementById('val-shake').innerText = SaveData.settings.shake + '%'; },
    updateSettings: function() { const vol = document.getElementById('opt-vol').value; const shake = document.getElementById('opt-shake').value; SaveData.settings.volume = parseInt(vol); SaveData.settings.shake = parseInt(shake); document.getElementById('val-vol').innerText = vol + '%'; document.getElementById('val-shake').innerText = shake + '%'; if (AudioEngine.ctx) AudioEngine.masterGain.gain.setTargetAtTime(vol / 100, AudioEngine.ctx.currentTime, 0.1); },
    closeSettings: function() { Save(); document.getElementById('settings-screen').style.display = 'none'; if (previousState === 'PAUSED') { Game.state = 'PAUSED'; document.getElementById('pause-screen').style.display = 'flex'; } else { Game.state = 'MENU'; } },
    triggerLevelUp: function() { Game.state = 'LEVELUP'; Game.tempCards = []; const b = document.getElementById('card-box'); b.innerHTML = ''; document.getElementById('levelup-screen').style.display = 'flex'; Nav.level.idx = 1; for (let i = 0; i < 3; i++) { const c = UpgradeCards[Math.floor(Math.random() * UpgradeCards.length)]; Game.tempCards.push(c); const e = document.createElement('div'); e.className = 'card'; e.innerHTML = `<h3>${c.name}</h3><p>${c.desc}</p>`; e.onclick = () => this.selectCard(i); b.appendChild(e); } this.updateLevelFocus(); },
    selectCard: function(idx) { Game.tempCards[idx].fn(Game.player); document.getElementById('levelup-screen').style.display = 'none'; Game.state = 'PLAY'; window.dispatchEvent(new CustomEvent('resumeGame')); }
};

export const OnboardingLogic = {
    step: 0, timer: null,
    init: function() { document.getElementById('menu').style.display = 'none'; document.getElementById('onboarding-overlay').style.display = 'flex'; const skipBtn = document.getElementById('skip-btn'); if(skipBtn) skipBtn.onclick = () => this.skip(); document.body.addEventListener('click', () => { if(!AudioEngine.ctx) AudioEngine.init(); }, {once:true}); this.nextStep(); },
    typeWriter: function(text, callback) { const el = document.getElementById('term-text'); el.innerHTML = ""; let i = 0; const speed = 30; if (this.timer) clearTimeout(this.timer); const type = () => { if (i < text.length) { el.innerHTML += text.charAt(i); i++; this.timer = setTimeout(type, speed); } else { if(callback) callback(); } }; type(); },
    showChoices: function(choices) { const cBox = document.getElementById('term-choices'); cBox.innerHTML = ""; choices.forEach((c, idx) => { const btn = document.createElement('div'); btn.className = 'term-btn'; btn.innerText = `> [${idx+1}] ${c.txt}`; btn.style.opacity = 0; btn.onclick = () => { if(!AudioEngine.ctx) AudioEngine.init(); c.action(); }; cBox.appendChild(btn); setTimeout(() => btn.style.opacity = 1, idx * 200); }); },
    nextStep: function() { if (this.step === 0) { this.typeWriter("建立连接...\n正在扫描神经元网络...\n\n检测到不稳定的意识波动。\n你好，观测者。", () => { this.showChoices([ { txt: "你是谁？", action: () => { this.step++; this.nextStep(); } }, { txt: "我在哪？", action: () => { this.step++; this.nextStep(); } }, { txt: "...", action: () => { this.step++; this.nextStep(); } } ]); }); } else if (this.step === 1) { this.typeWriter("这不重要。重要的是你为什么在这里。\n\n在现实世界的嘈杂中，你是否经常感到一种无法言说的... 疏离感？", () => { this.showChoices([ { txt: "经常。我觉得没人理解我。", action: () => this.analyze(1) }, { txt: "有时候。我只是太累了。", action: () => this.analyze(2) }, { txt: "我不需要理解，我需要控制。", action: () => this.analyze(3) } ]); }); } },
    analyze: function(choice) { let diagnosis = ""; if (choice === 1) diagnosis = "分析结果：\n你外表看起来随和，但内心建立了一道高墙。你渴望真正的连接，却又恐惧被看穿后的脆弱。\n你拥有惊人的直觉，但常被理智压抑。"; if (choice === 2) diagnosis = "分析结果：\n你承担了超出你负荷的责任。你在他人眼中是可靠的，但你的内心渴望一次彻底的逃离，哪怕只有片刻。\n你的精神韧性很强，但即使是钢铁也会疲劳。"; if (choice === 3) diagnosis = "分析结果：\n你对秩序有着近乎执着的追求。你厌恶混乱和低效，这让你在人群中显得格格不入。\n你潜意识里隐藏着巨大的能量，只是缺少一个宣泄口。"; this.typeWriter("正在生成心理侧写...\n\n" + diagnosis + "\n\n<span class='diagnosis-text'>建议方案：\n批准接入 [孤灯] 模拟系统。\n这不是游戏，这是你的意识镜像。\n在这里，混乱是常态，唯有你的意志是灯塔。</span>", () => { this.showChoices([{ txt: "接入系统 (WAKE UP)", action: () => this.finish() }]); }); },
    skip: function() { if (this.timer) clearTimeout(this.timer); if(!AudioEngine.ctx) AudioEngine.init(); this.finish(); },
    finish: function() { SaveData.isFirstTime = false; Save(); const ov = document.getElementById('onboarding-overlay'); ov.style.transition = "opacity 1.0s"; ov.style.opacity = 0; setTimeout(() => { ov.style.display = 'none'; document.getElementById('menu').style.display = 'flex'; }, 1000); }
};