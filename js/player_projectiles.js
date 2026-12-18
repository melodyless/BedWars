// Modular Player Tactical Projectiles & Utilities (with shared geometries/materials)
(function () {
  if (typeof Player === 'undefined') return;

  function getSharedAssets() {
    if (!Player._projAssets) {
      Player._projAssets = {
        tntGeo: new THREE.BoxGeometry(0.92, 0.92, 0.92),
        eggGeo: new THREE.SphereGeometry(0.18, 10, 10),
        eggMat: new THREE.MeshLambertMaterial({ color: 0xf4e8c1 }),
        golemIronMat: new THREE.MeshLambertMaterial({ color: 0xcfd8dc }),
        golemVineMat: new THREE.MeshLambertMaterial({ color: 0x4caf50 }),
        golemBodyGeo: new THREE.BoxGeometry(0.95, 1.15, 0.55),
        golemHeadGeo: new THREE.BoxGeometry(0.5, 0.55, 0.5),
        golemVineGeo: new THREE.BoxGeometry(0.97, 0.25, 0.57),
        golemArmGeo: new THREE.BoxGeometry(0.28, 1.1, 0.3),
        trailGeo: new THREE.BoxGeometry(0.14, 0.14, 0.14),
        trailMatFlame: new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.75 }),
        trailMatSmoke: new THREE.MeshBasicMaterial({ color: 0x555555, transparent: true, opacity: 0.55 })
      };
    }
    return Player._projAssets;
  }

  Player.prototype.shootFireball = function (origin, dir) {
    this.lastAttackTime = performance.now();
    window.soundManager.playSwing();
    const fbMesh = (window.WeaponModelBuilder && typeof window.WeaponModelBuilder.createFireball === 'function') ?
      window.WeaponModelBuilder.createFireball({ isProjectile: true }) :
      new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4500 }));
    fbMesh.position.copy(origin).addScaledVector(dir, 0.5);
    this.scene.add(fbMesh);

    const speed = 20.0;
    const velocity = dir.clone().multiplyScalar(speed);
    const spawnTime = performance.now();
    const assets = getSharedAssets();
    let frameCount = 0;

    const animateFireball = () => {
      const dt = 0.016;
      fbMesh.position.addScaledVector(velocity, dt);
      fbMesh.rotation.x += 8.0 * dt;
      fbMesh.rotation.y += 12.0 * dt;
      frameCount++;

      // Lightweight flame/smoke trail particles (respects particlesEnabled)
      if (frameCount % 2 === 0 && !(window.BedwarsSettings && window.BedwarsSettings.data && window.BedwarsSettings.data.particlesEnabled === false)) {
        const pMat = (frameCount % 4 === 0) ? assets.trailMatSmoke : assets.trailMatFlame;
        const p = new THREE.Mesh(assets.trailGeo, pMat);
        p.position.copy(fbMesh.position);
        p.position.x += (Math.random() - 0.5) * 0.18;
        p.position.y += (Math.random() - 0.5) * 0.18;
        p.position.z += (Math.random() - 0.5) * 0.18;
        this.scene.add(p);
        setTimeout(() => this.scene.remove(p), 220);
      }

      const bx = Math.round(fbMesh.position.x);
      const by = Math.round(fbMesh.position.y);
      const bz = Math.round(fbMesh.position.z);

      const block = this.world.getBlock(bx, by, bz);
      let hitBot = null;
      const botList = (window.game && window.game.bots) ? window.game.bots : (window.bot ? [window.bot] : []);
      for (const b of botList) {
        if (!b || b.isDead || b.team === 'red') continue;
        if (fbMesh.position.distanceTo(b.position) < 1.6) {
          hitBot = b;
          b.takeDamage(10, dir, '玩家的火焰弹', this);
          break;
        }
      }

      if (block || hitBot || (performance.now() - spawnTime > 4000)) {
        window.soundManager.playExplosion();
        if (window.WeaponModelBuilder && typeof window.WeaponModelBuilder.spawnHitSparks === 'function') {
          window.WeaponModelBuilder.spawnHitSparks(this.world, fbMesh.position, 0xff4500);
        }
        if (this.world && typeof this.world.spawnCritParticles === 'function') {
          this.world.spawnCritParticles(fbMesh.position);
        }
        this.scene.remove(fbMesh);

        for (let ox = -2; ox <= 2; ox++) {
          for (let oy = -2; oy <= 2; oy++) {
            for (let oz = -2; oz <= 2; oz++) {
              const tb = this.world.getBlock(bx + ox, by + oy, bz + oz);
              if (tb && tb.canBreak && tb.type.includes('WOOL')) {
                this.world.removeBlock(bx + ox, by + oy, bz + oz);
              }
            }
          }
        }
        if (typeof this.applyFireballExplosion === 'function') {
          this.applyFireballExplosion(fbMesh.position, hitBot);
        }
        return;
      }
      requestAnimationFrame(animateFireball);
    };
    requestAnimationFrame(animateFireball);
  };

  Player.prototype.applyFireballExplosion = function (explosionPos, excludeBot = null) {
    if (!explosionPos) return false;
    let launched = false;

    // 1. Fireball Jump: strong self-launch when detonated near player
    if (!this.isDead) {
      const playerCenter = new THREE.Vector3(this.position.x, this.position.y + 0.9, this.position.z);
      const dist = playerCenter.distanceTo(explosionPos);
      if (dist < 6.5) {
        const falloff = Math.max(0.65, 1.0 - dist / 10.0);
        const dx = playerCenter.x - explosionPos.x;
        const dz = playerCenter.z - explosionPos.z;
        const horizDist = Math.hypot(dx, dz);
        let nx = 0;
        let nz = 0;
        if (horizDist >= 0.2) {
          nx = dx / horizDist;
          nz = dz / horizDist;
        } else {
          nx = -Math.sin(this.yaw);
          nz = -Math.cos(this.yaw);
        }
        const horizSpeed = 30.0 * falloff;
        this.velocity.x = nx * horizSpeed;
        this.velocity.z = nz * horizSpeed;
        this.velocity.y = Math.max(this.velocity.y || 0, 26.0 * falloff + 4.0);
        this.onGround = false;
        this.peakAirborneY = this.position.y;
        this.knockbackStunTimer = Math.max(this.knockbackStunTimer || 0, 1.6);
        if (this.health > 2) {
          this.health -= 1;
          if (typeof this.updateHUD === 'function') this.updateHUD();
        }
        if (window.game && typeof window.game.addChatMessage === 'function') {
          window.game.addChatMessage('§6🔥 [火焰弹跳] 爆炸冲击波将你高高弹飞！');
        }
        launched = true;
      }
    }

    // 2. Splash knockback & damage to nearby enemy bots
    const botList = (window.game && window.game.bots) ? window.game.bots : (window.bot ? [window.bot] : []);
    for (const b of botList) {
      if (!b || b.isDead || b.team === 'red' || b === excludeBot) continue;
      const d = b.position.distanceTo(explosionPos);
      if (d < 4.5) {
        const falloff = Math.max(0.35, 1.0 - d / 5.0);
        const pushDir = new THREE.Vector3().subVectors(b.position, explosionPos);
        pushDir.y = 0;
        if (pushDir.lengthSq() < 0.01) pushDir.set(0, 0, 1);
        pushDir.normalize().multiplyScalar(3.5 * falloff);
        b.takeDamage(Math.max(2, Math.round(8 * falloff)), pushDir, '玩家的火焰弹', this);
      }
    }
    return launched;
  };

  Player.prototype.placeTNT = function (origin, dir) {
    const assets = getSharedAssets();
    const ray = this.world.raycast(origin, dir, 5.0);
    const pos = ray.hit && ray.placePos
      ? new THREE.Vector3(ray.placePos.x, ray.placePos.y, ray.placePos.z)
      : new THREE.Vector3(
          Math.round(this.position.x + dir.x * 1.5),
          Math.round(this.position.y + 0.5),
          Math.round(this.position.z + dir.z * 1.5)
        );

    const tntMat = new THREE.MeshLambertMaterial({ color: 0xd32f2f });
    const tntMesh = new THREE.Mesh(assets.tntGeo, tntMat);
    tntMesh.position.copy(pos);
    this.scene.add(tntMesh);

    if (window.soundManager && typeof window.soundManager.playPlace === 'function') {
      window.soundManager.playPlace();
    }
    if (window.game) window.game.addChatMessage('§c[TNT] 已点燃！3秒后引爆！');

    const startTime = performance.now();
    const fuseMs = 3000;

    const tickTNT = () => {
      if (!window.game || !window.game.isGameRunning) {
        this.scene.remove(tntMesh);
        tntMat.dispose();
        return;
      }
      const elapsed = performance.now() - startTime;
      const blink = Math.floor(elapsed / 180) % 2 === 0;
      tntMat.color.setHex(blink ? 0xffffff : 0xd32f2f);
      const pulse = 0.92 + Math.sin(elapsed * 0.025) * 0.06;
      tntMesh.scale.set(pulse, pulse, pulse);

      if (elapsed >= fuseMs) {
        this.scene.remove(tntMesh);
        tntMat.dispose();
        if (window.soundManager && typeof window.soundManager.playExplosion === 'function') {
          window.soundManager.playExplosion();
        }
        if (window.WeaponModelBuilder && typeof window.WeaponModelBuilder.spawnHitSparks === 'function') {
          window.WeaponModelBuilder.spawnHitSparks(this.world, pos, 0xff5722);
        }
        if (this.world && typeof this.world.spawnCritParticles === 'function') {
          this.world.spawnCritParticles(pos);
        }

        const cx = Math.round(pos.x);
        const cy = Math.round(pos.y);
        const cz = Math.round(pos.z);
        let brokenCount = 0;
        for (let ox = -3; ox <= 3; ox++) {
          for (let oy = -3; oy <= 3; oy++) {
            for (let oz = -3; oz <= 3; oz++) {
              if (ox * ox + oy * oy + oz * oz > 12) continue;
              const tb = this.world.getBlock(cx + ox, cy + oy, cz + oz);
              if (tb && tb.canBreak && tb.type !== 'OBSIDIAN' && tb.type !== 'BLAST_GLASS' && !(tb.type && tb.type.includes('BED'))) {
                this.world.removeBlock(cx + ox, cy + oy, cz + oz);
                brokenCount++;
              }
            }
          }
        }
        if (brokenCount > 0 && window.BedwarsStats && typeof window.BedwarsStats.recordTntBreak === 'function') {
          window.BedwarsStats.recordTntBreak(brokenCount);
        }

        const botList = (window.game && window.game.bots) ? window.game.bots : [];
        const kb = new THREE.Vector3();
        for (const b of botList) {
          if (!b || b.isDead || b.team === 'red') continue;
          const dist = b.position.distanceTo(pos);
          if (dist < 4.5) {
            kb.subVectors(b.position, pos).normalize();
            const dmg = Math.max(3, Math.round(14 * (1 - dist / 4.5)));
            b.takeDamage(dmg, kb.clone(), '玩家的TNT');
          }
        }
        return;
      }
      requestAnimationFrame(tickTNT);
    };
    requestAnimationFrame(tickTNT);
  };

  Player.prototype.throwBridgeEgg = function (origin, dir) {
    const assets = getSharedAssets();
    if (window.soundManager && typeof window.soundManager.playSwing === 'function') {
      window.soundManager.playSwing();
    }
    const eggMesh = new THREE.Mesh(assets.eggGeo, assets.eggMat);
    eggMesh.scale.set(0.85, 1.2, 0.85);
    eggMesh.position.copy(origin).addScaledVector(dir, 0.6);
    this.scene.add(eggMesh);

    const velocity = dir.clone().multiplyScalar(18.0);
    velocity.y += 1.2;
    const gravity = 8.5;
    let lifetime = 0;
    let placedCount = 0;
    const placedKeys = new Set();

    const tickEgg = () => {
      if (!window.game || !window.game.isGameRunning) {
        this.scene.remove(eggMesh);
        return;
      }
      const dt = 0.016;
      lifetime += dt;
      velocity.y -= gravity * dt;
      eggMesh.position.addScaledVector(velocity, dt);

      const bx = Math.round(eggMesh.position.x);
      const by = Math.round(eggMesh.position.y - 1.2);
      const bz = Math.round(eggMesh.position.z);

      if (lifetime > 0.14 && placedCount < 28) {
        const key = `${bx},${by},${bz}`;
        if (!placedKeys.has(key) && !this.world.getBlock(bx, by, bz)) {
          const distToPlayer = Math.hypot(bx - this.position.x, bz - this.position.z);
          if (distToPlayer > 1.2) {
            this.world.setBlock(bx, by, bz, 'RED_WOOL', true, 'red');
            placedKeys.add(key);
            placedCount++;
            if (window.soundManager && typeof window.soundManager.playPlace === 'function') {
              window.soundManager.playPlace();
            }
          }
        }
      }

      const hitBlk = this.world.getBlock(Math.round(eggMesh.position.x), Math.round(eggMesh.position.y), Math.round(eggMesh.position.z));
      if (hitBlk || lifetime > 2.2 || eggMesh.position.y < -25) {
        this.scene.remove(eggMesh);
        return;
      }
      requestAnimationFrame(tickEgg);
    };
    requestAnimationFrame(tickEgg);
  };

  Player.prototype.useTracker = function () {
    const botList = (window.game && window.game.bots) ? window.game.bots : [];
    let nearest = null;
    let minDist = Infinity;
    for (const b of botList) {
      if (!b || b.isDead || b.team === 'red') continue;
      const d = this.position.distanceTo(b.position);
      if (d < minDist) {
        minDist = d;
        nearest = b;
      }
    }
    if (!nearest) {
      if (window.game) window.game.addChatMessage('§e[追踪指南针] 附近暂无存活的敌方目标！');
      return;
    }

    const dx = nearest.position.x - this.position.x;
    const dz = nearest.position.z - this.position.z;
    const targetAngle = Math.atan2(-dx, -dz);
    let diff = targetAngle - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    let dirText = '正前方';
    if (Math.abs(diff) > 2.35) dirText = '正后方';
    else if (diff > 0.55) dirText = '左前方';
    else if (diff < -0.55) dirText = '右前方';

    const teamPrefix = (nearest.teamData && nearest.teamData[nearest.team]) ? nearest.teamData[nearest.team].prefix : '';
    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(1020);
    }
    if (window.game) {
      window.game.addChatMessage(`§b[追踪指南针] 最近敌人: ${teamPrefix}${nearest.name} §r| 距离 §e${Math.round(minDist)}m §r| 方位: §a${dirText}`);
    }
  };

  Player.prototype.spawnGuardian = function (origin, dir) {
    const assets = getSharedAssets();
    const ray = this.world.raycast(origin, dir, 5.0);
    const spawnPos = ray.hit && ray.placePos
      ? new THREE.Vector3(ray.placePos.x, ray.placePos.y + 0.5, ray.placePos.z)
      : new THREE.Vector3(this.position.x + dir.x * 2.0, this.position.y + 0.2, this.position.z + dir.z * 2.0);

    const group = new THREE.Group();
    group.position.copy(spawnPos);
    const body = new THREE.Mesh(assets.golemBodyGeo, assets.golemIronMat);
    body.position.y = 1.25;
    group.add(body);
    const head = new THREE.Mesh(assets.golemHeadGeo, assets.golemIronMat);
    head.position.y = 2.1;
    group.add(head);
    const vine = new THREE.Mesh(assets.golemVineGeo, assets.golemVineMat);
    vine.position.y = 1.45;
    group.add(vine);
    const leftArm = new THREE.Mesh(assets.golemArmGeo, assets.golemIronMat);
    leftArm.position.set(-0.65, 1.15, 0);
    group.add(leftArm);
    const rightArm = new THREE.Mesh(assets.golemArmGeo, assets.golemIronMat);
    rightArm.position.set(0.65, 1.15, 0);
    group.add(rightArm);

    this.scene.add(group);
    if (window.soundManager && typeof window.soundManager.playDing === 'function') {
      window.soundManager.playDing(720);
    }
    if (window.game) window.game.addChatMessage('§a★ 已召唤友方铁傀儡守卫（持续 60 秒）！');

    const startTime = performance.now();
    let attackCooldown = 0;

    const tickGuardian = () => {
      if (!window.game || !window.game.isGameRunning || performance.now() - startTime > 60000) {
        this.scene.remove(group);
        return;
      }
      const dt = 0.016;
      if (attackCooldown > 0) attackCooldown -= dt;

      const botList = (window.game && window.game.bots) ? window.game.bots : [];
      let target = null;
      let bestDist = 14.0;
      for (const b of botList) {
        if (!b || b.isDead || b.team === 'red') continue;
        const d = group.position.distanceTo(b.position);
        if (d < bestDist) {
          bestDist = d;
          target = b;
        }
      }

      if (target) {
        const dx = target.position.x - group.position.x;
        const dz = target.position.z - group.position.z;
        const d = Math.hypot(dx, dz);
        group.rotation.y = Math.atan2(dx, dz);
        if (d > 1.8) {
          const stepX = (dx / d) * 3.8 * dt;
          const stepZ = (dz / d) * 3.8 * dt;
          const nx = group.position.x + stepX;
          const nz = group.position.z + stepZ;
          const groundCheck = this.world.getBlock(Math.round(nx), Math.round(group.position.y - 0.6), Math.round(nz));
          if (groundCheck) {
            group.position.x = nx;
            group.position.z = nz;
          }
        } else if (attackCooldown <= 0) {
          attackCooldown = 1.1;
          leftArm.rotation.x = -Math.PI / 2;
          rightArm.rotation.x = -Math.PI / 2;
          setTimeout(() => {
            leftArm.rotation.x = 0;
            rightArm.rotation.x = 0;
          }, 180);
          const kb = new THREE.Vector3(dx, 0, dz).normalize();
          target.takeDamage(7, kb, '红队铁傀儡');
          target.velocity.y = 6.5;
        }
      }
      requestAnimationFrame(tickGuardian);
    };
    requestAnimationFrame(tickGuardian);
  };

  Player.prototype.buildPopupTower = function (origin, dir) {
    const ray = this.world.raycast(origin, dir, 5.5);
    const cx = (ray.hit && ray.placePos) ? ray.placePos.x : Math.round(this.position.x + dir.x * 2.5);
    const cy = (ray.hit && ray.placePos) ? ray.placePos.y : Math.round(this.position.y);
    const cz = (ray.hit && ray.placePos) ? ray.placePos.z : Math.round(this.position.z + dir.z * 2.5);

    const facingZ = Math.abs(dir.z) >= Math.abs(dir.x);
    const doorSign = facingZ ? (dir.z >= 0 ? -1 : 1) : (dir.x >= 0 ? -1 : 1);

    let placed = 0;
    for (let y = 0; y < 4; y++) {
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const isShell = Math.abs(ox) === 1 || Math.abs(oz) === 1;
          const isDoor = y <= 1 && (facingZ ? (ox === 0 && oz === doorSign) : (oz === 0 && ox === doorSign));
          const isCrenel = (y === 3) && (ox === 0 || oz === 0) && !(ox === 0 && oz === 0);
          if ((!isShell && y < 3) || isDoor || isCrenel) continue;

          const bx = cx + ox;
          const by = cy + y;
          const bz = cz + oz;
          const existing = this.world.getBlock(bx, by, bz);
          if (!existing) {
            this.world.setBlock(bx, by, bz, 'RED_WOOL', true);
            placed++;
          }
        }
      }
    }

    if (window.soundManager && typeof window.soundManager.playPlace === 'function') {
      window.soundManager.playPlace();
    }
    if (window.game) {
      window.game.addChatMessage(`§c[速建防御塔] §f瞬间筑起一座羊毛碉堡 (${placed} 块)！`);
    }
    return placed;
  };

  Player.prototype.useRescuePlatform = function () {
    const cx = Math.round(this.position.x);
    const cz = Math.round(this.position.z);
    const cy = Math.floor(this.position.y - 1.5);

    let placed = 0;
    for (let ox = -2; ox <= 2; ox++) {
      for (let oz = -2; oz <= 2; oz++) {
        if (Math.abs(ox) === 2 && Math.abs(oz) === 2) continue;
        const bx = cx + ox;
        const bz = cz + oz;
        if (!this.world.getBlock(bx, cy, bz)) {
          const bType = (ox === 0 && oz === 0) ? 'GLOWSTONE' : 'RED_WOOL';
          this.world.setBlock(bx, cy, bz, bType, true);
          placed++;
        }
      }
    }

    if (this.velocity.y < 0) this.velocity.y = 0;
    if (this.position.y < cy + 0.65) {
      this.position.y = cy + 0.65;
    }
    this.onGround = true;

    if (window.soundManager) {
      if (typeof window.soundManager.playPlace === 'function') window.soundManager.playPlace();
      if (typeof window.soundManager.playDing === 'function') window.soundManager.playDing(1120);
    }
    if (window.game) {
      window.game.addChatMessage(`§b[救援平台] §f已在脚下展开 5×5 安全平台 (${placed} 块)！`);
    }
    return placed;
  };
})();
