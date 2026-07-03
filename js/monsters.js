// ============ وحوش الميكا + الغنائم ============
const Monsters = {
  list: [],
  loot: [],

  // إنشاء وحوش عند معسكر مدمر (تبقى خاملة حتى يدخل اللاعب منطقة الاستشعار)
  spawnAtCamp(camp, scene) {
    if (camp.monstersSpawned) return;
    camp.monstersSpawned = true;

    const bodyMat = new BABYLON.StandardMaterial("mBody", scene);
    bodyMat.diffuseColor = new BABYLON.Color3(0.25, 0.27, 0.32);
    const eyeMat = new BABYLON.StandardMaterial("mEye", scene);
    eyeMat.emissiveColor = new BABYLON.Color3(1, 0.15, 0.1);

    for (let i = 0; i < CONFIG.MONSTER.PER_CAMP; i++) {
      const root = new BABYLON.TransformNode("mecha", scene);
      root.position.set(camp.x + (i * 8 - 4), 0, camp.z + 6);

      const body = BABYLON.MeshBuilder.CreateBox("mB", {
        width: 3, height: 3.5, depth: 2.2,
      }, scene);
      body.position.y = 3.2;
      body.material = bodyMat;
      body.parent = root;

      const eye = BABYLON.MeshBuilder.CreateSphere("mE", { diameter: 0.9 }, scene);
      eye.position.set(0, 4, 1.2);
      eye.material = eyeMat;
      eye.parent = root;

      for (const s of [-1, 1]) {
        const leg = BABYLON.MeshBuilder.CreateBox("mL", {
          width: 0.9, height: 2.6, depth: 0.9,
        }, scene);
        leg.position.set(s * 0.9, 1.3, 0);
        leg.material = bodyMat;
        leg.parent = root;
      }

      this.list.push({
        root, camp,
        hp: CONFIG.MONSTER.HP,
        state: "idle",          // idle → chase
        hitCd: 0,
        dead: false,
      });
    }
  },

  update(dt, scene, playerPos, onHitPlayer) {
    const M = CONFIG.MONSTER;

    this.list.forEach(m => {
      if (m.dead) return;
      const pos = m.root.position;
      const dToPlayer = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
      m.hitCd = Math.max(0, m.hitCd - dt);

      // منطقة الاستشعار: يبدأ المطاردة عند اقتراب اللاعب من المعسكر
      if (m.state === "idle") {
        const dCamp = Math.hypot(playerPos.x - m.camp.x, playerPos.z - m.camp.z);
        if (dCamp < M.TRIGGER_RADIUS) {
          m.state = "chase";
          UI.notify("⚠️ وحش ميكا رصدك!");
        }
        return;
      }

      // مطاردة اللاعب (تتبع مباشر)
      if (dToPlayer > 2.2) {
        const dx = (playerPos.x - pos.x) / dToPlayer;
        const dz = (playerPos.z - pos.z) / dToPlayer;
        pos.x += dx * M.SPEED * dt;
        pos.z += dz * M.SPEED * dt;
        m.root.rotation.y = Math.atan2(dx, dz);
      } else if (m.hitCd <= 0) {
        m.hitCd = M.HIT_COOLDOWN;
        onHitPlayer(M.DAMAGE); // ضرب اللاعب عند الالتحام
      }
    });

    // التقاط الغنائم
    this.loot.forEach(l => {
      if (l.taken) return;
      l.mesh.rotation.y += 0.05;
      const d = Math.hypot(playerPos.x - l.mesh.position.x,
                           playerPos.z - l.mesh.position.z);
      if (d < 2.5) {
        l.taken = true;
        l.mesh.dispose();
        Game.addScore(CONFIG.SCORE.LOOT);
        Game.heal(20);
        UI.notify("🎁 غنيمة! ‎+50 نقطة و +20 صحة");
      }
    });
  },

  // هجوم اللاعب: يضرب أقرب وحش داخل المدى
  playerAttack(playerPos, scene) {
    let hitAny = false;
    this.list.forEach(m => {
      if (m.dead) return;
      const pos = m.root.position;
      const d = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
      if (d < CONFIG.PLAYER.ATTACK_RANGE) {
        hitAny = true;
        m.hp -= CONFIG.PLAYER.ATTACK_DAMAGE;
        m.state = "chase";
        // وميض إصابة
        m.root.getChildMeshes().forEach(c => {
          const old = c.material;
          const flash = old.clone("f");
          flash.emissiveColor = new BABYLON.Color3(1, 1, 1);
          c.material = flash;
          setTimeout(() => { if (!c.isDisposed()) c.material = old; }, 90);
        });
        if (m.hp <= 0) this._kill(m, scene);
      }
    });
    return hitAny;
  },

  _kill(m, scene) {
    m.dead = true;
    const pos = m.root.position.clone();
    m.root.dispose();
    Game.addScore(CONFIG.SCORE.MONSTER);
    UI.notify("🤖 دمّرت وحش ميكا! ‎+30 نقطة");

    // إسقاط صندوق غنائم ذهبي
    const box = BABYLON.MeshBuilder.CreateBox("loot", { size: 1.4 }, scene);
    box.position.set(pos.x, 0.8, pos.z);
    const lMat = new BABYLON.StandardMaterial("lootMat", scene);
    lMat.diffuseColor = new BABYLON.Color3(0.85, 0.65, 0.15);
    lMat.emissiveColor = new BABYLON.Color3(0.35, 0.25, 0.05);
    box.material = lMat;
    this.loot.push({ mesh: box, taken: false });
  },
};