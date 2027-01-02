// Bedwars Main Game Coordinator & Game Loop with Multi-Team & Multi-Player Support
class BedwarsGame {
  constructor() {
    this.container = document.getElementById('game-container');
    this.canvas = document.getElementById('render-canvas');

    this.scene = null;
    this.camera = null;
    this.renderer = null;

    this.world = null;
    this.player = null;
    this.bots = [];
    this.generatorManager = null;
    this.shopManager = null;

    // Game Mode Options:
    // mode: '2teams' (Red vs Blue) or '4teams' (Red, Blue, Green, Yellow)
    // teamSize: 1 (singles) or 2 (doubles)
    // difficulty: 'normal', 'hard', 'nightmare'
    // map: 'boogie' (布吉浮岛), 'castle' (城堡要塞), 'nether' (地狱熔岩), 'end' (虚空末地)
    this.selectedMode = '2teams';
    this.selectedTeamSize = 1;
    this.selectedDifficulty = 'hard';
    try {
      this.selectedClass = localStorage.getItem('bedwars_class') || 'warrior';
    } catch (e) {
      this.selectedClass = 'warrior';
    }
    this.medicHealCooldown = 0;
    this.selectedMap = 'boogie';
    this.currentMap = 'boogie';
    this.teams = ['red', 'blue'];

    this.mapThemes = {
      boogie: {
        name: '布吉浮岛',
        sky: 0x87ceeb,
        fog: 0xa0d8ef,
        fogDensity: 0.0055,
        ambient: 0xffffff,
        ambientInt: 0.72,
        sun: 0xfffaed,
        sunInt: 0.85
      },
      castle: {
        name: '城堡要塞',
        sky: 0x5a7c99,
        fog: 0x7692ad,
        fogDensity: 0.0060,
        ambient: 0xd4e2ee,
        ambientInt: 0.70,
        sun: 0xffe9cf,
        sunInt: 0.90
      },
      nether: {
        name: '地狱熔岩',
        sky: 0x280606,
        fog: 0x3d0b0b,
        fogDensity: 0.0080,
        ambient: 0xff9977,
        ambientInt: 0.65,
        sun: 0xff5533,
        sunInt: 0.95
      },
      end: {
        name: '虚空末地',
        sky: 0x0c0714,
        fog: 0x180d28,
        fogDensity: 0.0070,
        ambient: 0xc8a4e8,
        ambientInt: 0.60,
        sun: 0xe0c0ff,
        sunInt: 0.80
      },
      ice: {
        name: '极地冰原',
        sky: 0xcbe8ff,
        fog: 0xdcf0ff,
        fogDensity: 0.0052,
        ambient: 0xe8f6ff,
        ambientInt: 0.78,
        sun: 0xffffff,
        sunInt: 0.90
      },
      desert: {
        name: '沙漠神殿',
        sky: 0xf4c97a,
        fog: 0xf7d794,
        fogDensity: 0.0058,
        ambient: 0xffeacc,
        ambientInt: 0.75,
        sun: 0xffdf9e,
        sunInt: 0.95
      },
      mushroom: {
        name: '蘑菇奇境',
        sky: 0x5c446e,
        fog: 0x725587,
        fogDensity: 0.0062,
        ambient: 0xe8d5f5,
        ambientInt: 0.72,
        sun: 0xffd9f2,
        sunInt: 0.85
      },
      school: {
        name: '阳光校园',
        sky: 0x87ceeb,
        fog: 0xa0d8ef,
        fogDensity: 0.0070,
        ambient: 0xffffff,
        ambientInt: 0.75,
        sun: 0xfffaed,
        sunInt: 0.90
      },
      survival: {
        name: '生存荒野 (R=300)',
        sky: 0x87ceeb,
        fog: 0x9ad8f0,
        fogDensity: 0.0028,
        ambient: 0xffffff,
        ambientInt: 0.78,
        sun: 0xfff8e7,
        sunInt: 0.92
      },
      gun_arena: {
        name: '掩体枪战广场',
        sky: 0x7dd3fc,
        fog: 0x93c5fd,
        fogDensity: 0.0040,
        ambient: 0xffffff,
        ambientInt: 0.82,
        sun: 0xfffbeb,
        sunInt: 0.95
      }
    };

    this.isGameRunning = false;
    this.lastTime = performance.now();
    this.survivalDuelStarted = false;
    this.survivalDuelTimer = 300;

    // Stats
    this.matchTime = 0;
    this.matchPhase = 0;
    this.diamondTier = 1;
    this.emeraldTier = 1;
    this.suddenDeathTick = 0;
    this.diamondTimer = 12;
    this.emeraldTimer = 15;
    this.kills = 0;
    this.finalKills = 0;
    this.bedsBroken = 0;
    this.playerKillStreak = 0;
    this.lastKillTimestamp = 0;
    this.sbTimer = 0;
    this.healPoolTimer = 0;

    // Team Upgrades (Purchased with Diamonds)
    this.teamUpgrades = {
      red: { sharpness: 0, protection: 0, forge: 1, healPool: false, trap: false, miningFatigue: false, counterTrap: false },
      blue: { sharpness: 0, protection: 0, forge: 1, healPool: false, trap: false, miningFatigue: false, counterTrap: false },
      green: { sharpness: 0, protection: 0, forge: 1, healPool: false, trap: false, miningFatigue: false, counterTrap: false },
      yellow: { sharpness: 0, protection: 0, forge: 1, healPool: false, trap: false, miningFatigue: false, counterTrap: false }
    };
    this.enderChest = { iron: 0, gold: 0, diamond: 0, emerald: 0 };

    // Touch Controls System (Minecraft Bedrock / NetEase PE Style)
    this.touchControls = (window.TouchControls) ? new window.TouchControls(this) : null;

    this.initThree();
    this.bindUIEvents();
    this.initGame();
  }

  initThree() {
    // 1. Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Minecraft sky blue
    this.scene.fog = new THREE.FogExp2(0xa0d8ef, 0.012);

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.05,
      1000
    );
    this.scene.add(this.camera);

    // 3. Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    this.renderer.shadowMap.enabled = false;

