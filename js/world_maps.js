// Modular Bedwars Themed Map & Island Generators
(function () {
  if (typeof VoxelWorld === 'undefined') return;

  // --- Specialized Map Architecture Generators ---

  // Castle Square Fortress Keep (17x17)
  VoxelWorld.prototype.createSquareCastleBase = function (cx, cy, cz, team) {
    const half = 10;
    for (let x = -half; x <= half; x++) {
      for (let z = -half; z <= half; z++) {
        const wx = cx + x;
        const wz = cz + z;
        this.setBlock(wx, cy, wz, 'STONE_BRICK', false);
        // Foundation
        for (let d = 1; d <= 4; d++) {
          this.setBlock(wx, cy - d, wz, 'STONE', false);
        }
      }
    }

    // Standard Team Bed and Generator
    if (team === 'red') {
      this.setBlock(0, 1, 63, 'BED_RED', true, 'red');
      this.setBlock(0, 1, 62, 'BED_RED', true, 'red');
      this.setBlock(0, 0, 47, 'IRON_BLOCK', false);
    } else if (team === 'blue') {
      this.setBlock(0, 1, -63, 'BED_BLUE', true, 'blue');
      this.setBlock(0, 1, -62, 'BED_BLUE', true, 'blue');
      this.setBlock(0, 0, -47, 'IRON_BLOCK', false);
    } else if (team === 'green') {
      this.setBlock(63, 1, 0, 'BED_GREEN', true, 'green');
      this.setBlock(62, 1, 0, 'BED_GREEN', true, 'green');
      this.setBlock(47, 0, 0, 'IRON_BLOCK', false);
    } else if (team === 'yellow') {
      this.setBlock(-63, 1, 0, 'BED_YELLOW', true, 'yellow');
      this.setBlock(-62, 1, 0, 'BED_YELLOW', true, 'yellow');
      this.setBlock(-47, 0, 0, 'IRON_BLOCK', false);
    }

    // 4 Corner Towers (y+4 high)
    const corners = [[cx - 9, cz - 9], [cx + 9, cz - 9], [cx - 9, cz + 9], [cx + 9, cz + 9]];
    corners.forEach(([tx, tz]) => {
      for (let y = 1; y <= 4; y++) {
        this.setBlock(tx, cy + y, tz, 'STONE_BRICK', false);
      }
      this.setBlock(tx, cy + 5, tz, 'MOSSY_STONE_BRICK', false);
    });

    // Crenellated Outer Defense Walls (y+2)
    for (let i = -6; i <= 6; i += 2) {
      if (Math.abs(cz) > 20) {
        // Back wall
        this.setBlock(cx + i, cy + 1, cz + (cz > 0 ? 8 : -8), 'STONE_BRICK', false);
        this.setBlock(cx + i, cy + 2, cz + (cz > 0 ? 8 : -8), 'STONE_BRICK', false);
        // Side walls
        this.setBlock(cx - 8, cy + 1, cz + i, 'STONE_BRICK', false);
        this.setBlock(cx + 8, cy + 1, cz + i, 'STONE_BRICK', false);
      } else {
        this.setBlock(cx + (cx > 0 ? 8 : -8), cy + 1, cz + i, 'STONE_BRICK', false);
      }
    }

    // Back Archery Watchtower Platform (y+3)
    const backZ = cz + (cz > 0 ? 5 : -5);
    for (let x = -2; x <= 2; x++) {
      for (let y = 1; y <= 3; y++) {
        this.setBlock(cx + x, cy + y, backZ, 'STONE_BRICK', false);
      }
    }
  }

  // Castle Citadel Keep (Middle 18x18 with 4 massive y+7 towers and walkable ramparts)
  VoxelWorld.prototype.createCastleCitadelKeep = function (cx, cy, cz) {
    const half = 9;
    for (let x = -half; x <= half; x++) {
      for (let z = -half; z <= half; z++) {
        const dist = Math.hypot(x, z);
        if (dist <= 9.2) {
          this.setBlock(cx + x, cy, cz + z, 'STONE_BRICK', false);
          for (let d = 1; d <= 3; d++) {
            this.setBlock(cx + x, cy - d, cz + z, 'STONE', false);
          }
        }
      }
    }

    // Emerald generators inside keep courtyard
    this.setBlock(cx, cy + 1, cz + 4, 'EMERALD_BLOCK', false);
    this.setBlock(cx, cy + 1, cz - 4, 'EMERALD_BLOCK', false);

    // 4 Giant Corner Watchtowers (y+7 high)
    const towers = [[-5, -5], [5, -5], [-5, 5], [5, 5]];
    towers.forEach(([tx, tz]) => {
      for (let y = 1; y <= 6; y++) {
        this.setBlock(cx + tx, cy + y, cz + tz, 'STONE_BRICK', false);
        this.setBlock(cx + tx + 1, cy + y, cz + tz, 'STONE_BRICK', false);
      }
      this.setBlock(cx + tx, cy + 7, cz + tz, 'MOSSY_STONE_BRICK', false);
      this.setBlock(cx + tx + 1, cy + 7, cz + tz, 'MOSSY_STONE_BRICK', false);
    });

    // Walkable High-Ground Rampart Bridges (y+5) connecting towers + 2nd-Floor Emerald Pedestals
    for (let i = -4; i <= 4; i++) {
      this.setBlock(cx + i, cy + 5, cz - 5, 'OAK_PLANKS', false);
      this.setBlock(cx + i, cy + 5, cz + 5, 'OAK_PLANKS', false);
      this.setBlock(cx - 5, cy + 5, cz + i, 'OAK_PLANKS', false);
      this.setBlock(cx + 5, cy + 5, cz + i, 'OAK_PLANKS', false);
    }
    this.setBlock(cx, cy + 6, cz + 5, 'EMERALD_BLOCK', false);
    this.setBlock(cx, cy + 6, cz - 5, 'EMERALD_BLOCK', false);
    // Stone Brick stairs climbing from courtyard to 2nd-floor rampart
    for (let s = 1; s <= 4; s++) {
      this.setBlock(cx - 5 + s, cy + s, cz + 4, 'STONE_BRICK', false);
      this.setBlock(cx + 5 - s, cy + s, cz - 4, 'STONE_BRICK', false);
    }
  }

  // Nether Thrusting Spiked Peninsula Base (extends forward to z=24, shortening bridge gap)
  VoxelWorld.prototype.createThrustingNetherBase = function (cx, cy, cz, team) {
    const isZAxis = Math.abs(cz) > 20;

    if (isZAxis) {
      const zDir = cz > 0 ? 1 : -1;
      const startZ = cz + zDir * 7;
      const endZ = cz - zDir * 14; // extends 14 blocks forward towards mid!

      for (let z = Math.min(startZ, endZ); z <= Math.max(startZ, endZ); z++) {
        // Tapering width towards front
        const forwardProgress = (cz - z) * zDir;
        const width = forwardProgress > 6 ? 4 : 7;
        for (let x = -width; x <= width; x++) {
          this.setBlock(cx + x, cy, z, 'NETHERRACK', false);
          this.setBlock(cx + x, cy - 1, z, 'NETHER_BRICK', false);
          if (Math.abs(x) >= width - 1) {
            this.setBlock(cx + x, cy - 2, z, 'OBSIDIAN', false);
          }
        }
      }
    } else {
      // 4-team Green/Yellow X-axis
      const xDir = cx > 0 ? 1 : -1;
      const startX = cx + xDir * 7;
      const endX = cx - xDir * 14;
      for (let x = Math.min(startX, endX); x <= Math.max(startX, endX); x++) {
        const forwardProgress = (cx - x) * xDir;
        const width = forwardProgress > 6 ? 4 : 7;
        for (let z = -width; z <= width; z++) {
          this.setBlock(x, cy, cz + z, 'NETHERRACK', false);
          this.setBlock(x, cy - 1, cz + z, 'NETHER_BRICK', false);
        }
      }
    }

    // Standard Team Bed and Generator
    if (team === 'red') {
      this.setBlock(0, 1, 63, 'BED_RED', true, 'red');
      this.setBlock(0, 1, 62, 'BED_RED', true, 'red');
      this.setBlock(0, 0, 47, 'IRON_BLOCK', false);
    } else if (team === 'blue') {
      this.setBlock(0, 1, -63, 'BED_BLUE', true, 'blue');
      this.setBlock(0, 1, -62, 'BED_BLUE', true, 'blue');
      this.setBlock(0, 0, -47, 'IRON_BLOCK', false);
    } else if (team === 'green') {
      this.setBlock(63, 1, 0, 'BED_GREEN', true, 'green');
      this.setBlock(62, 1, 0, 'BED_GREEN', true, 'green');
      this.setBlock(47, 0, 0, 'IRON_BLOCK', false);
    } else if (team === 'yellow') {
      this.setBlock(-63, 1, 0, 'BED_YELLOW', true, 'yellow');
      this.setBlock(-62, 1, 0, 'BED_YELLOW', true, 'yellow');
      this.setBlock(-47, 0, 0, 'IRON_BLOCK', false);
    }

    // Nether Glowstone Lantern Pillars
    const pillars = [[cx - 4, cz - 4], [cx + 4, cz - 4], [cx - 4, cz + 4], [cx + 4, cz + 4]];
    pillars.forEach(([px, pz]) => {
      this.setBlock(px, cy + 1, pz, 'NETHER_BRICK', false);
      this.setBlock(px, cy + 2, pz, 'GLOWSTONE', false);
    });
  }

  // Nether Sacrificial Altar (Stepped 4-tier Pyramid with Obsidian Spires)
  VoxelWorld.prototype.createNetherAltarKeep = function (cx, cy, cz) {
    // 4-tier Stepped Pyramid
    for (let r = 8; r >= 2; r -= 2) {
      const stepY = (8 - r) / 2;
      for (let x = -r; x <= r; x++) {
        for (let z = -r; z <= r; z++) {
          this.setBlock(cx + x, cy + stepY, cz + z, 'NETHER_BRICK', false);
        }
      }
    }

    // Emerald generators on the Altar (Ground + 2nd-Floor Summit)
    this.setBlock(cx, cy + 3, cz + 2, 'EMERALD_BLOCK', false);
    this.setBlock(cx, cy + 3, cz - 2, 'EMERALD_BLOCK', false);
    this.setBlock(cx, cy + 4, cz, 'EMERALD_BLOCK', false);

    // 4 Obsidian Spires with Glowstone Beacons (y+6)
    const spires = [[-5, -5], [5, -5], [-5, 5], [5, 5]];
    spires.forEach(([sx, sz]) => {
      for (let y = 1; y <= 5; y++) {
        this.setBlock(cx + sx, cy + y, cz + sz, 'OBSIDIAN', false);
      }
      this.setBlock(cx + sx, cy + 6, cz + sz, 'GLOWSTONE', false);
    });
  }

  // End Realm: Triple-Shard Asteroid Cluster Base
  VoxelWorld.prototype.createAsteroidClusterEndBase = function (cx, cy, cz, team) {
    // 1. Central Oval Asteroid (housing Bed & Villager)
    for (let x = -7; x <= 7; x++) {
      for (let z = -7; z <= 7; z++) {
        const d = (x * x) / 49 + (z * z) / 49;
        if (d <= 1.0) {
          this.setBlock(cx + x, cy, cz + z, 'END_STONE', false);
          this.setBlock(cx + x, cy - 1, cz + z, 'OBSIDIAN', false);
        }
      }
    }

    // 2. Generator Shard Satellite (housing Iron/Gold Gen)
    const isZAxis = Math.abs(cz) > 20;
    const genOffsetX = !isZAxis ? (cx > 0 ? -9 : 9) : 0;
    const genOffsetZ = isZAxis ? (cz > 0 ? -9 : 9) : 0;
    for (let x = -4; x <= 4; x++) {
      for (let z = -4; z <= 4; z++) {
        if (x * x + z * z <= 16) {
          this.setBlock(cx + genOffsetX + x, cy, cz + genOffsetZ + z, 'END_STONE', false);
          this.setBlock(cx + genOffsetX + x, cy - 1, cz + genOffsetZ + z, 'PURPUR', false);
        }
      }
    }

    // Stepping stones connecting shards
    if (isZAxis) {
      this.setBlock(cx, cy, cz + (genOffsetZ > 0 ? 5 : -5), 'PURPUR', false);
    } else {
      this.setBlock(cx + (genOffsetX > 0 ? 5 : -5), cy, cz, 'PURPUR', false);
    }

    // Standard Team Bed and Generator
    if (team === 'red') {
      this.setBlock(0, 1, 63, 'BED_RED', true, 'red');
      this.setBlock(0, 1, 62, 'BED_RED', true, 'red');
      this.setBlock(0, 0, 47, 'IRON_BLOCK', false);
    } else if (team === 'blue') {
      this.setBlock(0, 1, -63, 'BED_BLUE', true, 'blue');
      this.setBlock(0, 1, -62, 'BED_BLUE', true, 'blue');
      this.setBlock(0, 0, -47, 'IRON_BLOCK', false);
    } else if (team === 'green') {
      this.setBlock(63, 1, 0, 'BED_GREEN', true, 'green');
      this.setBlock(62, 1, 0, 'BED_GREEN', true, 'green');
      this.setBlock(47, 0, 0, 'IRON_BLOCK', false);
    } else if (team === 'yellow') {
      this.setBlock(-63, 1, 0, 'BED_YELLOW', true, 'yellow');
      this.setBlock(-62, 1, 0, 'BED_YELLOW', true, 'yellow');
      this.setBlock(-47, 0, 0, 'IRON_BLOCK', false);
    }

    // Purpur & Obsidian Obelisks on perimeter
    this.setBlock(cx - 5, cy + 1, cz - 4, 'PURPUR', false);
    this.setBlock(cx - 5, cy + 2, cz - 4, 'OBSIDIAN', false);
    this.setBlock(cx + 5, cy + 1, cz - 4, 'PURPUR', false);
    this.setBlock(cx + 5, cy + 2, cz - 4, 'OBSIDIAN', false);
  }

  // End City Spire Keep with y+8 Obsidian Monolith
  VoxelWorld.prototype.createEndCitySpireKeep = function (cx, cy, cz) {
    for (let x = -8; x <= 8; x++) {
      for (let z = -8; z <= 8; z++) {
        const dist = Math.hypot(x, z);
        if (dist <= 8.5) {
          this.setBlock(cx + x, cy, cz + z, 'END_STONE', false);
          this.setBlock(cx + x, cy - 1, cz + z, 'PURPUR', false);
          this.setBlock(cx + x, cy - 2, cz + z, 'OBSIDIAN', false);
        }
      }
    }

    // Emerald generators on Floating Star Platforms
    this.setBlock(cx, cy + 2, cz + 4, 'EMERALD_BLOCK', false);
    this.setBlock(cx, cy + 2, cz - 4, 'EMERALD_BLOCK', false);

    // Colossal Central Obsidian Monolith (y+8 high!)
    for (let y = 1; y <= 8; y++) {
      this.setBlock(cx, cy + y, cz, 'OBSIDIAN', false);
      this.setBlock(cx + 1, cy + y, cz, 'OBSIDIAN', false);
      this.setBlock(cx, cy + y, cz + 1, 'OBSIDIAN', false);
      this.setBlock(cx + 1, cy + y, cz + 1, 'OBSIDIAN', false);
    }

    // 4 Floating Purpur Corner Spires + Vertical Jump Pads
    const corners = [[-5, -5], [5, -5], [-5, 5], [5, 5]];
    corners.forEach(([tx, tz]) => {
      for (let y = 1; y <= 5; y++) {
        this.setBlock(cx + tx, cy + y, cz + tz, 'PURPUR', false);
      }
      this.setBlock(cx + tx, cy + 6, cz + tz, 'OBSIDIAN', false);
    });
    // Aerial Purpur Stepping Platforms at y+3 + 2nd-Floor Sky-Deck at y+4
    const pads = [[0, 6], [0, -6], [6, 0], [-6, 0]];
    pads.forEach(([px, pz]) => {
      this.setBlock(cx + px, cy + 3, cz + pz, 'PURPUR', false);
      this.setBlock(cx + px + (px === 0 ? 1 : 0), cy + 3, cz + pz + (pz === 0 ? 1 : 0), 'PURPUR', false);
    });
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) continue;
        this.setBlock(cx + dx, cy + 4, cz + dz, 'PURPUR', false);
      }
    }
    this.setBlock(cx + 3, cy + 5, cz, 'EMERALD_BLOCK', false);
    this.setBlock(cx - 3, cy + 5, cz, 'EMERALD_BLOCK', false);
    for (let s = 1; s <= 4; s++) {
      this.setBlock(cx, cy + s, cz + 7 - s, 'PURPUR', false);
    }
  }

  // Floating circular island generator with customized theme blocks & stalactite base
  VoxelWorld.prototype.createThemedIsland = function (cx, cy, cz, radius, topBlock = 'GRASS', subBlock = 'DIRT', bottomBlock = 'STONE') {
    topBlock = topBlock || 'GRASS';
    subBlock = subBlock || 'DIRT';
    bottomBlock = bottomBlock || 'STONE';

    // 1. Solid surface layer at cy
    for (let x = -radius; x <= radius; x++) {
      for (let z = -radius; z <= radius; z++) {
        if (x * x + z * z <= radius * radius) {
          this.setBlock(cx + x, cy, cz + z, topBlock, false);
        }
      }
    }

    // 2. Solid sub-surface layer at cy - 1 to cy - 2
    for (let y = 1; y <= 2; y++) {
      const r = radius - 0.5;
      for (let x = -radius; x <= radius; x++) {
        for (let z = -radius; z <= radius; z++) {
          if (x * x + z * z <= r * r) {
            this.setBlock(cx + x, cy - y, cz + z, subBlock, false);
          }
        }
      }
    }

    // 3. Inverted cone stalactite base down to bottom (optimized outer crust)
    const depth = Math.max(3, Math.min(6, Math.floor(radius * 0.6)));
    for (let y = 3; y <= depth; y++) {
      const r = Math.max(1.0, radius * (1.0 - (y - 2) / (depth - 1)));
      const innerR = Math.max(0, r - 1.4);
      for (let x = -radius; x <= radius; x++) {
        for (let z = -radius; z <= radius; z++) {
          const d2 = x * x + z * z;
          if (d2 <= r * r && (d2 >= innerR * innerR || y === depth || y === 3)) {
            this.setBlock(cx + x, cy - y, cz + z, bottomBlock, false);
          }
        }
      }
    }
  }

  // Floating middle emerald island with theme support and grand center pavilion
  VoxelWorld.prototype.createThemedMiddleIsland = function (cx, cy, cz, radius = 14, theme = {}, mapType = 'boogie') {
    const top = theme.midTop || 'GRASS';
    const sub = theme.midSub || 'DIRT';
    const bottom = theme.midBottom || 'STONE';

    this.createThemedIsland(cx, cy, cz, radius, top, sub, bottom);

    // 4 Emerald Generator pedestals (7 blocks away in 4 cardinal directions)
    this.setBlock(cx, cy + 1, cz + 7, 'EMERALD_BLOCK', false);
    this.setBlock(cx, cy + 1, cz - 7, 'EMERALD_BLOCK', false);
    this.setBlock(cx + 7, cy + 1, cz, 'EMERALD_BLOCK', false);
    this.setBlock(cx - 7, cy + 1, cz, 'EMERALD_BLOCK', false);

    // Grand Gazebo Pavilion structure
    const pillars = [[-5, -5], [5, -5], [-5, 5], [5, 5]];
    pillars.forEach(([px, pz]) => {
      for (let y = 1; y <= 4; y++) {
        this.setBlock(cx + px, cy + y, cz + pz, 'OAK_WOOD', false);
      }
    });

    // 7x7 Wooden Roof
    for (let rx = -3; rx <= 3; rx++) {
      for (let rz = -3; rz <= 3; rz++) {
        this.setBlock(cx + rx, cy + 5, cz + rz, 'OAK_PLANKS', false);
      }
    }

    // Center Gold trophy monument + 2nd-Floor Gazebo Roof Emerald Pedestal & Stairs
    this.setBlock(cx, cy + 1, cz, 'GOLD_BLOCK', false);
    this.setBlock(cx, cy + 2, cz, 'GLOWSTONE', false);
    this.setBlock(cx, cy + 6, cz, 'EMERALD_BLOCK', false);
    for (let s = 1; s <= 5; s++) {
      this.setBlock(cx + 4, cy + s, cz + 6 - s, 'OAK_PLANKS', false);
    }
  }

  VoxelWorld.prototype.createThemedDiamondIsland = function (cx, cy, cz, radius = 7, theme = {}, mapType = 'boogie') {
    const top = theme.diaTop || 'GRASS';
    const sub = theme.diaSub || 'DIRT';
    const bottom = theme.diaBottom || 'STONE';
    this.createThemedIsland(cx, cy, cz, radius, top, sub, bottom);

    // Elevated Central Diamond Generator pedestal
    this.setBlock(cx, cy + 1, cz, 'DIAMOND_BLOCK', false);

    // 4 Corner Decorative Watchposts
    const posts = [[-4, -4], [4, -4], [-4, 4], [4, 4]];
    posts.forEach(([px, pz]) => {
      let bType = 'OAK_WOOD';
      if (mapType === 'castle') bType = 'STONE_BRICK';
      else if (mapType === 'nether') bType = 'NETHER_BRICK';
      else if (mapType === 'end') bType = 'PURPUR';
      else if (mapType === 'ice') bType = 'PACKED_ICE';
      else if (mapType === 'desert') bType = 'SANDSTONE';
      else if (mapType === 'mushroom') bType = 'MUSHROOM_RED';
      this.setBlock(cx + px, cy + 1, cz + pz, bType, false);
      this.setBlock(cx + px, cy + 2, cz + pz, bType, false);
    });
  }

  VoxelWorld.prototype.placeStandardTeamBedAndGen = function (team) {
    if (team === 'red') {
      this.setBlock(0, 1, 63, 'BED_RED', true, 'red');
      this.setBlock(0, 1, 62, 'BED_RED', true, 'red');
      this.setBlock(0, 0, 47, 'IRON_BLOCK', false);
    } else if (team === 'blue') {
      this.setBlock(0, 1, -63, 'BED_BLUE', true, 'blue');
      this.setBlock(0, 1, -62, 'BED_BLUE', true, 'blue');
      this.setBlock(0, 0, -47, 'IRON_BLOCK', false);
    } else if (team === 'green') {
      this.setBlock(63, 1, 0, 'BED_GREEN', true, 'green');
      this.setBlock(62, 1, 0, 'BED_GREEN', true, 'green');
      this.setBlock(47, 0, 0, 'IRON_BLOCK', false);
    } else if (team === 'yellow') {
      this.setBlock(-63, 1, 0, 'BED_YELLOW', true, 'yellow');
      this.setBlock(-62, 1, 0, 'BED_YELLOW', true, 'yellow');
      this.setBlock(-47, 0, 0, 'IRON_BLOCK', false);
    }
  };

  // 5. Glacier Peaks (极地冰原): Packed Ice Speedways + Broken Natural Ice Bridges
  VoxelWorld.prototype.generateIceMap = function (mode) {
    const theme = {
      diaTop: 'SNOW', diaSub: 'PACKED_ICE', diaBottom: 'STONE'
    };
    const buildIceBase = (cx, cz, team) => {
      this.createThemedIsland(cx, 0, cz, 12, 'SNOW', 'PACKED_ICE', 'STONE');
      // Packed-ice speed strip down the center of each base
      for (let i = -8; i <= 8; i++) {
        if (Math.abs(cz) > 20) this.setBlock(cx, 0, cz + i, 'PACKED_ICE', false);
        else this.setBlock(cx + i, 0, cz, 'PACKED_ICE', false);
      }
      // Corner ice spikes
      [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([ox, oz]) => {
        for (let y = 1; y <= 3; y++) this.setBlock(cx + ox, y, cz + oz, 'PACKED_ICE', false);
      });
      this.placeStandardTeamBedAndGen(team);
    };

    buildIceBase(0, 56, 'red');
    buildIceBase(0, -56, 'blue');

    // Central Glacier Keep with Packed-Ice Ring & Spire
    this.createThemedIsland(0, 0, 0, 14, 'SNOW', 'PACKED_ICE', 'STONE');
    for (let x = -11; x <= 11; x++) {
      for (let z = -11; z <= 11; z++) {
        const d = Math.hypot(x, z);
        if (d >= 7 && d <= 10) this.setBlock(x, 0, z, 'PACKED_ICE', false);
      }
    }
    this.setBlock(0, 1, 7, 'EMERALD_BLOCK', false);
    this.setBlock(0, 1, -7, 'EMERALD_BLOCK', false);
    this.setBlock(7, 1, 0, 'EMERALD_BLOCK', false);
    this.setBlock(-7, 1, 0, 'EMERALD_BLOCK', false);
    for (let y = 1; y <= 6; y++) {
      this.setBlock(0, y, 0, 'PACKED_ICE', false);
      if (y <= 3) {
        this.setBlock(1, y, 0, 'PACKED_ICE', false);
        this.setBlock(-1, y, 0, 'PACKED_ICE', false);
      }
    }
    this.setBlock(0, 7, 0, 'GLOWSTONE', false);
    // 2nd-Floor Glacier Balcony at y+4 with Packed Ice stairs
    for (let bx = -3; bx <= 3; bx++) {
      for (let bz = -3; bz <= 3; bz++) {
        if (Math.abs(bx) === 0 && Math.abs(bz) === 0) continue;
        this.setBlock(bx, 4, bz, 'PACKED_ICE', false);
      }
    }
    this.setBlock(0, 5, 3, 'EMERALD_BLOCK', false);
    this.setBlock(0, 5, -3, 'EMERALD_BLOCK', false);
    for (let s = 1; s <= 4; s++) {
      this.setBlock(4, s, 6 - s, 'PACKED_ICE', false);
    }

    // Broken natural ice bridge stubs extending from mid toward bases/sides (leaving 6-block gaps)
    for (let i = 15; i <= 25; i++) {
      this.setBlock(0, 0, i, 'PACKED_ICE', false);
      this.setBlock(0, 0, -i, 'PACKED_ICE', false);
    }

    if (mode === '4teams') {
      buildIceBase(56, 0, 'green');
      buildIceBase(-56, 0, 'yellow');
      this.createThemedDiamondIsland(38, 0, 38, 7, theme, 'ice');
      this.createThemedDiamondIsland(38, 0, -38, 7, theme, 'ice');
      this.createThemedDiamondIsland(-38, 0, 38, 7, theme, 'ice');
      this.createThemedDiamondIsland(-38, 0, -38, 7, theme, 'ice');
      this.bedStatus = { red: true, blue: true, green: true, yellow: true };
    } else {
      this.createThemedDiamondIsland(42, 0, 0, 7, theme, 'ice');
      this.createThemedDiamondIsland(-42, 0, 0, 7, theme, 'ice');
      this.bedStatus = { red: true, blue: true, green: false, yellow: false };
    }
  };

  // 6. Desert Temple (沙漠神殿): Sandstone Obelisks + Hollow Pyramid Treasure Room
  VoxelWorld.prototype.generateDesertMap = function (mode) {
    const theme = {
      diaTop: 'SAND', diaSub: 'SANDSTONE', diaBottom: 'SANDSTONE'
    };
    const buildDesertBase = (cx, cz, team) => {
      this.createThemedIsland(cx, 0, cz, 12, 'SAND', 'SANDSTONE', 'STONE');
      // Sandstone obelisks
      [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([ox, oz]) => {
        for (let y = 1; y <= 4; y++) this.setBlock(cx + ox, y, cz + oz, 'SANDSTONE', false);
        this.setBlock(cx + ox, 5, cz + oz, 'GOLD_BLOCK', false);
      });
      this.placeStandardTeamBedAndGen(team);
    };

    buildDesertBase(0, 56, 'red');
    buildDesertBase(0, -56, 'blue');

    // Central Hollow Sandstone Pyramid at (0,0,0) with wide 5x4 cardinal archways
    this.createThemedIsland(0, 0, 0, 14, 'SAND', 'SANDSTONE', 'STONE');
    for (let layer = 1; layer <= 7; layer++) {
      const r = 9 - layer;
      for (let x = -r; x <= r; x++) {
        for (let z = -r; z <= r; z++) {
          const onShell = (Math.abs(x) === r || Math.abs(z) === r || layer === 7);
          if (!onShell) continue;
          // Wide 5-block cardinal archways (|x|<=2 or |z|<=2) for layers 1..4 so bots & players never jam
          const isDoor = layer <= 4 && ((Math.abs(x) <= 2 && Math.abs(z) === r) || (Math.abs(z) <= 2 && Math.abs(x) === r));
          if (!isDoor) {
            this.setBlock(x, layer, z, layer === 7 ? 'GOLD_BLOCK' : 'SANDSTONE', false);
          }
        }
      }
    }
    this.setBlock(0, 1, 0, 'GOLD_BLOCK', false);
    this.setBlock(0, 2, 0, 'GLOWSTONE', false);
    this.setBlock(0, 1, 7, 'EMERALD_BLOCK', false);
    this.setBlock(0, 1, -7, 'EMERALD_BLOCK', false);
    this.setBlock(7, 1, 0, 'EMERALD_BLOCK', false);
    this.setBlock(-7, 1, 0, 'EMERALD_BLOCK', false);
    // 2nd-Floor Pyramid Terrace Emeralds at y+5 (accessible via stepped pyramid shell)
    this.setBlock(0, 5, 4, 'EMERALD_BLOCK', false);
    this.setBlock(0, 5, -4, 'EMERALD_BLOCK', false);

    if (mode === '4teams') {
      buildDesertBase(56, 0, 'green');
      buildDesertBase(-56, 0, 'yellow');
      this.createThemedDiamondIsland(38, 0, 38, 7, theme, 'desert');
      this.createThemedDiamondIsland(38, 0, -38, 7, theme, 'desert');
      this.createThemedDiamondIsland(-38, 0, 38, 7, theme, 'desert');
      this.createThemedDiamondIsland(-38, 0, -38, 7, theme, 'desert');
      this.bedStatus = { red: true, blue: true, green: true, yellow: true };
    } else {
      this.createThemedDiamondIsland(42, 0, 0, 7, theme, 'desert');
      this.createThemedDiamondIsland(-42, 0, 0, 7, theme, 'desert');
      this.bedStatus = { red: true, blue: true, green: false, yellow: false };
    }
  };

  // 7. Mushroom Wonderland (蘑菇奇境): Mycelium Islands + Climbable Giant Mushroom Canopies
  VoxelWorld.prototype.createGiantMushroom = function (cx, cy, cz, stemH = 5, capR = 3) {
    for (let y = 1; y <= stemH; y++) {
      this.setBlock(cx, cy + y, cz, 'MUSHROOM_STEM', false);
    }
    for (let x = -capR; x <= capR; x++) {
      for (let z = -capR; z <= capR; z++) {
        if (Math.abs(x) === capR && Math.abs(z) === capR) continue;
        this.setBlock(cx + x, cy + stemH + 1, cz + z, 'MUSHROOM_RED', false);
      }
    }
  };

  VoxelWorld.prototype.generateMushroomMap = function (mode) {
    const theme = {
      diaTop: 'MYCELIUM', diaSub: 'DIRT', diaBottom: 'STONE'
    };
    const buildMushroomBase = (cx, cz, team) => {
      this.createThemedIsland(cx, 0, cz, 12, 'MYCELIUM', 'DIRT', 'STONE');
      this.createGiantMushroom(cx - 5, 0, cz + (cz > 0 ? 4 : -4), 4, 2);
      this.createGiantMushroom(cx + 5, 0, cz + (cz > 0 ? 4 : -4), 4, 2);
      this.placeStandardTeamBedAndGen(team);
    };

    buildMushroomBase(0, 56, 'red');
    buildMushroomBase(0, -56, 'blue');

    // Central Mycelium Island with Dual-Tier Giant Mushrooms + 2nd-Floor Canopy Emerald & Stairs
    this.createThemedIsland(0, 0, 0, 14, 'MYCELIUM', 'DIRT', 'STONE');
    this.createGiantMushroom(0, 0, 0, 6, 4);
    this.createGiantMushroom(-6, 0, -6, 4, 2);
    this.createGiantMushroom(6, 0, 6, 4, 2);
    this.setBlock(0, 8, 0, 'EMERALD_BLOCK', false);
    for (let s = 1; s <= 7; s++) {
      this.setBlock(4, s, 8 - s, 'MUSHROOM_STEM', false);
    }
    this.setBlock(0, 1, 7, 'EMERALD_BLOCK', false);
    this.setBlock(0, 1, -7, 'EMERALD_BLOCK', false);
    this.setBlock(7, 1, 0, 'EMERALD_BLOCK', false);
    this.setBlock(-7, 1, 0, 'EMERALD_BLOCK', false);

    if (mode === '4teams') {
      buildMushroomBase(56, 0, 'green');
      buildMushroomBase(-56, 0, 'yellow');
      this.createThemedDiamondIsland(38, 0, 38, 7, theme, 'mushroom');
      this.createThemedDiamondIsland(38, 0, -38, 7, theme, 'mushroom');
      this.createThemedDiamondIsland(-38, 0, 38, 7, theme, 'mushroom');
      this.createThemedDiamondIsland(-38, 0, -38, 7, theme, 'mushroom');
      this.bedStatus = { red: true, blue: true, green: true, yellow: true };
    } else {
      this.createThemedDiamondIsland(42, 0, 0, 7, theme, 'mushroom');
      this.createThemedDiamondIsland(-42, 0, 0, 7, theme, 'mushroom');
      this.bedStatus = { red: true, blue: true, green: false, yellow: false };
    }
  };

  VoxelWorld.prototype.createIsland = function (cx, cy, cz, radius, team) {
    this.createThemedIsland(cx, cy, cz, radius, 'GRASS', 'DIRT', 'STONE');
  }

  VoxelWorld.prototype.createMiddleIsland = function (cx, cy, cz, radius) {
    this.createThemedMiddleIsland(cx, cy, cz, radius, {}, 'boogie');
  }

  VoxelWorld.prototype.createDiamondIsland = function (cx, cy, cz, radius) {
    this.createThemedDiamondIsland(cx, cy, cz, radius, {}, 'boogie');
  }

})();
