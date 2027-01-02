/* RimWorld raid points prototype core — community-edited RimWorld Wiki
 * anchors plus our own interpolation assumptions; see the wealth pages.
 * Plain browser + CommonJS module so the same functions can be unit-tested in Node.
 */
(function (root) {
  "use strict";

  var THREAT_SCALE_PRESETS = Object.freeze({
    peaceful: 0.10,
    "community-builder": 0.30,
    "adventure-story": 0.60,
    "strive-to-survive": 1.00,
    "blood-and-dust": 1.55,
    "losing-is-fun": 2.20
  });

  var LIMITS = Object.freeze({
    wealthMin: 0,
    wealthMax: 5000000,
    colonistsMin: 0,
    colonistsMax: 80,
    threatScaleMin: 0,
    threatScaleMax: 5,
    daysMin: 0,
    adaptionMin: 0.4,
    adaptionMax: 1.47,
    raidPointsMin: 35,
    raidPointsMax: 10000
  });

  function checkFinite(name, value) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError(name + "必须是数字。");
    }
    return value;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  // Storyteller Wealth = Items + Creatures + Buildings * 0.50.
  function storytellerWealth(items, creatures, buildings) {
    items = checkFinite("物品财富", items);
    creatures = checkFinite("生物财富", creatures);
    buildings = checkFinite("建筑财富", buildings);
    if (items < 0 || creatures < 0 || buildings < 0) throw new RangeError("财富不能是负数。");
    return items + creatures + buildings * 0.5;
  }

  // RimWorld Wiki (community-edited) Raid points -> Wealth points chart.
  function wealthPoints(storytellerWealthValue) {
    var w = checkFinite("叙事者财富", storytellerWealthValue);
    if (w < 0) throw new RangeError("叙事者财富不能是负数。");
    if (w <= 14000) return 0;
    if (w <= 400000) return (w - 14000) * (2400 / 386000);
    if (w <= 700000) return 2400 + (w - 400000) * (1200 / 300000);
    if (w <= 1000000) return 3600 + (w - 700000) * (600 / 300000);
    return 4200;
  }

  // Pawn points per effective healthy adult free colonist at a given Storyteller Wealth.
  // 0..10k: 15; 10k..400k: 15 + (w - 10k)/3120; 400k..1M: 140 + (w-400k)/10000; >=1M: 200.
  // The prototype accepts an "effective colonist count" instead of trying to model slaves,
  // children, health bars, mechs or animals automatically.
  function colonistPawnPointsEach(w) {
    if (w <= 10000) return 15;
    if (w <= 400000) return 15 + (w - 10000) / 3120;
    if (w <= 1000000) return 140 + (w - 400000) / 10000;
    return 200;
  }

  function humanPawnPoints(w, effectiveColonists) {
    effectiveColonists = checkFinite("有效殖民者数", effectiveColonists);
    if (effectiveColonists < 0) throw new RangeError("有效殖民者数不能是负数。");
    return colonistPawnPointsEach(w) * effectiveColonists;
  }

  // RimWorld Wiki: <=10 days is 0.7; 40+ days is 1.0. Prototype uses linear interpolation
  // between those published anchor points for 10..40 days.
  function startingFactor(daysPassed) {
    var d = checkFinite("游戏天数", daysPassed);
    if (d < 0) throw new RangeError("游戏天数不能是负数。");
    if (d <= 10) return 0.7;
    if (d >= 40) return 1;
    return 0.7 + (d - 10) * (0.3 / 30);
  }

  function calculate(input) {
    var items = checkFinite("物品财富", input.items);
    var creatures = checkFinite("生物财富", input.creatures);
    var buildings = checkFinite("建筑财富", input.buildings);
    var effectiveColonists = checkFinite("有效殖民者数", input.effectiveColonists);
    var threatScale = checkFinite("威胁倍率", input.threatScale);
    var daysPassed = checkFinite("游戏天数", input.daysPassed);
    var adaptionFactor = checkFinite("适应因子", input.adaptionFactor);

    if (items < 0 || creatures < 0 || buildings < 0) throw new RangeError("财富不能是负数。");
    if (effectiveColonists < 0) throw new RangeError("有效殖民者数不能是负数。");
    if (threatScale < 0 || threatScale > 5) throw new RangeError("威胁倍率必须在 0 到 5 之间（0%–500%）。");
    if (daysPassed < 0) throw new RangeError("游戏天数不能是负数。");
    if (adaptionFactor < 0.4 || adaptionFactor > 1.47) throw new RangeError("适应因子的原型范围是 0.4–1.47。");

    var sw = storytellerWealth(items, creatures, buildings);
    var wp = wealthPoints(sw);
    var perColonist = colonistPawnPointsEach(sw);
    var pp = humanPawnPoints(sw, effectiveColonists);
    var sf = startingFactor(daysPassed);
    var raw = (wp + pp) * threatScale * sf * adaptionFactor;
    var capped = clamp(raw, LIMITS.raidPointsMin, LIMITS.raidPointsMax);
    return {
      inputs: { items: items, creatures: creatures, buildings: buildings, effectiveColonists: effectiveColonists, threatScale: threatScale, daysPassed: daysPassed, adaptionFactor: adaptionFactor },
      storytellerWealth: sw,
      wealthPoints: wp,
      perColonistPawnPoints: perColonist,
      pawnPoints: pp,
      startingFactor: sf,
      baseRaw: raw,
      raidPoints: capped,
      wasMinClamped: raw < LIMITS.raidPointsMin,
      wasMaxClamped: raw > LIMITS.raidPointsMax
    };
  }

  var Core = {
    THREAT_SCALE_PRESETS: THREAT_SCALE_PRESETS,
    LIMITS: LIMITS,
    storytellerWealth: storytellerWealth,
    wealthPoints: wealthPoints,
    colonistPawnPointsEach: colonistPawnPointsEach,
    humanPawnPoints: humanPawnPoints,
    startingFactor: startingFactor,
    calculate: calculate
  };

  if (typeof module !== "undefined" && module.exports) module.exports = Core;
  root.RaidPointsCore = Core;
})(typeof globalThis !== "undefined" ? globalThis : this);
