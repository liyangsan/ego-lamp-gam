import { SaveData } from './config.js';
import { Game } from './state.js';

export const AudioEngine = {
    ctx: null,
    masterGain: null,
    filterNode: null,
    delayNode: null,
    beatCount: 0,
    
    init: function() {
        if (this.ctx) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = SaveData.settings.volume / 100;
        
        this.filterNode = this.ctx.createBiquadFilter();
        this.filterNode.type = 'lowpass';
        this.filterNode.frequency.value = 800;
        
        // Delay Line (Echo)
        this.delayNode = this.ctx.createDelay();
        this.delayNode.delayTime.value = 0.35;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.3;
        
        this.delayNode.connect(feedback);
        feedback.connect(this.delayNode);
        
        this.filterNode.connect(this.masterGain);
        this.filterNode.connect(this.delayNode);
        this.delayNode.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        
        setInterval(() => this.updateAtmosphere(), 4000);
        setInterval(() => this.updateRhythm(), 250);
    },

    resume: function() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    playTone: function(freq, type, duration, vol = 0.5, attack = 0.05) {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        osc.connect(gain);
        gain.connect(this.filterNode);
        
        const now = this.ctx.currentTime;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(vol, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        
        osc.start();
        osc.stop(now + duration);
    },

    updateAtmosphere: function() {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (Game.state === 'MENU' || (Game.state === 'PLAY' && Game.zenMode)) {
            this.playTone(Game.zenMode ? 110 : 65, 'triangle', 6.0, 0.2, 2.0);
        }
    },

    updateRhythm: function() {
        if (!this.ctx || this.ctx.state !== 'running' || Game.state === 'PAUSED') return;
        this.beatCount++;
        if (Game.state === 'PLAY' && !Game.zenMode) {
            // 正常模式: 动态心跳 + 黑暗琶音
            const stress = (1 - (Game.player ? Game.player.hp / Game.player.maxHp : 1));
            this.filterNode.frequency.setTargetAtTime(600 + stress * 1000, this.ctx.currentTime, 0.2);
            
            if (this.beatCount % 4 === 0) this.playTone(55, 'sine', 0.4, 0.6, 0.01); // Kick
            if (Math.random() < 0.2 + stress * 0.3) this.playTone(this.generateMelody(true), 'triangle', 0.2, 0.2, 0.02);
        } else if (Game.state === 'PLAY' && Game.zenMode) {
            // 禅意模式
            this.filterNode.frequency.setTargetAtTime(1000, this.ctx.currentTime, 0.5);
            if (Math.random() < 0.15) this.playTone(this.generateMelody(false), 'sine', 2.0, 0.15, 0.5);
        }
    },

    generateMelody: function(dark) {
        const scale = dark ? [130.81, 155.56, 174.61, 196.00, 233.08] : [261.63, 293.66, 329.63, 392.00, 440.00];
        return scale[Math.floor(Math.random() * scale.length)] * (Math.random() > 0.8 ? 2 : 1);
    }
};