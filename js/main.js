import { Game, Input, FX, Canvas, Ctx, Nav } from './state.js';
import { SaveData, Save, Words, WheelData, WagerData } from './config.js';
import { AudioEngine } from './audio.js';
import { Player, Enemy, Pickup } from './entities.js';
import { UI, spawnFloatingText, OnboardingLogic } from './ui.js';

// --- 更新菜单网格结构 (Row4:Wager, Row5:Start) ---
Nav.menuGrid = [3, 1, 3, 3, 1, 1]; // 更新 state.js 中的 Nav 结构以支持多了一行
Nav.menu.r = 5; // 默认选中 Start

// --- 初始化 ---
Canvas.width = window.innerWidth; Canvas.height = window.innerHeight;

if (SaveData.isFirstTime) {
    document.getElementById('menu').style.display = 'none';
    OnboardingLogic.init();
} else {
    document.getElementById('menu').style.display = 'flex';
    UI.updateMenuUI();
}

// --- 事件监听 ---
window.addEventListener('keydown', e => { if(e.repeat) return; Input.keys[e.key.toLowerCase()] = true; handleInput(e.key); });
window.addEventListener('keyup', e => Input.keys[e.key.toLowerCase()] = false);
window.addEventListener('mousemove', e => { Input.mouse.x = e.clientX; Input.mouse.y = e.clientY; document.querySelectorAll('.key-focus').forEach(el=>el.classList.remove('key-focus')); });
window.addEventListener('click', () => { 
    if(AudioEngine.ctx && AudioEngine.ctx.state === 'suspended') AudioEngine.ctx.resume(); 
    if(!AudioEngine.ctx && document.getElementById('onboarding-overlay').style.display === 'none') AudioEngine.init();
});
window.addEventListener('resize', () => { Canvas.width = window.innerWidth; Canvas.height = window.innerHeight; });

window.addEventListener('levelup', () => UI.triggerLevelUp());
window.addEventListener('spinReq', () => requestAnimationFrame(loopRoulette));
window.addEventListener('resumeGame', () => requestAnimationFrame(loop));
window.addEventListener('floatText', (e) => { const { x, y, text, color } = e.detail; spawnFloatingText(x, y, text, color); });
window.addEventListener('zenFlash', () => { const f=document.createElement('div');f.style="position:fixed;top:0;left:0;width:100%;height:100%;background:#fff;opacity:0.5;pointer-events:none;transition:opacity 0.5s"; document.body.appendChild(f); setTimeout(()=>f.style.opacity=0,10); setTimeout(()=>f.remove(),500); });

// --- UI 绑定 ---
document.querySelectorAll('[data-action]').forEach(el => {
    el.onclick = () => {
        const action = el.getAttribute('data-action');
        if(action === 'toggleControl') UI.toggleControlMode();
        if(action === 'toggleZen') UI.toggleZenMode();
        if(action === 'openSettings') UI.openSettings();
        if(action === 'enterRoulette') UI.enterRoulette();
        if(action === 'start') startGame();
        if(action === 'togglePause') UI.togglePause();
        if(action === 'openSettingsPause') UI.openSettings();
        if(action === 'closeSettings') UI.closeSettings();
        if(action === 'skipOnboarding') OnboardingLogic.skip();
        if(action === 'quitGame') gameOver(true);
        if(action === 'toggleWager') UI.toggleWager(); // 新增绑定
    };
});
document.querySelectorAll('[data-diff]').forEach(el => el.onclick = () => UI.setDiff(el.getAttribute('data-diff')));
document.querySelectorAll('[data-buy]').forEach(el => el.onclick = () => UI.buy(el.getAttribute('data-buy')));
document.getElementById('opt-vol').oninput = UI.updateSettings;
document.getElementById('opt-shake').oninput = UI.updateSettings;

function handleInput(key) {
    key = key.toLowerCase(); const k = key;
    if(document.getElementById('onboarding-overlay').style.display === 'flex') return;

    if ((k === 'escape' || k === 'p') && (Game.state === 'PLAY' || Game.state === 'PAUSED')) { UI.togglePause(); return; }
    
    if (Game.state === 'MENU') {
        if (['w', 'arrowup'].includes(k)) UI.moveMenuFocus(-1, 0);
        if (['s', 'arrowdown'].includes(k)) UI.moveMenuFocus(1, 0);
        if (['a', 'arrowleft'].includes(k)) UI.moveMenuFocus(0, -1);
        if (['d', 'arrowright'].includes(k)) UI.moveMenuFocus(0, 1);
        if (k === ' ' || k === 'enter') UI.clickFocusedElement();
    }
    else if (Game.state === 'ROULETTE') { if (k === 'escape') UI.exitRoulette(); if (k === ' ') UI.spinWheel(); }
    else if (Game.state === 'LEVELUP') {
        if (['a', 'arrowleft'].includes(k)) UI.moveLevelFocus(-1);
        if (['d', 'arrowright'].includes(k)) UI.moveLevelFocus(1);
        if (k === ' ' || k === 'enter') UI.selectCard(Nav.level.idx);
        if (['1','2','3'].includes(k)) UI.selectCard(parseInt(k)-1);
    }
    else if (Game.state === 'GAMEOVER') { if (k === 'r' || k === ' ') location.reload(); }
}

