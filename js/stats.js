// Persistent Match Statistics & Achievements System
class BedwarsStatsManager {
  constructor() {
    this.STORAGE_KEY = 'bedwars_stats_v1';
    this.achievements = [
      { id: 'first_win', name: '初战告捷', desc: '赢得第 1 场对局胜利', icon: '🏆', check: s => s.wins >= 1 },
      { id: 'streak_3', name: '势不可挡', desc: '达成 3 连胜', icon: '🔥', check: s => s.maxWinStreak >= 3 },
      { id: 'bed_breaker_5', name: '拆床专家', desc: '累计破坏 5 张敌方床铺', icon: '🛏️', check: s => s.bedsBroken >= 5 },
      { id: 'bed_breaker_20', name: '拆床大师', desc: '累计破坏 20 张敌方床铺', icon: '💥', check: s => s.bedsBroken >= 20 },
      { id: 'slayer_10', name: '十杀战神', desc: '累计击杀 10 名敌人', icon: '⚔️', check: s => s.kills >= 10 },
      { id: 'slayer_50', name: '百战老兵', desc: '累计击杀 50 名敌人', icon: '👑', check: s => s.kills >= 50 },
      { id: 'final_killer', name: '终结者', desc: '累计完成 5 次最终击杀', icon: '☠️', check: s => s.finalKills >= 5 },
      { id: 'tnt_expert', name: '爆破专家', desc: '使用 TNT 累计炸毁 20 个方块', icon: '💣', check: s => s.tntBlocksBroken >= 20 }
    ];
    this.data = this.load();
    this.bindEvents();
  }

  getDefaultData() {
    return {
      gamesPlayed: 0,
      wins: 0,
      losses: 0,
      winStreak: 0,
      maxWinStreak: 0,
      kills: 0,
      finalKills: 0,
      bedsBroken: 0,
      tntBlocksBroken: 0,
      unlockedAchievements: []
    };
  }

