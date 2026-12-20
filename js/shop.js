// Bedwars Villager Shop Keeper & Shop Interface
class ShopManager {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.isOpen = false;
    this.currentCategory = 'quick_buy';
    this.QUICK_BUY_KEY = 'bedwars_quickbuy_v1';
    this.quickBuyIds = this.loadQuickBuy();

    // 3D Villagers for Red and Blue bases
    this.villagers = [];
    this.initVillagerNPCs();

    // Catalog data
    this.items = {
      blocks: [
        { id: 'red_wool', name: '羊毛 x16', type: 'block', blockType: 'RED_WOOL', count: 16, currency: 'iron', price: 4 },
        { id: 'wood_planks', name: '橡木木板 x16', type: 'block', blockType: 'OAK_PLANKS', count: 16, currency: 'gold', price: 4 },
        { id: 'end_stone', name: '末地石 x12', type: 'block', blockType: 'END_STONE', count: 12, currency: 'iron', price: 24 },
        { id: 'blast_glass', name: '防爆玻璃 x4', type: 'block', blockType: 'BLAST_GLASS', count: 4, currency: 'iron', price: 12, desc: '免疫火焰弹与 TNT 爆炸破坏！' },
        { id: 'obsidian', name: '黑曜石 x4', type: 'block', blockType: 'OBSIDIAN', count: 4, currency: 'emerald', price: 4 }
      ],
      weapons: [
        { id: 'sword_stone', name: '石剑', type: 'weapon', damage: 5, currency: 'iron', price: 10 },
        { id: 'sword_iron', name: '铁剑', type: 'weapon', damage: 6, currency: 'gold', price: 7 },
        { id: 'sword_diamond', name: '钻石剑', type: 'weapon', damage: 7, currency: 'emerald', price: 4 },
        { id: 'knockback_stick', name: '击退棒 (击退 II)', type: 'weapon', weaponType: 'knockback_stick', damage: 2, currency: 'gold', price: 5, desc: '自带超强击退 II，一棒将敌人轰入虚空！' },
        { id: 'mace', name: '重锤 (高空砸下每格+6伤)', type: 'weapon', weaponType: 'mace', damage: 6, currency: 'emerald', price: 10, desc: '下落砸击时每高1格额外造成6点粉碎伤害，且下落砸中时完全免疫摔落伤害！' },
        { id: 'bow_normal', name: '木弓', type: 'bow', bowType: 'normal', currency: 'gold', price: 12 },
        { id: 'bow_power', name: '力量弓 (增伤)', type: 'bow', bowType: 'power', currency: 'gold', price: 20 },
        { id: 'bow_punch', name: '击退弓 (强击退)', type: 'bow', bowType: 'punch', currency: 'emerald', price: 6 },
        { id: 'arrow_8', name: '箭矢 x8', type: 'arrow', count: 8, currency: 'gold', price: 2 },
        { id: 'arrow_16', name: '箭矢 x16', type: 'arrow', count: 16, currency: 'gold', price: 4 }
      ],
      armor: [
        { id: 'armor_chain', name: '锁链甲', type: 'armor', tier: 'chain', currency: 'iron', price: 40 },
        { id: 'armor_iron', name: '铁盔甲', type: 'armor', tier: 'iron', currency: 'gold', price: 12 },
        { id: 'armor_diamond', name: '钻石盔甲', type: 'armor', tier: 'diamond', currency: 'emerald', price: 6 }
      ],
      tools: [
        { id: 'shears', name: '剪刀', type: 'tool', count: 1, currency: 'iron', price: 20 },
        { id: 'pickaxe_wood', name: '木镐', type: 'tool', count: 1, currency: 'iron', price: 10 },
        { id: 'pickaxe_iron', name: '铁镐', type: 'tool', count: 1, currency: 'iron', price: 20 },
        { id: 'pickaxe_diamond', name: '钻石镐', type: 'tool', count: 1, currency: 'gold', price: 6 }
      ],
      potions: [
        { id: 'potion_speed', name: '迅捷药水 II (45秒)', type: 'potion', potionType: 'speed', duration: 45, currency: 'emerald', price: 1, desc: '+40% 移动速度与灵动身法' },
        { id: 'potion_jump', name: '跳跃药水 V (45秒)', type: 'potion', potionType: 'jump', duration: 45, currency: 'emerald', price: 1, desc: '跳跃力提升，可跳越 2.5 格高墙' },
        { id: 'potion_invisibility', name: '隐形药水 (30秒)', type: 'potion', potionType: 'invisibility', duration: 30, currency: 'emerald', price: 2, desc: '自身完全隐身，人机大幅失去索敌目标' },
        { id: 'potion_regen', name: '恢复药水 (30秒)', type: 'potion', potionType: 'regen', duration: 30, currency: 'gold', price: 3, desc: '立即回血6点，随后持续回血30秒' }
      ],
      utilities: [
        { id: 'wind_charge', name: '风弹 x8', type: 'utility', projectileType: 'wind_charge', count: 8, currency: 'gold', price: 4, desc: '右键投掷冲飞自己腾空或击退敌人，配合重锤完成从天而降的粉碎重击！' },
        { id: 'golden_apple', name: '金苹果', type: 'utility', count: 1, currency: 'gold', price: 3 },
        { id: 'magic_milk', name: '魔法牛奶 (30秒防陷阱)', type: 'utility', count: 1, currency: 'gold', price: 4, desc: '饮用后30秒内进入敌方基地不会触发警戒/疲劳/反击陷阱！' },
        { id: 'enchanted_golden_apple', name: '附魔金苹果', type: 'utility', count: 1, currency: 'emerald', price: 3 },
        { id: 'fireball', name: '火焰弹', type: 'utility', count: 1, currency: 'iron', price: 40 },
        { id: 'tnt', name: 'TNT 炸药', type: 'utility', count: 1, currency: 'gold', price: 4, desc: '右键放置在脚前，3秒后爆炸炸毁黑曜石以外的床防方块！' },
        { id: 'bridge_egg', name: '搭桥蛋', type: 'utility', count: 1, currency: 'emerald', price: 2, desc: '投掷后沿飞行轨迹自动铺设羊毛桥梁！' },
        { id: 'tracker', name: '追踪指南针', type: 'utility', count: 1, currency: 'emerald', price: 2, desc: '右键探测并指示最近敌人的方位与距离！' },
        { id: 'guardian_egg', name: '铁傀儡守卫蛋', type: 'utility', count: 1, currency: 'iron', price: 120, desc: '右键召唤友方铁傀儡守卫，自动攻击靠近基地的敌人！' },
        { id: 'portable_shop', name: '便携商店 (随身购买)', type: 'utility', count: 1, currency: 'iron', price: 24, desc: '右键随时随地打开商店购买装备，无需跑回基地！' },
        { id: 'popup_tower', name: '速建防御塔 (3x3碉堡)', type: 'utility', count: 1, currency: 'iron', price: 24, desc: '右键放置瞬间筑起红队羊毛防御碉堡，抢占高地挡箭！' },
        { id: 'rescue_platform', name: '救援平台 (5x5浮空垫)', type: 'utility', count: 1, currency: 'gold', price: 6, desc: '掉落虚空时右键使用，瞬间在脚下生成5×5安全平台并止坠！' },
        { id: 'lucky_block', name: '幸运方块 (随机惊喜)', type: 'block', blockType: 'LUCKY_BLOCK', count: 1, currency: 'gold', price: 6, desc: '放置后敲碎可随机开出神装、绿宝石、火焰弹或整活陷阱！' },
        { id: 'ender_pearl', name: '末影珍珠', type: 'utility', count: 1, currency: 'emerald', price: 4 }
      ],
      upgrades: [
        { id: 'upgrade_sharpness', name: '锋利之刃 (全队近战增伤+1)', type: 'upgrade', upgradeKey: 'sharpness', currency: 'diamond', price: 4 },
        { id: 'upgrade_protection', name: '保护盔甲 I (全队减伤+15%)', type: 'upgrade', upgradeKey: 'protection', currency: 'diamond', price: 2 },
        { id: 'upgrade_protection2', name: '保护盔甲 II (全队减伤+30%)', type: 'upgrade', upgradeKey: 'protection2', currency: 'diamond', price: 4 },
        { id: 'upgrade_forge', name: '急速熔炉 (基地产矿速度翻倍)', type: 'upgrade', upgradeKey: 'forge', currency: 'diamond', price: 4 },
        { id: 'upgrade_heal_pool', name: '治愈光环 (基地内自动回血)', type: 'upgrade', upgradeKey: 'heal_pool', currency: 'diamond', price: 2 },
        { id: 'upgrade_trap', name: '警戒陷阱 (敌方进家减速并报警)', type: 'upgrade', upgradeKey: 'trap', currency: 'diamond', price: 1 },
        { id: 'upgrade_mining_fatigue', name: '挖掘疲劳陷阱 (敌方进家挖床变慢)', type: 'upgrade', upgradeKey: 'mining_fatigue', currency: 'diamond', price: 2 },
        { id: 'upgrade_counter_trap', name: '反击陷阱 (敌方进家我方加速)', type: 'upgrade', upgradeKey: 'counter_trap', currency: 'diamond', price: 2 }
      ]
    };

