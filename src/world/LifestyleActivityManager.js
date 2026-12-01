/**
 * LifestyleActivityManager
 * ------------------------
 * Coordinates consensual adult social/dating activities across Hodal's
 * restaurants, club, beach, and owned properties, persisting completed
 * social activities and relationship summaries in jaat6_game_save.
 */

export const SOCIAL_ACTIVITIES = {
  RESTAURANT_DATE: { id: 'RESTAURANT_DATE', name: 'Dhaba / Restaurant Date', minScore: 15, cost: 150, rewardScore: 12, anim: 'EATING' },
  CLUB_DANCE:      { id: 'CLUB_DANCE',      name: 'Club Hodal Dance',        minScore: 15, cost: 100, rewardScore: 10, anim: 'DANCING' },
  BEACH_WALK:      { id: 'BEACH_WALK',      name: 'Beach Walk & Relax',      minScore: 5,  cost: 0,   rewardScore: 8,  anim: 'RELAXING' },
  BEACH_VOLLEYBALL:{ id: 'BEACH_VOLLEYBALL',name: 'Beach Volleyball',        minScore: 5,  cost: 0,   rewardScore: 9,  anim: 'PLAYING' },
  PROPERTY_VISIT:  { id: 'PROPERTY_VISIT',  name: 'Home Social Visit',       minScore: 25, cost: 0,   rewardScore: 14, anim: 'TALKING' }
};

export class LifestyleActivityManager {
  constructor(missionManager = null) {
    this.missionManager = missionManager;
    this.activeActivity = null; // { activityId, npcId, npc, startedAt }
    this.refusalCooldowns = new Map(); // npcId -> timestamp
    this.completedSocialActivities = [];
    this.loadFromSave();
  }

  inviteNPC(npc, activityId, now = Date.now()) {
    const act = SOCIAL_ACTIVITIES[activityId];
    if (!act) return { accepted: false, reason: 'Invalid activity' };
    if (!npc || !npc.social) return { accepted: false, reason: 'NPC has no social profile' };
    if (!npc.social.isAdult) return { accepted: false, reason: 'Adult-only activity' };

    if (this.activeActivity) {
      return { accepted: false, reason: 'Another social activity is already active' };
    }

    const npcId = npc.social.npcId;
    const cooldownUntil = this.refusalCooldowns.get(npcId) || 0;
    if (now < cooldownUntil) {
      return { accepted: false, reason: 'NPC recently declined; try again later' };
    }

    if (npc.social.relationshipScore < act.minScore) {
      this.refusalCooldowns.set(npcId, now + 30000);
      return { accepted: false, reason: 'Relationship stage too low for this activity' };
    }

    const willingness = npc.social.weights?.talkWillingness ?? 0.5;
    if ((npc.social.personality === 'AGGRESSIVE' || willingness < 0.4) && npc.social.relationshipScore < act.minScore + 15) {
      this.refusalCooldowns.set(npcId, now + 30000);
      return { accepted: false, reason: `NPC (${npc.social.personality}) declined the invitation` };
    }

    if (act.cost > 0 && this.missionManager && (Number(this.missionManager.cash) || 0) < act.cost) {
      return { accepted: false, reason: 'Insufficient cash for activity' };
    }

    if (act.cost > 0 && this.missionManager) {
      this.missionManager.cash -= act.cost;
      this.missionManager.saveGame?.();
    }

    this.activeActivity = {
      activityId,
      npcId,
      npc,
      startedAt: now
    };
    return { accepted: true, activity: act, npcId };
  }

  completeActivity() {
    if (!this.activeActivity) return { success: false, reason: 'No active activity' };
    const { activityId, npcId, npc } = this.activeActivity;
    const act = SOCIAL_ACTIVITIES[activityId];

    npc.social.recordEvent(`ACTIVITY_${activityId}`, act.rewardScore, `Completed ${act.name}`);
    this.completedSocialActivities.push({ activityId, npcId, timestamp: Date.now() });
    if (this.completedSocialActivities.length > 50) {
      this.completedSocialActivities.shift();
    }
    this.activeActivity = null;
    this.saveToStorage();
    return {
      success: true,
      activityId,
      relationshipStage: npc.social.relationshipStage,
      relationshipScore: npc.social.relationshipScore
    };
  }

  cancelActivity() {
    if (!this.activeActivity) return false;
    this.activeActivity = null;
    return true;
  }

  saveToStorage() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem('jaat6_game_save');
      const data = raw ? JSON.parse(raw) : {};
      data.completedSocialActivities = this.completedSocialActivities;
      localStorage.setItem('jaat6_game_save', JSON.stringify(data));
    } catch (_) {}
  }

  loadFromSave() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem('jaat6_game_save');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data?.completedSocialActivities)) {
        this.completedSocialActivities = data.completedSocialActivities.slice(-50);
      }
    } catch (_) {}
  }
}
