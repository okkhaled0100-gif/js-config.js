// ============ كونغ: العملاق المتحرك على المسار الثابت ============
const Kong = {
  root: null,
  legL: null, legR: null,
  wpIndex: 0,
  stompTimer: 0,
  walkPhase: 0,

  build(scene) {
    this.root = new BABYLON.TransformNode("kongRoot", scene);
    const p0 = CONFIG.KONG.PATH[0];
    this.root.position.set(p0[0], 0, p0[1]);

    const fur = new BABYLON.StandardMaterial("kongFur", scene);
    fur.diffuseColor = new BABYLON.Color3(0.16, 0.12, 0.10);
    const skin = new BABYLON.StandardMaterial("kongSkin", scene);
    skin.diffuseColor = new BABYLON.Color3(0.35, 0.26, 0.20);

    // الجذع
    const torso = BABYLON.MeshBuilder.CreateBox("kTorso", {
      width: 10, height: 14, depth: 7,
    }, scene);
    torso.position.y = 19;
    torso.material = fur;
    torso.parent = this.root;

    // الرأس
    const head = BABYLON.MeshBuilder.CreateBox("kHead", {
      width: 5.5, height: 5, depth: 5,
    }, scene);
    head.position.y = 29;
    head.material = fur;
    head.parent = this.root;
    const face = BABYLON.MeshBuilder.CreateBox("kFace", {
      width: 4, height: 3, depth: 0.6,
    }, scene);
    face.position.set(0, 28.5, 2.6);
    face.material = skin;
    face.parent = this.root;

    // الذراعان
    for (const side of [-1, 1]) {
      const arm = BABYLON.MeshBuilder.CreateBox("kArm", {
        width: 2.8, height: 13, depth: 2.8,
      }, scene);
      arm.position.set(side * 6.8, 17, 0);
      arm.material = fur;
      arm.parent = this.root;
    }

    // الساقان (تتحرّكان عند المشي)
    this.legL = BABYLON.MeshBuilder.CreateBox("kLegL", {
      width: 3.2, height: 12, depth: 3.5,
    }, scene);
    this.legL.position.set(-2.6, 6, 0);
    this.legL.material = fur;
    this.legL.parent = this.root;

    this.legR = this.legL.clone("kLegR");
    this.legR.position.x = 2.6;

    // هالة تحذير حمراء تحت كونغ (نطاق الدهس)
    const ring = BABYLON.MeshBuilder.CreateDisc("kRing", {
      radius: CONFIG.KONG.STOMP_RADIUS, tessellation: 40,
    }, scene);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    const rMat = new BABYLON.StandardMaterial("kRingMat", scene);
    rMat.diffuseColor = new BABYLON.Color3(0.8, 0.1, 0.1);
    rMat.emissiveColor = new BABYLON.Color3(0.5, 0.05, 0.05);
    rMat.alpha = 0.25;
    ring.material = rMat;
    ring.parent = this.root;
  },

  update(dt, scene, playerPos, onStompHit) {
    const K = CONFIG.KONG;
    const pos = this.root.position;

    // --- الحركة نحو نقطة المسار الحالية ---
    const wp = K.PATH[this.wpIndex];
    const dx = wp[0] - pos.x, dz = wp[1] - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 4) {
      this.wpIndex = (this.wpIndex + 1) % K.PATH.length; // مسار دائري مغلق
    } else {
      pos.x += (dx / dist) * K.SPEED * dt;
      pos.z += (dz / dist) * K.SPEED * dt;
      // الالتفاف نحو اتجاه الحركة بسلاسة
      const target = Math.atan2(dx, dz);
      let diff = target - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.root.rotation.y += diff * Math.min(1, dt * 3);
    }

    // --- حركة المشي (تأرجح الساقين + اهتزاز الجسم) ---
    this.walkPhase += dt * 4;
    const swing = Math.sin(this.walkPhase) * 0.35;
    this.legL.rotation.x = swing;
    this.legR.rotation.x = -swing;
    this.root.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.8;

    // --- الدهس الدوري ---
    this.stompTimer += dt;
    if (this.stompTimer >= K.STOMP_INTERVAL) {
      this.stompTimer = 0;
      this._stompFX(scene);
      const d = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
      if (d < K.STOMP_RADIUS && playerPos.y < 6) {
        onStompHit(K.STOMP_DAMAGE); // إصابة اللاعب
      }
    }

    // --- تدمير المعسكرات القريبة ---
    World.camps.forEach(c => {
      if (!c.destroyed &&
          Math.hypot(c.x - pos.x, c.z - pos.z) < K.CAMP_DESTROY_RADIUS) {
        World.destroyCamp(c, scene);
        Monsters.spawnAtCamp(c, scene);
        UI.notify("💥 كونغ دمّر " + c.name + "! وحوش الميكا خرجت");
      }
    });
  },

  // موجة غبار عند الدهس
  _stompFX(scene) {
    const ps = new BABYLON.ParticleSystem("stomp", 120, scene);
    ps.particleTexture = new BABYLON.Texture(
      "https://cdn.babylonjs.com/assets/textures/flare.png", scene);
    ps.emitter = this.root.position.clone();
    ps.minEmitBox = new BABYLON.Vector3(-4, 0, -4);
    ps.maxEmitBox = new BABYLON.Vector3(4, 1, 4);
    ps.color1 = new BABYLON.Color4(0.55, 0.5, 0.4, 0.9);
    ps.color2 = new BABYLON.Color4(0.35, 0.3, 0.25, 0.6);
    ps.minSize = 1; ps.maxSize = 3;
    ps.minLifeTime = 0.3; ps.maxLifeTime = 0.8;
    ps.emitRate = 300;
    ps.direction1 = new BABYLON.Vector3(-6, 2, -6);
    ps.direction2 = new BABYLON.Vector3(6, 4, 6);
    ps.gravity = new BABYLON.Vector3(0, -9, 0);
    ps.start();
    ps.targetStopDuration = 0.25;
    ps.disposeOnStop = true;
  },
};