function startGame() {
    // 处理赌注扣除
    if (WagerData.active) {
        if (SaveData.souls >= WagerData.amount) {
            SaveData.souls -= WagerData.amount;
            Save();
            UI.updateMenuUI();
        } else {
            // 钱不够，强制取消
            WagerData.active = false; 
            document.getElementById('wager-status').innerText = "资金不足，契约失效";
            setTimeout(() => { document.getElementById('wager-status').innerText = "未签署 (点击下注 50%)"; }, 2000);
        }
    }

    AudioEngine.init();
    Game.state = 'PLAY'; Game.paused = false;
    Game.player = new Player(); Game.entities = []; FX.particles = [];
    Game.frame = 0; Game.soulsRun = 0; Game.kills = 0;
    document.getElementById('menu').style.display = 'none';
    document.getElementById('hud').style.display = 'block';
    requestAnimationFrame(loop);
}

function loop() {
    if (Game.state === 'PAUSED') return;
    if (Game.state !== 'PLAY') return;

    Game.frame++;
    if (FX.shake > 0) FX.shake *= 0.9;
    let sx = (Math.random()-0.5) * FX.shake, sy = (Math.random()-0.5) * FX.shake;
    
    if (Game.player) {
        Game.camera.x += (Game.player.x - Canvas.width/2 - Game.camera.x) * 0.1;
        Game.camera.y += (Game.player.y - Canvas.height/2 - Game.camera.y) * 0.1;
    }

    Ctx.fillStyle = Game.zenMode ? 'rgba(10, 10, 10, 0.3)' : 'rgba(5, 5, 5, 0.6)'; 
    Ctx.fillRect(0, 0, Canvas.width, Canvas.height);
    Ctx.save(); Ctx.translate(sx - Game.camera.x, sy - Game.camera.y);

    const gs=150, startX=Math.floor(Game.camera.x/gs)*gs-gs, startY=Math.floor(Game.camera.y/gs)*gs-gs; 
    Ctx.strokeStyle=Game.zenMode?'#222':'#1a1a1a'; Ctx.lineWidth=1;
    for(let x=startX; x<startX+Canvas.width+gs*2; x+=gs){Ctx.beginPath();Ctx.moveTo(x,startY);Ctx.lineTo(x,startY+Canvas.height+gs*2);Ctx.stroke();}
    for(let y=startY; y<startY+Canvas.height+gs*2; y+=gs){Ctx.beginPath();Ctx.moveTo(startX,y);Ctx.lineTo(startX+Canvas.width+gs*2,y);Ctx.stroke();}

    if (!Game.zenMode && Game.frame % 120 === 0 && Math.random() < 0.3 && Game.player) {
        spawnFloatingText(Game.player.x+(Math.random()-0.5)*600, Game.player.y+(Math.random()-0.5)*600, Words[Math.floor(Math.random()*Words.length)], '#222', 200);
    }

    FX.particles.forEach(p=>{p.update();p.draw(Ctx);}); 
    FX.particles=FX.particles.filter(p=>p.life>0);
    
    if (Game.frame % 50 === 0) Game.entities.push(new Enemy());
    
    if (Game.player) {
        Game.player.update(); 
        Game.player.draw(Ctx);
        if (Game.player.hp <= 0) gameOver(false); 
    }
    
    Game.entities.forEach(e=>{e.update();e.draw(Ctx);}); 
    Game.entities=Game.entities.filter(e=>!e.dead);
    
    Ctx.restore();

    if (Game.zenMode) { document.getElementById('hud').style.opacity = "0"; }
    else if (Game.player) {
        document.getElementById('hud').style.opacity = "1"; const p=Game.player;
        document.getElementById('hp-bar').style.width = `${Math.max(0, p.hp/p.maxHp*100)}%`;
        document.getElementById('xp-bar').style.width = `${Math.min(100, p.xp/p.nextXp*100)}%`;
        document.getElementById('hud-souls').innerText = Game.soulsRun; 
        document.getElementById('hud-kills').innerText = Game.kills;
    }

    requestAnimationFrame(loop);
}

