// ============ بناء بيئة سانهوك الاستوائية ============
const World = {
  camps: [],
  crystals: [],

  build(scene) {
    const S = CONFIG.MAP_SIZE;

    // --- الأرض (عشب استوائي) ---
    const ground = BABYLON.MeshBuilder.CreateGround("ground", {
      width: S, height: S, subdivisions: 2,
    }, scene);
    const gMat = new BABYLON.StandardMaterial("gMat", scene);
    gMat.diffuseColor = new BABYLON.Color3(0.20, 0.42, 0.18);
    gMat.specularColor = BABYLON.Color3.Black();
    ground.material = gMat;
    ground.checkCollisions = true;

    // --- بحر يحيط بالجزيرة ---
    const sea = BABYLON.MeshBuilder.CreateGround("sea", {
      width: S * 3, height: S * 3,
    }, scene);
    sea.position.y = -0.6;
    const sMat = new BABYLON.StandardMaterial("sMat", scene);
    sMat.diffuseColor = new BABYLON.Color3(0.05, 0.32, 0.48);
    sMat.specularColor = new BABYLON.Color3(0.2, 0.3, 0.35);
    sea.material = sMat;

    this._buildTrees(scene);
    this._buildCamps(scene);
    this._buildCrystals(scene);
  },

  // --- أشجار استوائية خفيفة (Instances) ---
  _buildTrees(scene) {
    const trunk = BABYLON.MeshBuilder.CreateCylinder("trunk", {
      height: 6, diameterTop: 0.5, diameterBottom: 0.9,
    }, scene);
    const tMat = new BABYLON.StandardMaterial("tMat", scene);
    tMat.diffuseColor = new BABYLON.Color3(0.36, 0.24, 0.12);
    trunk.material = tMat;

    const leaves = BABYLON.MeshBuilder.CreateSphere("leaves", {
      diameter: 5.5, segments: 6,
    }, scene);
    const lMat = new BABYLON.StandardMaterial("lMat", scene);
    lMat.diffuseColor = new BABYLON.Color3(0.10, 0.34, 0.12);
    leaves.material = lMat;
    leaves.position.y = 6.5;
    leaves.scaling.y = 0.7;

    trunk.position.y = 3;
    const tree = BABYLON.Mesh.MergeMeshes(
      [trunk, leaves], true, true, undefined, false, true
    );
    tree.isVisible = false;

    // توزيع شبه عشوائي ثابت (Seeded)
    let seed = 42;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const half = CONFIG.MAP_SIZE / 2 - 15;
    for (let i = 0; i < 90; i++) {
      const x = (rnd() * 2 - 1) * half;
      const z = (rnd() * 2 - 1) * half;
      // إبعاد الأشجار عن المعسكرات ومركز الخريطة
      if (Math.hypot(x, z) < 20) continue;
      if (CONFIG.CAMPS.some(c => Math.hypot(x - c.x, z - c.z) < 25)) continue;
      const inst = tree.createInstance("tree" + i);
      inst.position.set(x, 0, z);
      const s = 0.8 + rnd() * 0.8;
      inst.scaling.set(s, s, s);
      inst.rotation.y = rnd() * Math.PI * 2;
    }
  },

  // --- معسكرات أبيكس (خيام + أبراج) ---
  _buildCamps(scene) {
    const tentMat = new BABYLON.StandardMaterial("tentMat", scene);
    tentMat.diffuseColor = new BABYLON.Color3(0.75, 0.55, 0.20);
    const towerMat = new BABYLON.StandardMaterial("towerMat", scene);
    towerMat.diffuseColor = new BABYLON.Color3(0.45, 0.45, 0.5);
    const ruinMat = new BABYLON.StandardMaterial("ruinMat", scene);
    ruinMat.diffuseColor = new BABYLON.Color3(0.15, 0.13, 0.12);

    CONFIG.CAMPS.forEach((c, i) => {
      const root = new BABYLON.TransformNode("camp" + i, scene);
      root.position.set(c.x, 0, c.z);
      const parts = [];

      // 3 خيام (مناشير)
      for (let t = 0; t < 3; t++) {
        const tent = BABYLON.MeshBuilder.CreateCylinder("tent", {
          height: 8, diameter: 5, tessellation: 3,
        }, scene);
        tent.rotation.z = Math.PI / 2;
        tent.rotation.y = (t * 2.1) + 0.4;
        tent.position.set(Math.cos(t * 2.1) * 7, 2.2, Math.sin(t * 2.1) * 7);
        tent.scaling.y = 0.55;
        tent.material = tentMat;
        tent.parent = root;
        parts.push(tent);
      }
      // برج مراقبة
      const tower = BABYLON.MeshBuilder.CreateBox("tower", {
        width: 2.5, depth: 2.5, height: 12,
      }, scene);
      tower.position.y = 6;
      tower.material = towerMat;
      tower.parent = root;
      parts.push(tower);

      this.camps.push({
        ...c, root, parts, ruinMat,
        destroyed: false, monstersSpawned: false,
      });
    });
  },

  // --- تدمير معسكر (استبدال بحطام + جزيئات) ---
  destroyCamp(camp, scene) {
    camp.destroyed = true;
    camp.parts.forEach(p => {
      p.scaling.y *= 0.22;
      p.position.y *= 0.22;
      p.rotation.x += (Math.random() - 0.5) * 0.8;
      p.material = camp.ruinMat;
    });
    // انفجار جزيئات (غبار ونار)
    const ps = new BABYLON.ParticleSystem("boom", 400, scene);
    ps.particleTexture = new BABYLON.Texture(
      "https://cdn.babylonjs.com/assets/textures/flare.png", scene);
    ps.emitter = new BABYLON.Vector3(camp.x, 4, camp.z);
    ps.minEmitBox = new BABYLON.Vector3(-6, 0, -6);
    ps.maxEmitBox = new BABYLON.Vector3(6, 4, 6);
    ps.color1 = new BABYLON.Color4(1, 0.55, 0.1, 1);
    ps.color2 = new BABYLON.Color4(0.4, 0.35, 0.3, 0.8);
    ps.minSize = 0.8; ps.maxSize = 3.5;
    ps.minLifeTime = 0.4; ps.maxLifeTime = 1.4;
    ps.emitRate = 500;
    ps.direction1 = new BABYLON.Vector3(-4, 8, -4);
    ps.direction2 = new BABYLON.Vector3(4, 14, 4);
    ps.gravity = new BABYLON.Vector3(0, -12, 0);
    ps.start();
    ps.targetStopDuration = 0.7;
    ps.disposeOnStop = true;
  },

  // --- بلورات الطاقة الزرقاء ---
  _buildCrystals(scene) {
    const cMat = new BABYLON.StandardMaterial("cMat", scene);
    cMat.diffuseColor = new BABYLON.Color3(0.15, 0.65, 1);
    cMat.emissiveColor = new BABYLON.Color3(0.1, 0.5, 0.9);

    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const half = CONFIG.MAP_SIZE / 2 - 30;

    for (let i = 0; i < CONFIG.CRYSTAL.COUNT; i++) {
      const mesh = BABYLON.MeshBuilder.CreatePolyhedron("crystal" + i, {
        type: 1, size: 1.1,
      }, scene);
      mesh.material = cMat;
      mesh.position.set((rnd() * 2 - 1) * half, 1.6, (rnd() * 2 - 1) * half);
      this.crystals.push({ mesh, taken: false, baseY: 1.6, phase: rnd() * 6 });
    }
  },

  // دوران وتموّج البلورات
  update(t) {
    this.crystals.forEach(c => {
      if (c.taken) return;
      c.mesh.rotation.y += 0.03;
      c.mesh.position.y = c.baseY + Math.sin(t * 2 + c.phase) * 0.35;
    });
  },
};