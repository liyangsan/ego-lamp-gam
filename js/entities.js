// js/entities.js
import { Game, Input, FX } from './state.js';
import { Config, SaveData } from './config.js';
import { AudioEngine } from './audio.js';
// 注意：这里不再引用 ui.js，彻底解决了循环依赖

export class Particle {
    constructor(x, y, type) {
        this.x = x; this.y = y; this.type = type; this.life = 1.0;
        this.vx = (Math.random() - 0.5) * 2; this.vy = (Math.random() - 0.5) * 2;
        if (type === 'fire') { this.vy -= 1; this.size = Math.random() * 5 + 2; }
        if (type === 'blood') { this.color = Game.zenMode ? '#fff' : '#900'; this.size = Math.random() * 4; }
        if (type === 'spark') { this.color = '#ff0'; this.vx *= 3; this.vy *= 3; this.size = 2; }
    }
    update() {
        this.x += this.vx; this.y += this.vy; this.life -= 0.02;
        if (this.type === 'fire') { this.size *= 0.95; this.x += Math.sin(Game.frame * 0.1) * 0.5; }
    }
    draw(ctx) {
        ctx.globalAlpha = this.life;
        ctx.fillStyle = (this.type === 'fire') 
            ? (Game.zenMode ? `rgba(200,200,255,${this.life})` : `rgba(255,${Math.floor(this.life * 200)},0,${this.life})`) 
            : this.color;
        ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
    }
}

export class Entity {
    constructor(x, y) { this.x = x; this.y = y; this.dead = false; }
    dist(o) { return Math.hypot(this.x - o.x, this.y - o.y); }
}

