// Game Settings & Combat Feedback (Sensitivity, FOV, Volume, Crosshair, Particles)
class BedwarsSettingsManager {
  constructor() {
    this.STORAGE_KEY = 'bedwars_settings_v1';
    this.data = this.load();
    this.bindEvents();
  }

  getDefault() {
    return {
      mouseSensitivity: 1.0,
      fov: 75,
      volume: 0.65,
      muted: false,
      crosshairStyle: 'classic',
      particlesEnabled: true,
      quality: 'medium'
    };
  }

  load() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) return Object.assign(this.getDefault(), JSON.parse(raw));
    } catch (e) {}
    return this.getDefault();
  }

  save() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {}
    this.applyAll();
  }

  applyAll() {
    // 1. Audio volume
    if (window.soundManager && window.soundManager.masterGain && window.soundManager.ctx) {
      const gainVal = this.data.muted ? 0 : this.data.volume;
      window.soundManager.masterGain.gain.setValueAtTime(gainVal, window.soundManager.ctx.currentTime);
    }

    // 2. Crosshair style
    const ch = document.getElementById('crosshair');
    if (ch) {
      if (this.data.crosshairStyle === 'dot') {
        ch.style.width = '6px';
        ch.style.height = '6px';
        ch.style.borderRadius = '50%';
        ch.style.border = '2px solid #22d3ee';
        ch.style.background = '#fff';
      } else if (this.data.crosshairStyle === 'circle') {
        ch.style.width = '18px';
        ch.style.height = '18px';
        ch.style.borderRadius = '50%';
        ch.style.border = '2px solid rgba(255,255,255,0.9)';
        ch.style.background = 'transparent';
      } else {
        ch.style.width = '';
        ch.style.height = '';
        ch.style.borderRadius = '';
        ch.style.border = '';
        ch.style.background = '';
      }
    }

    // 3. Camera FOV & Quality preset (pixelRatio, draw distance, fog)
    const qMap = {
      low: { pixelRatio: 1.0, far: 160, fogNear: 40, fogFar: 150 },
      medium: { pixelRatio: 1.25, far: 240, fogNear: 70, fogFar: 225 },
      high: { pixelRatio: 1.5, far: 340, fogNear: 100, fogFar: 320 }
    };
    const qCfg = qMap[this.data.quality || 'medium'] || qMap.medium;

    if (window.game) {
      if (window.game.renderer) {
        window.game.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qCfg.pixelRatio));
      }
      if (window.game.camera) {
        window.game.camera.far = qCfg.far;
        if (!window.player || !window.player.isDrawingBow) {
          window.game.camera.fov = this.data.fov;
        }
        window.game.camera.updateProjectionMatrix();
      }
      if (window.game.scene && window.game.scene.fog) {
        window.game.scene.fog.near = qCfg.fogNear;
        window.game.scene.fog.far = qCfg.fogFar;
      }
    } else if (window.player && window.player.camera && !window.player.isDrawingBow) {
      window.player.camera.fov = this.data.fov;
      window.player.camera.updateProjectionMatrix();
    }
  }

  bindEvents() {
    window.addEventListener('DOMContentLoaded', () => {
      const openBtn = document.getElementById('open-settings-modal-btn');
      const closeBtn = document.getElementById('settings-modal-close-btn');
      if (openBtn) openBtn.addEventListener('click', () => this.openModal());
      if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal());
      this.applyAll();
    });

    window.addEventListener('keydown', e => {
      if (e.code === 'KeyO' && !e.target.matches('input,textarea')) {
        const modal = document.getElementById('settings-modal');
        if (modal) {
          if (modal.style.display === 'flex') this.closeModal();
          else this.openModal();
        }
      }
    });
  }

  openModal() {
    const modal = document.getElementById('settings-modal');
    if (!modal) return;
    if (document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (e) {}
    }
    this.renderModal();
    modal.style.display = 'flex';
  }

  closeModal() {
    const modal = document.getElementById('settings-modal');
    if (modal) modal.style.display = 'none';
  }

  renderModal() {
    const body = document.getElementById('settings-modal-body');
    if (!body) return;
    const d = this.data;

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div>
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
            <span>🖱️ 鼠标灵敏度</span>
            <b id="set-sens-val">${d.mouseSensitivity.toFixed(1)}x</b>
          </div>
          <input id="set-sens" type="range" min="0.3" max="2.5" step="0.1" value="${d.mouseSensitivity}" style="width:100%;">
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
            <span>👁️ 视野范围 (FOV)</span>
            <b id="set-fov-val">${d.fov}°</b>
          </div>
          <input id="set-fov" type="range" min="70" max="110" step="1" value="${d.fov}" style="width:100%;">
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
            <span>🔊 主音量</span>
            <b id="set-vol-val">${d.muted ? '已静音' : Math.round(d.volume * 100) + '%'}</b>
          </div>
          <div style="display:flex;gap:10px;align-items:center;">
            <input id="set-vol" type="range" min="0" max="1" step="0.05" value="${d.volume}" style="flex:1;">
            <button id="set-mute-btn" type="button" style="background:${d.muted ? '#dc2626' : '#334155'};color:#fff;border:none;border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px;">${d.muted ? '🔇 取消静音' : '🔊 静音'}</button>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:13px;">🎯 准星样式</span>
          <select id="set-crosshair" style="background:#1e293b;color:#fff;border:1px solid #475569;border-radius:6px;padding:4px 10px;">
            <option value="classic" ${d.crosshairStyle === 'classic' ? 'selected' : ''}>经典十字</option>
            <option value="dot" ${d.crosshairStyle === 'dot' ? 'selected' : ''}>青色中心点</option>
            <option value="circle" ${d.crosshairStyle === 'circle' ? 'selected' : ''}>空心圆环</option>
          </select>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:13px;">🖥️ 画质与视距</span>
          <select id="set-quality" style="background:#1e293b;color:#fff;border:1px solid #475569;border-radius:6px;padding:4px 10px;">
            <option value="low" ${d.quality === 'low' ? 'selected' : ''}>流畅 (1.0x / 短视距)</option>
            <option value="medium" ${(!d.quality || d.quality === 'medium') ? 'selected' : ''}>标准 (1.25x / 中视距)</option>
            <option value="high" ${d.quality === 'high' ? 'selected' : ''}>高清 (1.5x / 远视距)</option>
          </select>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:13px;">✨ 粒子特效（关闭可提升帧率）</span>
          <input id="set-particles" type="checkbox" ${d.particlesEnabled ? 'checked' : ''} style="width:18px;height:18px;">
        </div>
      </div>
    `;

    document.getElementById('set-sens').oninput = e => {
      this.data.mouseSensitivity = parseFloat(e.target.value);
      document.getElementById('set-sens-val').innerText = `${this.data.mouseSensitivity.toFixed(1)}x`;
      this.save();
    };
    document.getElementById('set-fov').oninput = e => {
      this.data.fov = parseInt(e.target.value, 10);
      document.getElementById('set-fov-val').innerText = `${this.data.fov}°`;
      this.save();
    };
    document.getElementById('set-vol').oninput = e => {
      this.data.volume = parseFloat(e.target.value);
      this.data.muted = false;
      document.getElementById('set-vol-val').innerText = `${Math.round(this.data.volume * 100)}%`;
      this.save();
    };
    document.getElementById('set-mute-btn').onclick = () => {
      this.data.muted = !this.data.muted;
      this.save();
      this.renderModal();
    };
    document.getElementById('set-crosshair').onchange = e => {
      this.data.crosshairStyle = e.target.value;
      this.save();
    };
    document.getElementById('set-quality').onchange = e => {
      this.data.quality = e.target.value;
      this.save();
    };
    document.getElementById('set-particles').onchange = e => {
      this.data.particlesEnabled = e.target.checked;
      this.save();
    };
  }
}

window.BedwarsSettings = new BedwarsSettingsManager();
