// ============ الملف الرئيسي: المحرك + حلقة اللعبة + HUD ============
const UI = {
  hpFill: null, scoreEl: null, boostEl: null, noticeEl: null,
  kongWarn: null, _noticeTimer: null,

  init() {
    this.hpFill  = document.getElementById("hpFill");
    this.scoreEl = document.getElementById("score");
    this.boostEl = document.getElementById("boost");
    this.noticeEl = document.getElementById("notice");
    this.kongWarn = document.getElementById("kongWarn");
  },

  setHP(hp) {
    const pct = Math.max(0, hp);
    this.hpFill.style.width = pct + "%";
    this.hpFill.style.background =
      pct > 50 ? "#3ddc84" : pct > 25 ? "#f0a020" : "#e5484d";
  },

  notify(msg) {
    this.noticeEl.textContent = msg;
    this.noticeEl.classList.add("show");
    clearTimeout(this._noticeTimer);
    this._noticeTimer = setTimeout(
      () => this.noticeEl.classList.remove("show"), 2600);
  },
};

const Game = {
  hp: CONFIG.PLAYER.HP,
  score: 0,
  over: false,
  scene: null,

  addScore(n) {
    this.score += n;
    UI.scoreEl.textContent = this.score;
  },

  heal(n) {
    this.hp = Math.min(CONFIG.PLAYER.HP, this.hp + n);
    UI.setHP(this.hp);
  },

  damage(n) {
    if (this.over) return;
    this.hp -= n;
    UI.setHP(this.hp);
    // اهتزاز شاشة
    document.body.classList.add("shake");
    setTimeout(() => document.body.classList.remove("shake"), 300);
    if (this.hp <= 0) this.end();
  },

  end() {
    this.over = true;
    document.getElementById("finalScore").textContent = this.score;
    document.getElementById("gameOver").classList.add("show");
  },
};

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game");
  const engine = new BABYLON.Engine(canvas, true, { adaptToDeviceRatio: true });
  const scene = new BABYLON.Scene(engine);
  Game.scene = scene;

  // سماء وضباب استوائي
  scene.clearColor = new BABYLON.Color4(0.55, 0.75, 0.9, 1);
  scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
  scene.fogStart = 90;
  scene.fogEnd = 260;
  scene.fogColor = new BABYLON.Color3(0.6, 0.78, 0.85);

  // إضاءة
  const hemi = new BABYLON.HemisphericLight("hemi",
    new BABYLON.Vector3(0.3, 1, 0.2), scene);
  hemi.intensity = 0.9;
  const sun = new BABYLON.DirectionalLight("sun",
    new BABYLON.Vector3(-0.5, -1, 0.4), scene);
  sun.intensity = 0.6;

  // بناء كل شيء
  UI.init();
  World.build(scene);
  Kong.build(scene);
  Player.build(scene, canvas);

  // زر البدء
  document.getElementById("btnStart").addEventListener("click", () => {
    document.getElementById("intro").classList.remove("show");
  });
  document.getElementById("btnRestart").addEventListener("click", () => {
    location.reload();
  });

  // حلقة اللعبة
  let time = 0;
  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    time += dt;

    Player.update(dt, time);
    Kong.update(dt, scene, Player.mesh.position, dmg => {
      Game.damage(dmg);
      UI.notify("🦶 كونغ داسك!");
    });
    Monsters.update(dt, scene, Player.mesh.position, dmg => Game.damage(dmg));
    World.update(time);

    // تحذير اقتراب كونغ + مؤشر البلورة
    const dKong = BABYLON.Vector3.Distance(
      Player.mesh.position, Kong.root.position);
    UI.kongWarn.classList.toggle("show", dKong < 35 && !Game.over);
    UI.boostEl.classList.toggle("show", Player.boostTime > 0);
    if (Player.boostTime > 0)
      UI.boostEl.textContent = "⚡ " + Player.boostTime.toFixed(1);

    scene.render();
  });

  addEventListener("resize", () => engine.resize());
});