function gameOver(isQuit = false) {
    let finalSouls = Game.soulsRun;
    let wagerMessage = "";

    // 赌徒契约结算
    if (WagerData.active) {
        if (Game.kills >= WagerData.targetValue) {
            const profit = Math.floor(WagerData.amount * WagerData.rewardMult);
            finalSouls += profit;
            wagerMessage = ` [契约达成 +${profit}]`;
            if(AudioEngine.ctx) AudioEngine.playTone(880, 'square', 0.5, 0.2);
        } else {
            wagerMessage = ` [契约失败 -${WagerData.amount}]`;
            if(AudioEngine.ctx) AudioEngine.playTone(100, 'sawtooth', 1.0, 0.2);
        }
        // 重置
        WagerData.active = false;
        document.getElementById('wager-status').innerText = "未签署 (点击下注 50%)";
        document.getElementById('wager-status').style.color = ""; // Reset color
        document.getElementById('wager-info').style.display = "none";
    }

    SaveData.souls += finalSouls; 
    Save();
    
    document.getElementById('pause-screen').style.display = 'none';
    document.getElementById('hud').style.display = 'none';

    if (Game.zenMode) {
        const f=document.createElement('div');f.style="position:fixed;top:0;left:0;width:100%;height:100%;background:#fff;z-index:999;transition:opacity 0.5s;pointer-events:none;";document.body.appendChild(f);
        const q=document.createElement('div');q.innerText=["形散神聚...","回归虚无...","再次入梦...","杂念未除...","呼吸..."][Math.floor(Math.random()*5)];q.style="position:fixed;top:40%;width:100%;text-align:center;color:#000;font-size:24px;font-family:'Courier New';z-index:1000;opacity:0;transition:opacity 0.5s;";document.body.appendChild(q);
        requestAnimationFrame(()=>{f.style.opacity=0;q.style.opacity=1;}); 
        setTimeout(()=>{f.remove();q.remove();startGame();}, 1000);
    } else {
        Game.state = 'GAMEOVER'; 
        const title = document.querySelector('#gameover-screen h1');
        if (isQuit) {
            title.innerText = "意志消散"; title.style.color = "#fb0"; title.style.textShadow = "0 0 20px #fb0";
        } else {
            title.innerText = "灯灭"; title.style.color = "#f33"; title.style.textShadow = "5px 0 10px #000";
        }
        document.getElementById('gameover-screen').style.display = 'flex'; 
        document.getElementById('end-souls').innerText = `${finalSouls}${wagerMessage}`; 
    }
}

function loopRoulette() {
    if (Game.state !== 'ROULETTE') return;
    const { width, height } = Canvas; const cx = width/2, cy = height/2;
    if (WheelData.state === 'SPINNING') { WheelData.angle += WheelData.speed; WheelData.speed *= 0.985; if (WheelData.speed < 0.002) { WheelData.speed = 0; WheelData.state = 'END'; const segAngle = (Math.PI * 2) / 8; const idx = (8 - Math.floor((WheelData.angle % (Math.PI*2)) / segAngle) % 8) % 8; const prize = WheelData.prizes[idx]; SaveData.souls += prize.val; Save(); document.getElementById('roulette-msg').innerHTML = `<span style="color:${prize.color}">${prize.val>0?`获得 ${prize.val}`:"虚无"}</span>`; } }
    Ctx.fillStyle = `rgba(0,0,0,0.1)`; Ctx.fillRect(0,0,width, height); Ctx.save(); Ctx.translate(cx, cy); Ctx.rotate(WheelData.angle); const r=200, seg=(Math.PI*2)/8; for (let i = 0; i < 8; i++) { Ctx.beginPath(); Ctx.moveTo(0, 0); Ctx.arc(0, 0, r, i * seg, (i + 1) * seg); Ctx.fillStyle = (i%2===0) ? '#151515' : '#2a2a2a'; Ctx.fill(); Ctx.stroke(); Ctx.save(); Ctx.rotate((i+0.5)*seg); Ctx.textAlign="right"; Ctx.fillStyle=WheelData.prizes[i].color; Ctx.font="bold 20px Courier New"; Ctx.fillText(WheelData.prizes[i].txt, r-20, 8); Ctx.restore(); } Ctx.restore(); Ctx.fillStyle="#d00"; Ctx.beginPath(); Ctx.moveTo(cx+r+15,cy); Ctx.lineTo(cx+r-15,cy-10); Ctx.lineTo(cx+r-15,cy+10); Ctx.fill(); requestAnimationFrame(loopRoulette);
}