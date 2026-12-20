// Game Settings & Combat Feedback (Sensitivity, FOV, Volume, Crosshair, Particles)
class BedwarsSettingsManager {
  constructor() {
    this.STORAGE_KEY = 'bedwars_settings_v1';
    this.data = this.load();
    this._inputTestActive = false;
    this._inputTestCleanup = null;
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
      quality: 'medium',
      keystrokesHud: true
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

    // 4. In-game Keystrokes + CPS HUD
    this.ensureKeystrokesHud();
    if (this._ksHud) {
      this._ksHud.style.display = this.data.keystrokesHud ? 'flex' : 'none';
    }
  }

  ensureKeystrokesHud() {
    if (this._ksHud) return;
    if (typeof document === 'undefined' || !document.body) return;
    const hud = document.createElement('div');
    hud.id = 'keystrokes-hud';
    hud.style.cssText = 'position:fixed;top:68px;left:16px;z-index:40;pointer-events:none;display:none;flex-direction:column;gap:4px;user-select:none;font-family:monospace;font-weight:bold;';
    const boxStyle = 'background:rgba(15,23,42,0.62);border:1px solid rgba(255,255,255,0.22);border-radius:4px;color:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;text-shadow:1px 1px 1px #000;transition:background 0.06s,color 0.06s;';
    hud.innerHTML = `
      <div style="display:flex;gap:4px;justify-content:center;">
        <div data-ks-key="KeyW" style="${boxStyle}width:34px;height:30px;font-size:13px;">W</div>
      </div>
      <div style="display:flex;gap:4px;justify-content:center;">
        <div data-ks-key="KeyA" style="${boxStyle}width:34px;height:30px;font-size:13px;">A</div>
        <div data-ks-key="KeyS" style="${boxStyle}width:34px;height:30px;font-size:13px;">S</div>
        <div data-ks-key="KeyD" style="${boxStyle}width:34px;height:30px;font-size:13px;">D</div>
      </div>
      <div style="display:flex;gap:4px;justify-content:center;">
        <div data-ks-mb="0" style="${boxStyle}width:53px;height:32px;font-size:11px;line-height:1.1;"><span>LMB</span><span id="ks-lmb-cps" style="font-size:9px;color:#cbd5e1;">0 CPS</span></div>
        <div data-ks-mb="2" style="${boxStyle}width:53px;height:32px;font-size:11px;line-height:1.1;"><span>RMB</span><span id="ks-rmb-cps" style="font-size:9px;color:#cbd5e1;">0 CPS</span></div>
      </div>
      <div style="display:flex;justify-content:center;">
        <div data-ks-key="Space" style="${boxStyle}width:110px;height:20px;font-size:10px;letter-spacing:1px;">SPACE</div>
      </div>
    `;
    document.body.appendChild(hud);
    this._ksHud = hud;

    const lmbClicks = [];
    const rmbClicks = [];
    const setActive = (el, active) => {
      if (!el) return;
      if (active) {
        el.style.background = 'rgba(248,250,252,0.92)';
        el.style.color = '#0f172a';
        el.style.borderColor = '#38bdf8';
        el.style.textShadow = 'none';
      } else {
        el.style.background = 'rgba(15,23,42,0.62)';
        el.style.color = '#f8fafc';
        el.style.borderColor = 'rgba(255,255,255,0.22)';
        el.style.textShadow = '1px 1px 1px #000';
      }
    };

    const updateCps = () => {
      if (!this.data.keystrokesHud) return;
      const now = performance.now();
      while (lmbClicks.length && now - lmbClicks[0] > 1000) lmbClicks.shift();
      while (rmbClicks.length && now - rmbClicks[0] > 1000) rmbClicks.shift();
      const lEl = document.getElementById('ks-lmb-cps');
      const rEl = document.getElementById('ks-rmb-cps');
      if (lEl) lEl.innerText = `${lmbClicks.length} CPS`;
      if (rEl) rEl.innerText = `${rmbClicks.length} CPS`;
    };

    window.addEventListener('keydown', e => {
      if (!this.data.keystrokesHud) return;
      const el = hud.querySelector(`[data-ks-key="${e.code}"]`);
      if (el) setActive(el, true);
    });
    window.addEventListener('keyup', e => {
      const el = hud.querySelector(`[data-ks-key="${e.code}"]`);
      if (el) setActive(el, false);
    });
    window.addEventListener('mousedown', e => {
      if (!this.data.keystrokesHud) return;
      const now = performance.now();
      if (e.button === 0) lmbClicks.push(now);
      else if (e.button === 2) rmbClicks.push(now);
      const el = hud.querySelector(`[data-ks-mb="${e.button}"]`);
      if (el) setActive(el, true);
      updateCps();
    });
    window.addEventListener('mouseup', e => {
      const el = hud.querySelector(`[data-ks-mb="${e.button}"]`);
      if (el) setActive(el, false);
    });
    window.addEventListener('blur', () => {
      hud.querySelectorAll('[data-ks-key],[data-ks-mb]').forEach(el => setActive(el, false));
    });
    this._ksCpsTimer = setInterval(updateCps, 150);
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
        if (this._inputTestActive) return;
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
    this.stopInputTester();
    const modal = document.getElementById('settings-modal');
    if (modal) modal.style.display = 'none';
  }