    // 4. Lighting
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfffaed, 0.85);
    this.sunLight.position.set(40, 60, 20);
    this.scene.add(this.sunLight);

    // Resize handler
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  applyMapAtmosphere(mapType = 'boogie') {
    const theme = this.mapThemes[mapType] || this.mapThemes.boogie;
    if (this.scene) {
      this.scene.background = new THREE.Color(theme.sky);
      this.scene.fog = new THREE.FogExp2(theme.fog, theme.fogDensity);
    }
    if (this.ambientLight) {
      this.ambientLight.color.setHex(theme.ambient);
      this.ambientLight.intensity = theme.ambientInt;
    }
    if (this.sunLight) {
      this.sunLight.color.setHex(theme.sun);
      this.sunLight.intensity = theme.sunInt;
    }
  }

  isXpMode(mode = this.currentMode) {
    return !!(mode && (mode === 'xp_2v2v2v2' || mode === 'xp_4v4v4v4' || mode === 'xp_nobed_1v4v4v4'));
  }

  initGame() {
    this.setupMode(this.selectedMode, this.selectedTeamSize, this.selectedDifficulty, this.selectedMap);
    this.updateStartButtonSummary();
  }

  applyPlayerClass(player) {
    if (!player) return;
    const cls = this.selectedClass || 'warrior';
    player.playerClass = cls;
    player.classDamageMult = (cls === 'warrior') ? 1.3 : 1.0;
    if (player._baseWalkSpeed === undefined) player._baseWalkSpeed = player.walkSpeed || 4.8;
    if (player._baseSprintSpeed === undefined) player._baseSprintSpeed = player.sprintSpeed || 6.4;
    player.walkSpeed = player._baseWalkSpeed * ((cls === 'scout') ? 1.25 : 1.0);
    player.sprintSpeed = player._baseSprintSpeed * ((cls === 'scout') ? 1.25 : 1.0);
    if (cls === 'tank') {
      player.maxHealth += 10;
      player.health = player.maxHealth;
    }
    if (typeof player.updateHUD === 'function') player.updateHUD();
  }

  triggerMedicHeal() {
    if (!this.isGameRunning || !this.player || this.player.isDead) return;
    if (this.selectedClass !== 'medic') {
      this.addChatMessage('§e[职业] 只有选择【医疗兵】职业才能按 H 键救人/群体回血！');
      return;
    }
    if (this.player.isBioZombie) {
      this.addChatMessage('§c[医疗兵] 你已变为生化幽灵，无法使用治疗技能！');
      return;
    }
    const now = performance.now();
    if (this.medicHealCooldown && now < this.medicHealCooldown) {
      const rem = ((this.medicHealCooldown - now) / 1000).toFixed(1);
      this.addChatMessage(`§e[医疗兵] 技能冷却中，剩余 ${rem} 秒`);
      return;
    }
    this.medicHealCooldown = now + 8000;
    this.player.health = Math.min(this.player.maxHealth, this.player.health + 10);
    this.player.updateHUD();
    let healedCount = 0;
    let revivedName = null;
    for (const b of (this.bots || [])) {
      if (!b || b.team !== 'red' || b.permanentlyDead) continue;
      const dist = b.position.distanceTo(this.player.position);
      if (b.isDead && !revivedName && dist <= 14.0) {
        b.respawn();
        b.position.set(this.player.position.x + (Math.random() - 0.5) * 1.5, this.player.position.y, this.player.position.z + (Math.random() - 0.5) * 1.5);
        revivedName = b.name;
      } else if (!b.isDead && dist <= 12.0) {
        b.health = Math.min(b.maxHealth, b.health + 12);
        healedCount++;
      }
    }
    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(1180);
      setTimeout(() => window.soundManager.playDing(1420), 110);
    }
    if (revivedName) {
      this.addChatMessage(`§a[医疗兵] 成功拉起倒地队友 §f${revivedName}§a，并为周围 ${healedCount} 名队友回复生命！`);
    } else {
      this.addChatMessage(`§a[医疗兵] 释放治疗光环！自身+10 HP，周围 ${healedCount} 名队友+12 HP！`);
    }
  }

  updateStartButtonSummary() {
    const startBtn = document.getElementById('start-btn');
    if (!startBtn) return;
    let modeName = '经典单挑 1v1';
    if (this.selectedMode === 'gun_battle') {
      modeName = '🔫 方块枪战 8v8 抢点';
    } else if (this.selectedMode === 'survival_war') {
      modeName = '🌲 生存战争 16人4队决战';
    } else if (this.selectedMode === 'school_br') {
      modeName = '🐔 校园吃鸡 16人混战';
    } else if (this.selectedMode === 'pvp_1v1') {
      modeName = '⚔️ 纯粹 PVP 决斗';
    } else if (this.selectedMode === 'knockback_brawl') {
      modeName = '🥊 虚空击退死斗 8人乱斗';
    } else if (this.selectedMode === 'tnt_run') {
      modeName = '💣 掘地求生 8人跑酷';
    } else if (this.selectedMode === 'mace_aerial') {
      modeName = '🪽 重锤风弹空战 8人';
    } else if (this.selectedMode === 'parkour') {
      modeName = '🏃 浮空极限跑酷';
    } else if (this.selectedMode === 'the_bridge') {
      modeName = '🎯 搭桥决斗 1v1';
    } else if (this.selectedMode === 'gun_game') {
      modeName = '🏆 武器进化决斗 8人';
    } else if (this.selectedMode === 'lucky_bedwars') {
      modeName = '🎲 幸运方块起床 2v2v2v2';
    } else if (this.selectedMode === 'ctf') {
      modeName = '🚩 红蓝夺旗战 8v8';
    } else if (this.selectedMode === 'bed_defense') {
      modeName = '🛡️ 无尽尸潮守床 (PvE)';
    } else if (this.selectedMode === 'fireball_fight') {
      modeName = '🔥 火焰弹大战 8人';
    } else if (this.selectedMode === 'biohazard') {
      modeName = '☣️ 生化模式 12人';
    } else if (this.selectedMode === 'skywars_1v1') {
      modeName = '🏝️ 空岛战争 1v1';
    } else if (this.selectedMode === 'skywars_4p') {
      modeName = '🏝️ 空岛战争 4人混战';
    } else if (this.selectedMode === 'nobed_1v4v4v4') {
      modeName = '极限无床 1v4v4v4';
    } else if (this.selectedMode === 'rush_bedwars') {
      modeName = '⚡ 无限火力起床 2v2v2v2';
    } else if (this.selectedMode === 'rush_nobed_1v4v4v4') {
      modeName = '⚡💀 无限火力无床 1v4v4v4';
    } else if (this.selectedMode === 'xp_2v2v2v2') {
      modeName = '✨ 经验起床 2v2v2v2';
    } else if (this.selectedMode === 'xp_4v4v4v4') {
      modeName = '✨ 经验起床 4v4v4v4';
    } else if (this.selectedMode === 'xp_nobed_1v4v4v4') {
      modeName = '✨💀 经验无床 1v4v4v4';
    } else if (this.selectedMode === '4teams') {
      if (this.selectedTeamSize === 4) modeName = '四队四人 4v4v4v4';
      else if (this.selectedTeamSize === 2) modeName = '四队双人 2v2v2v2';
      else modeName = '四队单挑 1v1v1v1';
    } else {
      if (this.selectedTeamSize === 8) modeName = '双队八人 8v8';
      else if (this.selectedTeamSize === 2) modeName = '双人配合 2v2';
      else modeName = '经典单挑 1v1';
    }
    const mapName = (this.mapThemes[this.selectedMap] && this.mapThemes[this.selectedMap].name) || '布吉浮岛';
    const diffMap = {
      'easy': '新手人机',
      'normal': '普通人机',
      'hard': '高手身法人机',
      'nightmare': '职业噩梦人机'
    };
    const diffName = diffMap[this.selectedDifficulty] || '高手身法人机';
    const classMap = { warrior: '⚔️战士', tank: '🛡️肉盾', scout: '⚡侦察', medic: '💚医疗兵' };
    const className = classMap[this.selectedClass] || '⚔️战士';
    startBtn.innerHTML = `⚡ 开始战斗 [${modeName} · ${className} · ${diffName}] ⚡<div style="font-size: 13px; font-weight: normal; opacity: 0.9; margin-top: 2px;">(点击开始 / 触屏点按 / 按回车键进入游戏)</div>`;
  }

  openEnderChest() {
    const modal = document.getElementById('enderchest-modal');
    if (!modal) return;
    if (document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (e) {}
    }
    this.renderEnderChest();
    modal.style.display = 'flex';
  }

  closeEnderChest() {
    const modal = document.getElementById('enderchest-modal');
    if (modal) modal.style.display = 'none';
    const canvas = document.getElementById('render-canvas');
    if (canvas) {
      try {
        const p = canvas.requestPointerLock();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (e) {}
    }
  }

  enderChestTransfer(res, direction, amount) {
    if (!this.player) return;
    const pRes = this.player.resources;
    const ec = this.enderChest;
    if (direction === 'deposit') {
      const avail = pRes[res] || 0;
      const move = amount === 'all' ? avail : Math.min(avail, amount);
      if (move <= 0) return;
      pRes[res] -= move;
      ec[res] = (ec[res] || 0) + move;
    } else {
      const avail = ec[res] || 0;
      const move = amount === 'all' ? avail : Math.min(avail, amount);
      if (move <= 0) return;
      ec[res] -= move;
      pRes[res] = (pRes[res] || 0) + move;
    }
    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(920);
    }
    this.player.updateHUD();
    this.renderEnderChest();
  }

  renderEnderChest() {
    const body = document.getElementById('enderchest-body');
    if (!body || !this.player) return;
    const labels = [
      { key: 'iron', name: '⚙️ 铁锭', color: '#e2e8f0' },
      { key: 'gold', name: '🪙 金锭', color: '#fde047' },
      { key: 'diamond', name: '💎 钻石', color: '#67e8f9' },
      { key: 'emerald', name: '🟢 绿宝石', color: '#4ade80' }
    ];
    body.innerHTML = labels.map(r => {
      const bag = this.player.resources[r.key] || 0;
      const box = this.enderChest[r.key] || 0;
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(30,41,59,0.85);padding:10px 12px;border-radius:8px;margin-bottom:8px;">
          <div>
            <span style="color:${r.color};font-weight:bold;">${r.name}</span>
            <div style="font-size:12px;color:#94a3b8;">背包: <b style="color:#fff;">${bag}</b> | 末影箱: <b style="color:#c084fc;">${box}</b></div>
          </div>
          <div style="display:flex;gap:6px;">
            <button onclick="window.game.enderChestTransfer('${r.key}','deposit',1)" style="background:#1d4ed8;color:#fff;border:none;border-radius:4px;padding:4px 8px;cursor:pointer;font-size:12px;">存1</button>
            <button onclick="window.game.enderChestTransfer('${r.key}','deposit','all')" style="background:#1e40af;color:#fff;border:none;border-radius:4px;padding:4px 8px;cursor:pointer;font-size:12px;">全存</button>
            <button onclick="window.game.enderChestTransfer('${r.key}','withdraw',1)" style="background:#7e22ce;color:#fff;border:none;border-radius:4px;padding:4px 8px;cursor:pointer;font-size:12px;">取1</button>
            <button onclick="window.game.enderChestTransfer('${r.key}','withdraw','all')" style="background:#6b21a8;color:#fff;border:none;border-radius:4px;padding:4px 8px;cursor:pointer;font-size:12px;">全取</button>
          </div>
        </div>
      `;
    }).join('');
  }

  returnToMainMenu() {
    this.isGameRunning = false;
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch (err) {}
    }
    const resumeOverlay = document.getElementById('resume-overlay');
    if (resumeOverlay) resumeOverlay.style.display = 'none';
    const gameoverModal = document.getElementById('gameover-modal');
    if (gameoverModal) gameoverModal.style.display = 'none';
    const shopModal = document.getElementById('shop-modal');
    if (shopModal) shopModal.style.display = 'none';
    const teamModal = document.getElementById('team-modal');
    if (teamModal) teamModal.style.display = 'none';
    const chestModal = document.getElementById('chest-modal');
    if (chestModal) chestModal.style.display = 'none';
    if (window.player && window.player.chestIsOpen) window.player.closeChest();
    if (window.TeammateManager) window.TeammateManager.isOpen = false;
    const startScreen = document.getElementById('start-screen');
    if (startScreen) startScreen.style.display = 'flex';

    this.setupMode(this.selectedMode, this.selectedTeamSize, this.selectedDifficulty, this.selectedMap);
    this.updateStartButtonSummary();
    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(500);
    }
  }

  setupMode(mode = '2teams', teamSize = 1, difficulty = 'hard', mapType = null) {
    this.selectedMode = mode;
    this.selectedTeamSize = teamSize;
    this.selectedDifficulty = difficulty;
    if (mapType) this.selectedMap = mapType;

    this.currentMode = mode;
    this.currentTeamSize = teamSize;
    this.currentDifficulty = difficulty;
    if (mode === 'gun_battle') {
      this.currentMap = 'gun_arena';
    } else if (mode === 'knockback_brawl') {
      this.currentMap = 'kb_arena';
    } else if (mode === 'tnt_run') {
      this.currentMap = 'tnt_run';
    } else if (mode === 'mace_aerial') {
      this.currentMap = 'mace_aerial';
    } else if (mode === 'parkour') {
      this.currentMap = 'parkour';
    } else if (mode === 'the_bridge') {
      this.currentMap = 'the_bridge';
    } else if (mode === 'gun_game') {
      this.currentMap = 'arena';
    } else if (mode === 'ctf') {
      this.currentMap = 'ctf';
    } else if (mode === 'fireball_fight') {
      this.currentMap = 'mace_aerial';
    } else if (mode === 'biohazard') {
      this.currentMap = 'biohazard';
    } else if (mode === 'survival_war') {
      this.currentMap = 'survival';
    } else if (mode === 'school_br') {
      this.currentMap = 'school';
    } else {
      this.currentMap = this.selectedMap || 'boogie';
    }

    this.applyMapAtmosphere(this.currentMap);

    // 1. Clear previous entities from scene
    if (this.world) {
      if (typeof this.world.clear === 'function') {
        this.world.clear();
      } else if (this.world.voxelMap) {
        for (const b of this.world.voxelMap.values()) {
          if (b.mesh) this.scene.remove(b.mesh);
        }
        this.world.voxelMap.clear();
      }
    }
    if (this.world && this.world.particles) {
      for (const p of this.world.particles) {
        if (p.mesh) this.scene.remove(p.mesh);
      }
      this.world.particles = [];
    }

    if (this.bots) {
      for (const bot of this.bots) {
        if (bot.group) this.scene.remove(bot.group);
      }
    }
    this.bots = [];
    this.endBoss = null;
    this.endBossSpawned = false;
    this.endBossIsRespawning = false;
    this.endBossRespawnTimer = 0;
    const bossBar = document.getElementById('boss-bar-container');
    if (bossBar) bossBar.style.display = 'none';

    if (this.generatorManager) {
      this.generatorManager.clearAll();
    }

    if (this.shopManager && this.shopManager.villagers) {
      for (const v of this.shopManager.villagers) {
        if (v.group) this.scene.remove(v.group);
      }
      this.shopManager.villagers = [];
    }

    if (this.player) {
      if (typeof this.player.destroy === 'function') {
        this.player.destroy();
      } else if (this.player.handGroup) {
        this.camera.remove(this.player.handGroup);
      }
    }

    // 2. Voxel World
    const isNoBed1v4v4v4 = (mode === 'nobed_1v4v4v4' || mode === 'rush_nobed_1v4v4v4' || mode === 'xp_nobed_1v4v4v4');
    const isRushBedwars = (mode === 'rush_bedwars' || mode === 'rush_nobed_1v4v4v4');
    const isLuckyBedwars = (mode === 'lucky_bedwars');
    const isXpBedwars = this.isXpMode(mode);
    const bedwarsLayoutMode = (isNoBed1v4v4v4 || isRushBedwars || isLuckyBedwars || isXpBedwars) ? '4teams' : mode;
    this.world = new VoxelWorld(this.scene);
    this.world.generateWorld(bedwarsLayoutMode, this.currentMap);
    if (isLuckyBedwars) {
      const luckySpots = [
        [0, 1, 0], [5, 1, 0], [-5, 1, 0], [0, 1, 5], [0, 1, -5],
        [3, 1, 52], [-3, 1, 52], [3, 1, -52], [-3, 1, -52],
        [52, 1, 3], [52, 1, -3], [-52, 1, 3], [-52, 1, -3]
      ];
      for (const [lx, ly, lz] of luckySpots) {
        this.world.setBlock(lx, ly, lz, 'LUCKY_BLOCK', true);
      }
    }
    if (isNoBed1v4v4v4) {
      this.world.removeBlock(0, 1, 62);
      this.world.removeBlock(0, 1, 63);
      this.world.bedStatus.red = false;
    }

    // 3. Player
    this.player = new Player(this.camera, this.scene, this.world);
    window.player = this.player;
    if (this.touchControls) {
      this.touchControls.setPlayer(this.player);
    }

    // 4. Resource Generators & Shop NPCs
    const isPvp = (mode === 'pvp_1v1');
    const isKnockbackBrawl = (mode === 'knockback_brawl');
    const isTntRun = (mode === 'tnt_run');
    const isMaceAerial = (mode === 'mace_aerial');
    const isParkour = (mode === 'parkour');
    const isTheBridge = (mode === 'the_bridge');
    const isGunGame = (mode === 'gun_game');
    const isCtf = (mode === 'ctf');
    const isBedDefense = (mode === 'bed_defense');
    const isFireballFight = (mode === 'fireball_fight');
    const isBiohazard = (mode === 'biohazard');
    const isSkyWars = (mode && mode.startsWith('skywars'));
    const isSchoolBR = (mode === 'school_br');
    const isSurvivalWar = (mode === 'survival_war');
    const isGunBattle = (mode === 'gun_battle');
    this.kbArenaRadius = 14;
    this.kbShrinkTimer = 20;
    this.bridgeRedScore = 0;
    this.bridgeBlueScore = 0;
    this.gunGameTier = 0;
    this.gunGameLadder = [
      { id: 'sword_wooden', name: '木剑', type: 'weapon', count: 1, damage: 4 },
      { id: 'sword_stone', name: '石剑', type: 'weapon', count: 1, damage: 5 },
      { id: 'sword_iron', name: '铁剑', type: 'weapon', count: 1, damage: 6 },
      { id: 'sword_diamond', name: '钻石剑', type: 'weapon', count: 1, damage: 7 },
      { id: 'knockback_stick', name: '击退棒', type: 'weapon', count: 1, damage: 3, knockback: 14.5 },
      { id: 'bow_power', name: '力量弓', type: 'bow', bowType: 'power', count: 1 },
      { id: 'gun_rifle', gunId: 'gun_rifle', name: '突击步枪', type: 'gun', count: 1 },
      { id: 'mace', name: '重锤', type: 'weapon', weaponType: 'mace', count: 1, damage: 6 },
      { id: 'gun_rpg', gunId: 'gun_rpg', name: '终极 RPG', type: 'gun', count: 1 }
    ];
    this.ctfRedScore = 0;
    this.ctfBlueScore = 0;
    this.ctfBlueFlagCarrier = null;
    this.ctfRedFlagCarrier = null;
    this.bdWave = 0;
    this.bdIntermission = 0;
    this.bdWaveActive = false;
    this.bioStarted = false;
    this.bioGraceTimer = 8;
    this.bioSurvivalTimer = 120;
    this.bioHeroActivated = false;
    this.bioDamageBonus = 1.0;
    this.vanishingBlocks = [];
    this.vanishingSet = new Set();
    this.tntRunTickTimer = 0;
    this.parkourCheckpoint = 0;
    this.parkourFalls = 0;
    this.parkourCheckpoints = [
      { x: 0, y: 1.0, z: 2 },
      { x: 0, y: 4.0, z: -22 },
      { x: 0, y: 7.0, z: -46 },
      { x: 0, y: 11.0, z: -70 }
    ];
    if (this.player) {
      this.player.maxHealth = (isGunBattle || isBiohazard) ? 40 : 20;
      this.player.health = this.player.maxHealth;
      this.player.isBioZombie = false;
      this.player.isBioHero = false;
      this.player.becomeBioZombiePending = false;
      this.player.team = 'red';
      this.applyPlayerClass(this.player);
    }

    this.survivalDuelStarted = false;
    this.survivalDuelTimer = 300; // 5 minutes survival before 4-team duel
    this.matchPhase = 0;
    this.diamondTier = 1;
    this.emeraldTier = 1;
    this.suddenDeathTick = 0;
    this.playerKillstreak = 0;

    this.generatorManager = new GeneratorManager(this.scene);
    this.generators = this.generatorManager; // Alias
    if (!isPvp && !isKnockbackBrawl && !isTntRun && !isMaceAerial && !isParkour && !isTheBridge && !isGunGame && !isCtf && !isFireballFight && !isBiohazard && !isSkyWars && !isSchoolBR && !isSurvivalWar && !isGunBattle) {
      this.generatorManager.initSpawners(bedwarsLayoutMode, mapType);
    }

    if (!this.shopManager) {
      this.shopManager = new ShopManager(this.scene, this.player);
    } else {
      this.shopManager.player = this.player;
    }
    if (!isPvp && !isKnockbackBrawl && !isTntRun && !isMaceAerial && !isParkour && !isTheBridge && !isGunGame && !isCtf && !isFireballFight && !isBiohazard && !isSkyWars && !isSchoolBR && !isSurvivalWar && !isGunBattle) {
      this.shopManager.initVillagerNPCs(bedwarsLayoutMode);
      if (this.world) {
        this.world.setBlock(6, 1, 56, 'ENDER_CHEST', false, 'red');
      }
    }
    this.enderChest = { iron: 0, gold: 0, diamond: 0, emerald: 0 };
    this.teamUpgrades = {
      red: { sharpness: 0, protection: 0, forge: 1, healPool: false, trap: false, miningFatigue: false, counterTrap: false },
      blue: { sharpness: 0, protection: 0, forge: 1, healPool: false, trap: false, miningFatigue: false, counterTrap: false },
      green: { sharpness: 0, protection: 0, forge: 1, healPool: false, trap: false, miningFatigue: false, counterTrap: false },
      yellow: { sharpness: 0, protection: 0, forge: 1, healPool: false, trap: false, miningFatigue: false, counterTrap: false }
    };
    window.shopManager = this.shopManager;

    const resDisplay = document.getElementById('resources-display');
    if (resDisplay) {
      resDisplay.style.display = (isPvp || isKnockbackBrawl || isTntRun || isMaceAerial || isParkour || isTheBridge || isGunGame || isCtf || isFireballFight || isBiohazard || isSkyWars || isSchoolBR || isSurvivalWar || isGunBattle) ? 'none' : 'flex';
    }
    const xpWrap = document.getElementById('res-xp-wrap');
    if (xpWrap) {
      xpWrap.style.display = isXpBedwars ? 'flex' : 'none';
    }
    if (this.player) {
      this.player.xp = 0;
      this.player.xpLevel = 0;
    }

    // 5. Spawn Bots & Configure Equipment based on Mode
    if (isBiohazard) {
      this.teams = ['red', 'bio_zombie'];
      const bioSpawns = [
        [10, 4.0, 10], [-10, 4.0, 10], [10, 4.0, -10], [-10, 4.0, -10],
        [0, 1.0, 12], [0, 1.0, -12], [12, 1.0, 0], [-12, 1.0, 0],
        [6, 1.0, 6], [-6, 1.0, 6], [6, 1.0, -6], [-6, 1.0, -6]
      ];
      this.player.position.set(...bioSpawns[0]);
      this.player.spawnPoint = new THREE.Vector3(...bioSpawns[0]);
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'iron';
      this.player.hotbar = [
        { id: 'gun_rifle', gunId: 'gun_rifle', name: '突击步枪', type: 'gun', count: 1 },
        { id: 'gun_shotgun', gunId: 'gun_shotgun', name: '霰弹枪', type: 'gun', count: 1 },
        { id: 'gun_smg', gunId: 'gun_smg', name: '冲锋枪', type: 'gun', count: 1 },
        { id: 'gun_sniper', gunId: 'gun_sniper', name: '狙击枪', type: 'gun', count: 1 },
        { id: 'knockback_stick', name: '击退棒', type: 'weapon', count: 1, damage: 3, knockback: 14.5 },
        { id: 'wind_charge', name: '风弹 x8', type: 'utility', projectileType: 'wind_charge', count: 8 },
        { id: 'fireball', name: '火焰弹 x4', type: 'utility', count: 4 },
        { id: 'golden_apple', name: '金苹果 x2', type: 'utility', count: 2 },
        (this.selectedClass === 'medic') ? { id: 'gun_heal', gunId: 'gun_heal', name: '治疗枪', type: 'gun', count: 1 } : null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      const bioGunPool = ['gun_rifle', 'gun_shotgun', 'gun_smg'];
      const bioNames = ['佣兵·阿飞', '猎手·小雪', '突击·老周', '防暴·阿强', '狙击·林夕', '队长·凯文', '医务·小可', '侦察·阿豪', '爆破·大卫', '护卫·苏菲', '游骑·小宇'];
      for (let i = 0; i < 11; i++) {
        const sp = bioSpawns[i + 1];
        this.bots.push(new Bot(this.scene, this.world, {
          id: `bio_${i + 1}`,
          name: bioNames[i],
          team: 'red',
          difficulty,
          spawnPos: { x: sp[0], y: sp[1], z: sp[2] },
          initialState: 'COMBAT',
          initialWeapon: 'iron',
          initialArmor: 'iron',
          gunId: bioGunPool[i % bioGunPool.length]
        }));
      }
    } else if (isBedDefense) {
      this.teams = ['red', 'blue'];
      this.world.bedStatus.blue = false;
      this.player.position.set(0, 1.0, 56);
      this.player.spawnPoint = new THREE.Vector3(0, 1.0, 56);
      this.player.armorTier = 'iron';
      this.player.resources = { iron: 40, gold: 10, diamond: 2, emerald: 2 };
      this.player.hotbar = [
        { id: 'sword_iron', name: '铁剑', type: 'weapon', count: 1, damage: 6 },
        { id: 'knockback_stick', name: '击退棒', type: 'weapon', count: 1, damage: 3, knockback: 14.5 },
        { id: 'red_wool', name: '羊毛 x64', type: 'block', blockType: 'RED_WOOL', count: 64 },
        { id: 'fireball', name: '火焰弹 x4', type: 'utility', count: 4 },
        { id: 'golden_apple', name: '金苹果 x3', type: 'utility', count: 3 },
        { id: 'portable_shop', name: '便携商店', type: 'utility', count: 1 },
        null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      this.bots.push(new Bot(this.scene, this.world, {
        id: 'red_def_1', name: '红队守卫 1号', team: 'red', difficulty,
        spawnPos: { x: -3, y: 1.0, z: 58 }, initialState: 'DEFEND_BED', initialWeapon: 'iron', initialArmor: 'iron'
      }));
      this.bots.push(new Bot(this.scene, this.world, {
        id: 'red_def_2', name: '红队守卫 2号', team: 'red', difficulty,
        spawnPos: { x: 3, y: 1.0, z: 58 }, initialState: 'DEFEND_BED', initialWeapon: 'iron', initialArmor: 'iron'
      }));
      this.spawnBedDefenseWave(1);
    } else if (isFireballFight) {
      this.teams = ['red', 'fb_1', 'fb_2', 'fb_3', 'fb_4', 'fb_5', 'fb_6', 'fb_7'];
      this.player.position.set(0, 5.0, 11);
      this.player.spawnPoint = new THREE.Vector3(0, 5.0, 11);
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'iron';
      this.player.hotbar = [
        { id: 'fireball', name: '火焰弹 x16', type: 'utility', count: 16 },
        { id: 'knockback_stick', name: '击退棒', type: 'weapon', count: 1, damage: 3, knockback: 14.5 },
        { id: 'rescue_platform', name: '救援平台 x2', type: 'utility', count: 2 },
        { id: 'golden_apple', name: '金苹果 x2', type: 'utility', count: 2 },
        null, null, null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      const fbSpawns = [
        { x: 0, y: 5.0, z: -11 }, { x: 11, y: 5.0, z: 0 }, { x: -11, y: 5.0, z: 0 },
        { x: 9, y: 12.0, z: 9 }, { x: -9, y: 12.0, z: 9 }, { x: 9, y: 12.0, z: -9 }, { x: -9, y: 12.0, z: -9 }
      ];
      const fbNames = ['爆破王·阿飞', '火球侠·小凯', '炎魔·老王', '轰炸机·阿杰', '烈焰手·林哥', '赤焰·大壮', '火神·小羽'];
      for (let i = 0; i < 7; i++) {
        const b = new Bot(this.scene, this.world, {
          id: `fb_${i + 1}`, name: fbNames[i], team: `fb_${i + 1}`, difficulty,
          spawnPos: fbSpawns[i], initialState: 'COMBAT', initialWeapon: 'knockback_stick', initialArmor: 'iron'
        });
        b.fireballs = 16;
        this.bots.push(b);
      }
    } else if (isTheBridge) {
      this.teams = ['red', 'blue'];
      this.player.position.set(0, 1.0, 18);
      this.player.spawnPoint = new THREE.Vector3(0, 1.0, 18);
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'iron';
      this.player.hotbar = [
        { id: 'sword_iron', name: '铁剑', type: 'weapon', count: 1, damage: 6 },
        { id: 'bow_normal', name: '木弓', type: 'bow', bowType: 'normal', count: 1 },
        { id: 'arrow_16', name: '箭矢 x8', type: 'arrow', count: 8 },
        { id: 'red_wool', name: '羊毛 x64', type: 'block', blockType: 'RED_WOOL', count: 64 },
        { id: 'pickaxe_diamond', name: '钻石镐', type: 'tool', count: 1 },
        { id: 'golden_apple', name: '金苹果 x2', type: 'utility', count: 2 },
        null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      this.bots.push(new Bot(this.scene, this.world, {
        id: 'bridge_blue', name: '蓝队搭桥大师', team: 'blue', difficulty,
        spawnPos: { x: 0, y: 1.0, z: -18 },
        initialState: 'COMBAT',
        initialWeapon: 'iron',
        initialArmor: 'iron'
      }));
    } else if (isGunGame) {
      this.teams = ['red', 'gg_1', 'gg_2', 'gg_3', 'gg_4', 'gg_5', 'gg_6', 'gg_7'];
      this.player.position.set(0, 1.0, 8);
      this.player.spawnPoint = new THREE.Vector3(0, 1.0, 8);
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'iron';
      this.player.hotbar = [
        Object.assign({}, this.gunGameLadder[0]),
        { id: 'arrow_16', name: '箭矢 x32', type: 'arrow', count: 32 },
        { id: 'golden_apple', name: '金苹果 x2', type: 'utility', count: 2 },
        null, null, null, null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      const ggNames = ['进化者·阿飞', '军备王·小凯', '枪神·老王', '重锤手·阿杰', '猎手·林哥', '战士·大壮', '游侠·小羽'];
      for (let i = 0; i < 7; i++) {
        const ang = ((i + 1) / 8) * Math.PI * 2;
        this.bots.push(new Bot(this.scene, this.world, {
          id: `gg_${i + 1}`,
          name: ggNames[i],
          team: `gg_${i + 1}`,
          difficulty,
          spawnPos: { x: Math.sin(ang) * 7, y: 1.0, z: Math.cos(ang) * 7 },
          initialState: 'COMBAT',
          initialWeapon: 'wood',
          initialArmor: 'chain'
        }));
      }
    } else if (isCtf) {
      this.teams = ['red', 'blue'];
      this.player.position.set(0, 1.0, 22);
      this.player.spawnPoint = new THREE.Vector3(0, 1.0, 22);
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'iron';
      this.player.hotbar = [
        { id: 'sword_iron', name: '铁剑', type: 'weapon', count: 1, damage: 6 },
        { id: 'knockback_stick', name: '击退棒', type: 'weapon', count: 1, damage: 3, knockback: 14.5 },
        { id: 'bow_power', name: '力量弓', type: 'bow', bowType: 'power', count: 1 },
        { id: 'arrow_16', name: '箭矢 x24', type: 'arrow', count: 24 },
        { id: 'golden_apple', name: '金苹果 x3', type: 'utility', count: 3 },
        null, null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      for (let i = 0; i < 7; i++) {
        const ox = (i - 3) * 2.5;
        this.bots.push(new Bot(this.scene, this.world, {
          id: `ctf_red_${i + 1}`, name: `红队护旗 ${i + 1}号`, team: 'red', difficulty,
          spawnPos: { x: ox, y: 1.0, z: 22 }, initialState: 'COMBAT', initialWeapon: 'iron', initialArmor: 'iron'
        }));
      }
      for (let i = 0; i < 8; i++) {
        const ox = (i - 3.5) * 2.5;
        this.bots.push(new Bot(this.scene, this.world, {
          id: `ctf_blue_${i + 1}`, name: `蓝队夺旗 ${i + 1}号`, team: 'blue', difficulty,
          spawnPos: { x: ox, y: 1.0, z: -22 }, initialState: 'COMBAT', initialWeapon: 'iron', initialArmor: 'iron'
        }));
      }
    } else if (isTntRun) {
      this.teams = ['red', 'tnt_1', 'tnt_2', 'tnt_3', 'tnt_4', 'tnt_5', 'tnt_6', 'tnt_7'];
      this.player.position.set(0, 13.0, 9);
      this.player.spawnPoint = new THREE.Vector3(0, 13.0, 9);
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'none';
      this.player.hotbar = [
        { id: 'wind_charge', name: '风弹 x4', type: 'utility', projectileType: 'wind_charge', count: 4 },
        { id: 'rescue_platform', name: '救援平台', type: 'utility', count: 1 },
        { id: 'golden_apple', name: '金苹果', type: 'utility', count: 1 },
        null, null, null, null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      const tntNames = ['疾跑侠·阿飞', '踏空王·小凯', '跳跳虎·老王', '雪地跑手·阿杰', '闪避大师·林哥', '轻功侠·大壮', '跑酷王·小羽'];
      for (let i = 0; i < 7; i++) {
        const ang = ((i + 1) / 8) * Math.PI * 2;
        this.bots.push(new Bot(this.scene, this.world, {
          id: `tnt_${i + 1}`,
          name: tntNames[i],
          team: `tnt_${i + 1}`,
          difficulty,
          spawnPos: { x: Math.sin(ang) * 9, y: 13.0, z: Math.cos(ang) * 9 },
          initialState: 'COMBAT',
          initialWeapon: 'wood',
          initialArmor: 'none'
        }));
      }
    } else if (isMaceAerial) {
      this.teams = ['red', 'aer_1', 'aer_2', 'aer_3', 'aer_4', 'aer_5', 'aer_6', 'aer_7'];
      this.player.position.set(0, 5.0, 11);
      this.player.spawnPoint = new THREE.Vector3(0, 5.0, 11);
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'iron';
      this.player.hotbar = [
        { id: 'mace', name: '重锤', type: 'weapon', weaponType: 'mace', count: 1, damage: 6 },
        { id: 'wind_charge', name: '风弹 x16', type: 'utility', projectileType: 'wind_charge', count: 16 },
        { id: 'fireball', name: '烈焰弹 x6', type: 'utility', count: 6 },
        { id: 'rescue_platform', name: '救援平台 x2', type: 'utility', count: 2 },
        { id: 'golden_apple', name: '金苹果 x3', type: 'utility', count: 3 },
        null, null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      const aerSpawns = [
        { x: 0, y: 5.0, z: -11 }, { x: 11, y: 5.0, z: 0 }, { x: -11, y: 5.0, z: 0 },
        { x: 9, y: 12.0, z: 9 }, { x: -9, y: 12.0, z: 9 }, { x: 9, y: 12.0, z: -9 }, { x: -9, y: 12.0, z: -9 }
      ];
      const aerNames = ['雷神·阿飞', '空降兵·小凯', '重锤王·老王', '天降正义·阿杰', '风行者·林哥', '陨石坠·大壮', '云巅战神·小羽'];
      for (let i = 0; i < 7; i++) {
        this.bots.push(new Bot(this.scene, this.world, {
          id: `aer_${i + 1}`,
          name: aerNames[i],
          team: `aer_${i + 1}`,
          difficulty,
          spawnPos: aerSpawns[i],
          initialState: 'COMBAT',
          initialWeapon: 'mace',
          initialArmor: 'iron'
        }));
      }
    } else if (isParkour) {
      this.teams = ['red'];
      this.player.position.set(0, 1.0, 2);
      this.player.spawnPoint = new THREE.Vector3(0, 1.0, 2);
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'none';
      this.player.hotbar = [null, null, null, null, null, null, null, null, null];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();
    } else if (isKnockbackBrawl) {
      this.teams = ['red', 'kb_1', 'kb_2', 'kb_3', 'kb_4', 'kb_5', 'kb_6', 'kb_7'];
      this.player.position.set(0, 0.8, 10);
      this.player.spawnPoint = new THREE.Vector3(0, 0.8, 10);
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'none';
      this.player.hotbar = [
        { id: 'knockback_stick', name: '击退棒', type: 'weapon', count: 1, damage: 2, knockback: 16.0 },
        { id: 'wind_charge', name: '风弹 x12', type: 'utility', projectileType: 'wind_charge', count: 12 },
        { id: 'wool', name: '羊毛 x24', type: 'block', blockType: 'WOOL_RED', count: 24 },
        { id: 'golden_apple', name: '金苹果 x2', type: 'utility', count: 2 },
        null, null, null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      const kbNames = ['击退大师·阿飞', '虚空行者·小凯', '弹射专家·老王', '擂台霸主·阿杰', '风弹忍者·林哥', '铁壁狂人·大壮', '空中飞人·小羽'];
      for (let i = 0; i < 7; i++) {
        const angle = ((i + 1) / 8) * Math.PI * 2;
        const bx = Math.sin(angle) * 10;
        const bz = Math.cos(angle) * 10;
        this.bots.push(new Bot(this.scene, this.world, {
          id: `kb_${i + 1}`,
          name: kbNames[i],
          team: `kb_${i + 1}`,
          difficulty,
          spawnPos: { x: bx, y: 0.8, z: bz },
          initialState: 'COMBAT',
          initialWeapon: 'knockback_stick',
          initialArmor: 'none'
        }));
      }
    } else if (isPvp) {
      this.teams = ['red', 'blue'];

      // Player Spawn: Duel Arena North side, Facing South directly at opponent
      this.player.position.set(0, 0.6, 7);
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'diamond';
      this.player.hotbar = [
        { id: 'sword_diamond', name: '钻石剑', type: 'weapon', count: 1, damage: 7 },
        { id: 'golden_apple', name: '金苹果 x4', type: 'utility', count: 4 },
        { id: 'enchanted_golden_apple', name: '附魔金苹果 x2', type: 'utility', count: 2 },
        { id: 'bow_power', name: '力量弓 (增伤)', type: 'bow', bowType: 'power', count: 1 },
        { id: 'arrow_16', name: '箭矢 x32', type: 'arrow', count: 32 },
        { id: 'wood_planks', name: '橡木木板 x64', type: 'block', blockType: 'OAK_PLANKS', count: 64 },
        { id: 'pickaxe_diamond', name: '钻石镐', type: 'tool', count: 1 },
        { id: 'potion_speed', name: '迅捷药水 II (45秒)', type: 'potion', potionType: 'speed', duration: 45, count: 1 },
        { id: 'ender_pearl', name: '末影珍珠 x2', type: 'utility', count: 2 }
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      // Bot Spawn: Duel Arena South side, Fully armed with diamond equipment in COMBAT state
      this.bots.push(new Bot(this.scene, this.world, {
        id: 'blue_pvp', name: '蓝队决斗大师', team: 'blue', difficulty,
        spawnPos: { x: 0, y: 0.6, z: -7 },
        initialState: 'COMBAT',
        initialWeapon: 'diamond',
        initialArmor: 'diamond',
        hasGapple: 3,
        hasBow: true
      }));
    } else if (isSkyWars) {
      if (mode === 'skywars_4p') {
        this.teams = ['red', 'blue', 'green', 'yellow'];

        // Player Spawn on Red Island
        this.player.position.set(0, 1.2, 36);
        this.player.spawnPoint = new THREE.Vector3(0, 1.2, 36);
        this.player.velocity.set(0, 0, 0);
        this.player.onGround = false;
        this.player.yaw = Math.PI;
        this.player.pitch = 0;
        this.player.armorTier = 'none';
        this.player.hotbar = [
          { id: 'sword_wooden', name: '木剑', type: 'weapon', count: 1, damage: 4 },
          null, null, null, null, null, null, null, null
        ];
        this.player.updateHUD();
        this.player.updateHeldItemVisual();

        // 3 Enemy Bots on their own sky islands, ready to loot their chests
        this.bots.push(new Bot(this.scene, this.world, {
          id: 'blue_skywars', name: '蓝队人机', team: 'blue', difficulty,
          spawnPos: { x: 0, y: 0.6, z: -36 },
          spawnChestPos: { x: 0, y: 1, z: -39 },
          initialBedPos: { x: 0, y: 1, z: -33 },
          initialState: 'LOOT_CHEST'
        }));
        this.bots.push(new Bot(this.scene, this.world, {
          id: 'green_skywars', name: '绿队人机', team: 'green', difficulty,
          spawnPos: { x: 36, y: 0.6, z: 0 },
          spawnChestPos: { x: 39, y: 1, z: 0 },
          initialBedPos: { x: 33, y: 1, z: 0 },
          initialState: 'LOOT_CHEST'
        }));
        this.bots.push(new Bot(this.scene, this.world, {
          id: 'yellow_skywars', name: '黄队人机', team: 'yellow', difficulty,
          spawnPos: { x: -36, y: 0.6, z: 0 },
          spawnChestPos: { x: -39, y: 1, z: 0 },
          initialBedPos: { x: -33, y: 1, z: 0 },
          initialState: 'LOOT_CHEST'
        }));
      } else {
        // SkyWars 1v1
        this.teams = ['red', 'blue'];

        // Player on Island 1
        this.player.position.set(0, 1.2, 32);
        this.player.spawnPoint = new THREE.Vector3(0, 1.2, 32);
        this.player.velocity.set(0, 0, 0);
        this.player.onGround = false;
        this.player.yaw = Math.PI;
        this.player.pitch = 0;
        this.player.armorTier = 'none';
        this.player.hotbar = [
          { id: 'sword_wooden', name: '木剑', type: 'weapon', count: 1, damage: 4 },
          null, null, null, null, null, null, null, null
        ];
        this.player.updateHUD();
        this.player.updateHeldItemVisual();

        // Bot on Island 2
        this.bots.push(new Bot(this.scene, this.world, {
          id: 'blue_skywars', name: '蓝队空岛人机', team: 'blue', difficulty,
          spawnPos: { x: 0, y: 0.6, z: -32 },
          spawnChestPos: { x: 0, y: 1, z: -35 },
          initialBedPos: { x: 0, y: 1, z: -29 },
          initialState: 'LOOT_CHEST'
        }));
      }
    } else if (isGunBattle) {
      // 2 Teams, 8 per Team (Player + 7 Red Bots vs 8 Blue Bots)
      this.teams = ['red', 'blue'];
      const gunIds = ['gun_rifle', 'gun_sniper', 'gun_shotgun', 'gun_smg', 'gun_rpg'];
      if (window.gunBattle) window.gunBattle.hasChosenWeapon = false;

      this.player.position.set(0, 1.2, 51);
      this.player.spawnPoint = new THREE.Vector3(0, 1.2, 51);
      this.player.velocity.set(0, 0, 0);
      this.player.onGround = false;
      this.player.yaw = 0;
      this.player.pitch = 0;
      this.player.armorTier = 'diamond';
      this.player.maxHealth = 40;
      this.player.health = 40;
      this.player.hotbar = [
        { id: 'gun_rifle', name: 'AK-47 突击步枪', type: 'gun', gunId: 'gun_rifle', damage: 4, count: 1 },
        { id: 'gun_sniper', name: 'AWP 狙击步枪', type: 'gun', gunId: 'gun_sniper', damage: 14, count: 1 },
        { id: 'gun_shotgun', name: 'M870 霰弹枪', type: 'gun', gunId: 'gun_shotgun', damage: 3, count: 1 },
        { id: 'gun_smg', name: 'MP5 冲锋枪', type: 'gun', gunId: 'gun_smg', damage: 3, count: 1 },
        { id: 'gun_rpg', name: 'RPG 火箭筒', type: 'gun', gunId: 'gun_rpg', damage: 11, count: 1 },
        null, null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      // 7 Red Teammates
      for (let i = 1; i <= 7; i++) {
        const rx = -14 + i * 3.5;
        const rz = 49 + (i % 2) * 3;
        const gId = gunIds[i % gunIds.length];
        this.bots.push(new Bot(this.scene, this.world, {
          id: `red_gun_${i}`,
          name: `红队突击${i}号`,
          team: 'red',
          difficulty,
          gunId: gId,
          spawnPos: { x: rx, y: 1.2, z: rz },
          initialState: 'CAPTURE_ZONE',
          initialArmor: 'iron'
        }));
      }

      // 8 Blue Enemies
      for (let i = 1; i <= 8; i++) {
        const bx = -16 + i * 3.5;
        const bz = -52 + (i % 2) * 3;
        const gId = gunIds[(i + 2) % gunIds.length];
        this.bots.push(new Bot(this.scene, this.world, {
          id: `blue_gun_${i}`,
          name: `蓝队特战${i}号`,
          team: 'blue',
          difficulty,
          gunId: gId,
          spawnPos: { x: bx, y: 1.2, z: bz },
          initialState: 'CAPTURE_ZONE',
          initialArmor: 'iron'
        }));
      }
    } else if (isSurvivalWar) {
      // 16-Player Survival War across Radius-300 Circular World
      const survSpawnPoints = [];
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
        const rad = 110 + (i % 3) * 45 + Math.random() * 25;
        const sx = Math.round(Math.cos(ang) * rad);
        const sz = Math.round(Math.sin(ang) * rad);
        const sy = (this.world && typeof this.world.getSurvivalHeight === 'function')
          ? this.world.getSurvivalHeight(sx, sz) + 1.5
          : 4.5;
        survSpawnPoints.push(new THREE.Vector3(sx, sy, sz));
      }
      const pSpawn = survSpawnPoints[0];
      this.player.position.copy(pSpawn);
      this.player.spawnPoint = pSpawn.clone();
      this.player.velocity.set(0, 0, 0);
      this.player.onGround = false;
      this.player.yaw = Math.random() * Math.PI * 2;
      this.player.pitch = 0;
      this.player.armorTier = 'none';
      this.player.hotbar = [
        { id: 'sword_wooden', name: '木剑', type: 'weapon', count: 1, damage: 4 },
        { id: 'pickaxe_wood', name: '木镐', type: 'tool', count: 1 },
        { id: 'crafting_table', name: '工作台', type: 'block', blockType: 'CRAFTING_TABLE', count: 1 },
        { id: 'wood_planks', name: '橡木木板', type: 'block', blockType: 'OAK_PLANKS', count: 8 },
        null, null, null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      const survBotNames = [
        '荒野猎人', '矿洞大师', '红石学者', '末影行者', '铁傀儡护卫',
        '钻石挖矿王', '森林游侠', '孤狼生存家', '雪原战神', '狂战士阿飞',
        '潜行刺客', '跳劈宗师', '雷霆剑圣', '熔炉工匠', '苍穹骑士'
      ];
      const presetList = ['steve', 'alex', 'zombie', 'skeleton', 'enderman', 'creeper', 'knight', 'cyber', 'demon'];

      this.teams = ['red'];
      for (let i = 0; i < 15; i++) {
        const bTeam = `surv_${i + 1}`;
        this.teams.push(bTeam);
        const bId = `bot_surv_${i + 1}`;
        const bSpawn = survSpawnPoints[i + 1];
        const randomSkinId = presetList[Math.floor(Math.random() * presetList.length)];
        if (window.SkinManager) {
          window.SkinManager.setBotSkin(bId, { type: 'preset', id: randomSkinId });
        }

        const bot = new Bot(this.scene, this.world, {
          id: bId,
          name: survBotNames[i],
          team: bTeam,
          difficulty,
          spawnPos: { x: bSpawn.x, y: bSpawn.y, z: bSpawn.z },
          initialState: 'SURVIVAL_GATHER',
          initialWeapon: 'wood',
          initialArmor: 'none'
        });
        this.bots.push(bot);
      }
    } else if (isSchoolBR) {
      // 16-Player Battle Royale across Campus
      const schoolSpawnPoints = [
        new THREE.Vector3(-23, 1.2, 0),    // 操场中圈
        new THREE.Vector3(-23, 1.2, 20),   // 操场北球门前
        new THREE.Vector3(-23, 1.2, -20),  // 操场南球门前
        new THREE.Vector3(-10, 1.2, 18),   // 操场东侧跑道
        new THREE.Vector3(-39, 5.2, 0),    // 操场看台最高层
        new THREE.Vector3(-2, 1.2, -26),   // 校园大门
        new THREE.Vector3(0, 1.2, 0),      // 校园喷泉广场
        new THREE.Vector3(-2, 1.2, 24),    // 校园北花园林道
        new THREE.Vector3(10, 1.2, 0),     // 教学楼1F主大厅
        new THREE.Vector3(26, 1.2, 12),    // 教学楼1F 101教室
        new THREE.Vector3(26, 1.2, -12),   // 教学楼1F 102教室
        new THREE.Vector3(26, 6.2, 12),    // 教学楼2F 201实验实训室
        new THREE.Vector3(26, 6.2, -12),   // 教学楼2F 202机房
        new THREE.Vector3(10, 6.2, 12),    // 教学楼2F 图书馆
        new THREE.Vector3(26, 11.2, 12),   // 教学楼3F 301美术多功能厅
        new THREE.Vector3(25, 16.2, -8)    // 教学楼天台水塔观景台
      ];

      // Shuffle 16 spawn points so every participant gets a unique location
      const spawnIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].sort(() => Math.random() - 0.5);

      // Player spawn
      const pSpawn = schoolSpawnPoints[spawnIndices[0]];
      this.player.position.copy(pSpawn);
      this.player.spawnPoint = pSpawn.clone();
      this.player.velocity.set(0, 0, 0);
      this.player.onGround = false;
      this.player.yaw = Math.random() * Math.PI * 2;
      this.player.pitch = 0;
      this.player.armorTier = 'none';
      this.player.hotbar = [
        { id: 'sword_wooden', name: '战术木剑', type: 'weapon', count: 1, damage: 4 },
        null, null, null, null, null, null, null, null
      ];
      this.player.updateHUD();
      this.player.updateHeldItemVisual();

      // 15 Bot participants
      const botNames = [
        '操场飞人', '隔壁班小王', '绝地神剑', '空岛老六', '校霸阿强',
        '学委小红', '风骚走位哥', '狙击之王', '天台老哥', '伏地魔',
        '跳劈大神', '末影游侠', '夜行刺客', '自律学神', '幻影剑客'
      ];
      const presetList = ['steve', 'alex', 'zombie', 'skeleton', 'enderman', 'creeper', 'knight', 'cyber', 'demon'];

      this.teams = ['red'];
      for (let i = 0; i < 15; i++) {
        const bTeam = `br_${i + 1}`;
        this.teams.push(bTeam);
        const bId = `bot_br_${i + 1}`;
        const bSpawn = schoolSpawnPoints[spawnIndices[i + 1]];

        // Random skin assignment
        const randomSkinId = presetList[Math.floor(Math.random() * presetList.length)];
        if (window.SkinManager) {
          window.SkinManager.setBotSkin(bId, { type: 'preset', id: randomSkinId });
        }

        const bot = new Bot(this.scene, this.world, {
          id: bId,
          name: botNames[i],
          team: bTeam,
          difficulty,
          spawnPos: { x: bSpawn.x, y: bSpawn.y, z: bSpawn.z },
          initialState: 'LOOT_CHEST'
        });
        this.bots.push(bot);
      }
    } else if (mode === '4teams' || mode === 'nobed_1v4v4v4' || mode === 'rush_bedwars' || mode === 'rush_nobed_1v4v4v4' || isLuckyBedwars || isXpBedwars) {
      if (isRushBedwars && this.player) {
        this.player.armorTier = 'iron';
        this.player.hotbar = [
          { id: 'sword_stone', name: '石剑', type: 'weapon', count: 1, damage: 5 },
          { id: 'wind_charge', name: '风弹 x16', type: 'utility', projectileType: 'wind_charge', count: 16 },
          { id: 'fireball', name: '烈焰弹 x8', type: 'utility', count: 8 },
          { id: 'knockback_stick', name: '击退棒', type: 'weapon', count: 1, damage: 3, knockback: 14.5 },
          { id: 'wool', name: '羊毛 x64', type: 'block', blockType: 'WOOL_RED', count: 64 },
          { id: 'shears', name: '剪刀', type: 'tool', count: 1 },
          { id: 'golden_apple', name: '金苹果 x2', type: 'utility', count: 2 },
          { id: 'rescue_platform', name: '救援平台', type: 'utility', count: 1 },
          null
        ];
        this.player.updateHUD();
        this.player.updateHeldItemVisual();
      }
      this.teams = ['red', 'blue', 'green', 'yellow'];
      const teamBases = {
        red: { label: '红队', x: 0, z: 56 },
        blue: { label: '蓝队', x: 0, z: -56 },
        green: { label: '绿队', x: 56, z: 0 },
        yellow: { label: '黄队', x: -56, z: 0 }
      };
      const archetypes = ['rusher', 'defender', 'collector'];
      for (const t of this.teams) {
        const count = (t === 'red') ? (isNoBed1v4v4v4 ? 0 : Math.max(0, teamSize - 1)) : teamSize;
        const base = teamBases[t];
        for (let i = 0; i < count; i++) {
          const offsetAngle = (i / Math.max(1, count)) * Math.PI * 2;
          const spread = count > 1 ? 2.2 : 0;
          const ox = Math.cos(offsetAngle) * spread;
          const oz = Math.sin(offsetAngle) * spread;
          const botId = (t === 'red' && i === 0) ? 'red_mate' : `${t}_${i + 1}`;
          const botName = (t === 'red')
            ? (count === 1 ? '红队队友' : `红队队友 ${i + 1}号`)
            : (count === 1 ? `${base.label}人机` : `${base.label} ${i + 1}号`);
          this.bots.push(new Bot(this.scene, this.world, {
            id: botId,
            name: botName,
            team: t,
            difficulty,
            archetype: archetypes[i % archetypes.length],
            spawnPos: { x: base.x + ox, y: 0.6, z: base.z + oz }
          }));
        }
      }
    } else {
      // 2 Teams Mode (Red vs Blue: 1v1, 2v2, 8v8)
      this.teams = ['red', 'blue'];
      const archetypes = ['rusher', 'defender', 'collector'];
      const redCount = Math.max(0, teamSize - 1);
      for (let i = 0; i < redCount; i++) {
        const ox = (i - (redCount - 1) / 2) * 1.6;
        this.bots.push(new Bot(this.scene, this.world, {
          id: i === 0 ? 'red_mate' : `red_mate_${i + 1}`,
          name: redCount === 1 ? '红队队友' : `红队队友 ${i + 1}号`,
          team: 'red',
          difficulty,
          archetype: archetypes[i % archetypes.length],
          spawnPos: { x: 2 + ox * 0.5, y: 0.6, z: 56 + (i % 2 === 0 ? 0 : 1.5) }
        }));
      }
      for (let i = 0; i < teamSize; i++) {
        const ox = (i - (teamSize - 1) / 2) * 1.4;
        this.bots.push(new Bot(this.scene, this.world, {
          id: `blue_${i + 1}`,
          name: teamSize === 1 ? '蓝队人机' : `蓝队 ${i + 1}号`,
          team: 'blue',
          difficulty,
          archetype: archetypes[i % archetypes.length],
          spawnPos: { x: ox, y: 0.6, z: -56 - (i % 2 === 0 ? 0 : 1.5) }
        }));
      }
    }

    window.bots = this.bots;
    window.bot = this.bots[0];

    // Refresh bot skins
    if (window.SkinManager && typeof window.SkinManager.refreshAllBots === 'function') {
      window.SkinManager.refreshAllBots();
    }

    // Update scoreboard title
    const sbTitleEl = document.getElementById('scoreboard-title');
    const modeTitleEl = document.getElementById('sb-mode-title');
    if (sbTitleEl) {
      if (isGunBattle) sbTitleEl.innerText = 'GUN BATTLE';
      else if (isKnockbackBrawl) sbTitleEl.innerText = 'KNOCKBACK BRAWL';
      else if (isTntRun) sbTitleEl.innerText = 'TNT RUN';
      else if (isMaceAerial) sbTitleEl.innerText = 'MACE AERIAL';
      else if (isParkour) sbTitleEl.innerText = 'SKY PARKOUR';
      else if (isTheBridge) sbTitleEl.innerText = 'THE BRIDGE';
      else if (isGunGame) sbTitleEl.innerText = 'GUN GAME';
      else if (isCtf) sbTitleEl.innerText = 'CAPTURE FLAG';
      else if (isBedDefense) sbTitleEl.innerText = 'BED DEFENSE';
      else if (isFireballFight) sbTitleEl.innerText = 'FIREBALL FIGHT';
      else if (isBiohazard) sbTitleEl.innerText = 'BIOHAZARD';
      else if (isSurvivalWar) sbTitleEl.innerText = 'SURVIVAL WAR';
      else if (isSchoolBR) sbTitleEl.innerText = 'BATTLE ROYALE';
      else if (isPvp) sbTitleEl.innerText = '1V1 DUEL';
      else if (isSkyWars) sbTitleEl.innerText = 'SKY WARS';
      else sbTitleEl.innerText = 'BED WARS';
    }
    if (modeTitleEl) {
      if (isGunBattle) {
        modeTitleEl.innerText = '🔫 方块枪战 · 8v8 抢占ABCDE';
      } else if (isKnockbackBrawl) {
        modeTitleEl.innerText = '🥊 虚空击退死斗 · 8人乱斗';
      } else if (isTntRun) {
        modeTitleEl.innerText = '💣 掘地求生 · 8人踏空跑酷';
      } else if (isMaceAerial) {
        modeTitleEl.innerText = '🪽 重锤风弹空战 · 8人乱斗';
      } else if (isParkour) {
        modeTitleEl.innerText = '🏃 浮空极限跑酷 · 竞速通关';
      } else if (isTheBridge) {
        modeTitleEl.innerText = '🎯 搭桥决斗 1v1 · 先得5分';
      } else if (isGunGame) {
        modeTitleEl.innerText = '🏆 武器进化决斗 · 9阶军备竞赛';
      } else if (isCtf) {
        modeTitleEl.innerText = '🚩 红蓝夺旗战 · 8v8 先夺3旗';
      } else if (isBedDefense) {
        modeTitleEl.innerText = '🛡️ 无尽尸潮守床 · PvE 波次防守';
      } else if (isFireballFight) {
        modeTitleEl.innerText = '🔥 火焰弹大战 · 8人高空轰炸';
      } else if (isBiohazard) {
        modeTitleEl.innerText = '☣️ 生化模式 · 紧凑图枪战守点';
      } else if (isSurvivalWar) {
        modeTitleEl.innerText = '🌲 生存战争 · 16人4队决战';
      } else if (isSchoolBR) {
        modeTitleEl.innerText = '🐔 校园吃鸡 · 16人混战';
      } else if (isPvp) {
        modeTitleEl.innerText = '决斗角斗场 · 纯粹 PVP';
      } else if (isSkyWars) {
        modeTitleEl.innerText = mode === 'skywars_4p' ? '空岛战争 4人混战' : '空岛战争 1v1';
      } else {
        const modeName = mode === 'lucky_bedwars' ? '🎲 幸运方块 2v2v2v2' :
          mode === 'xp_nobed_1v4v4v4' ? '✨💀 经验无床 1v4v4v4' :
          mode === 'xp_4v4v4v4' ? '✨ 经验起床 4v4v4v4' :
          mode === 'xp_2v2v2v2' ? '✨ 经验起床 2v2v2v2' :
          mode === 'rush_nobed_1v4v4v4' ? '⚡💀 无限火力无床 1v4v4v4' :
          mode === 'rush_bedwars' ? '⚡ 无限火力 2v2v2v2' :
          mode === 'nobed_1v4v4v4' ? '极限无床 1v4v4v4' : mode === '4teams' ?
          (teamSize === 2 ? '四队双人 2v2v2v2' : '四队单挑 1v1v1v1') :
          (teamSize === 2 ? '双人配合 2v2' : '经典单挑 1v1');
        const mapName = (this.mapThemes[this.currentMap] && this.mapThemes[this.currentMap].name) || '布吉浮岛';
        modeTitleEl.innerText = `${mapName} · ${modeName}`;
      }
    }

    this.updateScoreboard();
    if (window.TeammateManager && window.TeammateManager.isOpen) {
      window.TeammateManager.renderModal();
    }
  }

  spawnEndBoss(isRespawn = false) {
    if (this.endBoss && !this.endBoss.isDead) return;
    this.endBossSpawned = true;
    this.endBossIsRespawning = false;
    this.endBossRespawnTimer = 0;

    // Spawn Boss strictly on flat ground floor (y = 0.6), never on center platform/roof
    let spawnX = 0;
    let spawnZ = 8;
    const spawnY = 0.6;
    if (this.world) {
      const candidates = [
        [0, 8], [8, 0], [-8, 0], [0, -8],
        [6, 6], [-6, 6], [6, -6], [-6, -6],
        [0, 6], [6, 0], [-6, 0], [0, -6]
      ];
      for (const [cx, cz] of candidates) {
        const b = this.world.getBlock(cx, 0, cz);
        const a1 = this.world.getBlock(cx, 1, cz);
        const a2 = this.world.getBlock(cx, 2, cz);
        const a3 = this.world.getBlock(cx, 3, cz);
        if (b && b.solid && !a1 && !a2 && !a3) {
          spawnX = cx;
          spawnZ = cz;
          break;
        }
      }
    }

    if (this.endBoss) {
      // Clean reuse and respawn of existing boss instance (zero array splicing, zero memory leak)
      this.endBoss.spawnPoint = new THREE.Vector3(spawnX, spawnY, spawnZ);
      this.endBoss.respawn();
    } else if (window.EndBoss) {
      this.endBoss = new window.EndBoss(this.scene, this.world, {
        spawnPos: { x: spawnX, y: spawnY, z: spawnZ }
      });
      this.bots.push(this.endBoss);
    }

    // Play thunder / awakening ding sounds
    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(300);
      setTimeout(() => window.soundManager.playDing(600), 120);
      setTimeout(() => window.soundManager.playDing(1200), 240);
    }

    // Violet shockwave particles
    if (window.WeaponModelBuilder && typeof window.WeaponModelBuilder.spawnSmashShockwave === 'function') {
      window.WeaponModelBuilder.spawnSmashShockwave(this.world, new THREE.Vector3(spawnX, spawnY, spawnZ));
    }

    if (isRespawn) {
      this.showBigBanner('§5★ 末地领主浴火复活！ ★', '末地核心领主重构神躯，再次降临中央遗迹！');
      this.addChatMessage('§5★ 警告：【末地领主】已成功复活！它携 500 点生命值与 10 点攻击力再次向所有玩家与床位宣战！');
    } else {
      this.showBigBanner('§5★ 末地领主降临 ★', '末地核心领主苏醒，正在摧毁一切！');
      this.addChatMessage('§5★ 警告：【末地领主】已在中央黑曜石遗迹苏醒！它拥有 500 点生命值与 10 点攻击力，将袭击所有玩家并粉碎所有床！');
    }
    this.updateScoreboard();
  }

  onEndBossDied() {
    this.endBossIsRespawning = true;
    this.endBossRespawnTimer = 60; // 1 minute (60s) respawn cooldown as requested
    this.updateScoreboard();
  }

  bindUIEvents() {
    const startScreen = document.getElementById('start-screen');
    const startBtn = document.getElementById('start-btn');
    const resumeOverlay = document.getElementById('resume-overlay');

    // Initialize Skin Management UI
    if (window.SkinManager && typeof window.SkinManager.initUI === 'function') {
      window.SkinManager.initUI();
    }

    // Initialize Teammate Tactical System UI
    if (window.TeammateManager && typeof window.TeammateManager.init === 'function') {
      window.TeammateManager.init();
    }

    // Map Selection Buttons with immediate sound & live scene preview
    document.querySelectorAll('.map-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.map-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.selectedMap = btn.dataset.map;
        if (window.soundManager && typeof window.soundManager.playDing === 'function') {
          window.soundManager.playDing(600);
        }
        this.updateStartButtonSummary();
        if (!this.isGameRunning) {
          this.setupMode(this.selectedMode, this.selectedTeamSize, this.selectedDifficulty, this.selectedMap);
        }
      });
    });

    // Mode Selection Buttons with immediate sound & live scene preview
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.selectedMode = btn.dataset.mode;
        this.selectedTeamSize = parseInt(btn.dataset.teamsize);
        if (window.soundManager && typeof window.soundManager.playDing === 'function') {
          window.soundManager.playDing(600);
        }
        this.updateStartButtonSummary();
        if (!this.isGameRunning) {
          this.setupMode(this.selectedMode, this.selectedTeamSize, this.selectedDifficulty, this.selectedMap);
        }
      });
    });

    // Difficulty Selection Buttons with immediate sound & live scene preview
    document.querySelectorAll('.diff-btn:not(.class-btn)').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.diff-btn:not(.class-btn)').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.selectedDifficulty = btn.dataset.diff;
        if (window.soundManager && typeof window.soundManager.playDing === 'function') {
          window.soundManager.playDing(600);
        }
        this.updateStartButtonSummary();
        if (!this.isGameRunning) {
          this.setupMode(this.selectedMode, this.selectedTeamSize, this.selectedDifficulty, this.selectedMap);
        }
      });
    });

    // Class Selection Buttons (Warrior / Tank / Scout / Medic)
    document.querySelectorAll('.class-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.class === this.selectedClass);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.class-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.selectedClass = btn.dataset.class;
        try { localStorage.setItem('bedwars_class', this.selectedClass); } catch (err) {}
        if (window.soundManager && typeof window.soundManager.playDing === 'function') {
          window.soundManager.playDing(760);
        }
        this.updateStartButtonSummary();
        if (!this.isGameRunning) {
          this.setupMode(this.selectedMode, this.selectedTeamSize, this.selectedDifficulty, this.selectedMap);
        }
      });
    });

    // Medic Active Skill (H Key)
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyH' && this.isGameRunning && !(e.target && e.target.matches && e.target.matches('input,textarea'))) {
        this.triggerMedicHeal();
      }
    });

    // Control Mode Selection (Touch vs PC Keyboard/Mouse)
    const touchBtn = document.getElementById('start-touch-btn');
    const pcBtn = document.getElementById('start-pc-btn');
    const updateControlBtns = () => {
      const isTouch = this.touchControls ? this.touchControls.enabled : false;
      if (touchBtn) touchBtn.classList.toggle('active', isTouch);
      if (pcBtn) pcBtn.classList.toggle('active', !isTouch);
    };

    if (touchBtn) {
      touchBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.touchControls) {
          this.touchControls.enabled = true;
          localStorage.setItem('bedwars_touch_enabled', 'true');
          this.touchControls.applyVisibility();
          updateControlBtns();
          if (window.soundManager && typeof window.soundManager.playDing === 'function') {
            window.soundManager.playDing(700);
          }
        }
      });
    }

    if (pcBtn) {
      pcBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.touchControls) {
          this.touchControls.enabled = false;
          localStorage.setItem('bedwars_touch_enabled', 'false');
          this.touchControls.applyVisibility();
          updateControlBtns();
          if (window.soundManager && typeof window.soundManager.playDing === 'function') {
            window.soundManager.playDing(500);
          }
        }
      });
    }
    updateControlBtns();

    const lockPointer = () => {
      try {
        if (window.soundManager && typeof window.soundManager.init === 'function') {
          window.soundManager.init();
        }
        if (document.pointerLockElement !== this.canvas) {
          const promise = this.canvas.requestPointerLock();
          if (promise && typeof promise.catch === 'function') {
            promise.catch(() => {});
          }
        }
      } catch (e) {
        console.warn('Pointer lock request ignored:', e);
      }
    };

    const startGame = () => {
      if (this.isGameRunning) return;
      this.isGameRunning = true;

      if (startScreen) startScreen.style.display = 'none';

      // Re-setup only if options changed from what was initially constructed
      if (this.currentMode !== this.selectedMode ||
          this.currentTeamSize !== this.selectedTeamSize ||
          this.currentDifficulty !== this.selectedDifficulty ||
          this.currentMap !== this.selectedMap) {
        try {
          this.setupMode(this.selectedMode, this.selectedTeamSize, this.selectedDifficulty, this.selectedMap);
        } catch (err) {
          console.error('Error during setupMode:', err);
        }
      }

      this.lastTime = performance.now();
      lockPointer();

      if (this.currentMode === 'gun_battle') {
        this.addChatMessage('§b[方块枪战 8v8] 比赛开始！每队 8 人争夺 A B C D E 五个 2×2 占领区！');
        this.addChatMessage('§e站在区上 5 秒即可占领，率先占领全部 5 个区的队伍获胜！按 §b1-5 §e或 §bG §e随时换枪，§b右键 §e瞄准开镜！');
        if (window.gunBattle) {
          setTimeout(() => window.gunBattle.openModal(), 200);
        }
      } else if (this.currentMode === 'survival_war') {
        this.addChatMessage('§a[生存战争] 16人已分散降临半径300格荒野地表！');
        this.addChatMessage('§e按照原版生存规则砍树、挖矿、搜箱升级，按 §bC §e打开原版合成台升级神装！');
        this.addChatMessage('§65分钟后全员将分为 4 队传送进入高空决斗场决一胜负，最后存活队伍获胜！');
      } else if (this.currentMode === 'school_br') {
        this.addChatMessage('§6[校园吃鸡 16人混战] 比赛正式开始！');
        this.addChatMessage('§e16人全随机散布操场与教学楼！快速搜箱抢装，下落跳劈双倍暴击！');
      } else if (this.currentMode === 'pvp_1v1') {
        this.addChatMessage('§6[1v1 纯粹决斗] 比赛正式开始！');
        this.addChatMessage('§e满配钻石神装已发放！运用身法与跳劈击败对手！');
      } else if (this.currentMode && this.currentMode.startsWith('skywars')) {
        this.addChatMessage('§b[空岛战争] 比赛正式开始！');
        this.addChatMessage('§e快速开启空岛战备箱搜刮装备，搭桥抢占中岛神装！');
      } else {
        this.addChatMessage('§a[起床战争] 游戏正式开始！');
        this.addChatMessage('§e保护红队的床，破坏敌方的床，将所有敌人淘汰出局！');
      }
    };

    this.startGameDirect = startGame;

    if (startBtn) {
      startBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        startGame();
      });
    }

    // Space or Enter key on the start screen launches the match
    window.addEventListener('keydown', (e) => {
      if (!this.isGameRunning && startScreen && startScreen.style.display !== 'none') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startGame();
        }
      }
      // 'O' key shortcut to immediately summon / respawn End Boss for testing/demo
      if (this.isGameRunning && (e.key === 'o' || e.key === 'O')) {
        if (!this.endBoss || this.endBoss.isDead || this.endBossIsRespawning || !this.endBossSpawned) {
          this.spawnEndBoss(this.endBossSpawned);
        }
      }
    });

    window.spawnEndBoss = (isRespawn = false) => {
      this.spawnEndBoss(isRespawn);
    };

    if (resumeOverlay) {
      resumeOverlay.addEventListener('click', (e) => {
        if (e.target === resumeOverlay) {
          resumeOverlay.style.display = 'none';
          lockPointer();
        }
      });
    }

    const resumeGameBtn = document.getElementById('resume-game-btn');
    if (resumeGameBtn) {
      resumeGameBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (resumeOverlay) resumeOverlay.style.display = 'none';
        lockPointer();
      });
    }

    const resumeMenuBtn = document.getElementById('resume-menu-btn');
    if (resumeMenuBtn) {
      resumeMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.returnToMainMenu();
      });
    }

    const reselectModeBtn = document.getElementById('reselect-mode-btn');
    if (reselectModeBtn) {
      reselectModeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.returnToMainMenu();
      });
    }

    this.container.addEventListener('click', (e) => {
      const isShopOpen = this.shopManager && this.shopManager.isOpen;
      const isTeamOpen = window.TeammateManager && window.TeammateManager.isOpen;
      const isSkinOpen = window.SkinManager && window.SkinManager.isOpen;
      const isChestOpen = window.player && (window.player.chestIsOpen || window.player.justClosedChest);
      const isBackpackOpen = window.player && (window.player.backpackIsOpen || window.player.justClosedBackpack);
      if (this.isGameRunning && !isShopOpen && !isTeamOpen && !isSkinOpen && !isChestOpen && !isBackpackOpen && document.pointerLockElement !== this.canvas) {
        if (!e.target.closest('#shop-modal') && !e.target.closest('#team-modal') && !e.target.closest('#start-screen') && !e.target.closest('#gameover-modal') && !e.target.closest('#chest-modal') && !e.target.closest('#backpack-modal')) {
          lockPointer();
        }
      }
    });

    // Pointer lock change listener
    document.addEventListener('pointerlockchange', () => {
      const isLocked = (document.pointerLockElement === this.canvas);
      if (this.player) {
        this.player.isRightMouseDown = false;
        this.player.stopMining();
      }

      if (!isLocked) {
        const isShopOpen = this.shopManager && (this.shopManager.isOpen || this.shopManager.justClosed);
        const isTeamOpen = window.TeammateManager && (window.TeammateManager.isOpen || window.TeammateManager.justClosed);
        const isSkinOpen = window.SkinManager && window.SkinManager.isOpen;
        const isChestOpen = window.player && (window.player.chestIsOpen || window.player.justClosedChest);
        const isBackpackOpen = window.player && (window.player.backpackIsOpen || window.player.justClosedBackpack);
        const isTouchActive = this.touchControls && this.touchControls.enabled;
        if (this.isGameRunning && !isShopOpen && !isTeamOpen && !isSkinOpen && !isChestOpen && !isBackpackOpen && !isTouchActive) {
          if (resumeOverlay) resumeOverlay.style.display = 'flex';
        }
      } else {
        if (resumeOverlay) resumeOverlay.style.display = 'none';
      }
    });

    document.addEventListener('pointerlockerror', () => {
      console.warn('Pointer lock error/throttled');
    });

    // Restart button in gameover modal
    const restartBtn = document.getElementById('restart-btn');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        location.reload();
      });
    }
  }

  refillRushItems() {
    if (!this.player) return;
    const targets = [
      { id: 'wool', min: 32, max: 64, item: { id: 'wool', name: '羊毛 x64', type: 'block', blockType: 'WOOL_RED', count: 64 } },
      { id: 'wind_charge', min: 8, max: 16, item: { id: 'wind_charge', name: '风弹 x16', type: 'utility', projectileType: 'wind_charge', count: 16 } },
      { id: 'fireball', min: 4, max: 8, item: { id: 'fireball', name: '烈焰弹 x8', type: 'utility', count: 8 } }
    ];
    let changed = false;
    for (const t of targets) {
      let slot = this.player.hotbar.find(it => it && it.id === t.id);
      if (slot) {
        if (slot.count < t.min) {
          slot.count = t.max;
          changed = true;
        }
      } else {
        const emptyIdx = this.player.hotbar.findIndex(it => !it);
        if (emptyIdx !== -1) {
          this.player.hotbar[emptyIdx] = Object.assign({}, t.item);
          changed = true;
        }
      }
    }
    if (changed) {
      this.player.updateHUD();
      this.player.updateHeldItemVisual();
    }
  }

  startBiohazardOutbreak() {
    if (this.bioStarted) return;
    this.bioStarted = true;
    const pPos = this.player ? this.player.position : new THREE.Vector3(0, 1, 0);
    const sorted = [...this.bots].sort((a, b) => b.position.distanceTo(pPos) - a.position.distanceTo(pPos));
    const mothers = sorted.slice(0, 3);
    for (const m of mothers) {
      m.team = 'bio_zombie';
      m.isTeammate = false;
      m.gunId = 'gun_bio_spit';
      m.gunCooldown = 1.5;
      m.maxHealth = 220;
      m.health = 220;
      m.weaponTier = 'diamond';
      m.state = 'COMBAT';
      m.bioInvulnUntil = performance.now() + 3000;
      if (typeof m.updateEquipmentVisuals === 'function') m.updateEquipmentVisuals();
      if (typeof m.updateNametag === 'function') m.updateNametag(true);
    }
    if (window.soundManager && typeof window.soundManager.playExplosion === 'function') {
      window.soundManager.playExplosion();
    }
    this.showBigBanner('§2☣ 生化母体觉醒！', '3名母体生化幽灵已出现！用枪械击退并守住120秒！');
    this.addChatMessage(`§2[生化危机] 母体 §a${mothers.map(m => m.name).join('、')} §2已觉醒！快上四角高台守点！`);
    this.updateScoreboard();
  }

  spawnBedDefenseWave(waveNum) {
    this.bdWave = waveNum;
    this.bdWaveActive = true;
    this.bdIntermission = 0;
    const count = Math.min(8, 2 + waveNum);
    const wTier = waveNum >= 7 ? 'mace' : (waveNum >= 5 ? 'diamond' : (waveNum >= 3 ? 'iron' : 'stone'));
    const aTier = waveNum >= 6 ? 'diamond' : (waveNum >= 3 ? 'iron' : 'chain');
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) / 2) * 2.2;
      const zSpawn = (i % 2 === 0) ? 28 : 16;
      const b = new Bot(this.scene, this.world, {
        id: `bd_w${waveNum}_${i + 1}`,
        name: `尸潮兵 W${waveNum}-${i + 1}`,
        team: 'blue',
        difficulty: this.currentDifficulty || 'hard',
        spawnPos: { x: ox, y: 1.5, z: zSpawn },
        initialState: (i % 2 === 0) ? 'ATTACK_BED' : 'COMBAT',
        initialWeapon: wTier,
        initialArmor: aTier
      });
      this.bots.push(b);
    }
    if (waveNum % 3 === 0 && typeof this.spawnEndBoss === 'function') {
      this.spawnEndBoss(false);
    }
    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(waveNum % 3 === 0 ? 480 : 880);
    }
    this.showBigBanner(`§c★ 第 ${waveNum} 波尸潮来袭！ ★`, `共 ${count} 名敌军${waveNum % 3 === 0 ? ' + 末地领主Boss！' : ''}`);
    this.addChatMessage(`§c[无尽尸潮] §f第 §e${waveNum} §f波开始！${count} 名敌军正扑向红床！`);
    this.updateScoreboard();
  }

  updateBedDefense(dt) {
    if (!this.world.bedStatus.red && this.player && this.player.isDead) {
      this.defeat();
      return;
    }
    const aliveEnemies = (this.bots || []).filter(b => b && !b.isDead && b.team !== 'red').length;
    if (this.bdWaveActive && aliveEnemies === 0) {
      this.bdWaveActive = false;
      this.bdIntermission = 6.0;
      if (this.player) {
        this.player.addResource('iron', 20);
        this.player.addResource('gold', 6);
        this.player.addResource('emerald', 1);
      }
      this.showBigBanner(`§a★ 第 ${this.bdWave} 波守卫成功！ ★`, '6 秒后下一波来袭 · 奖励铁20/金6/绿宝石1');
      this.updateScoreboard();
    } else if (!this.bdWaveActive) {
      this.bdIntermission -= dt;
      if (this.bdIntermission <= 0) {
        this.spawnBedDefenseWave((this.bdWave || 0) + 1);
      }
    }
  }

  triggerLuckyBlock(x, y, z) {
    if (!this.player || this.player.isDead) return;
    const roll = Math.floor(Math.random() * 6);
    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(950 + roll * 80);
    }
    if (roll === 0) {
      this.player.addItem({ id: 'mace', name: '重锤', type: 'weapon', weaponType: 'mace', count: 1, damage: 6 });
      this.addChatMessage('§e[幸运方块] §6欧皇大奖！开出神器 【重锤】！');
    } else if (roll === 1) {
      this.player.addItem({ id: 'fireball', name: '火焰弹 x4', type: 'utility', count: 4 });
      this.player.addItem({ id: 'wind_charge', name: '风弹 x6', type: 'utility', projectileType: 'wind_charge', count: 6 });
      this.addChatMessage('§e[幸运方块] §b火力全开！获得 火焰弹x4 + 风弹x6！');
    } else if (roll === 2) {
      this.player.addResource('emerald', 3);
      this.player.addItem({ id: 'golden_apple', name: '金苹果 x2', type: 'utility', count: 2 });
      this.addChatMessage('§e[幸运方块] §a补给空投！获得 绿宝石x3 + 金苹果x2！');
    } else if (roll === 3) {
      this.player.effects.speed = Math.max(this.player.effects.speed || 0, 25);
      this.player.effects.regen = Math.max(this.player.effects.regen || 0, 20);
      this.addChatMessage('§e[幸运方块] §d神圣祝福！获得 迅捷25秒 + 再生20秒！');
    } else if (roll === 4) {
      this.player.addItem({ id: 'knockback_stick', name: '击退棒', type: 'weapon', count: 1, damage: 3, knockback: 14.5 });
      this.player.addItem({ id: 'rescue_platform', name: '救援平台', type: 'utility', count: 1 });
      this.addChatMessage('§e[幸运方块] §5虚空救星！获得 击退棒 + 救援平台！');
    } else {
      if (window.soundManager && typeof window.soundManager.playExplosion === 'function') window.soundManager.playExplosion();
      this.player.velocity.y = 10.5;
      this.player.onGround = false;
      this.addChatMessage('§e[幸运方块] §c整活陷阱！脚下触发微型爆破震飞！');
    }
    this.player.updateHUD();
    this.player.updateHeldItemVisual();
  }

  resetBridgeRound() {
    if (this.player) {
      this.player.position.set(0, 1.0, 18);
      this.player.velocity.set(0, 0, 0);
      this.player.health = this.player.maxHealth;
      this.player.isDead = false;
      this.player.yaw = 0;
      const wool = this.player.hotbar.find(i => i && (i.id === 'red_wool' || i.id === 'wool'));
      if (wool) wool.count = 64;
      this.player.updateHUD();
    }
    const blueBot = this.bots && this.bots[0];
    if (blueBot) {
      blueBot.isDead = false;
      blueBot.health = blueBot.maxHealth;
      blueBot.position.set(0, 1.0, -18);
      blueBot.velocity.set(0, 0, 0);
      blueBot.state = 'COMBAT';
    }
    this.updateScoreboard();
  }

  updateTheBridge(dt) {
    if (this.player) {
      const p = this.player.position;
      if (p.y < -12) {
        p.set(0, 1.0, 18);
        this.player.velocity.set(0, 0, 0);
      } else if (p.z <= -19.5 && Math.abs(p.x) <= 2.4 && p.y <= 2.5) {
        this.bridgeRedScore = (this.bridgeRedScore || 0) + 1;
        if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1200);
        this.showBigBanner('§c★ 红队得分！ ★', `当前比分 ${this.bridgeRedScore} : ${this.bridgeBlueScore}`);
        this.addChatMessage(`§c[搭桥决斗] §f红队跳进蓝队得分洞！比分 §c${this.bridgeRedScore} §f: §9${this.bridgeBlueScore}`);
        if (this.bridgeRedScore >= 5) { this.victory(); return; }
        this.resetBridgeRound();
      }
    }
    const blueBot = this.bots && this.bots[0];
    if (blueBot && !blueBot.isDead) {
      const bp = blueBot.position;
      if (bp.y < -12) {
        bp.set(0, 1.0, -18);
        blueBot.velocity.set(0, 0, 0);
      } else if (bp.z >= 19.5 && Math.abs(bp.x) <= 2.4 && bp.y <= 2.5) {
        this.bridgeBlueScore = (this.bridgeBlueScore || 0) + 1;
        if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(620);
        this.showBigBanner('§9★ 蓝队得分！ ★', `当前比分 ${this.bridgeRedScore} : ${this.bridgeBlueScore}`);
        this.addChatMessage(`§9[搭桥决斗] §f蓝队攻破红队得分洞！比分 §c${this.bridgeRedScore} §f: §9${this.bridgeBlueScore}`);
        if (this.bridgeBlueScore >= 5) { this.defeat(); return; }
        this.resetBridgeRound();
      }
    }
  }

  updateCtf(dt) {
    const redFlagPos = { x: 0, z: 27 };
    const blueFlagPos = { x: 0, z: -27 };

    // Drop flags if carrier died
    if (this.ctfBlueFlagCarrier && this.ctfBlueFlagCarrier.isDead) {
      this.ctfBlueFlagCarrier = null;
      this.addChatMessage('§e[夺旗战] §9蓝队旗帜已掉落并送回蓝队基地！');
    }
    if (this.ctfRedFlagCarrier && this.ctfRedFlagCarrier.isDead) {
      this.ctfRedFlagCarrier = null;
    this.bdWave = 0;
    this.bdIntermission = 0;
    this.bdWaveActive = false;
    this.bioStarted = false;
    this.bioGraceTimer = 8;
    this.bioSurvivalTimer = 120;
    this.bioHeroActivated = false;
    this.bioDamageBonus = 1.0;
      this.addChatMessage('§e[夺旗战] §c红队旗帜已掉落并送回红队基地！');
    }

    // Red team (player + red bots) stealing/capturing Blue Flag
    const redUnits = [];
    if (this.player && !this.player.isDead) redUnits.push(this.player);
    for (const b of (this.bots || [])) {
      if (b && !b.isDead && b.team === 'red') redUnits.push(b);
    }
    if (!this.ctfBlueFlagCarrier) {
      for (const u of redUnits) {
        if (Math.hypot(u.position.x - blueFlagPos.x, u.position.z - blueFlagPos.z) < 2.8) {
          this.ctfBlueFlagCarrier = u;
          if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1080);
          this.addChatMessage(`§c[夺旗战] §f${u === this.player ? '玩家' : u.name} §a扛起了 §9蓝队旗帜§a！快护送回红队基地！`);
          break;
        }
      }
    } else if (Math.hypot(this.ctfBlueFlagCarrier.position.x - redFlagPos.x, this.ctfBlueFlagCarrier.position.z - redFlagPos.z) < 3.0) {
      this.ctfRedScore = (this.ctfRedScore || 0) + 1;
      this.ctfBlueFlagCarrier = null;
      if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1300);
      this.showBigBanner('§c★ 红队成功夺旗！ ★', `比分 ${this.ctfRedScore} : ${this.ctfBlueScore}（先夺3旗胜）`);
      this.updateScoreboard();
      if (this.ctfRedScore >= 3) { this.victory(); return; }
    }

    // Blue team bots stealing/capturing Red Flag
    const blueUnits = (this.bots || []).filter(b => b && !b.isDead && b.team === 'blue');
    if (!this.ctfRedFlagCarrier) {
      for (const u of blueUnits) {
        if (Math.hypot(u.position.x - redFlagPos.x, u.position.z - redFlagPos.z) < 2.8) {
          this.ctfRedFlagCarrier = u;
          this.addChatMessage(`§9[夺旗战] §f${u.name} §c抢走了红队旗帜！快拦截它！`);
          break;
        }
      }
    } else if (Math.hypot(this.ctfRedFlagCarrier.position.x - blueFlagPos.x, this.ctfRedFlagCarrier.position.z - blueFlagPos.z) < 3.0) {
      this.ctfBlueScore = (this.ctfBlueScore || 0) + 1;
      this.ctfRedFlagCarrier = null;
    this.bdWave = 0;
    this.bdIntermission = 0;
    this.bdWaveActive = false;
    this.bioStarted = false;
    this.bioGraceTimer = 8;
    this.bioSurvivalTimer = 120;
    this.bioHeroActivated = false;
    this.bioDamageBonus = 1.0;
      this.showBigBanner('§9★ 蓝队成功夺旗！ ★', `比分 ${this.ctfRedScore} : ${this.ctfBlueScore}（先夺3旗胜）`);
      this.updateScoreboard();
      if (this.ctfBlueScore >= 3) { this.defeat(); return; }
    }
  }

  updateTntRun(dt) {
    if (!this.world) return;
    this.tntRunTickTimer = (this.tntRunTickTimer || 0) + dt;
    if (this.tntRunTickTimer >= 0.06) {
      this.tntRunTickTimer = 0;
      const entities = [];
      if (this.player && !this.player.isDead) entities.push(this.player);
      if (this.bots) {
        for (const b of this.bots) {
          if (b && !b.isDead) entities.push(b);
        }
      }
      for (const ent of entities) {
        const bx = Math.round(ent.position.x);
        const by = Math.round(ent.position.y - 0.6);
        const bz = Math.round(ent.position.z);
        const key = `${bx},${by},${bz}`;
        if (!this.vanishingSet.has(key) && this.world.getBlock(bx, by, bz)) {
          this.vanishingSet.add(key);
          this.vanishingBlocks.push({ bx, by, bz, key, timer: 0.38 });
        }
      }
    }
    for (let i = this.vanishingBlocks.length - 1; i >= 0; i--) {
      const vb = this.vanishingBlocks[i];
      vb.timer -= dt;
      if (vb.timer <= 0) {
        this.world.removeBlock(vb.bx, vb.by, vb.bz);
        this.vanishingBlocks.splice(i, 1);
      }
    }
  }

  updateParkour(dt) {
    if (!this.player || this.player.isDead) return;
    const p = this.player.position;
    if (this.parkourCheckpoint < 1 && p.z <= -20.5 && p.y >= 2.5) {
      this.parkourCheckpoint = 1;
      this.player.spawnPoint = new THREE.Vector3(0, 4.0, -22);
      if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1020);
      this.addChatMessage('§e[浮空跑酷] §a到达存档点 1/3（冰道加速段）！');
      this.updateScoreboard();
    } else if (this.parkourCheckpoint < 2 && p.z <= -44.5 && p.y >= 5.5) {
      this.parkourCheckpoint = 2;
      this.player.spawnPoint = new THREE.Vector3(0, 7.0, -46);
      if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1120);
      this.addChatMessage('§e[浮空跑酷] §a到达存档点 2/3（高空跳柱段）！');
      this.updateScoreboard();
    } else if (this.parkourCheckpoint < 3 && p.z <= -68.5 && p.y >= 9.5) {
      this.parkourCheckpoint = 3;
      this.player.spawnPoint = new THREE.Vector3(0, 11.0, -70);
      if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1220);
      this.addChatMessage('§e[浮空跑酷] §a到达存档点 3/3（终极冲刺段）！');
      this.updateScoreboard();
    }

    if (p.z <= -85.5 && p.y >= 11.5) {
      this.victory();
      return;
    }

    const cp = this.parkourCheckpoints[this.parkourCheckpoint] || this.parkourCheckpoints[0];
    if (p.y < cp.y - 6.5) {
      this.parkourFalls = (this.parkourFalls || 0) + 1;
      p.set(cp.x, cp.y, cp.z);
      this.player.velocity.set(0, 0, 0);
      this.player.onGround = false;
      if (window.soundManager && typeof window.soundManager.playHit === 'function') window.soundManager.playHit();
      this.addChatMessage(`§c[浮空跑酷] 失足坠落！已瞬移回存档点 ${this.parkourCheckpoint}（累计失误 ${this.parkourFalls} 次）`);
      this.updateScoreboard();
    }
  }

  shrinkKnockbackArena() {
    if (!this.world || this.kbArenaRadius <= 5) return;
    const oldR = this.kbArenaRadius;
    const newR = Math.max(5, oldR - 3);
    for (let x = -oldR; x <= oldR; x++) {
      for (let z = -oldR; z <= oldR; z++) {
        const dist = Math.hypot(x, z);
        if (dist > newR + 0.5 && dist <= oldR + 0.5) {
          this.world.removeBlock(x, 0, z);
          this.world.removeBlock(x, -1, z);
          this.world.removeBlock(x, 1, z);
        }
      }
    }
    this.kbArenaRadius = newR;
    if (typeof this.world.buildBatchedMeshes === 'function') {
      this.world.buildBatchedMeshes();
    }
    if (window.soundManager && typeof window.soundManager.playExplosion === 'function') {
      window.soundManager.playExplosion();
    }
    this.showBigBanner('§c⚠ 擂台边缘塌陷！', `安全半径缩小至 §e${newR} §f格！`);
    this.addChatMessage(`§c[虚空击退死斗] 擂台外圈已塌陷！当前安全半径: §e${newR} 格！`);
    this.updateScoreboard();
  }

  onBedDestroyed(team) {
    const teamNames = { red: '红队', blue: '蓝队', green: '绿队', yellow: '黄队' };
    const teamColors = { red: '§4', blue: '§9', green: '§a', yellow: '§e' };
    const tName = teamNames[team] || team;
    const tCol = teamColors[team] || '§c';

    if (team === 'red') {
      this.showBigBanner('§4你的床被摧毁了！', '你将无法再次复活！');
      this.addChatMessage('§4[起床战争] 红队的床已被敌人摧毁！红队成员将无法再次复活！');
    } else {
      this.bedsBroken++;
      if (this.isXpMode() && this.player && typeof this.player.grantXp === 'function') {
        this.player.grantXp(100);
        this.addChatMessage('§a[经验起床] 拆床成功！获得 §e+100 XP§a！');
      }
      this.showBigBanner(`${tCol}${tName}的床已被摧毁！`, '该队伍将无法再次复活！');
      this.addChatMessage(`${tCol}[起床战争] ${tName}的床已被破坏！${tName}成员将无法再次复活！`);
    }
    this.updateScoreboard();
    if (window.TeammateManager && window.TeammateManager.isOpen) {
      window.TeammateManager.renderModal();
    }
  }

  updateBedwarsPhases(dt) {
    const t = this.matchTime;
    const setSpawnerInterval = (type, newInterval) => {
      if (!this.generatorManager || !this.generatorManager.spawners) return;
      for (const s of this.generatorManager.spawners) {
        if (s.type === type) {
          s.interval = newInterval;
        }
      }
    };

    if (this.matchPhase === 0 && t >= 180) {
      this.matchPhase = 1;
      this.diamondTier = 2;
      setSpawnerInterval('diamond', 8.0);
      this.addChatMessage('§b★ [阶段推进] 钻石生成点已升级至 II 级（8秒/个）！');
      if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(980);
    } else if (this.matchPhase === 1 && t >= 360) {
      this.matchPhase = 2;
      this.emeraldTier = 2;
      setSpawnerInterval('emerald', 10.0);
      this.addChatMessage('§a★ [阶段推进] 绿宝石生成点已升级至 II 级（10秒/个）！');
      if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1040);
    } else if (this.matchPhase === 2 && t >= 540) {
      this.matchPhase = 3;
      this.diamondTier = 3;
      setSpawnerInterval('diamond', 5.0);
      this.addChatMessage('§b★ [阶段推进] 钻石生成点已升级至 III 级（5秒/个）！');
      if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1120);
    } else if (this.matchPhase === 3 && t >= 720) {
      this.matchPhase = 4;
      this.emeraldTier = 3;
      setSpawnerInterval('emerald', 6.0);
      this.addChatMessage('§a★ [阶段推进] 绿宝石生成点已升级至 III 级（6秒/个）！');
      if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1200);
    } else if (this.matchPhase === 4 && t >= 900) {
      this.matchPhase = 5;
      this.showBigBanner('§c☠ 全员床铺自毁！', '所有剩余床铺已摧毁，最后决战开始！');
      this.addChatMessage('§c★ [阶段推进] 15分钟已到！所有剩余队伍的床已自动摧毁！');
      if (window.soundManager && typeof window.soundManager.playWitherRoar === 'function') {
        window.soundManager.playWitherRoar();
      }
      if (this.world && this.world.bedStatus) {
        for (const teamKey of this.teams) {
          if (this.world.bedStatus[teamKey]) {
            this.world.destroyBed(teamKey);
          }
        }
      }
    } else if (this.matchPhase === 5 && t >= 1080) {
      this.matchPhase = 6;
      this.showBigBanner('§4⚡ 绝杀时刻 (Sudden Death)', '全员将持续受到虚空雷击压力，速战速决！');
      this.addChatMessage('§4★ [绝杀时刻] 18分钟已到！每10秒全员将受到绝杀雷击伤害！');
      if (window.soundManager && typeof window.soundManager.playWitherRoar === 'function') {
        window.soundManager.playWitherRoar();
      }
    }

    if (this.matchPhase >= 6) {
      this.suddenDeathTick += dt;
      if (this.suddenDeathTick >= 10.0) {
        this.suddenDeathTick = 0;
        if (this.player && !this.player.isDead) {
          this.player.takeDamage(2, null);
          this.addChatMessage('§c⚡ [绝杀雷击] 你受到了 2 点绝杀伤害！');
        }
        for (const b of this.bots) {
          if (b && !b.isDead) {
            b.takeDamage(2, null, '绝杀雷击');
          }
        }
      }
    }
  }

  startSurvivalDuelPhase() {
    if (this.survivalDuelStarted) return;
    this.survivalDuelStarted = true;
    this.survivalDuelTimer = 0;

    // 1. Revive any participant currently waiting on 5s survival respawn so all 16 enter the 4-team duel!
    if (this.player && this.player.isDead) {
      this.player.respawn();
    }
    for (const bot of this.bots) {
      if (bot.isDead) bot.respawn();
    }

    // 2. Shuffle 15 bots and assign 4 teams of 4 (Player + 3 Red bots vs 4 Blue vs 4 Green vs 4 Yellow)
    const shuffled = [...this.bots].sort(() => Math.random() - 0.5);
    const teamList = ['red', 'blue', 'green', 'yellow'];
    this.teams = teamList;

    const teamSpawns = {
      red: new THREE.Vector3(0, 50.0, 18),
      blue: new THREE.Vector3(0, 50.0, -18),
      green: new THREE.Vector3(18, 50.0, 0),
      yellow: new THREE.Vector3(-18, 50.0, 0)
    };
    const teamYaws = { red: 0, blue: Math.PI, green: Math.PI / 2, yellow: -Math.PI / 2 };

    // Teleport Player (Red Team)
    if (this.player) {
      this.player.position.copy(teamSpawns.red);
      this.player.spawnPoint = teamSpawns.red.clone();
      this.player.velocity.set(0, 0, 0);
      this.player.yaw = teamYaws.red;
      this.player.health = this.player.maxHealth;
      this.player.updateHUD();
    }

    // Assign & teleport 15 Bots (first 3 -> red, next 4 -> blue, next 4 -> green, last 4 -> yellow)
    for (let i = 0; i < shuffled.length; i++) {
      const bot = shuffled[i];
      const assignedTeam = (i < 3) ? 'red' : (i < 7) ? 'blue' : (i < 11) ? 'green' : 'yellow';
      bot.team = assignedTeam;
      const baseSpawn = teamSpawns[assignedTeam];
      const offset = (i % 4) - 1.5;
      const bx = baseSpawn.x + (assignedTeam === 'red' || assignedTeam === 'blue' ? offset * 2.2 : 0);
      const bz = baseSpawn.z + (assignedTeam === 'green' || assignedTeam === 'yellow' ? offset * 2.2 : 0);
      bot.spawnPoint = new THREE.Vector3(bx, 50.0, bz);
      bot.position.set(bx, 50.0, bz);
      bot.velocity.set(0, 0, 0);
      bot.health = bot.maxHealth;
      bot.state = 'COMBAT';
      bot.currentTarget = null;
      bot.stateTimer = 0;
      bot.updateEquipmentVisuals();
      if (typeof bot.updateNametag === 'function') bot.updateNametag();
    }

    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(500);
      setTimeout(() => window.soundManager.playDing(900), 150);
    }
    this.showBigBanner('§6★ 5分钟生存结束 · 4队决斗开启！ ★', '16人已分为 红/蓝/绿/黄 4队进入决斗场，最后存活队伍胜利！');
    this.addChatMessage('§6★ 【生存战争】5分钟发育阶段结束！全员已分为 §c红 §9蓝 §a绿 §e黄 §64支4人小队传送进入高空决斗场！');
    this.addChatMessage('§e决斗场内无法复活，最后存活下来的一组获得最终胜利！');
    this.updateScoreboard();
  }

  transferLootOnKill(victim, killer) {
    if (!victim || !killer || victim === killer || killer.isDead) return;
    if (this.currentMode === 'gun_battle') return;

    const isVictimPlayer = (victim === this.player);
    const isKillerPlayer = (killer === this.player);
    const lootSummary = [];

    // 1. Transfer Ores / Resources (iron, gold, diamond, emerald)
    const resList = [
      { key: 'iron', label: '铁锭' },
      { key: 'gold', label: '金锭' },
      { key: 'diamond', label: '钻石' },
      { key: 'emerald', label: '绿宝石' }
    ];
    for (const r of resList) {
      const amt = (victim.resources && victim.resources[r.key]) ? Math.floor(victim.resources[r.key]) : 0;
      if (amt > 0) {
        victim.resources[r.key] = 0;
        if (isKillerPlayer && typeof killer.addResource === 'function') {
          killer.addResource(r.key, amt);
        } else if (killer.resources) {
          killer.resources[r.key] = (killer.resources[r.key] || 0) + amt;
        }
        lootSummary.push(`${r.label}x${amt}`);
      }
    }

    // 2. Transfer Equipment (EXCLUDING Armor!)
    const weaponRank = { wood: 0, knockback_stick: 0, stone: 1, iron: 2, diamond: 3, mace: 3 };
    const playerWeaponMap = {
      stone: { id: 'sword_stone', name: '石剑', type: 'weapon', count: 1, damage: 5 },
      iron: { id: 'sword_iron', name: '铁剑', type: 'weapon', count: 1, damage: 6 },
      diamond: { id: 'sword_diamond', name: '钻石剑', type: 'weapon', count: 1, damage: 7 },
      mace: { id: 'mace', name: '重锤', type: 'weapon', weaponType: 'mace', count: 1, damage: 6 }
    };
    const equipLabels = [];

    if (isVictimPlayer) {
      // Player -> Bot (exclude armor!)
      const slots = [...(victim.hotbar || []), ...(victim.backpack || [])];
      for (const item of slots) {
        if (!item || item.type === 'armor') continue;
        if (item.id === 'sword_stone' || item.id === 'sword_iron' || item.id === 'sword_diamond' || item.id === 'mace') {
          const tier = item.id === 'mace' ? 'mace' : item.id.replace('sword_', '');
          if ((weaponRank[tier] || 0) > (weaponRank[killer.weaponTier] || 0)) {
            killer.weaponTier = tier;
            equipLabels.push(item.name);
          }
        } else if (item.id === 'knockback_stick') {
          if (!killer.hasKnockbackStick) equipLabels.push('击退棒');
          killer.hasKnockbackStick = true;
        } else if (item.type === 'bow' || (item.id && item.id.startsWith('bow_'))) {
          if (!killer.hasBow) equipLabels.push('弓');
          killer.hasBow = true;
        } else if (item.type === 'arrow' || (item.id && item.id.startsWith('arrow_'))) {
          killer.arrowCount = (killer.arrowCount || 0) + (item.count || 1);
        } else if (item.id === 'golden_apple') {
          killer.goldenApples = (killer.goldenApples || 0) + (item.count || 1);
          equipLabels.push(`金苹果x${item.count || 1}`);
        } else if (item.id === 'fireball') {
          killer.fireballs = (killer.fireballs || 0) + (item.count || 1);
          equipLabels.push(`火焰弹x${item.count || 1}`);
        } else if (item.id === 'shears') {
          if (!killer.hasShears) equipLabels.push('剪刀');
          killer.hasShears = true;
        } else if (item.type === 'block') {
          killer.woolCount = (killer.woolCount || 0) + (item.count || 1);
        }
      }
      if (typeof killer.updateEquipmentVisuals === 'function') killer.updateEquipmentVisuals();
    } else if (isKillerPlayer) {
      // Bot -> Player (exclude armor!)
      const hasInHotbar = (id) => (killer.hotbar || []).some(it => it && it.id === id);
      if (victim.weaponTier && victim.weaponTier !== 'wood' && victim.weaponTier !== 'knockback_stick') {
        const tmpl = playerWeaponMap[victim.weaponTier];
        if (tmpl && !hasInHotbar(tmpl.id)) {
          killer.addItem(Object.assign({}, tmpl));
          equipLabels.push(tmpl.name);
        }
      }
      if (victim.hasKnockbackStick || victim.weaponTier === 'knockback_stick') {
        if (!hasInHotbar('knockback_stick')) {
          killer.addItem({ id: 'knockback_stick', name: '击退棒', type: 'weapon', count: 1, damage: 3, knockback: 14.5 });
          equipLabels.push('击退棒');
        }
      }
      if (victim.hasBow && !(killer.hotbar || []).some(it => it && (it.type === 'bow' || (it.id && it.id.startsWith('bow_'))))) {
        killer.addItem({ id: 'bow_normal', name: '猎弓', type: 'bow', bowType: 'normal', count: 1 });
        equipLabels.push('猎弓');
      }
      if (victim.arrowCount > 0) {
        killer.addItem({ id: 'arrow_16', name: `箭矢 x${victim.arrowCount}`, type: 'arrow', count: victim.arrowCount });
        equipLabels.push(`箭矢x${victim.arrowCount}`);
      }
      if (victim.goldenApples > 0) {
        killer.addItem({ id: 'golden_apple', name: '金苹果', type: 'utility', count: victim.goldenApples });
        equipLabels.push(`金苹果x${victim.goldenApples}`);
      }
      if (victim.fireballs > 0) {
        killer.addItem({ id: 'fireball', name: '火焰弹', type: 'utility', count: victim.fireballs });
        equipLabels.push(`火焰弹x${victim.fireballs}`);
      }
      if (victim.hasShears && !hasInHotbar('shears')) {
        killer.addItem({ id: 'shears', name: '剪刀', type: 'tool', count: 1 });
        equipLabels.push('剪刀');
      }
      if (victim.woolCount > 0) {
        const wGive = Math.min(64, victim.woolCount);
        killer.addItem({ id: 'red_wool', name: '红色羊毛', type: 'block', blockType: 'RED_WOOL', count: wGive });
        equipLabels.push(`羊毛x${wGive}`);
      }
      victim.hasKnockbackStick = false;
      victim.hasBow = false;
      victim.arrowCount = 0;
      victim.goldenApples = 0;
      victim.fireballs = 0;
      victim.hasShears = false;
      victim.woolCount = 0;
      if (typeof killer.updateHUD === 'function') killer.updateHUD();
      if (typeof killer.updateHeldItemVisual === 'function') killer.updateHeldItemVisual();
    } else {
      // Bot -> Bot (exclude armor!)
      if ((weaponRank[victim.weaponTier] || 0) > (weaponRank[killer.weaponTier] || 0)) {
        killer.weaponTier = victim.weaponTier;
        equipLabels.push(victim.weaponTier);
      }
      if (victim.hasKnockbackStick || victim.weaponTier === 'knockback_stick') {
        if (!killer.hasKnockbackStick) equipLabels.push('击退棒');
        killer.hasKnockbackStick = true;
      }
      if (victim.hasBow) {
        if (!killer.hasBow) equipLabels.push('弓');
        killer.hasBow = true;
      }
      if (victim.arrowCount > 0) killer.arrowCount = (killer.arrowCount || 0) + victim.arrowCount;
      if (victim.goldenApples > 0) {
        killer.goldenApples = (killer.goldenApples || 0) + victim.goldenApples;
        equipLabels.push(`金苹果x${victim.goldenApples}`);
      }
      if (victim.fireballs > 0) {
        killer.fireballs = (killer.fireballs || 0) + victim.fireballs;
        equipLabels.push(`火焰弹x${victim.fireballs}`);
      }
      if (victim.hasShears) killer.hasShears = true;
      if (victim.woolCount > 0) killer.woolCount = (killer.woolCount || 0) + victim.woolCount;
      victim.hasKnockbackStick = false;
      victim.hasBow = false;
      victim.arrowCount = 0;
      victim.goldenApples = 0;
      victim.fireballs = 0;
      victim.hasShears = false;
      victim.woolCount = 0;
      if (typeof killer.updateEquipmentVisuals === 'function') killer.updateEquipmentVisuals();
    }

    const allLoot = [...lootSummary, ...equipLabels];
    if (allLoot.length > 0) {
      const vName = isVictimPlayer ? '玩家' : (victim.name || '敌人');
      if (isKillerPlayer) {
        this.addChatMessage(`§e[战利品] §f获得 §c${vName} §f的矿石与装备：§a${allLoot.join('、')}`);
      } else {
        this.addChatMessage(`§7[战利品] §f${killer.name} §7收走了 §f${vName} §7的矿石与装备 (${allLoot.length}项)`);
      }
    }
  }

  onPlayerKillBot(bot) {
    this.playerKillstreak = (this.playerKillstreak || 0) + 1;
    if (this.currentMode === 'gun_game' && this.gunGameLadder && this.player) {
      this.gunGameTier = (this.gunGameTier || 0) + 1;
      if (this.gunGameTier >= this.gunGameLadder.length) {
        this.victory();
        return;
      }
      const nextW = Object.assign({}, this.gunGameLadder[this.gunGameTier]);
      this.player.hotbar[0] = nextW;
      this.player.selectSlot(0);
      this.player.updateHUD();
      this.player.updateHeldItemVisual();
      this.addChatMessage(`§e[武器进化] §a已升级至第 ${this.gunGameTier + 1}/${this.gunGameLadder.length} 阶：【${nextW.name}】！`);
      this.updateScoreboard();
    }
    if (this.currentMode === 'bed_defense' && this.player) {
      this.player.addResource('iron', 12);
      this.player.addResource('gold', 3);
    }
    if (this.isXpMode() && this.player && typeof this.player.grantXp === 'function') {
      this.player.grantXp(50);
    }
    const streak = this.playerKillstreak;
    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(720 + Math.min(streak, 6) * 110);
    }
    if (bot && bot.position && window.WeaponModelBuilder && typeof window.WeaponModelBuilder.spawnHitSparks === 'function') {
      const colors = [0xff4757, 0xffa502, 0x2ed573, 0x1e90ff, 0xa855f7];
      window.WeaponModelBuilder.spawnHitSparks(this.world, bot.position, colors[streak % colors.length]);
    }
    if (streak >= 2 && window.soundManager && typeof window.soundManager.playKillstreakShout === 'function') {
      window.soundManager.playKillstreakShout(streak);
    }
    if (streak === 2) {
      this.showBigBanner('§6★ DOUBLE KILL! ★', '完成双杀！势头正盛！');
      this.addChatMessage('§e🔥 [连杀播报] 玩家完成 §6双杀 (Double Kill)§e！');
    } else if (streak === 3) {
      this.showBigBanner('§c★ TRIPLE KILL! ★', '完成三杀！势不可挡！');
      this.addChatMessage('§6🔥 [连杀播报] 玩家完成 §c三杀 (Triple Kill)§6！势不可挡！');
    } else if (streak === 4) {
      this.showBigBanner('§d★ QUADRA KILL! ★', '完成四杀！主宰战场！');
      this.addChatMessage('§c🔥 [连杀播报] 玩家完成 §d四杀 (Quadra Kill)§c！主宰战场！');
    } else if (streak === 5) {
      this.showBigBanner('§b★ PENTA KILL! ★', '五杀超神！无人能挡！');
      this.addChatMessage('§d★ [超神连杀] 玩家完成 §b五杀 (Penta Kill)§d！无人能挡！');
    } else if (streak >= 6) {
      this.showBigBanner(`§d★ GODLIKE (${streak}连杀)! ★`, '超神暴走，无人能敌！');
      this.addChatMessage(`§d★ [超神连杀] 玩家已达 §b${streak} 连杀§d！无人能挡！`);
    }
  }

  onFinalKill(team, bot, killer = null) {
    if (this.currentMode === 'gun_battle') return;

    if (this.currentMode === 'survival_war') {
      if (killer && (killer.includes('玩家') || killer === '你')) {
        this.kills++;
      }
      const teamNames = { red: '红队', blue: '蓝队', green: '绿队', yellow: '黄队' };
      const tName = teamNames[team] || team;
      const victimName = bot ? bot.name : '你';
      const killerDisplay = killer ? `被 §f${killer} §e` : '';
      this.addChatMessage(`§e[决斗淘汰] §f[${tName}] ${victimName} §e${killerDisplay}淘汰出局！`);
      this.updateScoreboard();
      this.checkMatchOutcome();
      return;
    }

    if (this.currentMode === 'school_br') {
      let aliveBots = 0;
      for (const b of this.bots) {
        if (!b.isDead) aliveBots++;
      }
      const totalAlive = (this.player && !this.player.isDead ? 1 : 0) + aliveBots;

      if (killer && (killer.includes('玩家') || killer === '你')) {
        this.kills++;
      }

      const victimName = bot ? bot.name : (team === 'red' ? '你' : team);
      const killerDisplay = killer ? `被 §f${killer} §e` : '';
      this.addChatMessage(`§e[淘汰] §f${victimName} §e${killerDisplay}淘汰出局！(剩余 §c${totalAlive} §e人)`);

      this.updateScoreboard();
      this.checkMatchOutcome();
      return;
    }

    const teamNames = { red: '红队', blue: '蓝队', green: '绿队', yellow: '黄队' };
    const tName = teamNames[team] || team;

    // Check if player or player's teammate caused the kill
    this.finalKills++;
    this.kills++;
    if (killer && (killer.includes('玩家') || killer === '你')) {
      const now = performance.now();
      if (now - (this.lastKillTimestamp || 0) <= 15000) {
        this.playerKillStreak = (this.playerKillStreak || 0) + 1;
      } else {
        this.playerKillStreak = 1;
      }
      this.lastKillTimestamp = now;
      if (this.playerKillStreak === 2) this.addChatMessage('§6★ [连杀] 双杀 (Double Kill)！');
      else if (this.playerKillStreak === 3) this.addChatMessage('§6★ [连杀] 三杀 (Triple Kill)！势不可挡！');
      else if (this.playerKillStreak >= 4) this.addChatMessage(`§c★ [连杀] ${this.playerKillStreak} 连杀！主宰战场！`);
    }

    // Count remaining alive members in this team
    let aliveCount = 0;
    if (team === 'red') {
      if (this.player && !this.player.isDead) aliveCount++;
      for (const b of this.bots) {
        if (b.team === 'red' && !b.isDead) aliveCount++;
      }
    } else {
      for (const b of this.bots) {
        if (b.team === team && !b.isDead) aliveCount++;
      }
    }

    if (aliveCount <= 0) {
      this.addChatMessage(`§c[队伍淘汰] ${tName} 已被完全淘汰出局！`);
    }

    this.updateScoreboard();

    // Check Victory / Defeat conditions
    this.checkMatchOutcome();
  }

  checkMatchOutcome() {
    if (this.currentMode === 'gun_battle' || this.currentMode === 'parkour' || this.currentMode === 'the_bridge' || this.currentMode === 'gun_game' || this.currentMode === 'ctf' || this.currentMode === 'bed_defense' || this.currentMode === 'biohazard') return;

    if (this.currentMode === 'survival_war') {
      if (!this.survivalDuelStarted) return;
      let redAlive = (this.player && !this.player.isDead) ? 1 : 0;
      for (const b of this.bots) {
        if (b.team === 'red' && !b.isDead) redAlive++;
      }
      if (redAlive === 0) {
        this.defeat();
        return;
      }
      let anyEnemyAlive = false;
      for (const t of ['blue', 'green', 'yellow']) {
        for (const b of this.bots) {
          if (b.team === t && !b.isDead) {
            anyEnemyAlive = true;
            break;
          }
        }
        if (anyEnemyAlive) break;
      }
      if (!anyEnemyAlive) {
        this.victory();
      }
      return;
    }

    if (this.currentMode === 'school_br') {
      let aliveBots = 0;
      for (const b of this.bots) {
        if (!b.isDead) aliveBots++;
      }
      const playerAlive = (this.player && !this.player.isDead);

      if (!playerAlive) {
        this.defeat();
        return;
      }

      if (playerAlive && aliveBots === 0) {
        this.victory();
        return;
      }
      return;
    }

    // 1. Check if Red Team is eliminated
    const redBedDead = !this.world.bedStatus.red;
    let redAlive = 0;
    if (this.player && !this.player.isDead) redAlive++;
    for (const b of this.bots) {
      if (b.team === 'red' && !b.isDead) redAlive++;
    }

    if (redBedDead && redAlive === 0) {
      this.defeat();
      return;
    }

    // 2. Check if all enemy teams are eliminated
    let anyEnemyTeamAlive = false;
    for (const t of this.teams) {
      if (t === 'red') continue;
      const bedAlive = this.world.bedStatus[t];
      let membersAlive = 0;
      for (const b of this.bots) {
        if (b.team === t && !b.isDead) membersAlive++;
      }

      if (bedAlive || membersAlive > 0) {
        anyEnemyTeamAlive = true;
        break;
      }
    }

    if (!anyEnemyTeamAlive) {
      this.victory();
    }
  }

  victory() {
    this.isGameRunning = false;
    window.soundManager.playVictory();
    if (window.BedwarsStats && typeof window.BedwarsStats.recordMatch === 'function') {
      window.BedwarsStats.recordMatch(true, {
        kills: this.kills || 0,
        finalKills: this.finalKills || 0,
        bedsBroken: this.bedsBroken || 0
      });
    }

    if (this.currentMode === 'biohazard') {
      const zWin = !!(this.player && this.player.isBioZombie);
      this.showBigBanner(zWin ? '§2★ 生化幽灵胜利！ ★' : '§a★ 撤离成功 · 人类胜利！ ★', zWin ? '全部人类已被你和幽灵同伴感染！' : '你用枪械成功守住了 120 秒生化危机！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = zWin ? '§2★ 生化模式 · 幽灵胜利！ ★' : '§a★ 生化模式 · 人类胜利！ ★';
          stats.innerHTML = `
            🏆 获胜阵营: ${zWin ? '生化幽灵' : '人类幸存者'}<br>
            ⚔️ 击杀/感染: ${this.kills}<br>
            ⏱️ 比赛用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2000);
      return;
    }

    if (this.currentMode === 'the_bridge' || this.currentMode === 'gun_game' || this.currentMode === 'ctf') {
      const mName = this.currentMode === 'the_bridge' ? '🎯 搭桥决斗 1v1' : (this.currentMode === 'gun_game' ? '🏆 武器进化决斗' : '🚩 红蓝夺旗战 8v8');
      this.showBigBanner(`§6★ ${mName} · 胜利！ ★`, '恭喜夺得本场冠军！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = `§6★ ${mName} · 胜利！ ★`;
          stats.innerHTML = `
            🏆 获胜方: 红队 (玩家)<br>
            ⚔️ 个人击杀: ${this.kills}<br>
            ⏱️ 比赛用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2000);
      return;
    }

    if (this.currentMode === 'tnt_run') {
      this.showBigBanner('§6★ 掘地求生 · 跑酷王者！ ★', '所有对手都已坠落虚空，你是最后幸存者！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§6★ 掘地求生 · 胜利！ ★';
          stats.innerHTML = `
            🏆 最终排名: #1 / 8<br>
            ⏱️ 比赛用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2200);
      return;
    }

    if (this.currentMode === 'mace_aerial') {
      this.showBigBanner('§6★ 重锤风弹空战 · 制空霸主！ ★', '你用重锤与风弹称霸了高空！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§6★ 重锤风弹空战 · 胜利！ ★';
          stats.innerHTML = `
            🏆 最终排名: #1 / 8<br>
            🔨 淘汰击杀: ${this.kills}<br>
            ⏱️ 比赛用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2200);
      return;
    }

    if (this.currentMode === 'parkour') {
      const clearTime = this.matchTime.toFixed(2);
      this.showBigBanner('§a★ 浮空极限跑酷 · 通关成功！ ★', `通关用时 ${clearTime} 秒 · 失误 ${this.parkourFalls || 0} 次`);
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§a★ 跑酷通关！ ★';
          stats.innerHTML = `
            ⏱️ 竞速通关用时: <b>${clearTime} 秒</b><br>
            🔄 坠落重置次数: ${this.parkourFalls || 0} 次<br>
            🚩 通过存档点: 3 / 3
          `;
          modal.style.display = 'block';
        }
      }, 1800);
      return;
    }

    if (this.currentMode === 'knockback_brawl') {
      this.showBigBanner('§6★ 虚空击退死斗 · 擂主诞生！ ★', '你把所有对手全部打进了虚空！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§6★ 虚空击退死斗 · 终极擂主！ ★';
          stats.innerHTML = `
            🏆 最终排名: #1 / 8<br>
            🥊 淘汰对手: ${this.kills}<br>
            ⏱️ 比赛用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2200);
      return;
    }

    if (this.currentMode === 'gun_battle') {
      this.showBigBanner('§6★ 方块枪战 · 红队胜利！ ★', '红队率先占领全部 A B C D E 五个据点！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§6★ 方块枪战 · 红队胜利！ ★';
          stats.innerHTML = `
            🏆 获胜阵营: 红队 (8v8 占领胜利)<br>
            🔫 个人击杀: ${this.kills}<br>
            ⏱️ 比赛用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2000);
      return;
    }

    if (this.currentMode === 'survival_war') {
      this.showBigBanner('§6★ 生存战争 · 终极胜利！ ★', '红队成为4组决斗场最后存活的王者之师！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§6★ 生存战争 · 终极胜利！ ★';
          stats.innerHTML = `
            🏆 获胜队伍: 红队 (4人小组)<br>
            ⚔️ 个人击杀: ${this.kills}<br>
            ⏱️ 比赛用时: ${Math.floor(this.matchTime)} 秒<br>
            成功在半径300格生存与4队决斗场中笑到最后！
          `;
          modal.style.display = 'block';
        }
      }, 2500);
      return;
    }

    if (this.currentMode === 'school_br') {
      this.showBigBanner('§6★ 大吉大利，今晚吃鸡！ ★', '你是校园大逃杀唯一幸存者！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§6★ 大吉大利，今晚吃鸡！ ★';
          stats.innerHTML = `
            🏆 最终排名: #1 / 16 (吃鸡大赢家)<br>
            ⚔️ 淘汰击杀: ${this.kills}<br>
            ⏱️ 比赛用时: ${Math.floor(this.matchTime)} 秒<br>
            恭喜在操场与3层教学楼中成功称霸！
          `;
          modal.style.display = 'block';
        }
      }, 2500);
      return;
    }

    this.showBigBanner('§6★ 恭喜胜利！ ★', '所有敌方队伍均已被歼灭！');

    setTimeout(() => {
      if (document.exitPointerLock) document.exitPointerLock();
      const modal = document.getElementById('gameover-modal');
      const title = document.getElementById('modal-title');
      const stats = document.getElementById('modal-stats');
      if (modal && title && stats) {
        title.innerHTML = '§6★ 恭喜胜利！ ★';
        stats.innerHTML = `
          击杀数: ${this.kills}<br>
          最终击杀: ${this.finalKills}<br>
          破坏床数: ${this.bedsBroken}<br>
          比赛用时: ${Math.floor(this.matchTime)} 秒
        `;
        modal.style.display = 'block';
      }
    }, 2500);
  }

  defeat() {
    this.isGameRunning = false;
    if (window.BedwarsStats && typeof window.BedwarsStats.recordMatch === 'function') {
      window.BedwarsStats.recordMatch(false, {
        kills: this.kills || 0,
        finalKills: this.finalKills || 0,
        bedsBroken: this.bedsBroken || 0
      });
    }

    if (this.currentMode === 'biohazard') {
      this.showBigBanner('§2☣ 你已被感染！', `坚持了 ${Math.floor(this.matchTime)} 秒`);
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§2☣ 生化感染沦陷';
          stats.innerHTML = `
            🔫 击杀幽灵: ${this.kills}<br>
            ⏱️ 坚持时间: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2000);
      return;
    }

    if (this.currentMode === 'bed_defense') {
      this.showBigBanner('§c红床失守，防线崩溃！', `你成功守住了 ${Math.max(0, (this.bdWave || 1) - 1)} 波尸潮`);
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§c无尽尸潮守床 · 结束';
          stats.innerHTML = `
            🛡️ 最高波次: 第 ${this.bdWave || 1} 波<br>
            ⚔️ 击杀敌军: ${this.kills}<br>
            ⏱️ 坚守用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2200);
      return;
    }

    if (this.currentMode === 'fireball_fight') {
      let aliveBots = 0;
      for (const b of this.bots) { if (!b.isDead) aliveBots++; }
      const rank = aliveBots + 1;
      this.showBigBanner('§c坠入虚空，轰炸结束！', `最终排名: #${rank} / 8`);
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§c火焰弹大战 · 淘汰';
          stats.innerHTML = `
            最终排名: #${rank} / 8<br>
            淘汰击杀: ${this.kills}<br>
            存活用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2200);
      return;
    }

    if (this.currentMode === 'the_bridge' || this.currentMode === 'ctf') {
      const mName = this.currentMode === 'the_bridge' ? '搭桥决斗 1v1' : '红蓝夺旗战 8v8';
      this.showBigBanner(`§c${mName} · 蓝队胜利！`, '蓝队率先达成胜利条件！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = `§c${mName} · 失败`;
          stats.innerHTML = `
            个人击杀: ${this.kills}<br>
            比赛用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2000);
      return;
    }

    if (this.currentMode === 'tnt_run' || this.currentMode === 'mace_aerial') {
      let aliveBots = 0;
      for (const b of this.bots) {
        if (!b.isDead) aliveBots++;
      }
      const rank = aliveBots + 1;
      const modeTitle = this.currentMode === 'tnt_run' ? '掘地求生淘汰' : '空战淘汰出局';
      this.showBigBanner('§c你已被淘汰！', `最终排名: #${rank} / 8`);
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = `§c${modeTitle}`;
          stats.innerHTML = `
            最终排名: #${rank} / 8<br>
            淘汰对手: ${this.kills}<br>
            存活用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2200);
      return;
    }

    if (this.currentMode === 'knockback_brawl') {
      let aliveBots = 0;
      for (const b of this.bots) {
        if (!b.isDead) aliveBots++;
      }
      const rank = aliveBots + 1;
      this.showBigBanner('§c掉入虚空，遗憾出局！', `最终排名: #${rank} / 8`);
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§c虚空淘汰出局';
          stats.innerHTML = `
            最终排名: #${rank} / 8<br>
            淘汰对手: ${this.kills}<br>
            存活用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2200);
      return;
    }

    if (this.currentMode === 'gun_battle') {
      this.showBigBanner('§c方块枪战 · 蓝队胜利！', '蓝队率先占领了全部 A B C D E 五个据点！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§c蓝队占领胜利';
          stats.innerHTML = `
            个人击杀: ${this.kills}<br>
            比赛用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2000);
      return;
    }

    if (this.currentMode === 'survival_war') {
      this.showBigBanner('§c红队全员阵亡！', '红队已被淘汰出决斗场！');
      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§c红队淘汰出局';
          stats.innerHTML = `
            个人击杀: ${this.kills}<br>
            存活用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2500);
      return;
    }

    if (this.currentMode === 'school_br') {
      let aliveBots = 0;
      for (const b of this.bots) {
        if (!b.isDead) aliveBots++;
      }
      const rank = aliveBots + 1;
      this.showBigBanner('§c你已被淘汰！', `最终排名: #${rank} / 16`);

      setTimeout(() => {
        if (document.exitPointerLock) document.exitPointerLock();
        const modal = document.getElementById('gameover-modal');
        const title = document.getElementById('modal-title');
        const stats = document.getElementById('modal-stats');
        if (modal && title && stats) {
          title.innerHTML = '§c淘汰出局';
          stats.innerHTML = `
            最终排名: #${rank} / 16<br>
            淘汰击杀: ${this.kills}<br>
            存活用时: ${Math.floor(this.matchTime)} 秒
          `;
          modal.style.display = 'block';
        }
      }, 2500);
      return;
    }

    this.showBigBanner('§c游戏结束', '红队已被彻底淘汰！');

    setTimeout(() => {
      if (document.exitPointerLock) document.exitPointerLock();
      const modal = document.getElementById('gameover-modal');
      const title = document.getElementById('modal-title');
      const stats = document.getElementById('modal-stats');
      if (modal && title && stats) {
        title.innerHTML = '§c游戏失败';
        stats.innerHTML = `
          击杀数: ${this.kills}<br>
          最终击杀: ${this.finalKills}<br>
          破坏床数: ${this.bedsBroken}<br>
          比赛用时: ${Math.floor(this.matchTime)} 秒
        `;
        modal.style.display = 'block';
      }
    }, 2500);
  }

  showBigBanner(title, subtitle) {
    const banner = document.getElementById('big-banner');
    const tEl = document.getElementById('banner-title');
    const sEl = document.getElementById('banner-subtitle');
    if (!banner || !tEl || !sEl) return;

    tEl.innerHTML = this.parseMinecraftColors(title);
    sEl.innerHTML = this.parseMinecraftColors(subtitle);
    banner.style.display = 'block';

    setTimeout(() => {
      banner.style.display = 'none';
    }, 3500);
  }

  addChatMessage(text) {
    const chatBox = document.getElementById('chat-box');
    if (!chatBox) return;

    const msg = document.createElement('div');
    msg.className = 'chat-msg';
    msg.innerHTML = this.parseMinecraftColors(text);
    chatBox.appendChild(msg);

    while (chatBox.children.length > 9) {
      chatBox.removeChild(chatBox.firstChild);
    }
  }

  parseMinecraftColors(text) {
    const colorMap = {
      '0': '#000000', '1': '#0000AA', '2': '#00AA00', '3': '#00AAAA',
      '4': '#AA0000', '5': '#AA00AA', '6': '#FFAA00', '7': '#AAAAAA',
      '8': '#555555', '9': '#5555FF', 'a': '#55FF55', 'b': '#55FFFF',
      'c': '#FF5555', 'd': '#FF55FF', 'e': '#FFFF55', 'f': '#FFFFFF'
    };

    let result = '';
    let currentColor = '#FFFFFF';
    const parts = text.split('§');

    result += parts[0];
    for (let i = 1; i < parts.length; i++) {
      const code = parts[i][0];
      const rest = parts[i].slice(1);
      if (colorMap[code]) {
        currentColor = colorMap[code];
      }
      result += `<span style="color:${currentColor}">${rest}</span>`;
    }
    return result;
  }

  updateScoreboard() {
    const diaTimerEl = document.getElementById('sb-diamond-timer');
    const emeTimerEl = document.getElementById('sb-emerald-timer');
    const killsEl = document.getElementById('sb-kills');
    const finalKillsEl = document.getElementById('sb-final-kills');
    const bedsEl = document.getElementById('sb-beds');
    const teamsContainer = document.getElementById('sb-teams-container');

    if (this.currentMode === 'biohazard') {
      if (diaTimerEl && diaTimerEl.parentElement) diaTimerEl.parentElement.style.display = 'none';
      if (emeTimerEl && emeTimerEl.parentElement) emeTimerEl.parentElement.style.display = 'none';
      if (killsEl) killsEl.innerText = this.kills;
      if (finalKillsEl && finalKillsEl.parentElement) finalKillsEl.parentElement.style.display = 'none';
      if (bedsEl && bedsEl.parentElement) bedsEl.parentElement.style.display = 'none';
      if (teamsContainer) {
        let humans = (this.player && !this.player.isDead && !this.player.isBioZombie) ? 1 : 0;
        let zombies = (this.player && !this.player.isDead && this.player.isBioZombie) ? 1 : 0;
        for (const b of this.bots) {
          if (b.team === 'bio_zombie') zombies++;
          else if (b.team === 'red' && !b.isDead) humans++;
        }
        const roleTag = (this.player && this.player.isBioZombie) ? '<b style="color:#4ade80;">☣️ 生化幽灵</b>' : '<b style="color:#60a5fa;">🔫 人类</b>';
        const phase = !this.bioStarted
          ? `<div style="font-size:13px;color:#fbbf24;font-weight:bold;">⏳ 母体觉醒: ${Math.max(0, Math.ceil(this.bioGraceTimer))}秒</div>`
          : `<div style="font-size:13px;color:#4ade80;font-weight:bold;">🌅 撤离倒计时: ${Math.max(0, Math.ceil(this.bioSurvivalTimer))}秒</div>`;
        teamsContainer.innerHTML = `
          ${phase}
          <div style="font-size:12px;color:#e2e8f0;line-height:1.6;margin-top:4px;">
            阵营: ${roleTag}<br>
            🔫 人类: <b style="color:#60a5fa;">${humans}</b> &nbsp; ☣️ 幽灵: <b style="color:#4ade80;">${zombies}</b>
          </div>
        `;
      }
      return;
    }

    if (this.currentMode === 'bed_defense' || this.currentMode === 'fireball_fight') {
      if (diaTimerEl && diaTimerEl.parentElement) diaTimerEl.parentElement.style.display = 'none';
      if (emeTimerEl && emeTimerEl.parentElement) emeTimerEl.parentElement.style.display = 'none';
      if (killsEl) killsEl.innerText = this.kills;
      if (finalKillsEl && finalKillsEl.parentElement) finalKillsEl.parentElement.style.display = 'none';
      if (bedsEl && bedsEl.parentElement) bedsEl.parentElement.style.display = 'none';
      if (teamsContainer) {
        if (this.currentMode === 'bed_defense') {
          const aliveEnemies = (this.bots || []).filter(b => b && !b.isDead && b.team !== 'red').length;
          const status = this.bdWaveActive
            ? `剩余敌军: <b style="color:#f87171;">${aliveEnemies}</b>`
            : `下波倒计时: <b style="color:#fbbf24;">${Math.max(0, Math.ceil(this.bdIntermission))}秒</b>`;
          teamsContainer.innerHTML = `
            <div style="font-size:13px;color:#fbbf24;font-weight:bold;margin-bottom:4px;">🛡️ 死守红床抵御波次！</div>
            <div style="font-size:12px;color:#e2e8f0;line-height:1.6;">
              🌊 当前波次: <b style="color:#4ade80;">第 ${this.bdWave || 1} 波</b><br>
              ${status}
            </div>
          `;
        } else {
          let alive = (this.player && !this.player.isDead) ? 1 : 0;
          for (const b of this.bots) { if (!b.isDead) alive++; }
          teamsContainer.innerHTML = `
            <div style="font-size:13px;color:#fb923c;font-weight:bold;margin-bottom:4px;">🔥 无限火焰弹跳对轰！</div>
            <div style="font-size:12px;color:#e2e8f0;line-height:1.6;">
              👥 存活人数: <b style="color:#4ade80;">${alive} / 8</b><br>
              ⏱️ 比赛用时: <b style="color:#38bdf8;">${Math.floor(this.matchTime)} 秒</b>
            </div>
          `;
        }
      }
      return;
    }

    if (this.currentMode === 'the_bridge' || this.currentMode === 'gun_game' || this.currentMode === 'ctf') {
      if (diaTimerEl && diaTimerEl.parentElement) diaTimerEl.parentElement.style.display = 'none';
      if (emeTimerEl && emeTimerEl.parentElement) emeTimerEl.parentElement.style.display = 'none';
      if (killsEl) killsEl.innerText = this.kills;
      if (finalKillsEl && finalKillsEl.parentElement) finalKillsEl.parentElement.style.display = 'none';
      if (bedsEl && bedsEl.parentElement) bedsEl.parentElement.style.display = 'none';
      if (teamsContainer) {
        if (this.currentMode === 'the_bridge') {
          teamsContainer.innerHTML = `
            <div style="font-size:13px;color:#fbbf24;font-weight:bold;margin-bottom:4px;">🎯 跳入蓝队发光洞得分！</div>
            <div class="sb-team red"><span>红队得分:</span><b>${this.bridgeRedScore || 0} / 5</b></div>
            <div class="sb-team blue"><span>蓝队得分:</span><b>${this.bridgeBlueScore || 0} / 5</b></div>
          `;
        } else if (this.currentMode === 'gun_game') {
          const curW = (this.gunGameLadder && this.gunGameLadder[this.gunGameTier || 0]) ? this.gunGameLadder[this.gunGameTier || 0].name : '木剑';
          teamsContainer.innerHTML = `
            <div style="font-size:13px;color:#fbbf24;font-weight:bold;margin-bottom:4px;">🏆 击杀进化武器，先通9阶胜！</div>
            <div style="font-size:12px;color:#e2e8f0;line-height:1.6;">
              🔫 当前阶位: <b style="color:#4ade80;">${(this.gunGameTier || 0) + 1} / 9</b><br>
              ⚔️ 当前武器: <b style="color:#38bdf8;">${curW}</b>
            </div>
          `;
        } else {
          teamsContainer.innerHTML = `
            <div style="font-size:13px;color:#fbbf24;font-weight:bold;margin-bottom:4px;">🚩 扛回敌方旗帜至己方底座！</div>
            <div class="sb-team red"><span>红队夺旗:</span><b>${this.ctfRedScore || 0} / 3</b></div>
            <div class="sb-team blue"><span>蓝队夺旗:</span><b>${this.ctfBlueScore || 0} / 3</b></div>
          `;
        }
      }
      return;
    }

    if (this.currentMode === 'tnt_run' || this.currentMode === 'mace_aerial' || this.currentMode === 'parkour') {
      if (diaTimerEl && diaTimerEl.parentElement) diaTimerEl.parentElement.style.display = 'none';
      if (emeTimerEl && emeTimerEl.parentElement) emeTimerEl.parentElement.style.display = 'none';
      if (killsEl) killsEl.innerText = this.kills;
      if (finalKillsEl && finalKillsEl.parentElement) finalKillsEl.parentElement.style.display = 'none';
      if (bedsEl && bedsEl.parentElement) bedsEl.parentElement.style.display = 'none';

      if (teamsContainer) {
        if (this.currentMode === 'parkour') {
          teamsContainer.innerHTML = `
            <div style="font-size:13px;color:#4ade80;font-weight:bold;margin-bottom:4px;">🏃 向正前方(-Z)跳跃冲刺！</div>
            <div style="font-size:12px;color:#e2e8f0;line-height:1.6;">
              🚩 存档点: <b style="color:#fbbf24;">${this.parkourCheckpoint || 0} / 3</b><br>
              ⏱️ 竞速计时: <b style="color:#38bdf8;">${this.matchTime.toFixed(1)} 秒</b><br>
              🔄 坠落次数: <b style="color:#f87171;">${this.parkourFalls || 0}</b>
            </div>
          `;
        } else {
          let alive = (this.player && !this.player.isDead) ? 1 : 0;
          for (const b of this.bots) {
            if (!b.isDead) alive++;
          }
          const tip = this.currentMode === 'tnt_run' ? '💣 脚下踩过方块 0.4s 后消失！' : '🪽 用风弹起飞，重锤高空砸击！';
          teamsContainer.innerHTML = `
            <div style="font-size:13px;color:#fbbf24;font-weight:bold;margin-bottom:4px;">${tip}</div>
            <div style="font-size:12px;color:#e2e8f0;line-height:1.6;">
              👥 存活人数: <b style="color:#4ade80;">${alive} / 8</b><br>
              ⏱️ 比赛用时: <b style="color:#38bdf8;">${Math.floor(this.matchTime)} 秒</b>
            </div>
          `;
        }
      }
      return;
    }

    if (this.currentMode === 'knockback_brawl') {
      if (diaTimerEl && diaTimerEl.parentElement) diaTimerEl.parentElement.style.display = 'none';
      if (emeTimerEl && emeTimerEl.parentElement) emeTimerEl.parentElement.style.display = 'none';
      if (killsEl) killsEl.innerText = this.kills;
      if (finalKillsEl && finalKillsEl.parentElement) finalKillsEl.parentElement.style.display = 'none';
      if (bedsEl && bedsEl.parentElement) bedsEl.parentElement.style.display = 'none';

      if (teamsContainer) {
        let alive = (this.player && !this.player.isDead) ? 1 : 0;
        for (const b of this.bots) {
          if (!b.isDead) alive++;
        }
        const shrinkSec = this.kbArenaRadius > 5 ? `${Math.max(0, Math.ceil(this.kbShrinkTimer))}秒` : '已达最小';
        teamsContainer.innerHTML = `
          <div style="font-size:13px;color:#fbbf24;font-weight:bold;margin-bottom:4px;">🥊 击飞对手下虚空即获胜！</div>
          <div style="font-size:12px;color:#e2e8f0;line-height:1.6;">
            👥 存活人数: <b style="color:#4ade80;">${alive} / 8</b><br>
            ⭕ 擂台半径: <b style="color:#38bdf8;">${this.kbArenaRadius} 格</b><br>
            ⏳ 下次缩圈: <b style="color:#f87171;">${shrinkSec}</b>
          </div>
        `;
      }
      return;
    }

    if (this.currentMode === 'gun_battle') {
      if (diaTimerEl && diaTimerEl.parentElement) diaTimerEl.parentElement.style.display = 'none';
      if (emeTimerEl && emeTimerEl.parentElement) emeTimerEl.parentElement.style.display = 'none';
      if (killsEl) killsEl.innerText = this.kills;
      if (finalKillsEl && finalKillsEl.parentElement) finalKillsEl.parentElement.style.display = 'none';
      if (bedsEl && bedsEl.parentElement) bedsEl.parentElement.style.display = 'none';

      if (teamsContainer && this.world && this.world.gunZones) {
        const zones = this.world.gunZones;
        const redCount = zones.filter(z => z.owner === 'red').length;
        const blueCount = zones.filter(z => z.owner === 'blue').length;
        const pills = zones.map(z => {
          const col = z.owner === 'red' ? '#ef4444' : (z.owner === 'blue' ? '#3b82f6' : '#64748b');
          const pct = (z.owner === null && z.progress > 0) ? ` ${Math.floor((z.progress / 5) * 100)}%` : '';
          return `<span style="display:inline-block;padding:2px 6px;margin:2px;border-radius:4px;background:${col};color:#fff;font-weight:bold;font-size:12px;">${z.id}${pct}</span>`;
        }).join('');
        teamsContainer.innerHTML = `
          <div style="font-size:13px;color:#38bdf8;font-weight:bold;margin-bottom:4px;">按 <b>1-5</b> / <b>G</b> 换枪 · <b>右键</b>瞄准</div>
          <div style="margin-bottom:6px;">${pills}</div>
          <div class="sb-team red"><span>[R] 红队 (8人):</span><span style="color:#f87171;font-weight:bold;">${redCount} / 5 区</span></div>
          <div class="sb-team blue"><span>[B] 蓝队 (8人):</span><span style="color:#60a5fa;font-weight:bold;">${blueCount} / 5 区</span></div>
        `;
      }
      return;
    }

    if (this.currentMode === 'survival_war') {
      if (diaTimerEl && diaTimerEl.parentElement) diaTimerEl.parentElement.style.display = 'none';
      if (emeTimerEl && emeTimerEl.parentElement) emeTimerEl.parentElement.style.display = 'none';
      if (killsEl) killsEl.innerText = this.kills;
      if (finalKillsEl && finalKillsEl.parentElement) finalKillsEl.parentElement.style.display = 'none';
      if (bedsEl && bedsEl.parentElement) bedsEl.parentElement.style.display = 'none';

      if (teamsContainer) {
        if (!this.survivalDuelStarted) {
          const rem = Math.max(0, Math.ceil(this.survivalDuelTimer));
          const m = Math.floor(rem / 60);
          const s = String(rem % 60).padStart(2, '0');
          const r = this.player ? this.player.resources : {};
          teamsContainer.innerHTML = `
            <div style="font-size: 14px; font-weight: bold; color: #fbbf24; margin-bottom: 6px;">
              ⏳ 决斗场开启: <span style="color:#fff;">${m}:${s}</span>
            </div>
            <div style="font-size: 12px; color: #86efac; margin-bottom: 6px;">
              🌲 阶段: 原版生存 (按 <b>C</b>/右键工作台 · 右键熔炉炼矿)
            </div>
            <div style="font-size: 12px; color: #e2e8f0; line-height: 1.6;">
              🪵 木材: <b>${r.wood || 0}</b> &nbsp; 🪨 圆石: <b>${r.cobble || 0}</b><br>
              ⚫ 煤炭: <b>${r.coal || 0}</b> &nbsp; 🪨 粗铁/粗金: <b>${r.raw_iron || 0}/${r.raw_gold || 0}</b><br>
              ⚙️ 铁锭: <b>${r.iron || 0}</b> &nbsp; 🪙 金锭: <b>${r.gold || 0}</b><br>
              💎 钻石: <b>${r.diamond || 0}</b> &nbsp; 🍎 苹果: <b>${r.apple || 0}</b>
            </div>
          `;
        } else {
          const teamLabels = {
            red: '[R] 红队 (你)',
            blue: '[B] 蓝队',
            green: '[G] 绿队',
            yellow: '[Y] 黄队'
          };
          let html = '<div style="font-size: 13px; font-weight: bold; color: #f87171; margin-bottom: 6px;">⚔️ 决斗场 · 4队决战</div>';
          for (const t of ['red', 'blue', 'green', 'yellow']) {
            let alive = (t === 'red' && this.player && !this.player.isDead) ? 1 : 0;
            for (const b of this.bots) {
              if (b.team === t && !b.isDead) alive++;
            }
            const statusHtml = alive > 0
              ? `<span style="color:#ffff55; font-weight:bold;">${alive} 人存活</span>`
              : `<span class="sb-status-dead">✘ 淘汰</span>`;
            html += `<div class="sb-team ${t}"><span>${teamLabels[t]}:</span>${statusHtml}</div>`;
          }
          teamsContainer.innerHTML = html;
        }
      }
      return;
    }

    if (this.currentMode === 'school_br') {
      let aliveBots = 0;
      for (const b of this.bots) {
        if (!b.isDead) aliveBots++;
      }
      const totalAlive = (this.player && !this.player.isDead ? 1 : 0) + aliveBots;

      if (diaTimerEl && diaTimerEl.parentElement) diaTimerEl.parentElement.style.display = 'none';
      if (emeTimerEl && emeTimerEl.parentElement) emeTimerEl.parentElement.style.display = 'none';
      if (killsEl) killsEl.innerText = this.kills;
      if (finalKillsEl && finalKillsEl.parentElement) finalKillsEl.parentElement.style.display = 'none';
      if (bedsEl && bedsEl.parentElement) bedsEl.parentElement.style.display = 'none';

      if (teamsContainer) {
        let html = `
          <div style="font-size: 14px; font-weight: bold; color: #67e8f9; margin-bottom: 6px;">
            👥 存活人数: <span style="color: #ffff55;">${totalAlive} / 16</span>
          </div>
          <div style="font-size: 13px; color: #ffaa00; margin-bottom: 4px;">
            ⚔️ 击败敌人数: <span style="color: #fff; font-weight: bold;">${this.kills}</span>
          </div>
          <div style="font-size: 12px; color: #aaa;">
            ⏱️ 比赛用时: <span style="color: #fff;">${Math.floor(this.matchTime)} 秒</span>
          </div>
        `;
        teamsContainer.innerHTML = html;
      }
      return;
    }

    if (diaTimerEl && diaTimerEl.parentElement) diaTimerEl.parentElement.style.display = 'block';
    if (emeTimerEl && emeTimerEl.parentElement) emeTimerEl.parentElement.style.display = 'block';
    if (finalKillsEl && finalKillsEl.parentElement) finalKillsEl.parentElement.style.display = 'block';
    if (bedsEl && bedsEl.parentElement) bedsEl.parentElement.style.display = 'block';

    if (diaTimerEl) diaTimerEl.innerText = `0:${String(Math.ceil(this.diamondTimer)).padStart(2, '0')}`;
    if (emeTimerEl) emeTimerEl.innerText = `0:${String(Math.ceil(this.emeraldTimer)).padStart(2, '0')}`;
    if (killsEl) killsEl.innerText = this.kills;
    if (finalKillsEl) finalKillsEl.innerText = this.finalKills;
    if (bedsEl) bedsEl.innerText = this.bedsBroken;

    if (teamsContainer) {
      const teamLabels = {
        red: '[R] 红队 (你)',
        blue: '[B] 蓝队',
        green: '[G] 绿队',
        yellow: '[Y] 黄队'
      };

      let html = '';
      for (const t of this.teams) {
        const bedAlive = this.world ? this.world.bedStatus[t] : true;
        let membersAlive = 0;

        if (t === 'red') {
          if (this.player && !this.player.isDead) membersAlive++;
          for (const b of this.bots) {
            if (b.team === 'red' && !b.isDead) membersAlive++;
          }
        } else {
          for (const b of this.bots) {
            if (b.team === t && !b.isDead) membersAlive++;
          }
        }

        let statusHtml = '';
        if (bedAlive) {
          statusHtml = '<span class="sb-status-alive">✔</span>';
        } else if (membersAlive > 0) {
          statusHtml = `<span style="color:#ffff55">${membersAlive}</span>`;
        } else {
          statusHtml = '<span class="sb-status-dead">✘</span>';
        }

        html += `
          <div class="sb-team ${t}">
            <span>${teamLabels[t] || t}:</span>
            ${statusHtml}
          </div>
        `;
      }

      // Bedwars Match Phase Countdown Display (All phases shown simultaneously)
      if (this.currentMode === '2teams' || this.currentMode === '4teams' || this.currentMode === 'nobed_1v4v4v4' || this.currentMode === 'rush_bedwars' || this.currentMode === 'rush_nobed_1v4v4v4' || this.isXpMode()) {
        const phases = [
          { time: 180, label: '💎 钻石 II 级', doneText: '已升级' },
          { time: 360, label: '🟢 绿宝石 II 级', doneText: '已升级' },
          { time: 540, label: '💎 钻石 III 级', doneText: '已升级' },
          { time: 720, label: '🟢 绿宝石 III 级', doneText: '已升级' },
          { time: 900, label: '🛏️ 全员床自毁', doneText: '已摧毁' },
          { time: 1080, label: '⚡ 绝杀时刻', doneText: '进行中' }
        ];
        html += `<div style="margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(251, 191, 36, 0.35); display: flex; flex-direction: column; gap: 2px;">`;
        phases.forEach((p, idx) => {
          const isDone = this.matchTime >= p.time;
          const isNext = !isDone && (idx === (this.matchPhase || 0));
          if (isDone) {
            html += `
              <div style="font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; gap: 8px;">
                <span>${p.label}:</span>
                <span style="color:#4ade80; font-weight:bold;">✔ ${p.doneText}</span>
              </div>
            `;
          } else {
            const rem = Math.max(0, Math.ceil(p.time - this.matchTime));
            const m = Math.floor(rem / 60);
            const s = String(rem % 60).padStart(2, '0');
            html += `
              <div style="font-size: 11px; color: ${isNext ? '#fbbf24' : '#cbd5e1'}; display: flex; justify-content: space-between; gap: 8px;">
                <span>${p.label}:</span>
                <span style="color:${isNext ? '#fef08a' : '#fff'}; font-weight:bold;">${m}:${s}</span>
              </div>
            `;
          }
        });
        html += `</div>`;
      }

      // End Map Boss Countdown / Live Status Display
      if (this.currentMap === 'end') {
        let bossStatusHtml = '';
        if (!this.endBossSpawned) {
          const remSec = Math.max(0, Math.ceil(300 - this.matchTime));
          const m = Math.floor(remSec / 60);
          const s = String(remSec % 60).padStart(2, '0');
          bossStatusHtml = `
            <div style="font-size: 13px; color: #c084fc; margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(192, 132, 252, 0.4);">
              🟣 领主初临: <span style="color:#fdf4ff; font-weight:bold;">${m}:${s}</span>
            </div>
          `;
        } else if (this.endBoss && !this.endBoss.isDead) {
          bossStatusHtml = `
            <div style="font-size: 13px; color: #ec4899; margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(236, 72, 153, 0.4);">
              👑 末地领主: <span style="color:#f0abfc; font-weight:bold;">${Math.max(0, Math.round(this.endBoss.health))}/${this.endBoss.maxHealth || 100} HP</span>
            </div>
          `;
        } else if (this.endBossIsRespawning) {
          const remSec = Math.max(0, Math.ceil(this.endBossRespawnTimer));
          const m = Math.floor(remSec / 60);
          const s = String(remSec % 60).padStart(2, '0');
          bossStatusHtml = `
            <div style="font-size: 13px; color: #c084fc; margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(192, 132, 252, 0.4);">
              🟣 领主复活: <span style="color:#fdf4ff; font-weight:bold;">${m}:${s}</span>
            </div>
          `;
        } else {
          bossStatusHtml = `
            <div style="font-size: 13px; color: #94a3b8; margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(148, 163, 184, 0.4);">
              👑 末地领主: <span style="color:#22c55e; font-weight:bold;">☠ 已讨伐</span>
            </div>
          `;
        }
        html += bossStatusHtml;
      }

      if (teamsContainer && this._lastSbTeamsHtml !== html) {
        this._lastSbTeamsHtml = html;
        teamsContainer.innerHTML = html;
      }
    }
  }

  start() {
    const loop = (timestamp) => {
      if (!this.lastTime || isNaN(this.lastTime)) this.lastTime = timestamp;
      const rawDt = (timestamp - this.lastTime) / 1000;
      const dt = Math.max(0.001, Math.min(isNaN(rawDt) ? 0.016 : rawDt, 0.04));
      this.lastTime = timestamp;

      if (this.isGameRunning) {
        this.matchTime += dt;

        if (this.currentMode === '2teams' || this.currentMode === '4teams' || this.currentMode === 'nobed_1v4v4v4' || this.currentMode === 'rush_bedwars' || this.currentMode === 'rush_nobed_1v4v4v4' || this.currentMode === 'lucky_bedwars' || this.isXpMode()) {
          const isRush = (this.currentMode === 'rush_bedwars' || this.currentMode === 'rush_nobed_1v4v4v4');
          this.updateBedwarsPhases(isRush ? dt * 2 : dt);
        }

        if (this.currentMode === 'biohazard') {
          if (!this.bioStarted) {
            const prevSec = Math.ceil(this.bioGraceTimer);
            this.bioGraceTimer -= dt;
            const curSec = Math.ceil(this.bioGraceTimer);
            if (curSec !== prevSec && curSec <= 5 && curSec >= 1) {
              this.addChatMessage(`§e[生化模式] 距离母体幽灵觉醒还有 §c${curSec} §e秒！`);
            }
            if (this.bioGraceTimer <= 0) {
              this.startBiohazardOutbreak();
            }
          } else {
            this.bioSurvivalTimer -= dt;
            const aliveHumans = ((this.player && !this.player.isDead && !this.player.isBioZombie) ? 1 : 0)
              + (this.bots || []).filter(b => b && !b.isDead && b.team === 'red').length;
            if (!this.bioHeroActivated && (aliveHumans <= 2 || this.bioSurvivalTimer <= 30) && aliveHumans > 0) {
              this.bioHeroActivated = true;
              if (this.player && !this.player.isDead && !this.player.isBioZombie) {
                this.player.isBioHero = true;
                this.player.maxHealth = 200;
                this.player.health = 200;
                this.player.effects.speed = Math.max(this.player.effects.speed || 0, 35);
                if (!this.player.hotbar.some(i => i && i.id === 'gun_rpg')) {
                  this.player.addItem({ id: 'gun_rpg', gunId: 'gun_rpg', name: '终极 RPG', type: 'gun', count: 1 });
                }
                if (!this.player.hotbar.some(i => i && i.id === 'mace')) {
                  this.player.addItem({ id: 'mace', name: '重锤', type: 'weapon', weaponType: 'mace', count: 1, damage: 6 });
                }
                this.player.updateHUD();
              }
              for (const b of (this.bots || [])) {
                if (b && !b.isDead && b.team === 'red') {
                  b.isBioHero = true;
                  b.maxHealth = 200;
                  b.health = 200;
                }
              }
              this.showBigBanner('§6★ 终极猎手觉醒！ ★', '猎手 200 HP · 被猎手击杀的僵尸无法复活！');
              this.addChatMessage('§6[生化模式] §e残局猎手已觉醒（200 HP）！被猎手消灭的幽灵将永久出局！');
            }
            if (aliveHumans === 0 && this.player && this.player.isBioZombie) {
              this.victory();
            } else if (this.bioSurvivalTimer <= 0) {
              this.bioSurvivalTimer = 0;
              if (this.player && this.player.isBioZombie) this.defeat();
              else this.victory();
            }
          }
        }

        if (this.currentMode === 'bed_defense') {
          this.updateBedDefense(dt);
        }

        if (this.currentMode === 'fireball_fight' && this.player && !this.player.isDead) {
          this._fbRefillTimer = (this._fbRefillTimer || 0) + dt;
          if (this._fbRefillTimer >= 1.5) {
            this._fbRefillTimer = 0;
            const fb = this.player.hotbar.find(it => it && it.id === 'fireball');
            if (fb && fb.count < 8) { fb.count = 16; this.player.updateHUD(); }
            for (const b of (this.bots || [])) {
              if (b && !b.isDead && b.fireballs < 4) b.fireballs = 12;
            }
          }
        }

        if (this.currentMode === 'the_bridge') {
          this.updateTheBridge(dt);
        }

        if (this.currentMode === 'ctf') {
          this.updateCtf(dt);
        }

        if (this.isXpMode()) {
          this._xpTickTimer = (this._xpTickTimer || 0) + dt;
          if (this._xpTickTimer >= 1.0) {
            this._xpTickTimer = 0;
            if (this.player && !this.player.isDead && typeof this.player.grantXp === 'function') {
              this.player.grantXp(2);
            }
            if (this.bots) {
              for (const b of this.bots) {
                if (b && !b.isDead) b.xp = (b.xp || 0) + 2;
              }
            }
          }
        }

        if ((this.currentMode === 'rush_bedwars' || this.currentMode === 'rush_nobed_1v4v4v4') && this.player && !this.player.isDead) {
          this._rushRefillTimer = (this._rushRefillTimer || 0) + dt;
          if (this._rushRefillTimer >= 2.0) {
            this._rushRefillTimer = 0;
            this.refillRushItems();
          }
        }

        // Survival War 5-minute (300s) Survival -> 4-Team Duel Arena Transition
        if (this.currentMode === 'survival_war' && !this.survivalDuelStarted) {
          const prevSec = Math.ceil(this.survivalDuelTimer);
          this.survivalDuelTimer -= dt;
          const curSec = Math.ceil(this.survivalDuelTimer);
          if (curSec !== prevSec && (curSec === 180 || curSec === 60 || curSec === 10 || (curSec <= 5 && curSec >= 1))) {
            this.addChatMessage(`§e[生存战争] 距离 4 队决斗场开启还有 §c${curSec} §e秒！`);
            if (window.soundManager && typeof window.soundManager.playBeep === 'function') {
              window.soundManager.playBeep();
            }
          }
          if (this.survivalDuelTimer <= 0) {
            this.startSurvivalDuelPhase();
          }
        }

        if (this.currentMode === 'survival_war' && window.survivalUI) {
          window.survivalUI.updateFurnaces(dt);
        }
        if (this.currentMode === 'tnt_run') {
          this.updateTntRun(dt);
        }

        if (this.currentMode === 'parkour') {
          this.updateParkour(dt);
        }

        if (this.currentMode === 'mace_aerial' && this.player && !this.player.isDead) {
          this._aerialRefillTimer = (this._aerialRefillTimer || 0) + dt;
          if (this._aerialRefillTimer >= 2.5) {
            this._aerialRefillTimer = 0;
            const wc = this.player.hotbar.find(it => it && it.id === 'wind_charge');
            if (wc && wc.count < 8) { wc.count = 16; this.player.updateHUD(); }
            const fb = this.player.hotbar.find(it => it && it.id === 'fireball');
            if (fb && fb.count < 3) { fb.count = 6; this.player.updateHUD(); }
          }
        }

        if (this.currentMode === 'knockback_brawl' && this.kbArenaRadius > 5) {
          this.kbShrinkTimer -= dt;
          if (this.kbShrinkTimer <= 0) {
            this.kbShrinkTimer = 20;
            this.shrinkKnockbackArena();
          }
        }

        if (this.currentMode === 'gun_battle' && window.gunBattle) {
          window.gunBattle.updateZones(dt);
        }

        // End Realm Boss initial awakening: 5 minutes (300 seconds) after match starts
        if (this.currentMap === 'end' && !this.endBossSpawned && this.matchTime >= 300) {
          this.spawnEndBoss(false);
        }

        // End Realm Boss Respawn cooldown timer (revives after 2 minutes)
        if (this.currentMap === 'end' && this.endBossIsRespawning) {
          this.endBossRespawnTimer -= dt;
          if (this.endBossRespawnTimer <= 0) {
            this.endBossRespawnTimer = 0;
            this.endBossIsRespawning = false;
            this.spawnEndBoss(true);
          }
        }

        this.diamondTimer = Math.max(0, this.diamondTimer - dt);
        if (this.diamondTimer <= 0) this.diamondTimer = 12;

        this.emeraldTimer = Math.max(0, this.emeraldTimer - dt);
        if (this.emeraldTimer <= 0) this.emeraldTimer = 15;

        // Team Heal Pool Upgrade (Regen 1 HP every 1.5s when near base bed)
        this.healPoolTimer += dt;
        if (this.healPoolTimer >= 1.5) {
          this.healPoolTimer = 0;
          if (this.teamUpgrades.red.healPool && this.player && !this.player.isDead) {
            const dHome = Math.hypot(this.player.position.x - 0, this.player.position.z - 36);
            if (dHome < 14.0 && this.player.health < 20) {
              this.player.health = Math.min(20, this.player.health + 1);
              this.player.updateHUD();
            }
          }
        }

        // Team Alarm / Mining Fatigue / Counter Traps (Detects enemies approaching Red Bed)
        if (this.bots && (this.teamUpgrades.red.trap || this.teamUpgrades.red.miningFatigue || this.teamUpgrades.red.counterTrap)) {
          for (const b of this.bots) {
            if (b.team !== 'red' && !b.isDead) {
              const dBed = Math.hypot(b.position.x - 0, b.position.z - 40);
              if (dBed < 9.0) {
                if (this.teamUpgrades.red.trap) {
                  this.teamUpgrades.red.trap = false;
                  b.velocity.multiplyScalar(0.3);
                  if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing();
                  this.addChatMessage('§c[警戒陷阱] 警告：敌方正在逼近红队的床！目标已受到减速！');
                }
                if (this.teamUpgrades.red.miningFatigue) {
                  this.teamUpgrades.red.miningFatigue = false;
                  b.miningFatigueTimer = 10.0;
                  if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing();
                  this.addChatMessage('§9[挖掘疲劳陷阱] 敌方已中招！10 秒内拆床与挖方块速度大幅降低！');
                }
                if (this.teamUpgrades.red.counterTrap) {
                  this.teamUpgrades.red.counterTrap = false;
                  if (this.player && !this.player.isDead) {
                    this.player.effects.speed = Math.max(this.player.effects.speed || 0, 10);
                  }
                  if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1100);
                  this.addChatMessage('§a[反击陷阱] 敌方进家触发反击！你已获得 10 秒迅捷加速！');
                }
                break;
              }
            }
          }
        }

        // Enemy Team Base Trap check against Player & Enemy Bots (Magic Milk grants 30s immunity)
        const bedCoordsMap = { blue: [0, -62], green: [62, 0], yellow: [-62, 0] };
        const teamNamesMap = { blue: '蓝队', green: '绿队', yellow: '黄队' };
        for (const et of ['blue', 'green', 'yellow']) {
          const upg = this.teamUpgrades[et];
          if (!upg || (!upg.trap && !upg.miningFatigue && !upg.counterTrap)) continue;
          const [bx, bz] = bedCoordsMap[et];

          if (this.player && !this.player.isDead && (!this.player.effects || !(this.player.effects.milk > 0))) {
            if (Math.hypot(this.player.position.x - bx, this.player.position.z - bz) < 8.5) {
              if (upg.trap) {
                upg.trap = false;
                this.player.velocity.multiplyScalar(0.35);
                if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(520);
                this.addChatMessage(`§c[敌方陷阱] 你触发了${teamNamesMap[et]}的警戒陷阱，移动被短暂减速！`);
              }
              if (upg.miningFatigue) {
                upg.miningFatigue = false;
                if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(440);
                this.addChatMessage(`§9[敌方陷阱] 你触发了${teamNamesMap[et]}的挖掘疲劳陷阱！（可用魔法牛奶提前免疫）`);
              }
              if (upg.counterTrap) {
                upg.counterTrap = false;
                if (window.soundManager && typeof window.soundManager.playDing === 'function') window.soundManager.playDing(560);
                this.addChatMessage(`§e[敌方陷阱] 你触发了${teamNamesMap[et]}的反击陷阱，敌方全员警觉！`);
              }
            }
          }

          if (this.bots) {
            for (const b of this.bots) {
              if (!b || b.isDead || b.team === et || b.team === 'red') continue;
              if (Math.hypot(b.position.x - bx, b.position.z - bz) < 8.5) {
                if (upg.trap) {
                  upg.trap = false;
                  b.velocity.multiplyScalar(0.3);
                  this.addChatMessage(`§e[基地陷阱] ${b.name} 触发了${teamNamesMap[et]}的警戒陷阱！`);
                }
                if (upg.miningFatigue) {
                  upg.miningFatigue = false;
                  b.miningFatigueTimer = 10.0;
                }
                if (upg.counterTrap) {
                  upg.counterTrap = false;
                }
                break;
              }
            }
          }
        }

        // 1. Update Player
        if (this.player) {
          this.player.update(dt);
        }

        // 2. Update Bots
        for (const bot of this.bots) {
          bot.update(dt, this.player, this.bots);
        }

        // 3. Update Generators
        if (this.generatorManager) {
          this.generatorManager.update(dt, this.player, this.bots);
        }

        // 4. Update World Particles & NPC Nametags
        if (this.world) {
          this.world.update(dt);
        }
        if (this.shopManager && this.shopManager.update) {
          this.shopManager.update(this.camera);
        }

        // 5. Update Scoreboard (throttled to 5 times/sec to eliminate DOM reflow lag)
        this.sbTimer += dt;
        if (this.sbTimer >= 0.2) {
          this.sbTimer = 0;
          this.updateScoreboard();
        }
      }

      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }
}

function initGameInstance() {
  if (!window.game) {
    window.game = new BedwarsGame();
    window.game.start();
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', initGameInstance);
} else {
  initGameInstance();
}
