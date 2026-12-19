(function () {
  "use strict";
  var C = window.RaidPointsCore;
  if (!C) return;
  var $ = function (id) { return document.getElementById(id); };
  if (!$("rpcItemsNumber")) return;
  var isEn = (document.documentElement.lang || "").toLowerCase().indexOf("en") === 0;
  var locale = isEn ? "en-US" : "zh-CN";
  var nf0 = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  var nf1 = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  var nf2 = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  var defaults = { items: 50000, buildings: 0, colonists: 10, threatPct: 100, days: 60, adaption: 1 };

  function val(id) { var n = Number($(id).value); return Number.isFinite(n) ? n : 0; }
  function setText(id, s) { $(id).textContent = s; }
  function writeNumbers(values) {
    $("rpcItemsNumber").value = values.items; $("rpcItemsRange").value = Math.min(values.items, 2000000);
    $("rpcBuildingsNumber").value = values.buildings; $("rpcBuildingsRange").value = Math.min(values.buildings, 2000000);
    $("rpcColonistsNumber").value = values.colonists; $("rpcColonistsRange").value = Math.min(values.colonists, 30);
    $("rpcThreatScalePct").value = values.threatPct; $("rpcThreatScaleRange").value = values.threatPct;
    $("rpcDaysNumber").value = values.days; $("rpcDaysRange").value = Math.min(values.days, 120);
    $("rpcAdaptionNumber").value = values.adaption; $("rpcAdaptionRange").value = values.adaption;
  }
  function markDifficulty(pct) {
    var matched = "custom";
    for (var k in C.THREAT_SCALE_PRESETS) {
      if (Math.abs(C.THREAT_SCALE_PRESETS[k] * 100 - pct) < 0.00001) { matched = k; break; }
    }
    $("rpcDifficulty").value = matched;
  }
  var compareRows = [
    { key: "Colonist", make: function (input) { return Object.assign({}, input, { effectiveColonists: input.effectiveColonists + 1 }); } },
    { key: "Items", make: function (input) { return Object.assign({}, input, { items: input.items + 10000 }); } },
    { key: "Building", make: function (input) { return Object.assign({}, input, { buildings: input.buildings + 10000 }); } }
  ];
  function clearCompare() {
    for (var i = 0; i < compareRows.length; i++) {
      var k = compareRows[i].key;
      setText("rpcCmp" + k + "New", "—"); setText("rpcCmp" + k + "Delta", "—"); setText("rpcCmp" + k + "Pct", "");
      $("rpcCmp" + k + "Delta").parentElement.classList.remove("zero");
    }
  }
  function renderCompare(input, base) {
    for (var i = 0; i < compareRows.length; i++) {
      var row = compareRows[i], k = row.key;
      try {
        var next = C.calculate(row.make(input));
        var delta = next.raidPoints - base.raidPoints;
        var rounded = Math.round(delta);
        var pct = base.raidPoints > 0 ? delta / base.raidPoints * 100 : 0;
        setText("rpcCmp" + k + "New", "≈ " + nf0.format(Math.round(next.raidPoints)));
        setText("rpcCmp" + k + "Delta", rounded > 0 ? "+" + nf0.format(rounded) : rounded < 0 ? "−" + nf0.format(Math.abs(rounded)) : "±0");
        setText("rpcCmp" + k + "Pct", (pct >= 0 ? "+" : "−") + nf1.format(Math.abs(pct)) + "%");
        $("rpcCmp" + k + "Delta").parentElement.classList.toggle("zero", rounded === 0);
      } catch (e) { setText("rpcCmp" + k + "New", "—"); setText("rpcCmp" + k + "Delta", "—"); setText("rpcCmp" + k + "Pct", ""); }
    }
  }
  function render() {
    try {
      var input = {
        items: val("rpcItemsNumber"), creatures: 0, buildings: val("rpcBuildingsNumber"),
        effectiveColonists: val("rpcColonistsNumber"), threatScale: val("rpcThreatScalePct") / 100,
        daysPassed: val("rpcDaysNumber"), adaptionFactor: val("rpcAdaptionNumber")
      };
      var r = C.calculate(input);
      $("rpcError").classList.remove("visible");
      var estimate = Math.round(r.raidPoints);
      setText("rpcRaidPoints", "≈ " + nf0.format(estimate));
      setText("rpcRawValue", isEn ? "Uncapped: " + nf1.format(r.baseRaw) + " points" : "封顶前 " + nf1.format(r.baseRaw) + " 点");
      var note = "";
      if (r.wasMaxClamped) note = isEn ? "At the 10,000 cap; adding more won't raise it further" : "已碰到 10,000 上限，继续增加不会线性变强";
      else if (r.wasMinClamped) note = isEn ? "Floored at the 35-point minimum" : "已触发 35 点下限";
      setText("rpcCapNotice", note);
      $("rpcMeterFill").style.width = Math.max(0, Math.min(100, r.raidPoints / 100)).toFixed(2) + "%";
      setText("rpcSw", nf0.format(r.storytellerWealth));
      setText("rpcSwNote", isEn ? "Items + creatures + buildings × 0.5" : "物品 + 生物 + 建筑 × 0.5");
      setText("rpcWp", nf1.format(r.wealthPoints));
      setText("rpcPp", nf1.format(r.pawnPoints));
      setText("rpcPer", isEn ? "Each effective colonist " + nf2.format(r.perColonistPawnPoints) : "每名有效殖民者 " + nf2.format(r.perColonistPawnPoints));
      setText("rpcSum", nf1.format(r.wealthPoints + r.pawnPoints));
      setText("rpcVDifficulty", "×" + nf2.format(r.inputs.threatScale) + (isEn ? " (" : "（") + nf0.format(r.inputs.threatScale * 100) + "%" + (isEn ? ")" : "）"));
      setText("rpcVStarting", "×" + nf2.format(r.startingFactor));
      setText("rpcVStartNote", isEn ? "Day " + nf0.format(r.inputs.daysPassed) : "第 " + nf0.format(r.inputs.daysPassed) + " 天");
      setText("rpcVAdaption", "×" + nf2.format(r.inputs.adaptionFactor));
      setText("rpcVFinal", "≈ " + nf0.format(estimate));
      renderCompare(input, r);
    } catch (e) {
      $("rpcError").textContent = isEn ? "Input is outside the supported range. Wealth and colonist count cannot be negative, threat scale must be 0–500%, and adaption factor must be 0.4–1.47." : "输入超出模型范围：" + (e && e.message ? e.message : e);
      $("rpcError").classList.add("visible");
      setText("rpcRaidPoints", "—"); setText("rpcRawValue", isEn ? "Invalid input" : "输入无效"); setText("rpcCapNotice", ""); setText("rpcVFinal", "—");
      $("rpcMeterFill").style.width = "0%";
      clearCompare();
    }
  }
  function pair(numberId, rangeId) {
    $(rangeId).addEventListener("input", function () { $(numberId).value = $(rangeId).value; render(); });
    $(numberId).addEventListener("input", function () {
      var n = val(numberId); $(rangeId).value = Math.max(Number($(rangeId).min), Math.min(Number($(rangeId).max), n)); render();
    });
  }
  pair("rpcItemsNumber", "rpcItemsRange");
  pair("rpcBuildingsNumber", "rpcBuildingsRange");
  pair("rpcColonistsNumber", "rpcColonistsRange");
  pair("rpcDaysNumber", "rpcDaysRange");
  pair("rpcThreatScalePct", "rpcThreatScaleRange");
  pair("rpcAdaptionNumber", "rpcAdaptionRange");
  $("rpcDifficulty").addEventListener("change", function () {
    var k = $("rpcDifficulty").value;
    if (C.THREAT_SCALE_PRESETS[k] !== undefined) {
      var pct = Math.round(C.THREAT_SCALE_PRESETS[k] * 10000) / 100;
      $("rpcThreatScalePct").value = pct; $("rpcThreatScaleRange").value = pct; render();
    }
  });
  $("rpcThreatScalePct").addEventListener("input", function () { markDifficulty(val("rpcThreatScalePct")); });
  $("rpcThreatScaleRange").addEventListener("input", function () { markDifficulty(val("rpcThreatScalePct")); });
  $("rpcReset").addEventListener("click", function () { writeNumbers(defaults); $("rpcDifficulty").value = "strive-to-survive"; render(); });
  writeNumbers(defaults);
  $("rpcDifficulty").value = "strive-to-survive";
  render();
})();
