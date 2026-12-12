// Modular Bot Navigation, Obstacle Avoidance & Wall-Breaking Mechanics
(function () {
  if (typeof Bot === 'undefined') return;

  Bot.prototype.isDirectionBlocked = function (dirX, dirZ, checkDist = 0.95) {
    const halfW = 0.28;
    const footBy = Math.floor(this.position.y + 0.15 + 0.5);
    const headBy = Math.floor(this.position.y + 1.15 + 0.5);

    for (const d of [0.55, checkDist]) {
      const checkX = this.position.x + dirX * d;
      const checkZ = this.position.z + dirZ * d;
      const minBx = Math.floor(checkX - halfW + 0.5);
      const maxBx = Math.floor(checkX + halfW + 0.5);
      const minBz = Math.floor(checkZ - halfW + 0.5);
      const maxBz = Math.floor(checkZ + halfW + 0.5);

      for (let bx = minBx; bx <= maxBx; bx++) {
        for (let bz = minBz; bz <= maxBz; bz++) {
          const blockLow = this.world.getBlock(bx, footBy, bz);
          const blockHigh = this.world.getBlock(bx, headBy, bz);
          if (blockHigh) return true;
          if (blockLow) {
            // Only passable via 1-block auto-step-up if space at headBy+1 is also clear
            if (this.world.getBlock(bx, headBy + 1, bz)) return true;
          }
        }
      }
    }
    return false;
  };

  Bot.prototype.findSteerDirection = function (dirX, dirZ) {
    if (!this.isDirectionBlocked(dirX, dirZ, 0.95) && this.hasGroundBelow(this.position.x + dirX * 0.7, this.position.z + dirZ * 0.7)) {
      this.wallBlockedTimer = Math.max(0, (this.wallBlockedTimer || 0) - 0.05);
      return { x: dirX, z: dirZ, blocked: false };
    }

    const side = this.avoidSide || 1;
    const angles = [
      side * 0.35, -side * 0.35,   // ±20 deg (smoothly slide past 1x1 pillars)
      side * 0.65, -side * 0.65,   // ±37 deg
      side * 1.13, -side * 1.13,   // ±65 deg
      side * 1.57, -side * 1.57,   // ±90 deg
      side * 2.25, -side * 2.25    // ±130 deg (escape corners/walls)
    ];

    for (const ang of angles) {
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const sx = dirX * cosA - dirZ * sinA;
      const sz = dirX * sinA + dirZ * cosA;
      if (!this.isDirectionBlocked(sx, sz, 0.95) && this.hasGroundBelow(this.position.x + sx * 0.75, this.position.z + sz * 0.75)) {
        if (this.avoidSideTimer <= 0) {
          this.avoidSide = ang >= 0 ? 1 : -1;
          this.avoidSideTimer = 1.1;
        }
        return { x: sx, z: sz, blocked: false };
      }
    }

    return { x: dirX, z: dirZ, blocked: true };
  };

  Bot.prototype.tryStartObstacleMining = function (dirX, dirZ) {
    if (!this.world || this.obstacleMiningBlock) return false;
    const headBy = Math.floor(this.position.y + 1.15 + 0.5);
    const footBy = Math.floor(this.position.y + 0.15 + 0.5);
    const dists = [0.75, 1.25];
    for (const d of dists) {
      const bx = Math.floor(this.position.x + dirX * d + 0.5);
      const bz = Math.floor(this.position.z + dirZ * d + 0.5);
      for (const by of [headBy, footBy]) {
        const blk = this.world.getBlock(bx, by, bz);
        if (blk && blk.canBreak !== false && !(blk.type && blk.type.includes('BED'))) {
          this.obstacleMiningBlock = {
            x: bx,
            y: by,
            z: bz,
            type: blk.type,
            timer: 0,
            requiredTime: this.getRequiredBreakTime(blk.type),
            lastSoundTime: performance.now()
          };
          return true;
        }
      }
    }
    return false;
  };

  Bot.prototype.processObstacleMining = function (dt) {
    const m = this.obstacleMiningBlock;
    if (!m) return;
    const current = this.world.getBlock(m.x, m.y, m.z);
    if (!current || current.canBreak === false) {
      this.obstacleMiningBlock = null;
      return;
    }

    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, 0, 0.45);
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, 0, 0.45);

    const targetAngle = Math.atan2(m.x + 0.5 - this.position.x, m.z + 0.5 - this.position.z);
    this.yaw = targetAngle;
    this.targetYaw = targetAngle;

    if (this.rightArm) {
      this.rightArm.rotation.x = -Math.PI / 2 + Math.sin(performance.now() * 0.02) * 0.6;
    }

    const now = performance.now();
    if (now - m.lastSoundTime > 260) {
      if (window.soundManager && typeof window.soundManager.playHit === 'function') {
        window.soundManager.playHit();
      }
      m.lastSoundTime = now;
    }

    m.timer += dt;
    if (m.timer >= m.requiredTime) {
      this.world.removeBlock(m.x, m.y, m.z);
      if (window.soundManager && typeof window.soundManager.playBreak === 'function') {
        window.soundManager.playBreak();
      }
      this.obstacleMiningBlock = null;
      this.wallBlockedTimer = 0;
    }
  };

  Bot.prototype.moveTo = function (targetX, targetZ, moveSpeed) {
    if (this.knockbackStunTimer > 0) return;
    const dx = targetX - this.position.x;
    const dz = targetZ - this.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.25) {
      const rawDirX = dx / dist;
      const rawDirZ = dz / dist;
      const steered = this.findSteerDirection(rawDirX, rawDirZ);
      if (steered.blocked) {
        this.wallBlockedTimer = (this.wallBlockedTimer || 0) + 0.05;
        if (this.wallBlockedTimer > 0.25) {
          this.tryStartObstacleMining(rawDirX, rawDirZ);
        }
      }
      this.targetYaw = Math.atan2(steered.x, steered.z);
      const targetVx = steered.x * moveSpeed;
      const targetVz = steered.z * moveSpeed;
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVx, 0.25);
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, targetVz, 0.25);
    } else {
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, 0, 0.3);
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, 0, 0.3);
    }
  };
})();
