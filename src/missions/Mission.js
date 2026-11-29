/**
 * Base Mission class providing common objective tracking, status management,
 * and lifecycle hooks for JAAT-6 open-world missions.
 */
export class Mission {
  constructor(config = {}) {
    this.id = config.id || 'mission_base';
    this.title = config.title || 'Untitled Mission';
    this.subtitle = config.subtitle || 'Open World Objective';
    this.description = config.description || '';
    this.rewardCash = config.rewardCash || 1000;
    this.rewardXp = config.rewardXp || 100;

    // Status: 'IDLE' | 'ACTIVE' | 'COMPLETED' | 'FAILED'
    this.status = 'IDLE';
    this.failReason = '';
    this.objectives = config.objectives || [];
    this.currentObjectiveIndex = 0;
  }

  start() {
    this.status = 'ACTIVE';
    this.currentObjectiveIndex = 0;
    this.failReason = '';
    this.objectives.forEach(obj => obj.isCompleted = false);
    this.onStart();
  }

  completeObjective(index) {
    if (this.objectives[index]) {
      this.objectives[index].isCompleted = true;
      if (index === this.currentObjectiveIndex) {
        this.currentObjectiveIndex++;
      }
    }
  }

  getCurrentObjective() {
    if (this.status !== 'ACTIVE') return null;
    return this.objectives[this.currentObjectiveIndex] || null;
  }

  getProgress() {
    if (this.objectives.length === 0) return 0;
    const completed = this.objectives.filter(o => o.isCompleted).length;
    return Math.floor((completed / this.objectives.length) * 100);
  }

  fail(reason = 'Mission Failed') {
    this.status = 'FAILED';
    this.failReason = reason;
    this.onFail(reason);
  }

  complete() {
    this.status = 'COMPLETED';
    this.objectives.forEach(o => o.isCompleted = true);
    this.onComplete();
  }

  reset() {
    this.status = 'IDLE';
    this.currentObjectiveIndex = 0;
    this.failReason = '';
    this.objectives.forEach(obj => obj.isCompleted = false);
    this.onReset();
  }

  // Lifecycle extension hooks to override in subclasses
  onStart() {}
  onUpdate(delta, player, world, audioManager, inputManager) {}
  onComplete() {}
  onFail(reason) {}
  onReset() {}
  cleanUp() {}
}