  load() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        return Object.assign(this.getDefaultData(), JSON.parse(raw));
      }
    } catch (e) {}
    return this.getDefaultData();
  }

  save() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {}
  }

  recordTntBreak(count) {
    if (!count || count <= 0) return;
    this.data.tntBlocksBroken += count;
    this.checkAchievements();
    this.save();
  }

  recordMatch(isWin, matchStats = {}) {
    this.data.gamesPlayed += 1;
    if (isWin) {
      this.data.wins += 1;
      this.data.winStreak += 1;
      if (this.data.winStreak > this.data.maxWinStreak) {
        this.data.maxWinStreak = this.data.winStreak;
      }
    } else {
      this.data.losses += 1;
      this.data.winStreak = 0;
    }
    this.data.kills += matchStats.kills || 0;
    this.data.finalKills += matchStats.finalKills || 0;
    this.data.bedsBroken += matchStats.bedsBroken || 0;

    this.checkAchievements();
    this.save();
  }

  checkAchievements() {
    for (const ach of this.achievements) {
      if (!this.data.unlockedAchievements.includes(ach.id) && ach.check(this.data)) {
        this.data.unlockedAchievements.push(ach.id);
        this.showAchievementToast(ach);
      }
    }
  }

  showAchievementToast(ach) {
    if (window.game && typeof window.game.addChatMessage === 'function') {
      window.game.addChatMessage(`§6★ [成就解锁] ${ach.icon} ${ach.name} — §e${ach.desc}`);
    }
    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(1320);
    }

    const toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;top:24px;right:24px;z-index:99999;background:rgba(15,23,42,0.95);border:2px solid #f59e0b;border-radius:10px;padding:12px 18px;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,0.5);display:flex;align-items:center;gap:12px;font-family:sans-serif;animation:fadeIn 0.25s ease;';
    toast.innerHTML = `
      <div style="font-size:28px;">${ach.icon}</div>
      <div>
        <div style="font-size:12px;color:#fbbf24;font-weight:bold;">成就解锁！</div>
        <div style="font-size:15px;font-weight:bold;">${ach.name}</div>
        <div style="font-size:12px;color:#cbd5e1;">${ach.desc}</div>
      </div>
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 4200);
  }

  bindEvents() {
    window.addEventListener('DOMContentLoaded', () => {
      const openBtn = document.getElementById('open-stats-modal-btn');
      const closeBtn = document.getElementById('stats-modal-close-btn');
      const resetBtn = document.getElementById('stats-reset-btn');
      if (openBtn) openBtn.addEventListener('click', () => this.openModal());
      if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal());
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (confirm('确定要清空所有战绩与成就记录吗？')) {
            this.data = this.getDefaultData();
            this.save();
            this.renderModal();
          }
        });
      }
    });
  }

  openModal() {
    const modal = document.getElementById('stats-modal');
    if (modal) {
      this.renderModal();
      modal.style.display = 'flex';
    }
  }

  closeModal() {
    const modal = document.getElementById('stats-modal');
    if (modal) modal.style.display = 'none';
  }

  renderModal() {
    const body = document.getElementById('stats-modal-body');
    if (!body) return;
    const d = this.data;
    const winRate = d.gamesPlayed > 0 ? Math.round((d.wins / d.gamesPlayed) * 100) : 0;

    const achHtml = this.achievements.map(ach => {
      const unlocked = d.unlockedAchievements.includes(ach.id);
      return `
        <div style="padding:10px;border-radius:8px;background:${unlocked ? 'rgba(245,158,11,0.16)' : 'rgba(30,41,59,0.7)'};border:1px solid ${unlocked ? '#f59e0b' : '#334155'};display:flex;align-items:center;gap:10px;opacity:${unlocked ? 1 : 0.55};">
          <div style="font-size:24px;">${ach.icon}</div>
          <div style="flex:1;">
            <div style="font-weight:bold;font-size:13px;color:${unlocked ? '#fde047' : '#94a3b8'};">${ach.name} ${unlocked ? '✔' : '🔒'}</div>
            <div style="font-size:12px;color:#cbd5e1;">${ach.desc}</div>
          </div>
        </div>
      `;
    }).join('');

    body.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px;">
        <div style="background:rgba(30,41,59,0.85);padding:10px;border-radius:8px;text-align:center;">
          <div style="font-size:11px;color:#94a3b8;">总场次</div>
          <div style="font-size:18px;font-weight:bold;color:#fff;">${d.gamesPlayed}</div>
        </div>
        <div style="background:rgba(30,41,59,0.85);padding:10px;border-radius:8px;text-align:center;">
          <div style="font-size:11px;color:#94a3b8;">胜率 (${d.wins}胜)</div>
          <div style="font-size:18px;font-weight:bold;color:#4ade80;">${winRate}%</div>
        </div>
        <div style="background:rgba(30,41,59,0.85);padding:10px;border-radius:8px;text-align:center;">
          <div style="font-size:11px;color:#94a3b8;">当前/最高连胜</div>
          <div style="font-size:18px;font-weight:bold;color:#fb923c;">${d.winStreak} / ${d.maxWinStreak}</div>
        </div>
        <div style="background:rgba(30,41,59,0.85);padding:10px;border-radius:8px;text-align:center;">
          <div style="font-size:11px;color:#94a3b8;">击杀 / 最终击杀</div>
          <div style="font-size:18px;font-weight:bold;color:#f87171;">${d.kills} / ${d.finalKills}</div>
        </div>
      </div>
      <div style="font-size:13px;color:#cbd5e1;margin-bottom:10px;">
        🛏️ 累计破坏床铺: <b style="color:#fff;">${d.bedsBroken}</b> &nbsp;|&nbsp;
        💣 TNT 炸毁方块: <b style="color:#fff;">${d.tntBlocksBroken}</b> &nbsp;|&nbsp;
        🏅 已解锁成就: <b style="color:#fde047;">${d.unlockedAchievements.length} / ${this.achievements.length}</b>
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;max-height:260px;overflow-y:auto;">
        ${achHtml}
      </div>
    `;
  }
}

window.BedwarsStats = new BedwarsStatsManager();