    // Vanilla Survival Crafting Recipes (used in survival_war mode)
    this.survivalRecipes = {
      weapons: [
        { id: 'sword_wooden', name: '木剑 (伤害4)', type: 'weapon', damage: 4, costs: [{ res: 'wood', amount: 2 }] },
        { id: 'sword_stone', name: '石剑 (伤害5)', type: 'weapon', damage: 5, costs: [{ res: 'cobble', amount: 2 }, { res: 'wood', amount: 1 }] },
        { id: 'sword_iron', name: '铁剑 (伤害6)', type: 'weapon', damage: 6, costs: [{ res: 'iron', amount: 2 }, { res: 'wood', amount: 1 }] },
        { id: 'sword_diamond', name: '钻石剑 (伤害7)', type: 'weapon', damage: 7, costs: [{ res: 'diamond', amount: 2 }, { res: 'wood', amount: 1 }] },
        { id: 'mace', name: '重锤 (高空砸击)', type: 'weapon', weaponType: 'mace', damage: 6, costs: [{ res: 'diamond', amount: 5 }, { res: 'iron', amount: 4 }] },
        { id: 'bow_normal', name: '猎弓', type: 'bow', bowType: 'normal', costs: [{ res: 'wood', amount: 3 }, { res: 'iron', amount: 2 }] },
        { id: 'bow_power', name: '力量弓', type: 'bow', bowType: 'power', costs: [{ res: 'wood', amount: 3 }, { res: 'gold', amount: 4 }] },
        { id: 'arrow_16', name: '箭矢 x16', type: 'arrow', count: 16, costs: [{ res: 'iron', amount: 1 }, { res: 'wood', amount: 2 }] }
      ],
      armor: [
        { id: 'armor_chain', name: '锁链甲 (30%减伤)', type: 'armor', tier: 'chain', costs: [{ res: 'iron', amount: 5 }] },
        { id: 'armor_iron', name: '铁盔甲 (50%减伤)', type: 'armor', tier: 'iron', costs: [{ res: 'iron', amount: 10 }] },
        { id: 'armor_diamond', name: '钻石盔甲 (65%减伤)', type: 'armor', tier: 'diamond', costs: [{ res: 'diamond', amount: 8 }] }
      ],
      tools: [
        { id: 'pickaxe_wood', name: '木镐 (提速挖石)', type: 'tool', count: 1, costs: [{ res: 'wood', amount: 3 }] },
        { id: 'pickaxe_stone', name: '石镐 (快速挖铁)', type: 'tool', count: 1, costs: [{ res: 'cobble', amount: 3 }, { res: 'wood', amount: 1 }] },
        { id: 'pickaxe_iron', name: '铁镐 (快速挖金钻)', type: 'tool', count: 1, costs: [{ res: 'iron', amount: 3 }, { res: 'wood', amount: 1 }] },
        { id: 'pickaxe_diamond', name: '钻石镐 (极速挖矿)', type: 'tool', count: 1, costs: [{ res: 'diamond', amount: 3 }, { res: 'wood', amount: 1 }] }
      ],
      blocks: [
        { id: 'wood_planks', name: '橡木木板 x16', type: 'block', blockType: 'OAK_PLANKS', count: 16, costs: [{ res: 'wood', amount: 2 }] },
        { id: 'cobble_blocks', name: '圆石方块 x16', type: 'block', blockType: 'STONE', count: 16, costs: [{ res: 'cobble', amount: 4 }] },
        { id: 'obsidian', name: '黑曜石 x4', type: 'block', blockType: 'OBSIDIAN', count: 4, costs: [{ res: 'diamond', amount: 2 }] }
      ],
      utilities: [
        { id: 'heal_apple', name: '吃苹果 (立即回4血)', type: 'survival_heal', heal: 4, costs: [{ res: 'apple', amount: 1 }] },
        { id: 'golden_apple', name: '金苹果', type: 'utility', count: 1, costs: [{ res: 'apple', amount: 1 }, { res: 'gold', amount: 4 }] },
        { id: 'enchanted_golden_apple', name: '附魔金苹果', type: 'utility', count: 1, costs: [{ res: 'apple', amount: 1 }, { res: 'diamond', amount: 3 }, { res: 'gold', amount: 4 }] },
        { id: 'smelt_iron', name: '熔炼铁锭 x1', type: 'survival_smelt', grantRes: 'iron', grantAmount: 1, costs: [{ res: 'coal', amount: 1 }, { res: 'cobble', amount: 3 }] },
        { id: 'wind_charge', name: '风弹 x4', type: 'utility', projectileType: 'wind_charge', count: 4, costs: [{ res: 'gold', amount: 3 }] },
        { id: 'ender_pearl', name: '末影珍珠 x1', type: 'utility', count: 1, costs: [{ res: 'diamond', amount: 2 }] }
      ],
      potions: [
        { id: 'potion_speed', name: '迅捷药水 II (45秒)', type: 'potion', potionType: 'speed', duration: 45, costs: [{ res: 'gold', amount: 2 }, { res: 'coal', amount: 2 }] },
        { id: 'potion_regen', name: '恢复药水 (30秒)', type: 'potion', potionType: 'regen', duration: 30, costs: [{ res: 'gold', amount: 3 }] }
      ],
      upgrades: []
    };