  stopInputTester() {
    this._inputTestActive = false;
    if (typeof this._inputTestCleanup === 'function') {
      try { this._inputTestCleanup(); } catch (e) {}
      this._inputTestCleanup = null;
    }
  }

  startInputTester() {
    this.stopInputTester();
    const panel = document.getElementById('input-test-panel');
    if (!panel) return;
    this._inputTestActive = true;

    const lastKeyEl = document.getElementById('it-last-key');
    const mousePosEl = document.getElementById('it-mouse-pos');
    const wheelEl = document.getElementById('it-wheel-info');
    const pad = document.getElementById('input-test-mouse-pad');
    let wheelCount = 0;
    const testedKeys = new Set();
    const testedMouse = new Set();

    const setBadgeState = (el, active, tested) => {
      if (!el) return;
      if (active) {
        el.style.background = '#16a34a';
        el.style.borderColor = '#4ade80';
        el.style.color = '#fff';
      } else if (tested) {
        el.style.background = 'rgba(14, 116, 144, 0.55)';
        el.style.borderColor = '#22d3ee';
        el.style.color = '#e0f2fe';
      } else {
        el.style.background = '#1e293b';
        el.style.borderColor = '#475569';
        el.style.color = '#cbd5e1';
      }
    };

    const onKeyDown = e => {
      if (!this._inputTestActive) return;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      testedKeys.add(e.code);
      if (lastKeyEl) lastKeyEl.innerText = `按下: ${e.key === ' ' ? 'Space' : e.key} (${e.code})`;
      const badge = panel.querySelector(`[data-it-key="${e.code}"]`);
      setBadgeState(badge, true, true);
    };
    const onKeyUp = e => {
      if (!this._inputTestActive) return;
      const badge = panel.querySelector(`[data-it-key="${e.code}"]`);
      setBadgeState(badge, false, testedKeys.has(e.code));
    };
    const onMouseDown = e => {
      if (!this._inputTestActive) return;
      testedMouse.add(e.button);
      setBadgeState(panel.querySelector(`[data-it-mb="${e.button}"]`), true, true);
    };
    const onMouseUp = e => {
      if (!this._inputTestActive) return;
      setBadgeState(panel.querySelector(`[data-it-mb="${e.button}"]`), false, testedMouse.has(e.button));
    };
    const onWheel = e => {
      if (!this._inputTestActive) return;
      wheelCount++;
      const dir = e.deltaY < 0 ? '向上 ↑' : '向下 ↓';
      if (wheelEl) wheelEl.innerText = `${dir} (${wheelCount})`;
      const wb = panel.querySelector('[data-it-mb="wheel"]');
      setBadgeState(wb, true, true);
      setTimeout(() => setBadgeState(wb, false, true), 180);
    };
    const onMouseMove = e => {
      if (!this._inputTestActive || !mousePosEl) return;
      mousePosEl.innerText = `X:${e.clientX} Y:${e.clientY} (Δ${e.movementX || 0},${e.movementY || 0})`;
    };
    const onContextMenu = e => {
      if (this._inputTestActive) e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    if (pad) {
      pad.addEventListener('mousedown', onMouseDown);
      pad.addEventListener('wheel', onWheel, { passive: true });
      pad.addEventListener('mousemove', onMouseMove);
      pad.addEventListener('contextmenu', onContextMenu);
    }
    window.addEventListener('mouseup', onMouseUp);

    this._inputTestCleanup = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (pad) {
        pad.removeEventListener('mousedown', onMouseDown);
        pad.removeEventListener('wheel', onWheel);
        pad.removeEventListener('mousemove', onMouseMove);
        pad.removeEventListener('contextmenu', onContextMenu);
      }
      window.removeEventListener('mouseup', onMouseUp);
    };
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

        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:13px;">⌨️🖱️ 游戏内按键与 CPS 显示 (Keystrokes)</span>
          <input id="set-keystrokes" type="checkbox" ${d.keystrokesHud !== false ? 'checked' : ''} style="width:18px;height:18px;">
        </div>

        <div style="border-top:1px dashed rgba(148,163,184,0.35);padding-top:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-size:13px;font-weight:bold;color:#38bdf8;">⌨️🖱️ 鼠标与键盘检测</span>
            <div style="display:flex;gap:6px;">
              <button id="it-toggle-btn" type="button" style="background:#0284c7;color:#fff;border:none;border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px;">开始检测</button>
              <button id="it-reset-btn" type="button" style="background:#334155;color:#e2e8f0;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;display:none;">重置</button>
            </div>
          </div>
          <div id="input-test-panel" style="display:none;flex-direction:column;gap:8px;background:rgba(15,23,42,0.75);border:1px solid #334155;border-radius:8px;padding:10px;">
            <div id="input-test-mouse-pad" style="border:1px dashed #38bdf8;border-radius:6px;padding:8px;text-align:center;font-size:12px;color:#94a3b8;user-select:none;cursor:crosshair;">
              在此区域移动鼠标 / 点击左中右键 / 滚动滚轮测试
              <div id="it-mouse-pos" style="color:#e2e8f0;font-family:monospace;margin-top:4px;">X:-- Y:-- (Δ0,0)</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">
              <span data-it-mb="0" style="padding:3px 8px;border:1px solid #475569;border-radius:4px;font-size:11px;background:#1e293b;color:#cbd5e1;">左键</span>
              <span data-it-mb="1" style="padding:3px 8px;border:1px solid #475569;border-radius:4px;font-size:11px;background:#1e293b;color:#cbd5e1;">中键</span>
              <span data-it-mb="2" style="padding:3px 8px;border:1px solid #475569;border-radius:4px;font-size:11px;background:#1e293b;color:#cbd5e1;">右键</span>
              <span data-it-mb="wheel" style="padding:3px 8px;border:1px solid #475569;border-radius:4px;font-size:11px;background:#1e293b;color:#cbd5e1;">滚轮: <b id="it-wheel-info">--</b></span>
            </div>
            <div style="font-size:12px;color:#fbbf24;text-align:center;" id="it-last-key">按下任意键盘按键进行检测...</div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center;">
              ${[
                ['KeyW', 'W'], ['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D'],
                ['Space', 'Space'], ['ShiftLeft', 'Shift'],
                ['KeyE', 'E'], ['KeyG', 'G'], ['KeyV', 'V'], ['KeyQ', 'Q'],
                ['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'], ['Digit5', '5']
              ].map(([code, label]) => `<span data-it-key="${code}" style="padding:2px 7px;border:1px solid #475569;border-radius:4px;font-size:11px;background:#1e293b;color:#cbd5e1;font-family:monospace;">${label}</span>`).join('')}
            </div>
          </div>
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
    const ksCheck = document.getElementById('set-keystrokes');
    if (ksCheck) {
      ksCheck.onchange = e => {
        this.data.keystrokesHud = e.target.checked;
        this.save();
      };
    }

    const itToggleBtn = document.getElementById('it-toggle-btn');
    const itResetBtn = document.getElementById('it-reset-btn');
    const itPanel = document.getElementById('input-test-panel');
    if (itToggleBtn && itPanel) {
      itToggleBtn.onclick = () => {
        if (this._inputTestActive) {
          this.stopInputTester();
          itPanel.style.display = 'none';
          if (itResetBtn) itResetBtn.style.display = 'none';
          itToggleBtn.innerText = '开始检测';
          itToggleBtn.style.background = '#0284c7';
        } else {
          itPanel.style.display = 'flex';
          if (itResetBtn) itResetBtn.style.display = 'inline-block';
          itToggleBtn.innerText = '停止检测';
          itToggleBtn.style.background = '#dc2626';
          this.startInputTester();
        }
      };
    }
    if (itResetBtn && itPanel) {
      itResetBtn.onclick = () => {
        itPanel.querySelectorAll('[data-it-key],[data-it-mb]').forEach(el => {
          el.style.background = '#1e293b';
          el.style.borderColor = '#475569';
          el.style.color = '#cbd5e1';
        });
        const lk = document.getElementById('it-last-key');
        const wi = document.getElementById('it-wheel-info');
        const mp = document.getElementById('it-mouse-pos');
        if (lk) lk.innerText = '按下任意键盘按键进行检测...';
        if (wi) wi.innerText = '--';
        if (mp) mp.innerText = 'X:-- Y:-- (Δ0,0)';
        if (this._inputTestActive) this.startInputTester();
      };
    }
  }
}

window.BedwarsSettings = new BedwarsSettingsManager();
