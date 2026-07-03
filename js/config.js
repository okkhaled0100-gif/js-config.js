// ============ إعدادات اللعبة العامة ============
const CONFIG = {
  MAP_SIZE: 360,            // طول ضلع الجزيرة

  // ---- اللاعب ----
  PLAYER: {
    HP: 100,
    SPEED: 11,
    JUMP: 9,
    GRAVITY: -24,
    ATTACK_RANGE: 7,
    ATTACK_DAMAGE: 50,
    ATTACK_COOLDOWN: 0.6,
  },

  // ---- كونغ ----
  KONG: {
    SPEED: 6.5,
    STOMP_RADIUS: 10,       // نطاق الدهس حول قدميه
    STOMP_DAMAGE: 40,
    STOMP_INTERVAL: 2.2,    // كل كم ثانية يدوس
    CAMP_DESTROY_RADIUS: 18,
    // مسار ثابت (Waypoints) يلف حول الجزيرة ويمر على المعسكرات
    PATH: [
      [-120, -120], [0, -140], [120, -110], [140, 0],
      [110, 120], [0, 140], [-130, 110], [-140, -10],
    ],
  },

  // ---- معسكرات أبيكس ----
  CAMPS: [
    { x: -120, z: -115, name: "معسكر الشاطئ" },
    { x:  125, z: -105, name: "معسكر الغابة" },
    { x:  115, z:  118, name: "معسكر النهر"  },
    { x: -125, z:  112, name: "معسكر التلال" },
  ],

  // ---- وحوش الميكا ----
  MONSTER: {
    HP: 100,
    SPEED: 8.5,
    DAMAGE: 15,
    HIT_COOLDOWN: 1.0,      // فاصل ضرب اللاعب
    TRIGGER_RADIUS: 28,     // منطقة الاستشعار حول المعسكر المدمر
    PER_CAMP: 2,
  },

  // ---- بلورات الطاقة ----
  CRYSTAL: {
    COUNT: 14,
    BOOST_SPEED: 1.8,
    BOOST_JUMP: 1.6,
    BOOST_TIME: 8,          // ثوانٍ
    PICK_RADIUS: 3,
  },

  // ---- النقاط ----
  SCORE: { CRYSTAL: 10, MONSTER: 30, LOOT: 50 },
};