    this.bindEvents();
  }

  initVillagerNPCs(mode = '2teams') {
    if (this.villagers) {
      this.villagers.forEach(v => this.scene.remove(v.group));
    }
    this.villagers = [];

    // Red Base Villager at (-6, 0.5, 56)
    this.createVillager(-6, 0.5, 56, '道具商店');
    // Blue Base Villager at (6, 0.5, -56)
    this.createVillager(6, 0.5, -56, '道具商店');

    if (mode === '4teams') {
      this.createVillager(56, 0.5, -6, '道具商店');
      this.createVillager(-56, 0.5, 6, '道具商店');
    }
  }

  createVillager(x, y, z, label) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const skinMat = new THREE.MeshLambertMaterial({
      map: TextureGenerator.getVillagerSkin()
    });

    // Body
    const bodyGeo = new THREE.BoxGeometry(0.5, 0.8, 0.4);
    const body = new THREE.Mesh(bodyGeo, skinMat);
    body.position.set(0, 0.6, 0);
    group.add(body);

    // Head
    const headGeo = new THREE.BoxGeometry(0.45, 0.55, 0.45);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 1.25, 0);
    group.add(head);

    // Floating Nametag (High resolution 512x128 with sharp bold font)
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(10, 10, 12, 0.82)';
    ctx.fillRect(8, 8, 496, 112);
    ctx.strokeStyle = '#ffaa00';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 496, 112);

    // Line 1: NPC Title
    ctx.font = 'bold 34px "Minecraft", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(`[NPC] ${label}`, 256, 50);
    ctx.fillStyle = '#ffaa00';
    ctx.fillText(`[NPC] ${label}`, 256, 50);

    // Line 2: Hint
    ctx.font = 'bold 24px "Minecraft", "Segoe UI", sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#000000';
    ctx.strokeText('右键点击打开商店', 256, 92);
    ctx.fillStyle = '#ffff55';
    ctx.fillText('右键点击打开商店', 256, 92);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;

    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.6, 0.40, 1);
    sprite.position.set(0, 2.0, 0);
    group.add(sprite);

    this.scene.add(group);
    this.villagers.push({ x, y, z, group, sprite });
  }

  update(camera) {
    if (!camera) return;
    if (!this._camDir) this._camDir = new THREE.Vector3();
    camera.getWorldDirection(this._camDir);

    for (const v of this.villagers) {
      if (v.sprite) {
        const vPos = v.group.position;
        const toVx = vPos.x - camera.position.x;
        const toVy = (vPos.y + 2.0) - camera.position.y;
        const toVz = vPos.z - camera.position.z;
        const dist = Math.hypot(toVx, toVy, toVz);
        const zDepth = toVx * this._camDir.x + toVy * this._camDir.y + toVz * this._camDir.z;

        if (zDepth > 0.15 && dist > 0.15) {
          const cosTheta = Math.max(0.3, Math.min(1.0, zDepth / dist));
          const scaleFactor = Math.min(2.1, Math.max(1.0, 1.0 + Math.max(0, dist - 3.5) * 0.038));
          const finalScale = scaleFactor * cosTheta;
          v.sprite.scale.set(1.6 * finalScale, 0.40 * finalScale, 1);
          v.sprite.position.y = 2.0 + (scaleFactor - 1.0) * 0.12;
        }
      }
    }
  }

  checkVillagerInteract(origin, dir) {
    if (!this._tmpVPos) this._tmpVPos = new THREE.Vector3();
    if (!this._tmpToV) this._tmpToV = new THREE.Vector3();
    for (const v of this.villagers) {
      this._tmpVPos.set(v.x, v.y + 1, v.z);
      this._tmpToV.subVectors(this._tmpVPos, origin);
      const dist = this._tmpToV.length();
      if (dist < 4.0 && dist > 0.001) {
        this._tmpToV.divideScalar(dist);
        if (dir.dot(this._tmpToV) > 0.8) {
          return true;
        }
      }
    }
    return false;
  }

  bindEvents() {
    if (ShopManager._eventsBound) return;
    ShopManager._eventsBound = true;

    // Tab switching
    document.querySelectorAll('.shop-tab').forEach(tab => {
      tab.addEventListener('click', e => {
        document.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.currentCategory = tab.dataset.category;
        this.renderCategoryItems();
      });
    });

    // Close button
    const closeBtn = document.getElementById('shop-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeShop());
    }

    // Key 'E' or 'Escape' to toggle/close shop; 1-9 for quick buy
    window.addEventListener('keydown', e => {
      if (!this.isOpen) return;
      if (e.code === 'KeyE' || e.code === 'Escape') {
        this.closeShop();
      } else if (e.code && e.code.startsWith('Digit')) {
        const idx = parseInt(e.code.replace('Digit', ''), 10) - 1;
        if (idx >= 0 && idx < 9 && this._renderedItems && this._renderedItems[idx]) {
          e.preventDefault();
          this.buyItem(this._renderedItems[idx]);
        }
      }
    });
  }

  openShop() {
    this.isOpen = true;
    const modal = document.getElementById('shop-modal');
    if (modal) modal.style.display = 'block';

    // Reset player active inputs
    if (this.player) {
      this.player.isRightMouseDown = false;
      this.player.isMining = false;
      this.player.stopMining();
    }

    // Release pointer lock so player can click shop items
    if (document.exitPointerLock) {
      document.exitPointerLock();
    }

    this.renderCategoryItems();
  }

  closeShop() {
    this.isOpen = false;
    this.justClosed = true;
    setTimeout(() => { this.justClosed = false; }, 1500);

    const modal = document.getElementById('shop-modal');
    if (modal) modal.style.display = 'none';

    // Reset player active inputs
    if (this.player) {
      this.player.isRightMouseDown = false;
      this.player.isMining = false;
      this.player.stopMining();
    }

    // Re-lock pointer
    const canvas = document.getElementById('render-canvas');
    if (canvas) {
      try {
        const p = canvas.requestPointerLock();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (e) {}
    }
  }

  loadQuickBuy() {
    const defaults = ['red_wool', 'sword_stone', 'shears', 'pickaxe_wood', 'golden_apple', 'tnt', 'fireball', 'wind_charge', 'ender_pearl'];
    try {
      const raw = localStorage.getItem(this.QUICK_BUY_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length > 0) return arr;
      }
    } catch (e) {}
    return defaults;
  }

  saveQuickBuy() {
    try {
      localStorage.setItem(this.QUICK_BUY_KEY, JSON.stringify(this.quickBuyIds));
    } catch (e) {}
  }

  toggleQuickBuy(itemId) {
    const idx = this.quickBuyIds.indexOf(itemId);
    if (idx !== -1) {
      this.quickBuyIds.splice(idx, 1);
      if (window.game) window.game.addChatMessage('§e[快捷购买] 已从常用栏移除该商品。');
    } else {
      if (this.quickBuyIds.length >= 9) this.quickBuyIds.shift();
      this.quickBuyIds.push(itemId);
      if (window.game) window.game.addChatMessage('§a[快捷购买] 已加入常用栏！');
    }
    this.saveQuickBuy();
    this.renderCategoryItems();
  }

  getOwnedLockReason(item) {
    if (!item || !this.player) return null;
    if (item.type === 'armor') {
      const ranks = { none: 0, chain: 1, iron: 2, diamond: 3 };
      const cur = ranks[this.player.armorTier || 'none'] || 0;
      const target = ranks[item.tier] || 0;
      if (cur === target) return '✔ 已装备';
      if (cur > target) return '已有更高阶';
    }
    if (item.type === 'upgrade' && window.game && window.game.teamUpgrades && window.game.teamUpgrades.red) {
      const tu = window.game.teamUpgrades.red;
      if (item.upgradeKey === 'sharpness' && tu.sharpness >= 1) return '✔ 已满级';
      if (item.upgradeKey === 'protection' && tu.protection >= 1) return '✔ 已拥有';
      if (item.upgradeKey === 'protection2' && tu.protection >= 2) return '✔ 已满级';
      if (item.upgradeKey === 'forge' && tu.forge >= 2) return '✔ 已满级';
      if (item.upgradeKey === 'heal_pool' && tu.healPool) return '✔ 已启用';
      if (item.upgradeKey === 'trap' && tu.trap) return '✔ 已启用';
      if (item.upgradeKey === 'mining_fatigue' && tu.miningFatigue) return '✔ 已启用';
      if (item.upgradeKey === 'counter_trap' && tu.counterTrap) return '✔ 已启用';
    }
    return null;
  }

  getXpCost(item) {
    if (!item || item.costs) return 0;
    const p = item.price || 1;
    let lv = 1;
    if (item.currency === 'iron') lv = Math.max(1, Math.ceil(p / 16));
    else if (item.currency === 'gold') lv = Math.max(1, Math.ceil(p / 2));
    else if (item.currency === 'diamond') lv = Math.max(1, p);
    else lv = Math.max(2, Math.ceil(p * 1.5));
    return lv * 20;
  }

  renderCategoryItems() {
    const grid = document.getElementById('shop-items-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const isSurvival = (window.game && window.game.currentMode === 'survival_war');
    const sourceMap = isSurvival ? this.survivalRecipes : this.items;
    const resNames = {
      iron: '铁', gold: '金', diamond: '钻', emerald: '绿',
      wood: '木', cobble: '石', coal: '煤', apple: '苹果'
    };

    let items = [];
    if (this.currentCategory === 'quick_buy') {
      if (isSurvival) {
        items = sourceMap.weapons || [];
      } else {
        const allCatalog = [
          ...this.items.blocks, ...this.items.weapons, ...this.items.armor,
          ...this.items.tools, ...this.items.potions, ...this.items.utilities
        ];
        items = this.quickBuyIds
          .map(id => allCatalog.find(it => it.id === id))
          .filter(Boolean);
      }
    } else {
      items = sourceMap[this.currentCategory] || [];
    }

    this._renderedItems = items;

    if (items.length === 0 && isSurvival) {
      grid.innerHTML = '<div style="color:#aaa; padding:20px; grid-column: 1/-1; text-align:center;">生存战争模式请切换【武器】【盔甲】【工具】【方块】【道具】进行原版合成升级！</div>';
      return;
    }

    if (!isSurvival) {
      const tip = document.createElement('div');
      tip.style.cssText = 'grid-column:1/-1;font-size:12px;color:#94a3b8;text-align:center;margin-bottom:4px;';
      tip.innerText = this.currentCategory === 'quick_buy'
        ? '⚡ 按键盘 1~9 快速购买 · 右键卡片可移出快捷购买'
        : '💡 按键盘 1~9 快速购买 · 右键任意商品可加入/移出【快捷购买】';
      grid.appendChild(tip);
    }

    items.forEach((item, idx) => {
      const lockReason = this.getOwnedLockReason(item);
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.style.position = 'relative';
      if (lockReason) {
        card.style.opacity = '0.52';
        card.style.filter = 'grayscale(0.5)';
        card.style.cursor = 'not-allowed';
      }

      if (idx < 9) {
        const badge = document.createElement('span');
        badge.style.cssText = 'position:absolute;top:4px;left:6px;font-size:11px;font-weight:bold;color:#fbbf24;background:rgba(0,0,0,0.6);padding:1px 5px;border-radius:4px;';
        badge.innerText = String(idx + 1);
        card.appendChild(badge);
      }

      // Icon
      const icon = document.createElement('img');
      icon.className = 'card-icon';
      icon.src = TextureGenerator.generateItemDataURL(item.id);
      card.appendChild(icon);

      // Title
      const title = document.createElement('div');
      title.className = 'card-title';
      title.innerText = item.name;
      card.appendChild(title);

      // Price Tag or Lock Status
      const priceTag = document.createElement('div');
      if (lockReason) {
        priceTag.className = 'card-price';
        priceTag.style.color = '#4ade80';
        priceTag.innerText = lockReason;
      } else if (item.costs) {
        priceTag.className = 'card-price price-gold';
        priceTag.innerText = item.costs.map(c => `${c.amount}${resNames[c.res] || c.res}`).join(' + ');
      } else {
        priceTag.className = `card-price price-${item.currency}`;
        const currencyName =
          item.currency === 'iron' ? '铁锭' :
          item.currency === 'gold' ? '金锭' :
          item.currency === 'diamond' ? '钻石' : '绿宝石';
        const isXp = !!(window.game && typeof window.game.isXpMode === 'function' && window.game.isXpMode());
        const xpCost = isXp ? this.getXpCost(item) : 0;
        priceTag.innerText = isXp ? `${item.price} ${currencyName} · ✨${xpCost} XP` : `${item.price} ${currencyName}`;
      }
      card.appendChild(priceTag);

      // Click to purchase
      card.onclick = () => {
        if (lockReason) {
          if (window.game) window.game.addChatMessage(`§e[商店] ${item.name} ${lockReason}，无需重复购买！`);
          return;
        }
        this.buyItem(item);
      };

      // Right-click to toggle Quick Buy (non-upgrade, non-survival)
      if (!isSurvival && item.type !== 'upgrade') {
        card.oncontextmenu = e => {
          e.preventDefault();
          this.toggleQuickBuy(item.id);
        };
      }

      grid.appendChild(card);
    });
  }

  buyItem(item) {
    const resNames = {
      iron: '铁锭', gold: '金锭', diamond: '钻石', emerald: '绿宝石',
      wood: '木材', cobble: '圆石', coal: '煤炭', apple: '苹果'
    };

    if (item.costs) {
      for (const c of item.costs) {
        const have = this.player.resources[c.res] || 0;
        if (have < c.amount) {
          window.game.addChatMessage(`§c${resNames[c.res] || c.res}不足！还需要 ${c.amount - have} 个。`);
          return;
        }
      }
      for (const c of item.costs) {
        this.player.resources[c.res] -= c.amount;
      }
    } else {
      const userRes = this.player.resources[item.currency];
      const currencyName = resNames[item.currency] || '绿宝石';
      const isXp = !!(window.game && typeof window.game.isXpMode === 'function' && window.game.isXpMode());
      const xpCost = isXp ? this.getXpCost(item) : 0;
      if (userRes < item.price) {
        if (isXp && (this.player.xp || 0) >= xpCost) {
          this.player.xp = Math.max(0, (this.player.xp || 0) - xpCost);
          this.player.xpLevel = Math.floor(this.player.xp / 20);
          window.game.addChatMessage(`§a[经验商店] 消耗 ✨${xpCost} XP 兑换了 ${item.name}！`);
        } else {
          window.game.addChatMessage(`§c${currencyName}不足！还需要 ${item.price - userRes} 个${currencyName}${isXp ? `（或 ✨${xpCost} XP）` : ''}。`);
          return;
        }
      } else {
        this.player.resources[item.currency] -= item.price;
      }
    }
    window.soundManager.playBuy();

    // Grant item or upgrade
    if (item.type === 'survival_heal') {
      this.player.health = Math.min(this.player.maxHealth, this.player.health + (item.heal || 4));
      window.game.addChatMessage('§a吃下苹果，恢复了 4 点生命值！');
    } else if (item.type === 'survival_smelt') {
      this.player.resources[item.grantRes] = (this.player.resources[item.grantRes] || 0) + (item.grantAmount || 1);
      window.game.addChatMessage(`§a熔炼成功：获得 ${item.grantAmount} 个${resNames[item.grantRes] || item.grantRes}！`);
    } else if (item.type === 'upgrade') {
      const team = 'red';
      if (window.game && window.game.teamUpgrades && window.game.teamUpgrades[team]) {
        const tu = window.game.teamUpgrades[team];
        if (item.upgradeKey === 'sharpness') tu.sharpness = 1;
        else if (item.upgradeKey === 'protection') tu.protection = 1;
        else if (item.upgradeKey === 'protection2') tu.protection = 2;
        else if (item.upgradeKey === 'forge') tu.forge = 2;
        else if (item.upgradeKey === 'heal_pool') tu.healPool = true;
        else if (item.upgradeKey === 'trap') tu.trap = true;
        else if (item.upgradeKey === 'mining_fatigue') tu.miningFatigue = true;
        else if (item.upgradeKey === 'counter_trap') tu.counterTrap = true;
      }
      if (window.soundManager && typeof window.soundManager.playDing === 'function') {
        window.soundManager.playDing();
      }
      window.game.addChatMessage(`§b★ 团队升级成功：${item.name}！效果已向全队生效！`);
    } else if (item.type === 'armor') {
      this.player.armorTier = item.tier;
      window.game.addChatMessage(`§a成功装备 ${item.name}！防御力大幅提升！`);
    } else {
      const success = this.player.addItem({
        id: item.id,
        name: item.name,
        type: item.type,
        blockType: item.blockType,
        count: item.count || 1,
        damage: item.damage,
        bowType: item.bowType,
        potionType: item.potionType,
        duration: item.duration
      });

      if (success) {
        window.game.addChatMessage(`§a成功购买 ${item.name}！`);
        if (item.type === 'block') {
          const slotIdx = this.player.hotbar.findIndex(s => s && s.id === item.id);
          if (slotIdx !== -1) {
            window.game.addChatMessage(`§e[搭路提示] 按键盘数字键 ${slotIdx + 1} 切换到羊毛，长按右键朝边缘走即可连续搭路！`);
          }
        }
      } else {
        window.game.addChatMessage('§e快捷栏已满，物品已掉落！');
      }
    }

    if (this.isOpen) this.renderCategoryItems();
    this.player.updateHUD();
  }
}

window.ShopManager = ShopManager;
