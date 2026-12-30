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
  var shareParams = {
    items: "rpc_items", buildings: "rpc_buildings", colonists: "rpc_colonists",
    threatPct: "rpc_threat", days: "rpc_days", adaption: "rpc_adaption"
  };
  var shareKeys = Object.keys(shareParams);
  var shareLimits = {
    items: [0, 5000000], buildings: [0, 5000000], colonists: [0, 80],
    threatPct: [0, 500], days: [0, 9999], adaption: [0.4, 1.47]
  };
  var lastShare = null;
  var usageTracked = false;
  var toolName = "raid_points_calculator";
  var eventLanguage = isEn ? "en" : "zh-CN";

  function track(eventName) {
    if (typeof window.gtag !== "function") return;
    window.gtag("event", eventName, {
      content_language: eventLanguage,
      tool_name: toolName,
      // Share links contain calculator inputs. Never send them as GA page_location.
      page_location: window.location.origin + window.location.pathname
    });
  }
  function markUsed() {
    if (usageTracked) return;
    usageTracked = true;
    track("calculator_use");
  }

  function val(id) { var n = Number($(id).value); return Number.isFinite(n) ? n : 0; }
  function setText(id, s) { $(id).textContent = s; }
  function readInput() {
    return {
      items: val("rpcItemsNumber"), creatures: 0, buildings: val("rpcBuildingsNumber"),
      effectiveColonists: val("rpcColonistsNumber"), threatScale: val("rpcThreatScalePct") / 100,
      daysPassed: val("rpcDaysNumber"), adaptionFactor: val("rpcAdaptionNumber")
    };
  }
  function stateValues() {
    return {
      items: val("rpcItemsNumber"), buildings: val("rpcBuildingsNumber"),
      colonists: val("rpcColonistsNumber"), threatPct: val("rpcThreatScalePct"),
      days: val("rpcDaysNumber"), adaption: val("rpcAdaptionNumber")
    };
  }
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
  function readSharedState() {
    var params = new URLSearchParams(window.location.search);
    var values = Object.assign({}, defaults), found = false, invalid = [];
    for (var i = 0; i < shareKeys.length; i++) {
      var key = shareKeys[i], name = shareParams[key];
      if (!params.has(name)) continue;
      found = true;
      var raw = params.get(name);
      var num = raw === null || raw.trim() === "" ? NaN : Number(raw);
      if (!Number.isFinite(num) || num < shareLimits[key][0] || num > shareLimits[key][1]) invalid.push(key);
      else values[key] = num;
    }
    if (found) {
      for (var j = 0; j < shareKeys.length; j++) {
        if (!params.has(shareParams[shareKeys[j]]) && invalid.indexOf(shareKeys[j]) < 0) invalid.push(shareKeys[j]);
      }
    }
    return { found: found, values: values, invalid: invalid };
  }
  function buildShareUrl(values) {
    var u = new URL(window.location.href);
    for (var i = 0; i < shareKeys.length; i++) {
      var key = shareKeys[i];
      u.searchParams.set(shareParams[key], String(values[key]));
    }
    u.hash = "raid-calculator";
    return u.href;
  }
  function writeAddress(values) {
    try {
      var u = new URL(window.location.href);
      for (var i = 0; i < shareKeys.length; i++) u.searchParams.delete(shareParams[shareKeys[i]]);
      if (values) {
        for (var j = 0; j < shareKeys.length; j++) u.searchParams.set(shareParams[shareKeys[j]], String(values[shareKeys[j]]));
        u.hash = "raid-calculator";
      }
      window.history.replaceState(null, "", u.href);
    } catch (e) {}
  }
  function setShareStatus(message, kind) {
    var el = $("rpcShareStatus");
    el.textContent = message;
    el.className = "rpc-share-status" + (kind ? " " + kind : "");
  }
  function clearShareStatus() { setShareStatus("", ""); }
  function deltaText(next, base) {
    var delta = next.raidPoints - base.raidPoints, rounded = Math.round(delta);
    return rounded > 0 ? "+" + nf0.format(rounded) : rounded < 0 ? "−" + nf0.format(Math.abs(rounded)) : "±0";
  }
  function comparisonSentence(input, base) {
    var colonist = C.calculate(Object.assign({}, input, { effectiveColonists: input.effectiveColonists + 1 }));
    var items = C.calculate(Object.assign({}, input, { items: input.items + 10000 }));
    var building = C.calculate(Object.assign({}, input, { buildings: input.buildings + 10000 }));
    if (isEn) return "+1 healthy colonist " + deltaText(colonist, base) + " points; +10,000 item wealth " + deltaText(items, base) + " points; +10,000 building wealth " + deltaText(building, base) + " points";
    return "+1 名健康殖民者 " + deltaText(colonist, base) + " 点；物品财富 +10,000 " + deltaText(items, base) + " 点；建筑财富 +10,000 " + deltaText(building, base) + " 点";
  }
  function buildShareText(input, r, url) {
    var cap = "";
    if (r.wasMaxClamped) cap = isEn ? " (at the 10,000 cap)" : "（已触及 10,000 上限）";
    else if (r.wasMinClamped) cap = isEn ? " (at the 35-point minimum)" : "（已触及 35 点下限）";
    if (isEn) return [
      "RimWorld raid points estimate — from the page formula and assumptions, not a save readout",
      "Item + creature wealth: " + nf1.format(input.items) + " silver; building wealth: " + nf1.format(input.buildings) + " silver; effective colonists: " + nf1.format(input.effectiveColonists) + "; threat scale: " + nf1.format(input.threatScale * 100) + "%; day " + nf1.format(input.daysPassed) + "; adaption factor: " + nf2.format(input.adaptionFactor),
      "Current estimate: about " + nf0.format(Math.round(r.raidPoints)) + " points" + cap,
      "Change only one thing: " + comparisonSentence(input, r),
      "Open the same inputs: " + url
    ].join("\n");
    return [
      "RimWorld 袭击点数估算（按页面公式与假设，不是游戏存档读数）",
      "物品 + 生物财富：" + nf1.format(input.items) + " 银；建筑财富：" + nf1.format(input.buildings) + " 银；有效殖民者：" + nf1.format(input.effectiveColonists) + " 人；威胁倍率：" + nf1.format(input.threatScale * 100) + "%；第 " + nf1.format(input.daysPassed) + " 天；适应因子：" + nf2.format(input.adaptionFactor),
      "当前估算：约 " + nf0.format(Math.round(r.raidPoints)) + " 点" + cap,
      "只加一项、其它不变：" + comparisonSentence(input, r),
      "打开后是同一组输入：" + url
    ].join("\n");
  }
  function legacyCopy(text) {
    var previous = document.activeElement;
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.top = "0"; ta.style.left = "-9999px";
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, ta.value.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    if (previous && typeof previous.focus === "function") previous.focus();
    return ok;
  }
  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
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
    clearShareStatus();
    try {
      var input = readInput();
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
      lastShare = { input: input, result: r };
      $("rpcCopyResult").disabled = false;
    } catch (e) {
      $("rpcError").textContent = isEn ? "Input is outside the supported range. Wealth and colonist count cannot be negative, threat scale must be 0–500%, and adaption factor must be 0.4–1.47." : "输入超出模型范围：" + (e && e.message ? e.message : e);
      $("rpcError").classList.add("visible");
      setText("rpcRaidPoints", "—"); setText("rpcRawValue", isEn ? "Invalid input" : "输入无效"); setText("rpcCapNotice", ""); setText("rpcVFinal", "—");
      $("rpcMeterFill").style.width = "0%";
      clearCompare();
      lastShare = null;
      $("rpcCopyResult").disabled = true;
    }
  }
  function pair(numberId, rangeId) {
    $(rangeId).addEventListener("input", function () { markUsed(); $(numberId).value = $(rangeId).value; render(); });
    $(numberId).addEventListener("input", function () {
      var n = val(numberId); markUsed(); $(rangeId).value = Math.max(Number($(rangeId).min), Math.min(Number($(rangeId).max), n)); render();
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
      markUsed();
      var pct = Math.round(C.THREAT_SCALE_PRESETS[k] * 10000) / 100;
      $("rpcThreatScalePct").value = pct; $("rpcThreatScaleRange").value = pct; render();
    }
  });
  $("rpcThreatScalePct").addEventListener("input", function () { markDifficulty(val("rpcThreatScalePct")); });
  $("rpcThreatScaleRange").addEventListener("input", function () { markDifficulty(val("rpcThreatScalePct")); });
  $("rpcReset").addEventListener("click", function () {
    writeAddress(null);
    writeNumbers(defaults); markDifficulty(defaults.threatPct); render();
  });
  $("rpcCopyResult").addEventListener("click", function () {
    if (!lastShare) return;
    markUsed();
    var values = stateValues();
    var url = buildShareUrl(values);
    writeAddress(values);
    copyText(buildShareText(lastShare.input, lastShare.result, url)).then(function (ok) {
      if (ok) {
        setShareStatus(isEn ? "Copied. The link restores these same inputs." : "已复制。打开链接会还原这组输入。", "ok");
        track("calculator_copy_success");
      }
      else setShareStatus(isEn ? "Copy failed. Please copy the link from the address bar." : "复制失败，请手动复制地址栏里的链接。", "error");
    }, function () {
      setShareStatus(isEn ? "Copy failed. Please copy the link from the address bar." : "复制失败，请手动复制地址栏里的链接。", "error");
    });
  });
  var shared = readSharedState();
  if (shared.found) writeNumbers(shared.values);
  else writeNumbers(defaults);
  markDifficulty(shared.found ? shared.values.threatPct : defaults.threatPct);
  render();
  if (shared.invalid.length) {
    writeAddress(shared.values);
    setShareStatus(isEn ? "Some values in this link were missing or out of range, so the example values were used for them." : "链接里有数值缺失或超出范围，这些项已用示例值代替。", "error");
  }
})();
