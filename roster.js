"use strict";
function role(b) {
  return { 翠命再生: "回復", 深海障壁: "支援", 完全防御: "防御", 閃光斬: "物理" }[b.skill.name] || "魔法";
}
function linked(b, c) {
  return b.els.some((e) => c.els.includes(e));
}
let teamEl = "",
  teamRole = "";
function lineup(p) {
  const links = p.filter((b) => p.some((c) => c !== b && linked(b, c)));
  return [
    p.some((b) => role(b) === "回復") ? "回復役がいます。" : "",
    p.some((b) => role(b) === "支援") ? "仲間の魔法防御を上げられます。" : "",
    links.length
      ? `属性が共通する${links.length}体は、同じ属性の仲間が生きている間、攻撃ダメージが10%アップ。`
      : "",
    !links.length && p.length ? `${new Set(p.flatMap((b) => b.els)).size}種類の属性で戦えます。` : "",
  ].join("");
}
function suggest() {
  const pool = beasts.slice(),
    picked = [];
  const power = (b) => {
    const u = unit(b, 1);
    return u.atk + u.mag + u.res + u.def + u.spd + u.mhp / 3 + u.luk;
  };
  const points = new Map(pool.map((b) => [b, power(b)]));
  const score = (b) =>
    points.get(b) *
    (picked.some((c) => linked(b, c)) ? 1.15 : 1) *
    (role(b) === "回復" && !picked.some((c) => role(c) === "回復") ? 1.2 : 1);
  while (pool.length && picked.length < 3) {
    pool.sort((a, b) => score(b) - score(a));
    picked.push(pool.shift());
  }
  return picked;
}
function changeTeam(ids) {
  meta.pt = [...ids];
  saveMeta();
  partyView();
}
function teamPanel() {
  const x = $("#teamPanel");
  const teams = meta.teams || [];
  x.innerHTML = `<div class="row"><button class="btn" id="recommend" ${!beasts.length ? "disabled" : ""}>おすすめ編成</button><button id="teamToBattle" class="btn g">バトルへ</button></div>
 <div id="teamGuide">${lineup(party())}</div>
 <details id="teams" ${x.querySelector("details")?.open ? "open" : ""}><summary>編成を保存・呼び出す　${teams.filter((t) => t?.ids.length).length}/3</summary>
 ${[0, 1, 2]
   .map((i) => {
     const t = teams[i],
       ids = t?.ids?.filter((id) => beasts.some((b) => b.id === id)) || [];
     return `<div class="teamLine"><button class="btn g" data-loadteam="${i}" ${!ids.length ? "disabled" : ""}>${esc(t?.name || "編成 " + (i + 1))}　${ids.length}体</button><button class="btn g" data-writeteam="${i}" ${!beasts.length ? "disabled" : ""}>${t ? "上書き" : "保存"}</button></div>`;
   })
   .join("")}</details>
 <div class="row"><select class="cin" id="teamEl" aria-label="属性"><option value="">全属性</option>${Object.keys(
   EC,
 )
   .map((e) => `<option>${e}</option>`)
   .join("")}</select>
 <select class="cin" id="teamRole" aria-label="役割"><option value="">全役割</option>${["物理", "魔法", "回復", "防御", "支援"].map((r) => `<option>${r}</option>`).join("")}</select></div>`;
  $("#teamRole").value = teamRole;
  $("#teamEl").value = teamEl;
  $("#teamEl").onchange = (e) => {
    teamEl = e.target.value;
    PL = 60;
    partyView();
  };
  $("#teamRole").onchange = (e) => {
    teamRole = e.target.value;
    PL = 60;
    partyView();
  };
  $("#teamToBattle").onclick = () => go("bat");
  $("#recommend").onclick = () => {
    const list = suggest();
    overlay(`<h2>おすすめ編成</h2><p>育成後の能力・回復・仲間の属性で選びました。</p>
 <div class="grid3">${list.map((b) => `<div>${cardHTML(b)}<p>${role(b)} · ${b.els.join(" ")}</p></div>`).join("")}</div>
 <p>${lineup(list)}</p><button id="acceptTeam" class="btn">この編成にする</button><button id="keepTeam" class="btn g">戻る</button>`);
    $("#acceptTeam").onclick = () => {
      dismiss();
      changeTeam(list.map((b) => b.id));
    };
    $("#keepTeam").onclick = dismiss;
  };
  x.onclick = (e) => {
    const btn = e.target.closest("[data-writeteam],[data-loadteam]");
    if (!btn) return;
    if (btn.hasAttribute("data-loadteam")) {
      const t = teams[+btn.dataset.loadteam];
      changeTeam(t.ids.filter((id) => beasts.some((b) => b.id === id)));
      return toast(t.name + " を呼び出しました");
    }
    const i = +btn.dataset.writeteam;
    overlay(
      `<h2>編成 ${i + 1} を保存</h2><input id="teamName" class="cin" maxlength="16" aria-label="編成の名前" value="${esc(teams[i]?.name || "編成 " + (i + 1))}"><div class="grid3">${party()
        .map((b) => cardHTML(b))
        .join(
          "",
        )}</div><button id="teamOK" class="btn">${teams[i] ? "上書き保存" : "保存"}</button><button class="btn g" id="teamNo">キャンセル</button>`,
    );
    $("#teamOK").onclick = () => {
      teams[i] = {
        name: $("#teamName").value.trim().slice(0, 16) || "編成 " + (i + 1),
        ids: party().map((b) => b.id),
      };
      meta.teams = teams;
      saveMeta();
      dismiss();
      partyView();
      toast("編成を保存しました");
    };
    $("#teamNo").onclick = dismiss;
  };
}
// V1 stores just the item count. Keep that count for compatibility, with one level per free item.
function levelsFor(id, m = meta) {
  m.gear ??= {};
  const levels = (m.gear[id] ??= []);
  while (levels.length < (m.inv[id] || 0)) levels.push(1);
  return levels.sort((a, b) => b - a);
}
function giveGear(m, id, level = 1) {
  const bag = levelsFor(id, m);
  bag.push(level);
  m.inv[id] = bag.length;
}
function wear(m, b, v) {
  const [id, level] = v.split("@");
  if (id) {
    if (!eqOf(id)) return false;
    const bag = levelsFor(id, m),
      i = bag.indexOf(+level);
    if (i < 0) return false;
    bag.splice(i, 1);
    m.inv[id] = bag.length;
  }
  if (b.eq) giveGear(m, b.eq, b.eql || 1);
  b.eq = id || null;
  b.eql = id ? +level : 1;
  return true;
}
function gearChoices(x) {
  const levels = levelsFor(x.id);
  return [...new Set(levels)]
    .map(
      (l) =>
        `<button data-g="eq" data-v="${x.id}@${l}">${x.n} Lv.${l}（${x.k}+${15 + 5 * (l - 1)}%）×${levels.filter((n) => n === l).length}</button>`,
    )
    .join("");
}
let growing = false;
async function grow(original, t, v) {
  if (growing) return;
  const b = { ...original },
    m = JSON.parse(JSON.stringify(meta));
  let price = 0;
  if (t === "sk") {
    const sl = b.sl || 1;
    if (sl >= 5) return;
    price = 40 * sl;
    b.sl = sl + 1;
  } else if (t === "aw") {
    const aw = b.aw || 0;
    if (aw >= 3) return;
    const need = [5, 10, 20][aw];
    if (lvOf(b) < need) return toast(`Lv.${need}が必要です`);
    price = 100 * (aw + 1);
    b.aw = aw + 1;
  } else if (t === "eq") {
    if (!wear(m, b, v)) return;
  } else if (t === "eup" && b.eq) {
    const lv = b.eql || 1;
    if (lv >= 5) return;
    price = 60 * lv;
    b.eql = lv + 1;
  } else return;
  if (m.sh < price) return toast("結晶が足りません");
  m.sh -= price;
  growing = true;
  try {
    await commitData([m, b]);
    meta = m;
    Object.assign(original, b);
    if ($("#rvw .friendButtons") && $("#rvw .friendButtons").dataset.for === original.id)
      openDetail(original.id);
  } catch {
    toast("保存できなかったため強化を取り消しました");
  } finally {
    growing = false;
  }
}
async function delIds(ids) {
  const remaining = beasts.filter((b) => !ids.includes(b.id) || locked(b));
  const remove = beasts.filter((b) => !remaining.includes(b));
  if (!remove.length) return;
  const m = JSON.parse(JSON.stringify(meta));
  for (const b of remove) if (b.eq) giveGear(m, b.eq, b.eql || 1);
  const keep = (id) => remaining.some((b) => b.id === id);
  m.pt = m.pt.filter(keep);
  for (const t of m.teams || []) if (t) t.ids = t.ids.filter(keep);
  try {
    await commitData(
      [m],
      remove.map((b) => b.id),
    );
  } catch {
    return toast("保存に失敗したため、削除を取り消しました");
  }
  for (const b of remove) if (b._u) URL.revokeObjectURL(b._u);
  beasts = remaining;
  meta = m;
  refresh();
  selView();
  sizeInfo();
  toast(`${remove.length}体を削除しました`);
}
