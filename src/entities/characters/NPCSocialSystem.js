/**
 * NPCSocialSystem.js
 * ------------------
 * Centralized personality, daily routine, social interaction, consensual relationship,
 * and bounded memory system for JAAT-6 adult NPCs.
 */

export const PERSONALITIES = [
  'FRIENDLY',
  'SHY',
  'SOCIAL',
  'AGGRESSIVE',
  'CONFIDENT',
  'CURIOUS',
  'RESERVED',
  'PLAYFUL',
  'HELPFUL',
  'NERVOUS'
];

export const RELATIONSHIP_STAGES = [
  'STRANGER',
  'ACQUAINTANCE',
  'FRIEND',
  'CLOSE_FRIEND',
  'ROMANTIC_INTEREST',
  'PARTNER'
];

const PERSONALITY_WEIGHTS = {
  FRIENDLY:   { greetChance: 0.85, talkWillingness: 0.85, romanceOpenness: 0.65, panicThreshold: 0.4 },
  SHY:        { greetChance: 0.35, talkWillingness: 0.45, romanceOpenness: 0.40, panicThreshold: 0.7 },
  SOCIAL:     { greetChance: 0.92, talkWillingness: 0.95, romanceOpenness: 0.75, panicThreshold: 0.35 },
  AGGRESSIVE: { greetChance: 0.20, talkWillingness: 0.30, romanceOpenness: 0.20, panicThreshold: 0.15 },
  CONFIDENT:  { greetChance: 0.75, talkWillingness: 0.80, romanceOpenness: 0.70, panicThreshold: 0.25 },
  CURIOUS:    { greetChance: 0.80, talkWillingness: 0.88, romanceOpenness: 0.55, panicThreshold: 0.45 },
  RESERVED:   { greetChance: 0.30, talkWillingness: 0.40, romanceOpenness: 0.30, panicThreshold: 0.50 },
  PLAYFUL:    { greetChance: 0.88, talkWillingness: 0.90, romanceOpenness: 0.80, panicThreshold: 0.35 },
  HELPFUL:    { greetChance: 0.90, talkWillingness: 0.85, romanceOpenness: 0.50, panicThreshold: 0.40 },
  NERVOUS:    { greetChance: 0.40, talkWillingness: 0.35, romanceOpenness: 0.25, panicThreshold: 0.85 }
};

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export class NPCSocialProfile {
  constructor(npcId, category = 'CIVILIAN_MALE', isAdult = true) {
    this.npcId = String(npcId || 'npc_unknown');
    this.category = category;
    this.isAdult = Boolean(isAdult);

    const h = hashSeed(this.npcId);
    this.personality = PERSONALITIES[h % PERSONALITIES.length];
    this.weights = PERSONALITY_WEIGHTS[this.personality];

    // Relationship & bounded memory
    this.relationshipScore = 0; // -100 to 100
    this.relationshipStage = 'STRANGER';
    this.memory = []; // Max 12 recent events
    this.maxMemory = 12;

    this.loadMemory();
  }

  getRelationshipStageFromScore(score) {
    if (score >= 80) return 'PARTNER';
    if (score >= 55) return 'ROMANTIC_INTEREST';
    if (score >= 35) return 'CLOSE_FRIEND';
    if (score >= 15) return 'FRIEND';
    if (score >= 5) return 'ACQUAINTANCE';
    return 'STRANGER';
  }

  recordEvent(type, deltaScore = 0, note = '') {
    this.relationshipScore = Math.max(-100, Math.min(100, this.relationshipScore + deltaScore));
    this.relationshipStage = this.getRelationshipStageFromScore(this.relationshipScore);

    this.memory.push({
      type,
      deltaScore,
      note,
      timestamp: Date.now()
    });
    if (this.memory.length > this.maxMemory) {
      this.memory.shift();
    }
    this.saveMemory();
  }

  hasMetPlayer() {
    return this.memory.length > 0;
  }

  /**
   * Evaluates a player-initiated social or romantic interaction.
   * Romantic interactions require isAdult === true, sufficient relationship stage, and consent.
   */
  evaluatePlayerInteraction(action) {
    const romanticActions = ['HOLDING_HANDS', 'KISSING', 'ROMANTIC_TALK', 'DANCE_TOGETHER'];
    const friendlyActions = ['GREET', 'WAVE', 'HANDSHAKE', 'HIGH_FIVE', 'TALK', 'HUG'];

    if (romanticActions.includes(action)) {
      if (!this.isAdult) {
        return { accepted: false, animState: 'IDLE', response: 'Interaction not available.' };
      }
      if (this.relationshipScore < 35) {
        this.recordEvent(`DECLINED_${action}`, -2, 'Too early for romantic gesture');
        return {
          accepted: false,
          animState: 'IDLE',
          response: 'Hum abhi itne kareeb nahi hain, pehle dosti karte hain.'
        };
      }
      if (this.weights.romanceOpenness < 0.3 && this.relationshipScore < 55) {
        return {
          accepted: false,
          animState: 'IDLE',
          response: 'Abhi mera mann nahi hai, shayad baad me.'
        };
      }
      this.recordEvent(action, 8, `Consensual ${action}`);
      const animMap = {
        HOLDING_HANDS: 'HOLDING_HANDS',
        KISSING: 'KISSING',
        ROMANTIC_TALK: 'TALKING',
        DANCE_TOGETHER: 'DANCING'
      };
      return {
        accepted: true,
        animState: animMap[action] || 'TALKING',
        response: 'Mujhe bhi aapke saath waqt bitana accha lagta hai!'
      };
    }

    if (friendlyActions.includes(action)) {
      if (this.personality === 'AGGRESSIVE' && this.relationshipScore < 0) {
        return {
          accepted: false,
          animState: 'ALERT',
          response: 'Abhi door raho, mood kharab hai!'
        };
      }
      const delta = action === 'HUG' ? 6 : 4;
      this.recordEvent(action, delta, `Friendly ${action}`);
      const animMap = {
        GREET: 'GREETING',
        WAVE: 'WAVING',
        HANDSHAKE: 'HANDSHAKE',
        HIGH_FIVE: 'HIGH_FIVE',
        TALK: 'TALKING',
        HUG: 'HUGGING'
      };
      const warmPrefix = this.hasMetPlayer() && this.relationshipScore >= 15 ? 'Arre dost! ' : '';
      return {
        accepted: true,
        animState: animMap[action] || 'TALKING',
        response: `${warmPrefix}Ram Ram bhai! Sab badhiya chal raha hai.`
      };
    }

    return { accepted: false, animState: 'IDLE', response: '...' };
  }

  getRoutinePhase(hourOfDay = 12) {
    if (hourOfDay >= 6 && hourOfDay < 12) return 'MORNING';
    if (hourOfDay >= 12 && hourOfDay < 17) return 'AFTERNOON';
    if (hourOfDay >= 17 && hourOfDay < 21) return 'EVENING';
    return 'NIGHT';
  }

  saveMemory() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem('jaat6_npc_memory');
      const store = raw ? JSON.parse(raw) : {};
      store[this.npcId] = {
        relationshipScore: this.relationshipScore,
        relationshipStage: this.relationshipStage,
        memory: this.memory
      };
      localStorage.setItem('jaat6_npc_memory', JSON.stringify(store));
    } catch (_) {}
  }

  loadMemory() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem('jaat6_npc_memory');
      if (!raw) return;
      const store = JSON.parse(raw);
      const saved = store?.[this.npcId];
      if (saved && typeof saved === 'object') {
        this.relationshipScore = Number(saved.relationshipScore) || 0;
        this.relationshipStage = this.getRelationshipStageFromScore(this.relationshipScore);
        this.memory = Array.isArray(saved.memory) ? saved.memory.slice(-this.maxMemory) : [];
      }
    } catch (_) {}
  }
}
