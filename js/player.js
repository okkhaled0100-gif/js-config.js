// ============ اللاعب: الحركة + الكاميرا + تحكم اللمس ============
const Player = {
  mesh: null,
  camera: null,
  velY: 0,
  onGround: true,
  yaw: 0, pitch: 0.45,
  keys: {},
  joy: { active: false, id: null, x: 0, y: 0 },
  look: { active: false, id: null, lastX: 0, lastY: 0 },
  boostTime: 0,
  attackCd: 0,

  build(scene, canvas) {
    // جسم اللاعب
    this.mesh = BABYLON.MeshBuilder.CreateCapsule("player", {
      height: 2.4, radius: 0.55,
    }, scene);
    this.mesh.position.set(0, 1.2, 0);
    const pMat = new BABYLON.StandardMaterial("pMat", scene);
    pMat.diffuseColor = new BABYLON.Color3(0.9, 0.75, 0.2);
    this.mesh.material = pMat;

    // كاميرا شخص ثالث (نتحكم بها يدوياً)
    this.camera = new BABYLON.UniversalCamera("cam",
      new BABYLON.Vector3(0, 8, -12), scene);
    this.camera.minZ = 0.5;

    this._bindKeyboard();
    this._bindTouch(canvas);
  },

  // --- لوحة المفاتيح ---
  _bindKeyboard() {
    addEventListener("keydown", e => {
      this.keys[e.code] = true;
      if (e.code === "Space") this.tryJump();
      if (e.code === "KeyF") this.tryAttack();
    });
    addEventListener("keyup", e => this.keys[e.code] = false);
  },

  // --- تحكم اللمس: يسار = عصا حركة، يمين = تدوير كاميرا ---
  _bindTouch(canvas) {
    const stick = document.getElementById("stick");
    const stickBase = document.getElementById("joystick");

    canvas.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.clientX < innerWidth * 0.45 && e.pointerType !== "mouse") {
        if (!this.joy.active) {
          this.joy.active = true; this.joy.id = e.pointerId;
          stickBase.style.left = (e.clientX - 60) + "px";
          stickBase.style.top = (e.clientY - 60) + "px";
          stickBase.style.opacity = 1;
          this.joy.cx = e.clientX; this.joy.cy = e.clientY;
        }
      } else if (!this.look.active) {
        this.look.active = true; this.look.id = e.pointerId;
        this.look.lastX = e.clientX; this.look.lastY = e.clientY;
      }
    });

    addEventListener("pointermove", e => {
      if (this.joy.active && e.pointerId === this.joy.id) {
        let dx = e.clientX - this.joy.cx, dy = e.clientY - this.joy.cy;
        const len = Math.hypot(dx, dy), max = 50;
        if (len > max) { dx = dx / len * max; dy = dy / len * max; }
        this.joy.x = dx / max; this.joy.y = dy / max;
        stick.style.transform = `translate(${dx}px, ${dy}px)`;
      }
      if (this.look.active && e.pointerId === this.look.id) {
        this.yaw   += (e.clientX - this.look.lastX) * 0.006;
        this.pitch += (e.clientY - this.look.lastY) * 0.004;
        this.pitch = Math.max(0.12, Math.min(1.25, this.pitch));
        this.look.lastX = e.clientX; this.look.lastY = e.clientY;
      }
    });

    addEventListener("pointerup", e => {
      if (e.pointerId === this.joy.id) {
        this.joy.active = false; this.joy.x = 0; this.joy.y = 0;
        stick.style.transform = "translate(0,0)";
        stickBase.style.opacity = 0;
      }
      if (e.pointerId === this.look.id) this.look.active = false;
    });

    document.getElementById("btnJump")
      .addEventListener("pointerdown", () => this.tryJump());
    document.getElementById("btnAttack")
      .addEventListener("pointerdown", () => this.tryAttack());
  },

  tryJump() {
    if (!this.onGround || Game.over) return;
    const mult = this.boostTime > 0 ? CONFIG.CRYSTAL.BOOST_JUMP : 1;
    this.velY = CONFIG.PLAYER.JUMP * mult;
    this.onGround = false;
  },

  tryAttack() {
    if (this.attackCd > 0 || Game.over) return;
    this.attackCd = CONFIG.PLAYER.ATTACK_COOLDOWN;
    // وميض هجوم على جسم اللاعب
    const m = this.mesh.material;
    m.emissiveColor = new BABYLON.Color3(0.9, 0.8, 0.2);
    setTimeout(() => m.emissiveColor = BABYLON.Color3.Black(), 120);
    Monsters.playerAttack(this.mesh.position, this.mesh.getScene());
  },

  update(dt, t) {
    if (Game.over) return;
    const P = CONFIG.PLAYER;
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.boostTime = Math.max(0, this.boostTime - dt);

    // --- اتجاه الحركة (كيبورد أو عصا لمس) ---
    let ix = this.joy.x, iz = -this.joy.y;
    if (this.keys["KeyW"] || this.keys["ArrowUp"])    iz += 1;
    if (this.keys["KeyS"] || this.keys["ArrowDown"])  iz -= 1;
    if (this.keys["KeyA"] || this.keys["ArrowLeft"])  ix -= 1;
    if (this.keys["KeyD"] || this.keys["ArrowRight"]) ix += 1;
    const ilen = Math.hypot(ix, iz);
    if (ilen > 1) { ix /= ilen; iz /= ilen; }

    const speed = P.SPEED * (this.boostTime > 0 ? CONFIG.CRYSTAL.BOOST_SPEED : 1);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const pos = this.mesh.position;
    pos.x += (ix * cos + iz * sin) * speed * dt;
    pos.z += (iz * cos - ix * sin) * speed * dt;

    // حدود الجزيرة
    const half = CONFIG.MAP_SIZE / 2 - 4;
    pos.x = Math.max(-half, Math.min(half, pos.x));
    pos.z = Math.max(-half, Math.min(half, pos.z));

    // اتجاه جسم اللاعب نحو الحركة
    if (ilen > 0.1) this.mesh.rotation.y = Math.atan2(ix, iz) + this.yaw;

    // --- الجاذبية والقفز ---
    this.velY += P.GRAVITY * dt;
    pos.y += this.velY * dt;
    if (pos.y <= 1.2) { pos.y = 1.2; this.velY = 0; this.onGround = true; }

    // --- التقاط البلورات ---
    World.crystals.forEach(c => {
      if (c.taken) return;
      if (BABYLON.Vector3.Distance(pos, c.mesh.position) < CONFIG.CRYSTAL.PICK_RADIUS) {
        c.taken = true;
        c.mesh.dispose();
        this.boostTime = CONFIG.CRYSTAL.BOOST_TIME;
        Game.addScore(CONFIG.SCORE.CRYSTAL);
        UI.notify("⚡ بلورة طاقة! سرعة وقفز مضاعف");
      }
    });

    // --- الكاميرا خلف اللاعب ---
    const camDist = 13, camH = camDist * Math.sin(this.pitch);
    const camBack = camDist * Math.cos(this.pitch);
    this.camera.position.x = pos.x - Math.sin(this.yaw) * camBack;
    this.camera.position.z = pos.z - Math.cos(this.yaw) * camBack;
    this.camera.position.y = pos.y + camH;
    this.camera.setTarget(new BABYLON.Vector3(pos.x, pos.y + 2, pos.z));
  },
};