export class Player extends Entity {
    constructor() {
        super(0, 0);
        const mods = SaveData.upgrades;
        this.maxHp = 100 + mods.hp * Config.upgrades.hp.val; this.hp = this.maxHp;
        this.dmg = 15 + mods.dmg * Config.upgrades.dmg.val;
        this.pickupRange = 60 + mods.greed * Config.upgrades.greed.val;
        this.speed = 4; this.xp = 0; this.lvl = 1; this.nextXp = 20;
        this.invulnTimer = 0; this.wpnRate = 20; this.wpnTimer = 0;
        this.multiShot = 1; this.pierce = 0; this.zenCharge = 0;
    }
    update() {
        let dx = 0, dy = 0;
        if (Game.controlMode === 'KEYBOARD') {
            if (Input.keys['w'] || Input.keys['arrowup']) dy = -1;
            if (Input.keys['s'] || Input.keys['arrowdown']) dy = 1;
            if (Input.keys['a'] || Input.keys['arrowleft']) dx = -1;
            if (Input.keys['d'] || Input.keys['arrowright']) dx = 1;
        } else {
            const wx = Input.mouse.x + Game.camera.x, wy = Input.mouse.y + Game.camera.y;
            const d = Math.hypot(wx - this.x, wy - this.y);
            if (d > 10) { dx = (wx - this.x) / d; dy = (wy - this.y) / d; }
        }
        if (dx || dy) {
            const l = Math.hypot(dx, dy) || 1;
            this.x += (dx / l) * this.speed; this.y += (dy / l) * this.speed;
            if (Math.random() < 0.5) FX.particles.push(new Particle(this.x, this.y, 'fire'));
        }

        if (this.wpnTimer > 0) this.wpnTimer--;
        else {
            let t = null, m = 400;
            for (let e of Game.entities) if (e instanceof Enemy && !e.dead && this.dist(e) < m) { m = this.dist(e); t = e; }
            if (t) {
                const a = Math.atan2(t.y - this.y, t.x - this.x);
                for (let i = 0; i < this.multiShot; i++) {
                    Game.entities.push(new Bullet(this.x, this.y, a + (i - (this.multiShot - 1) / 2) * 0.2, this.dmg, this.pierce));
                }
                this.wpnTimer = this.wpnRate;
            }
        }
        if (this.invulnTimer > 0) this.invulnTimer--;
        if (this.xp >= this.nextXp) {
            this.xp -= this.nextXp; this.lvl++; this.nextXp = Math.floor(this.nextXp * 1.3);
            this.hp = this.maxHp;
            window.dispatchEvent(new CustomEvent('levelup'));
        }
    }
    draw(ctx) {
        if (Game.zenMode) {
            ctx.beginPath(); ctx.arc(this.x, this.y, 50, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * (this.zenCharge / 100)));
            ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 3; ctx.stroke();
        }
        const grad = ctx.createRadialGradient(this.x, this.y, 5, this.x, this.y, this.pickupRange * 0.8);
        grad.addColorStop(0, Game.zenMode ? "rgba(200,220,255,0.4)" : "rgba(255,200,100,0.4)");
        grad.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(this.x, this.y, this.pickupRange * 0.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.shadowBlur = 20; ctx.shadowColor = Game.zenMode ? '#0ff' : '#fb0'; ctx.beginPath(); ctx.arc(this.x, this.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.beginPath(); ctx.arc(this.x, this.y, this.pickupRange, 0, Math.PI * 2); ctx.stroke();
    }
}

export class Enemy extends Entity {
    constructor() {
        const a = Math.random() * Math.PI * 2, d = 700;
        super(Game.player.x + Math.cos(a) * d, Game.player.y + Math.sin(a) * d);
        const df = Config.diffs[Game.currentDiffIdx];
        this.isElite = Math.random() < 0.15;
        this.hp = 20 * df.hpMod * (1 + Game.frame / 3000) * (this.isElite ? 3 : 1);
        this.speed = (1.5 + Math.random()) * (this.isElite ? 0.9 : 1.1);
        this.dmg = 10 * df.dmgMod * (this.isElite ? 1.5 : 1);
        this.radius = this.isElite ? 20 : 12;
    }
    update() {
        const p = Game.player, a = Math.atan2(p.y - this.y, p.x - this.x);
        this.x += Math.cos(a) * this.speed; this.y += Math.sin(a) * this.speed;
        if (this.dist(p) < this.radius + 10 && p.invulnTimer <= 0) {
            p.hp -= this.dmg; p.invulnTimer = 30;
            FX.shake = (Game.zenMode ? 5 : 20) * (SaveData.settings.shake / 100);
            // 修复：通过事件发送伤害文字，而不是直接调用 UI
            if (!Game.zenMode) {
                window.dispatchEvent(new CustomEvent('floatText', { detail: { x: p.x, y: p.y, text: `-${Math.floor(this.dmg)}`, color: '#f00' } }));
            }
            if (Game.zenMode && AudioEngine.ctx) AudioEngine.playTone(100, 'sine', 0.5, 0.1);
        }
    }
    draw(ctx) {
        ctx.save(); ctx.translate(this.x, this.y);
        if (Game.zenMode) {
            ctx.strokeStyle = `rgba(255,255,255,${this.isElite ? 0.8 : 0.4})`; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(0, 0, this.radius, 0, Math.PI * 2); ctx.stroke();
            ctx.rotate(Game.frame * 0.05); ctx.beginPath(); ctx.moveTo(-this.radius, 0); ctx.lineTo(this.radius, 0); ctx.stroke();
        } else {
            const jx = (Math.random() - 0.5) * 3, jy = (Math.random() - 0.5) * 3; ctx.translate(jx, jy);
            ctx.strokeStyle = this.isElite ? '#f33' : '#a22'; ctx.lineWidth = 2; ctx.beginPath();
            for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2, r = this.radius * (0.8 + Math.random() * 0.4); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
            ctx.closePath(); ctx.stroke();
            ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(-4, -4, 2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(4, -4, 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }
}

export class Bullet extends Entity {
    constructor(x, y, a, d, p) {
        super(x, y); this.vx = Math.cos(a) * 14; this.vy = Math.sin(a) * 14;
        this.dmg = d; this.pierce = p; this.life = 40; this.hitList = [];
    }
    update() {
        this.x += this.vx; this.y += this.vy; this.life--;
        if (this.life <= 0) this.dead = true;
        if (!Game.zenMode) FX.particles.push(new Particle(this.x, this.y, 'spark'));
        for (let e of Game.entities) if (e instanceof Enemy && !e.dead && !this.hitList.includes(e) && this.dist(e) < e.radius + 10) {
            e.hp -= this.dmg; this.hitList.push(e);
            FX.particles.push(new Particle(e.x, e.y, 'blood'));
            // 修复：通过事件发送伤害文字
            if (!Game.zenMode) {
                window.dispatchEvent(new CustomEvent('floatText', { detail: { x: e.x, y: e.y, text: Math.floor(this.dmg), color: '#fff' } }));
            }
            if (e.hp <= 0) {
                e.dead = true; Game.kills++;
                Game.entities.push(new Pickup(e.x, e.y, 'xp'));
                if (Math.random() < (e.isElite ? 1 : 0.05)) Game.entities.push(new Pickup(e.x, e.y, 'soul'));
                if (Game.zenMode) {
                    Game.player.zenCharge += 5;
                    if (Game.player.zenCharge >= 100) {
                        Game.player.zenCharge = 0;
                        Game.entities.forEach(en => { if (en instanceof Enemy) { en.hp = -1; en.dead = true; FX.particles.push(new Particle(en.x, en.y, 'fire')); } });
                        if (AudioEngine.ctx) AudioEngine.playTone(523.25, 'sine', 2.0, 0.3);
                        window.dispatchEvent(new CustomEvent('zenFlash'));
                    }
                }
            }
            if (this.pierce > 0) this.pierce--; else { this.dead = true; break; }
        }
    }
    draw(ctx) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(this.x, this.y, Game.zenMode ? 4 : 3, 0, Math.PI * 2); ctx.fill(); }
}

export class Pickup extends Entity {
    constructor(x, y, t) { super(x, y); this.type = t; this.val = t === 'xp' ? 10 : Math.ceil(10 * Config.diffs[Game.currentDiffIdx].goldMod); this.t = Math.random() * 100; }
    update() {
        this.t += 0.1; const p = Game.player, d = this.dist(p);
        if (d < p.pickupRange) {
            this.x += (p.x - this.x) * 0.2; this.y += (p.y - this.y) * 0.2;
            if (d < 20) {
                this.dead = true;
                if (AudioEngine.ctx) AudioEngine.playTone(880 + Math.random() * 200, 'sine', 0.1, 0.05);
                if (this.type === 'xp') p.xp += this.val;
                else { 
                    Game.soulsRun += this.val; 
                    // 修复：通过事件发送文字
                    if (!Game.zenMode) {
                        window.dispatchEvent(new CustomEvent('floatText', { detail: { x: p.x, y: p.y - 20, text: `+${this.val}`, color: '#fb0' } }));
                    }
                }
            }
        }
    }
    draw(ctx) {
        const s = 1 + Math.sin(this.t) * 0.3; ctx.fillStyle = this.type === 'xp' ? '#0ff' : '#fb0';
        ctx.shadowBlur = 10; ctx.shadowColor = ctx.fillStyle; ctx.beginPath();
        if (this.type === 'xp') { ctx.moveTo(this.x, this.y - 5 * s); ctx.lineTo(this.x + 5 * s, this.y); ctx.lineTo(this.x, this.y + 5 * s); ctx.lineTo(this.x - 5 * s, this.y); } else { ctx.arc(this.x, this.y, 4 * s, 0, Math.PI * 2); }
        ctx.fill(); ctx.shadowBlur = 0;
    }
}