/**
 * 方块枪战 (Block Gun Battle) - 8v8 5枪械与ABCDE 2x2占领区系统
 */
(function () {
  const GUN_CATALOG = [
    {
      id: 'gun_rifle', name: 'AK-47 突击步枪', short: '步枪',
      damage: 8, fireRate: 0.14, pellets: 1, spread: 0.015, range: 95, speedMult: 1.0, scopeFov: 52,
      color: 0xf59e0b, tracerColor: 0xfef08a,
      desc: '全自动高精准步枪 · 伤害8 · 射速0.14s · 右键瞄准'
    },
    {
      id: 'gun_sniper', name: 'AWP 狙击步枪', short: '狙击枪',
      damage: 24, fireRate: 1.0, pellets: 1, spread: 0.001, range: 140, speedMult: 0.92, scopeFov: 28,
      color: 0x22c55e, tracerColor: 0x4ade80,
      desc: '超高伤害远距狙杀 · 伤害24 · 右键开启高倍狙击镜'
    },
    {
      id: 'gun_shotgun', name: 'M870 霰弹枪', short: '霰弹枪',
      damage: 5, fireRate: 0.65, pellets: 6, spread: 0.09, range: 28, speedMult: 0.98, scopeFov: 60,
      color: 0xef4444, tracerColor: 0xfca5a5,
      desc: '一次发射6颗弹丸(最高30伤) · 右键收束弹道'
    },
    {
      id: 'gun_smg', name: 'MP5 冲锋枪', short: '冲锋枪',
      damage: 5, fireRate: 0.085, pellets: 1, spread: 0.03, range: 68, speedMult: 1.15, scopeFov: 56,
      color: 0x38bdf8, tracerColor: 0x7dd3fc,
      desc: '极快射速 +15%移动速度 · 右键精准点射'
    },
    {
      id: 'gun_rpg', name: 'RPG 火箭筒', short: '火箭筒',
      damage: 22, fireRate: 1.35, pellets: 1, spread: 0.006, range: 95, speedMult: 0.90, explosiveRadius: 4.2, scopeFov: 50,
      color: 0xa855f7, tracerColor: 0xe879f9,
      desc: '范围爆炸伤害22+击退 · 右键光学瞄准'
    },
    {
      id: 'gun_heal', name: '💚 治疗枪', short: '治疗枪',
      damage: 0, fireRate: 0.9, pellets: 1, spread: 0.004, range: 65, speedMult: 1.02, scopeFov: 58,
      color: 0x4ade80, tracerColor: 0x86efac, isHealGun: true,
      desc: '医疗兵专属：命中生化幽灵可将其净化救回人类，命中队友回复+15 HP'
    },
    {
      id: 'gun_bio_spit', name: '☣ 腐蚀毒液枪', short: '毒液枪',
      damage: 25, fireRate: 5.0, pellets: 1, spread: 0.015, range: 55, speedMult: 1.0, scopeFov: 56,
      color: 0x22c55e, tracerColor: 0x4ade80, isZombieGun: true,
      desc: '生化幽灵专属 (5秒CD)：远程喷射毒液重创人类'
    }
  ];

  const GUN_MAP = {};
  GUN_CATALOG.forEach(g => { GUN_MAP[g.id] = g; });

  function createGunModel(gunId) {
    const g = new THREE.Group();
    const metal = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const dark = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const wood = new THREE.MeshLambertMaterial({ color: 0x92400e });
    const accent = new THREE.MeshLambertMaterial({ color: (GUN_MAP[gunId] && GUN_MAP[gunId].color) || 0xf59e0b });

    if (gunId === 'gun_sniper') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 0.72), accent);
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.55), dark);
      barrel.position.set(0, 0.02, -0.55);
      const scope = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.28), dark);
      scope.position.set(0, 0.12, -0.08);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.09), dark);
      grip.position.set(0, -0.14, 0.18);
      g.add(body, barrel, scope, grip);
    } else if (gunId === 'gun_shotgun') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.58), dark);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.24), wood);
      pump.position.set(0, -0.02, -0.25);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.24), wood);
      stock.position.set(0, -0.04, 0.34);
      g.add(body, pump, stock);
    } else if (gunId === 'gun_smg') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.42), dark);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.07), accent);
      mag.position.set(0, -0.15, -0.06);
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.18), metal);
      barrel.position.set(0, 0.02, -0.28);
      g.add(body, mag, barrel);
    } else if (gunId === 'gun_rpg') {
      const tube = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.92), new THREE.MeshLambertMaterial({ color: 0x3f6212 }));
      const cone = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, 0.18), accent);
      cone.position.set(0, 0, -0.48);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.09), dark);
      grip.position.set(0, -0.14, 0.12);
      g.add(tube, cone, grip);
    } else if (gunId === 'gun_heal') {
      const white = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.50), white);
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.30), accent);
      barrel.position.set(0, 0.02, -0.36);
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.14), accent);
      tank.position.set(0, 0.11, -0.02);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.09), metal);
      grip.position.set(0, -0.14, 0.14);
      g.add(body, barrel, tank, grip);
    } else if (gunId === 'gun_bio_spit') {
      const bioDark = new THREE.MeshLambertMaterial({ color: 0x14532d });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.56), bioDark);
      const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.28), accent);
      nozzle.position.set(0, 0.02, -0.38);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.18), accent);
      pod.position.set(0, 0.12, -0.02);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.09), dark);
      grip.position.set(0, -0.14, 0.14);
      g.add(body, nozzle, pod, grip);
    } else {
      // AK-47 Rifle
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.13, 0.58), metal);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.22), wood);
      stock.position.set(0, -0.03, 0.36);
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.30), dark);
      barrel.position.set(0, 0.02, -0.40);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.09), accent);
      mag.position.set(0, -0.14, -0.05);
      g.add(body, stock, barrel, mag);
    }
    return g;
  }

  function spawnTracer(scene, start, end, colorHex) {
    if (!scene) return;
    const dist = start.distanceTo(end);
    if (dist < 0.2) return;
    const geo = new THREE.BoxGeometry(0.05, 0.05, dist);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 });
    const beam = new THREE.Mesh(geo, mat);
    beam.position.copy(start).lerp(end, 0.5);
    beam.lookAt(end);
    scene.add(beam);
    setTimeout(() => {
      if (beam.parent) beam.parent.remove(beam);
      geo.dispose();
      mat.dispose();
    }, 85);
  }

  function rayHitsBox(origin, dir, maxDist, targetPos) {
    const center = new THREE.Vector3(targetPos.x, targetPos.y + 0.95, targetPos.z);
    const toC = center.clone().sub(origin);
    const proj = toC.dot(dir);
    if (proj < 0 || proj > maxDist) return null;
    const closest = origin.clone().addScaledVector(dir, proj);
    const dx = Math.abs(closest.x - center.x);
    const dy = Math.abs(closest.y - center.y);
    const dz = Math.abs(closest.z - center.z);
    if (dx <= 0.45 && dy <= 0.95 && dz <= 0.45) {
      return proj;
    }
    return null;
  }

  function fireGun(shooter, origin, baseDir, gunId, isPlayer = false) {
    const world = window.game && window.game.world;
    const scene = window.game && window.game.scene;
    const gun = GUN_MAP[gunId] || GUN_MAP.gun_rifle;
    if (!world || !scene) return;

    if (window.soundManager) {
      if (gun.explosiveRadius && typeof window.soundManager.playExplosion === 'function') {
        window.soundManager.playDing(240);
      } else if (typeof window.soundManager.playHit === 'function') {
        window.soundManager.playHit();
      }
    }

    const shooterTeam = isPlayer ? ((shooter && shooter.isBioZombie) ? 'bio_zombie' : 'red') : shooter.team;
    const shooterName = isPlayer ? '玩家' : shooter.name;
    const bots = (window.game && window.game.bots) || [];
    const player = window.game && window.game.player;

    const effectiveSpread = (isPlayer && shooter && shooter.isRightMouseDown) ? gun.spread * 0.45 : gun.spread;
    for (let p = 0; p < gun.pellets; p++) {
      const dir = baseDir.clone();
      if (effectiveSpread > 0) {
        dir.x += (Math.random() - 0.5) * effectiveSpread * 2;
        dir.y += (Math.random() - 0.5) * effectiveSpread * 2;
        dir.z += (Math.random() - 0.5) * effectiveSpread * 2;
        dir.normalize();
      }

      const wallRay = world.raycast(origin, dir, gun.range);
      let maxDist = wallRay.hit ? wallRay.distance : gun.range;
      let hitEntity = null;
      let hitIsPlayer = false;

      // Check bots along ray (Heal Gun can hit both zombies to cure and friendly red bots to heal)
      for (const b of bots) {
        if (b === shooter || b.isDead) continue;
        if (!gun.isHealGun && b.team === shooterTeam) continue;
        const d = rayHitsBox(origin, dir, maxDist, b.position);
        if (d !== null && d < maxDist) {
          maxDist = d;
          hitEntity = b;
          hitIsPlayer = false;
        }
      }
      // Check human player if hostile to shooter (blue vs red human, or red human vs zombie player)
      const playerHostile = !isPlayer && !gun.isHealGun && player && !player.isDead && (player.isBioZombie ? shooterTeam !== 'bio_zombie' : shooterTeam !== 'red');
      if (playerHostile) {
        const d = rayHitsBox(origin, dir, maxDist, player.position);
        if (d !== null && d < maxDist) {
          maxDist = d;
          hitEntity = player;
          hitIsPlayer = true;
        }
      }

      const endPoint = origin.clone().addScaledVector(dir, maxDist);
      spawnTracer(scene, origin.clone().addScaledVector(dir, 0.6), endPoint, gun.tracerColor);

      if (gun.isHealGun) {
        if (hitEntity && !hitIsPlayer) {
          const isBio = !!(window.game && window.game.currentMode === 'biohazard');
          if (isBio && hitEntity.team === 'bio_zombie') {
            hitEntity.team = 'red';
            hitEntity.isTeammate = true;
            hitEntity.isBioHero = false;
            hitEntity.maxHealth = 20;
            hitEntity.health = 20;
            hitEntity.bioSlowTimer = 0;
            const cureGunPool = ['gun_rifle', 'gun_shotgun', 'gun_smg'];
            hitEntity.gunId = cureGunPool[Math.floor(Math.random() * cureGunPool.length)];
            hitEntity.weaponTier = 'iron';
            if (typeof hitEntity.updateEquipmentVisuals === 'function') hitEntity.updateEquipmentVisuals();
            if (typeof hitEntity.updateNametag === 'function') hitEntity.updateNametag(true);
            if (window.soundManager && typeof window.soundManager.playDing === 'function') {
              window.soundManager.playDing(1040);
              setTimeout(() => window.soundManager.playDing(1380), 90);
            }
            if (window.game) {
              window.game.addChatMessage(`§a[治疗枪] ${shooterName} 成功净化了生化幽灵 §f${hitEntity.name}§a，已恢复为人类队友！`);
              window.game.updateScoreboard();
              if (window.game.bioStarted) {
                const remZombies = (window.game.bots || []).filter(b => b && b.team === 'bio_zombie' && !b.isDead).length
                  + ((window.player && !window.player.isDead && window.player.isBioZombie) ? 1 : 0);
                if (remZombies === 0 && window.player && !window.player.isBioZombie) {
                  window.game.victory();
                }
              }
            }
          } else if (hitEntity.team === shooterTeam) {
            hitEntity.health = Math.min(hitEntity.maxHealth, hitEntity.health + 15);
            if (window.soundManager && typeof window.soundManager.playDing === 'function') {
              window.soundManager.playDing(1180);
            }
            if (window.game) {
              window.game.addChatMessage(`§a[治疗枪] ${shooterName} 为队友 §f${hitEntity.name}§a 回复了 +15 HP！`);
            }
          }
        }
        continue;
      }

      if (gun.explosiveRadius) {
        // RPG splash damage & shockwave
        if (window.WeaponModelBuilder && typeof window.WeaponModelBuilder.spawnSmashShockwave === 'function') {
          window.WeaponModelBuilder.spawnSmashShockwave(world, endPoint);
        }
        if (window.soundManager && typeof window.soundManager.playExplosion === 'function') {
          window.soundManager.playExplosion();
        }
        for (const b of bots) {
          if (b.isDead || b.team === shooterTeam) continue;
          const dist = b.position.distanceTo(endPoint);
          if (dist <= gun.explosiveRadius) {
            const kb = b.position.clone().sub(endPoint).setY(0.3).normalize();
            b.takeDamage(Math.max(4, Math.round(gun.damage * (1 - dist / (gun.explosiveRadius * 1.4)))), kb, shooterName, shooter);
          }
        }
        if (playerHostile) {
          const dist = player.position.distanceTo(endPoint);
          if (dist <= gun.explosiveRadius) {
            const kb = player.position.clone().sub(endPoint).setY(0.3).normalize();
            player.takeDamage(Math.max(4, Math.round(gun.damage * (1 - dist / (gun.explosiveRadius * 1.4)))), kb, true, shooter);
          }
        }
      } else if (hitEntity) {
        const isBio = !!(window.game && window.game.currentMode === 'biohazard');
        const targetIsZombie = (hitEntity.team === 'bio_zombie' || hitEntity.isBioZombie);
        const kbMult = (isBio && targetIsZombie)
          ? ((gun.id === 'gun_sniper') ? 0.55 : (gun.id === 'gun_shotgun') ? 0.45 : 0.28)
          : 0.35;
        const kb = dir.clone().setY(0.12).normalize().multiplyScalar(kbMult);
        let dmg = gun.damage;
        if (isBio && gun.isZombieGun && !targetIsZombie && hitEntity.isBioHero) {
          dmg = 34;
        } else if (isBio && targetIsZombie) {
          const bonus = (window.game && window.game.bioDamageBonus) ? window.game.bioDamageBonus : 1.0;
          const heroRangedMult = (shooter && shooter.isBioHero) ? 1.35 : 1.0;
          dmg = Math.max(2, Math.round(gun.damage * 0.7 * bonus * heroRangedMult));
          if (hitEntity.velocity) {
            hitEntity.velocity.x *= 0.75;
            hitEntity.velocity.z *= 0.75;
          }
          hitEntity.bioSlowTimer = 0.3;
        }
        if (isPlayer && shooter && shooter.classDamageMult && shooter.classDamageMult > 1) {
          dmg = Math.round(dmg * shooter.classDamageMult);
        }
        if (hitIsPlayer) {
          hitEntity.takeDamage(dmg, kb, true, shooter);
        } else {
          hitEntity.takeDamage(dmg, kb, shooterName, shooter);
          if (isBio && targetIsZombie && hitEntity.isDead && window.game) {
            window.game.bioDamageBonus = Math.min(1.4, (window.game.bioDamageBonus || 1.0) + 0.1);
          }
          if (isPlayer && window.game && hitEntity.isDead) {
            window.game.kills++;
          }
        }
      }
    }
  }

  class GunBattleManager {
    constructor() {
      this.isModalOpen = false;
      this.autoFire = true;
      this._activeScopeGun = null;
      this._isScopeVisible = false;
      this.ensureModal();
    }

    ensureAutoFireBtn() {
      let btn = document.getElementById('gun-autofire-btn');
      if (btn) return btn;
      btn = document.createElement('button');
      btn.id = 'gun-autofire-btn';
      btn.type = 'button';
      btn.style.cssText = 'position:fixed;top:92px;right:16px;z-index:1600;padding:6px 12px;border-radius:8px;border:2px solid #22c55e;background:rgba(21,128,61,0.88);color:#fff;font-weight:bold;font-size:13px;cursor:pointer;display:none;box-shadow:0 4px 12px rgba(0,0,0,0.4);';
      const refreshLabel = () => {
        btn.innerText = this.autoFire ? '🔥 自动射击: 开 (F)' : '🔥 自动射击: 关 (F)';
        btn.style.background = this.autoFire ? 'rgba(21,128,61,0.88)' : 'rgba(51,65,85,0.88)';
        btn.style.borderColor = this.autoFire ? '#22c55e' : '#64748b';
      };
      refreshLabel();
      btn.onclick = (e) => {
        e.stopPropagation();
        this.toggleAutoFire();
      };
      btn._refreshLabel = refreshLabel;
      document.body.appendChild(btn);
      return btn;
    }

    toggleAutoFire() {
      this.autoFire = !this.autoFire;
      const btn = this.ensureAutoFireBtn();
      if (btn._refreshLabel) btn._refreshLabel();
      if (window.game) window.game.addChatMessage(`§b[方块枪战] 自动射击已${this.autoFire ? '§a开启' : '§7关闭'}`);
    }

    updateAutoFire(player) {
      const game = window.game;
      const isGunMode = !!(game && (game.currentMode === 'gun_battle' || (game.currentMode === 'biohazard' && player && !player.isBioZombie)) && game.isGameRunning);
      const btn = this.ensureAutoFireBtn();
      btn.style.display = isGunMode ? 'block' : 'none';
      if (!isGunMode || !this.autoFire || !player || player.isDead || this.isModalOpen || player.chestIsOpen || player.backpackIsOpen) return;

      const held = player.hotbar[player.selectedSlot];
      if (!held || held.type !== 'gun') return;
      const gun = GUN_MAP[held.gunId || held.id] || GUN_MAP.gun_rifle;
      if (gun.isHealGun) return;
      const world = game.world;
      const bots = game.bots || [];
      if (!world || bots.length === 0) return;

      const origin = new THREE.Vector3(player.position.x, player.position.y + player.eyeHeight, player.position.z);
      const dir = new THREE.Vector3(
        -Math.sin(player.yaw) * Math.cos(player.pitch),
        Math.sin(player.pitch),
        -Math.cos(player.yaw) * Math.cos(player.pitch)
      ).normalize();

      const minDot = player.isRightMouseDown ? 0.985 : 0.965;
      for (const b of bots) {
        if (!b || b.isDead || b.team === 'red') continue;
        const target = new THREE.Vector3(b.position.x, b.position.y + 0.95, b.position.z);
        const toB = target.sub(origin);
        const dist = toB.length();
        if (dist > gun.range || dist < 0.5) continue;
        toB.normalize();
        if (dir.dot(toB) >= minDot) {
          const wallRay = world.raycast(origin, toB, dist);
          if (!wallRay.hit) {
            player.startAttackOrMine();
            break;
          }
        }
      }
    }

    ensureScopeOverlay() {
      let el = document.getElementById('gun-scope-overlay');
      if (el) return el;
      el = document.createElement('div');
      el.id = 'gun-scope-overlay';
      el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1500;display:none;align-items:center;justify-content:center;';
      document.body.appendChild(el);
      return el;
    }

    getScopeMarkup(gunId) {
      if (gunId === 'gun_sniper') {
        return `
          <div style="position:absolute;inset:0;background:radial-gradient(circle at center, transparent 26%, rgba(0,0,0,0.96) 28%);"></div>
          <svg viewBox="0 0 400 400" style="position:relative;width:62vmin;height:62vmin;">
            <circle cx="200" cy="200" r="185" fill="none" stroke="#111827" stroke-width="6"/>
            <line x1="15" y1="200" x2="184" y2="200" stroke="#0f172a" stroke-width="2.5"/>
            <line x1="216" y1="200" x2="385" y2="200" stroke="#0f172a" stroke-width="2.5"/>
            <line x1="200" y1="15" x2="200" y2="184" stroke="#0f172a" stroke-width="2.5"/>
            <line x1="200" y1="216" x2="200" y2="385" stroke="#0f172a" stroke-width="2.5"/>
            <line x1="186" y1="200" x2="214" y2="200" stroke="#22c55e" stroke-width="1.5"/>
            <line x1="200" y1="186" x2="200" y2="214" stroke="#22c55e" stroke-width="1.5"/>
            <circle cx="200" cy="200" r="2.5" fill="#4ade80"/>
            <circle cx="155" cy="200" r="2" fill="#0f172a"/><circle cx="115" cy="200" r="2" fill="#0f172a"/>
            <circle cx="245" cy="200" r="2" fill="#0f172a"/><circle cx="285" cy="200" r="2" fill="#0f172a"/>
            <circle cx="200" cy="240" r="2" fill="#0f172a"/><circle cx="200" cy="275" r="2" fill="#0f172a"/>
            <circle cx="200" cy="310" r="2" fill="#0f172a"/>
            <text x="200" y="348" text-anchor="middle" fill="#4ade80" font-size="12" font-family="monospace" font-weight="bold">AWP 8x</text>
          </svg>`;
      }
      if (gunId === 'gun_rifle') {
        return `
          <div style="position:absolute;inset:0;background:radial-gradient(circle at center, transparent 34%, rgba(0,0,0,0.45) 75%);"></div>
          <svg viewBox="0 0 300 300" style="position:relative;width:36vmin;height:36vmin;">
            <circle cx="150" cy="150" r="115" fill="none" stroke="rgba(15,23,42,0.88)" stroke-width="14"/>
            <circle cx="150" cy="150" r="108" fill="none" stroke="#334155" stroke-width="2"/>
            <circle cx="150" cy="150" r="22" fill="none" stroke="rgba(245,158,11,0.75)" stroke-width="1.5"/>
            <line x1="115" y1="150" x2="134" y2="150" stroke="#f59e0b" stroke-width="2"/>
            <line x1="166" y1="150" x2="185" y2="150" stroke="#f59e0b" stroke-width="2"/>
            <line x1="150" y1="115" x2="150" y2="134" stroke="#f59e0b" stroke-width="2"/>
            <line x1="150" y1="166" x2="150" y2="185" stroke="#f59e0b" stroke-width="2"/>
            <circle cx="150" cy="150" r="3" fill="#ef4444"/>
            <text x="150" y="242" text-anchor="middle" fill="#fbbf24" font-size="11" font-family="monospace" font-weight="bold">AK-47 RED DOT</text>
          </svg>`;
      }
      if (gunId === 'gun_smg') {
        return `
          <div style="position:absolute;inset:0;background:radial-gradient(circle at center, transparent 38%, rgba(0,0,0,0.35) 80%);"></div>
          <svg viewBox="0 0 300 300" style="position:relative;width:34vmin;height:34vmin;">
            <rect x="42" y="55" width="216" height="190" rx="28" fill="none" stroke="rgba(15,23,42,0.9)" stroke-width="14"/>
            <rect x="49" y="62" width="202" height="176" rx="22" fill="none" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="2"/>
            <circle cx="150" cy="150" r="28" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="10 6"/>
            <circle cx="150" cy="150" r="2.8" fill="#7dd3fc"/>
            <line x1="110" y1="150" x2="124" y2="150" stroke="#38bdf8" stroke-width="2"/>
            <line x1="176" y1="150" x2="190" y2="150" stroke="#38bdf8" stroke-width="2"/>
            <text x="150" y="226" text-anchor="middle" fill="#38bdf8" font-size="11" font-family="monospace" font-weight="bold">MP5 HOLO</text>
          </svg>`;
      }
      if (gunId === 'gun_shotgun') {
        return `
          <div style="position:absolute;inset:0;background:radial-gradient(circle at center, transparent 42%, rgba(0,0,0,0.35) 85%);"></div>
          <svg viewBox="0 0 300 300" style="position:relative;width:36vmin;height:36vmin;">
            <circle cx="150" cy="150" r="56" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="14 8"/>
            <path d="M90 130 L90 90 L130 90" fill="none" stroke="#f87171" stroke-width="3"/>
            <path d="M210 130 L210 90 L170 90" fill="none" stroke="#f87171" stroke-width="3"/>
            <path d="M90 170 L90 210 L130 210" fill="none" stroke="#f87171" stroke-width="3"/>
            <path d="M210 170 L210 210 L170 210" fill="none" stroke="#f87171" stroke-width="3"/>
            <circle cx="150" cy="150" r="3.5" fill="#fca5a5"/>
            <text x="150" y="242" text-anchor="middle" fill="#fca5a5" font-size="11" font-family="monospace" font-weight="bold">M870 CHOKE</text>
          </svg>`;
      }
      if (gunId === 'gun_rpg') {
        return `
          <div style="position:absolute;inset:0;background:radial-gradient(circle at center, transparent 28%, rgba(0,0,0,0.92) 32%);"></div>
          <svg viewBox="0 0 360 360" style="position:relative;width:54vmin;height:54vmin;">
            <circle cx="180" cy="180" r="165" fill="none" stroke="#1e1b4b" stroke-width="8"/>
            <line x1="35" y1="180" x2="325" y2="180" stroke="#c084fc" stroke-width="1.8"/>
            <line x1="180" y1="45" x2="180" y2="315" stroke="#c084fc" stroke-width="1.8"/>
            <polyline points="164,192 180,180 196,192" fill="none" stroke="#e879f9" stroke-width="2.5"/>
            <line x1="158" y1="215" x2="202" y2="215" stroke="#c084fc" stroke-width="2"/>
            <line x1="164" y1="242" x2="196" y2="242" stroke="#c084fc" stroke-width="2"/>
            <line x1="170" y1="268" x2="190" y2="268" stroke="#c084fc" stroke-width="2"/>
            <text x="180" y="305" text-anchor="middle" fill="#e879f9" font-size="12" font-family="monospace" font-weight="bold">RPG-7 OPTIC</text>
          </svg>`;
      }
      return '';
    }

    updateScopeOverlay(gunId, isAiming) {
      const el = this.ensureScopeOverlay();
      const show = !!(isAiming && gunId && !this.isModalOpen);
      if (show) {
        if (this._activeScopeGun !== gunId) {
          this._activeScopeGun = gunId;
          el.innerHTML = this.getScopeMarkup(gunId);
        }
        if (!this._isScopeVisible) {
          this._isScopeVisible = true;
          el.style.display = 'flex';
          const ch = document.getElementById('crosshair');
          if (ch) ch.style.opacity = '0';
        }
      } else if (this._isScopeVisible) {
        this._isScopeVisible = false;
        el.style.display = 'none';
        const ch = document.getElementById('crosshair');
        if (ch) ch.style.opacity = '1';
      }
    }

    ensureModal() {
      if (document.getElementById('gun-select-modal')) return;
      const modal = document.createElement('div');
      modal.id = 'gun-select-modal';
      modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:2700;display:none;align-items:center;justify-content:center;font-family:"Segoe UI",sans-serif;';
      modal.innerHTML = `
        <div style="background:#1e293b;border:3px solid #38bdf8;border-radius:14px;padding:20px;width:680px;max-width:95vw;color:#f8fafc;box-shadow:0 20px 50px rgba(0,0,0,0.8);">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #334155;padding-bottom:10px;margin-bottom:14px;">
            <h3 style="margin:0;color:#38bdf8;">🔫 方块枪战 · 切换主战枪械 (按 G 或 1-5 随时切换)</h3>
            <button id="gun-modal-close" style="background:#ef4444;color:#fff;border:none;border-radius:6px;padding:5px 12px;cursor:pointer;font-weight:bold;">关闭</button>
          </div>
          <div id="gun-cards-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;"></div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.addEventListener('mousedown', e => e.stopPropagation());
      document.getElementById('gun-modal-close').onclick = () => this.closeModal();
    }

    openModal() {
      this.ensureModal();
      const grid = document.getElementById('gun-cards-grid');
      grid.innerHTML = '';
      for (const g of GUN_CATALOG) {
        if (g.isZombieGun) continue;
        if (g.isHealGun && !(window.game && window.game.currentMode === 'biohazard' && window.game.selectedClass === 'medic')) continue;
        const card = document.createElement('div');
        card.style.cssText = 'background:#0f172a;border:2px solid #334155;border-radius:10px;padding:12px;cursor:pointer;display:flex;flex-direction:column;gap:6px;';
        card.innerHTML = `
          <div style="font-weight:bold;font-size:15px;color:#fbbf24;">${g.name}</div>
          <div style="font-size:12px;color:#cbd5e1;line-height:1.4;">${g.desc}</div>
          <div style="margin-top:auto;font-size:12px;color:#38bdf8;font-weight:bold;">点击装备 ➔</div>
        `;
        card.onmouseenter = () => { card.style.borderColor = '#38bdf8'; };
        card.onmouseleave = () => { card.style.borderColor = '#334155'; };
        card.onclick = () => {
          this.equipPlayerGun(g.id);
          this.closeModal();
        };
        grid.appendChild(card);
      }
      this.isModalOpen = true;
      document.getElementById('gun-select-modal').style.display = 'flex';
      if (document.exitPointerLock) { try { document.exitPointerLock(); } catch (e) {} }
    }

    closeModal() {
      this.isModalOpen = false;
      const modal = document.getElementById('gun-select-modal');
      if (modal) modal.style.display = 'none';
      const canvas = document.getElementById('render-canvas');
      if (canvas && canvas.requestPointerLock && window.game && window.game.isGameRunning) {
        try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
      }
    }

    equipPlayerGun(gunId) {
      const p = window.player;
      const gun = GUN_MAP[gunId] || GUN_MAP.gun_rifle;
      if (!p) return;
      const existingIdx = p.hotbar.findIndex(s => s && s.type === 'gun' && (s.gunId === gun.id || s.id === gun.id));
      if (existingIdx !== -1) {
        p.selectedSlot = existingIdx;
      } else {
        p.hotbar[0] = {
          id: gun.id,
          name: gun.name,
          type: 'gun',
          gunId: gun.id,
          damage: gun.damage,
          count: 1
        };
        p.selectedSlot = 0;
      }
      p.updateHUD();
      p.updateHeldItemVisual();
      if (window.game) window.game.addChatMessage(`§b已切换武器：§e${gun.name}`);
    }

    updateZones(dt) {
      const game = window.game;
      const world = game && game.world;
      if (!game || !world || !world.gunZones || !game.isGameRunning) return;

      const player = game.player;
      const bots = game.bots || [];
      let redOwned = 0;
      let blueOwned = 0;

      for (const zone of world.gunZones) {
        let redCount = 0;
        let blueCount = 0;
        const inZone = (pos) =>
          pos.x >= zone.x0 - 0.6 && pos.x <= zone.x0 + 1.6 &&
          pos.z >= zone.z0 - 0.6 && pos.z <= zone.z0 + 1.6 &&
          pos.y <= 3.0;

        if (player && !player.isDead && inZone(player.position)) redCount++;
        for (const b of bots) {
          if (b.isDead) continue;
          if (inZone(b.position)) {
            if (b.team === 'red') redCount++;
            else if (b.team === 'blue') blueCount++;
          }
        }

        if (redCount > 0 && blueCount === 0) {
          if (zone.owner !== 'red') {
            if (zone.capturingTeam !== 'red') {
              zone.capturingTeam = 'red';
              zone.progress = 0;
            }
            zone.progress += dt;
            if (zone.progress >= 5.0) {
              zone.owner = 'red';
              zone.progress = 5.0;
              world.updateGunZoneVisual(zone, true);
              game.addChatMessage(`§c★ 红队占领了 [${zone.id}] 区！`);
              if (window.soundManager) window.soundManager.playDing(900);
            } else {
              world.updateGunZoneVisual(zone, false);
            }
          }
        } else if (blueCount > 0 && redCount === 0) {
          if (zone.owner !== 'blue') {
            if (zone.capturingTeam !== 'blue') {
              zone.capturingTeam = 'blue';
              zone.progress = 0;
            }
            zone.progress += dt;
            if (zone.progress >= 5.0) {
              zone.owner = 'blue';
              zone.progress = 5.0;
              world.updateGunZoneVisual(zone, true);
              game.addChatMessage(`§9★ 蓝队占领了 [${zone.id}] 区！`);
              if (window.soundManager) window.soundManager.playDing(450);
            } else {
              world.updateGunZoneVisual(zone, false);
            }
          }
        } else if (redCount === 0 && blueCount === 0 && zone.owner !== zone.capturingTeam && zone.progress > 0) {
          zone.progress = Math.max(0, zone.progress - dt * 0.5);
          if (zone.progress === 0) zone.capturingTeam = null;
          world.updateGunZoneVisual(zone, false);
        }

        if (zone.owner === 'red') redOwned++;
        else if (zone.owner === 'blue') blueOwned++;
      }

      // First team to capture all 5 zones (ABCDE) wins!
      if (redOwned >= 5) {
        game.victory();
      } else if (blueOwned >= 5) {
        game.defeat();
      }
    }
  }

  window.GUN_CATALOG = GUN_CATALOG;
  window.GUN_MAP = GUN_MAP;
  window.createGunModel = createGunModel;
  window.fireGun = fireGun;
  window.gunBattle = new GunBattleManager();
})();
