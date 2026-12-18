"use strict";
const fieldGuide = {
  炎: "赤やオレンジの折り紙を大きく写そう。色がはっきりした写真がおすすめ。",
  水: "青い布や水色のノートで画面をいっぱいに。輪郭がくっきりすると、雷が加わることも。",
  風: "緑と青の中間の色を探そう。青緑のペンケースや色紙はあるかな？",
  雷: "青紫の折り紙を写そう。青や水色の紙に細い線をたくさん入れると、副属性になることも。",
  氷: "副属性で出会えるよ。淡い水色や青緑を明るく、模様を少なく撮ろう。真っ白にはしないでね。",
  大地: "副属性で出会えるよ。黄緑や緑の細かな布目を斜めから。色数は少なめ、左右で違う形を試そう。",
  光: "白い紙を明るく撮るか、黄色いものを写そう。白っぽく明るい写真では副属性にもなるよ。",
  闇: "濃い灰色の布を撮ろう。暗めの色紙を撮ると、副属性に闇がつくことも。",
  生命: "葉っぱや緑の積み木に近づこう。黄緑色でも出会えるよ。",
  鋼: "白黒で対称の模様を作ろう。明るさは中くらいに。色のある写真でも対称なら副属性になることがあるよ。",
  幻: "紫やピンクの色紙を撮ろう。色とりどりの積み木なら副属性になることも。",
  無: "白、黒、灰色の紙をふぞろいに並べてみよう。明るさは中くらいで、縦も横も違う形に。",
};
const bingoHints = [
  "赤い折り紙を画面いっぱいに写そう。",
  "青い布を近くから写そう。",
  "葉っぱの緑を大きく写そう。",
  "白い紙を明るいところに置こう。",
  "黒い布の内側を写そう。",
  "たくさんの色のえんぴつを並べよう。",
  "紙を半分に折って、両側に同じ模様を描こう。",
  "タオルの糸の模様に近づいてみよう。",
  "白い紙に黒い積み木を置いてみよう。",
  "黄色い積み木を大きく写してみよう。",
];
let target = null,
  cell = null,
  colScroll = 0,
  colShown = 24;
function albumTable(own, count) {
  const keys = Object.keys(EC);
  $("#ctab").innerHTML =
    `<div class="collect"><div class="mast"><strong>発見した組み合わせ</strong><b>${count} <small>/ 84</small></b></div><div class="meter"><i style="width:${(100 * count) / 84}%"></i></div>
 <div class="ctab"><i></i>${keys.map((e) => `<i style="color:${EC[e]}">${e}</i>`).join("")}
 ${[...RAR]
   .reverse()
   .map(
     (r) =>
       `<i>${r}</i>${keys
         .map((e) => {
           const n = own[e + "|" + r] || 0;
           return `<button class="${n ? "owned" : ""}" aria-label="${e} ${r} ${n ? n + "体" : "のヒント"}" data-cell="${e}|${r}" aria-pressed="${cell === e + "|" + r}" style="--el:${EC[e]}">${n || "·"}</button>`;
         })
         .join("")}`,
   )
   .join("")}</div><p>マスを選ぶと、集めた仲間や撮り方のヒントが見られます。</p></div>`;
  $("#chosen").innerHTML = cell
    ? `<button class="btn g" id="clearCell">${cell.split("|").join(" / ")}　の仲間　× 絞り込みを解除</button>`
    : "";
  if (cell)
    $("#clearCell").onclick = () => {
      cell = null;
      refresh();
    };
}
function captureGoal(t) {
  dismiss();
  target = t;
  go("reg");
  $("#goal").innerHTML =
    `<div class="skill"><b>ねらい　${t.label}</b><p>${t.hint}</p><button id="goalOff">お題を外す</button></div>`;
  $("#goalOff").onclick = clearGoal;
}
function clearGoal() {
  target = null;
  $("#goal").innerHTML = "";
}
function guide(e, r = "") {
  const label = e + "属性" + (r ? " · " + r : ""),
    hint = fieldGuide[e];
  overlay(`<div class="guide"><div class="eyebrow">撮り方のヒント</div><h2 style="color:${EC[e]}">${label}</h2><img class="guideArt" src="${sprite({els:[e]})}" alt="${forms[e]}"><p>${hint}</p>
 <p class="note">副属性は2つ目の属性です。色や形の組み合わせで、別の属性やレア度になることもあります。</p></div>
 <button class="btn" id="goShoot">撮りに行く</button><button class="btn g" id="cancelShoot">戻る</button>`);
  $("#goShoot").onclick = () =>
    captureGoal({ label, hint, ok: (b) => b.els.includes(e) && (!r || b.rarity === r) });
  $("#cancelShoot").onclick = dismiss;
}
function resultExtras(b) {
  const area = $("#afterSnap");
  if (target) {
    area.innerHTML = `<div class="skill"><b>${target.ok(b) ? "✦ ねらい通り！" : "次のヒント"}　${target.label}</b><p>${target.hint}</p><button id="returnBook">図鑑に戻る</button></div>`;
    $("#returnBook").onclick = () => {
      dismiss();
      go("col");
    };
  }
  if (beasts.length > 1)
    area.insertAdjacentHTML(
      "afterbegin",
      '<button class="btn g" id="compareNow">手持ちの仲間と撮り比べる</button>',
    );
  if ($("#compareNow"))
    $("#compareNow").onclick = () => compare(b, () => resultScreen(b, { duplicate: false, revisit: true }));
}
const jaStats = {
  ATK: "攻撃",
  MAG: "魔力",
  DEF: "防御",
  RES: "魔法防御",
  SPD: "速さ",
  HP: "体力",
  LUK: "運",
};
const colorNames = ["赤", "橙", "黄", "黄緑", "緑", "青緑", "水色", "青", "青紫", "紫", "桃", "紅"];
function compare(a, back) {
  const choices = beasts.filter((b) => b !== a);
  if (!choices.length) return toast("もう1体集めると比べられるよ");
  let c = choices[0],
    photo = false,
    trained = false;
  const options = choices
    .map(
      (b, i) =>
        `<option value="${i}">${b.nick || b.name}（${b.els.join("・")} / Lv.${lvOf(b)} / ${b.id.slice(0, 4)}）</option>`,
    )
    .join("");
  overlay(
    `<button class="closeX" id="compareExit" aria-label="閉じる">×</button><h2>撮り比べ</h2><label>右に並べる幻獣<select class="cin" id="rival">${options}</select></label><div class="row"><button class="btn g" id="faceToggle"></button><button class="btn g" id="statToggle"></button></div><div id="diff"></div><button id="backPair" class="btn g">戻る</button>`,
  );
  function show() {
    $("#faceToggle").textContent = photo ? "幻獣の姿を見る" : "写真を見る";
    $("#statToggle").textContent = trained ? "育成前に戻す" : "育成後で比べる";
    const stats = (b) => {
      if (!trained) return b.stats;
      const u = unit(b, 1);
      return { HP: u.mhp, ATK: u.atk, DEF: u.def, MAG: u.mag, RES: u.res, SPD: u.spd, LUK: u.luk };
    };
    const l = stats(a),
      r = stats(c);
    const line = (name, x, y) =>
      `<div class="vs"><strong class="${x > y ? "ahead" : ""}">${x}</strong><span>${name}</span><strong class="${y > x ? "ahead" : ""}">${y}</strong></div>`;
    const hue = (b) => (b.f.sat < 0.12 ? "白黒" : colorNames[b.f.dom]);
    $("#diff").innerHTML =
      `<div class="pair">${[a, c].map((b) => `<div><div class="pairArt" style="--el:${EC[b.els[0]]}">${portrait(b, photo)}</div><b>${b.nick || b.name}</b><p>${b.rarity} · ${b.els.join(" / ")}</p></div>`).join("")}</div>
 <div class="vs"><b>${hue(a)}</b><span>主な色</span><b>${hue(c)}</b></div>
 ${[
   ["val", "明るさ"],
   ["con", "明暗の差"],
   ["sym", "対称性"],
   ["tex", "細かさ"],
 ]
   .map(([key, n]) => line(n, Math.round(a.f[key] * 100), Math.round(c.f[key] * 100)))
   .join("")}
 <p class="eyebrow">${trained ? "育成後の戦闘能力" : "育成前の能力"}</p>${Object.keys(jaStats)
   .map((k) => line(jaStats[k], Math.round(l[k]), Math.round(r[k])))
   .join("")}`;
  }
  $("#rival").onchange = (e) => {
    c = choices[+e.target.value];
    show();
  };
  $("#faceToggle").onclick = () => {
    photo = !photo;
    show();
  };
  $("#statToggle").onclick = () => {
    trained = !trained;
    show();
  };
  $("#backPair").onclick = $("#compareExit").onclick = back;
  show();
}
function friendControls(b) {
  const row = document.createElement("div");
  row.className = "friendButtons";
  row.dataset.for = b.id;
  row.innerHTML = `<div class="row"><button class="btn g" id="buddy">${meta.buddy === b.id ? "相棒を解除" : "相棒にする"}</button><button class="btn g" id="lock">${b.lock ? "ロックを解除" : "削除ロック"}</button></div>
 ${beasts.length > 1 ? '<button class="btn g" id="compare">撮り比べる</button>' : ""}`;
  $("#rvw .flip").after(row);
  if ($("#compare")) $("#compare").onclick = () => compare(b, () => openDetail(b.id));
  $("#buddy").onclick = async () => {
    const off = meta.buddy === b.id;
    const m = { ...meta, buddy: off ? "" : b.id },
      v = off ? b : { ...b, fav: 1, lock: true };
    try {
      await commitData([m, v]);
      meta = m;
      Object.assign(b, v);
      openDetail(b.id);
      toast(off ? "相棒を解除しました" : "相棒に設定してロックしました");
    } catch {
      storageWarning();
    }
  };
  $("#lock").onclick = () => {
    if (b.id === meta.buddy) return toast("相棒を解除すると変更できるよ");
    b.lock = !b.lock;
    dbPut(b);
    openDetail(b.id);
  };
  if (b.lock || meta.buddy === b.id) {
    $("#del").disabled = true;
    $("#del").textContent = "ロック中のため削除できません";
  }
}
function locked(b) {
  return !!b && (b.lock || meta.buddy === b.id);
}
function initAlbum() {
  $("#guideBook").onclick = speciesBook;
  $("#ctab").onclick = (e) => {
    const key = e.target.closest("[data-cell]")?.dataset.cell;
    if (!key) return;
    const [el, r] = key.split("|");
    if (!beasts.some((b) => b.els.includes(el) && b.rarity === r)) return guide(el, r);
    cell = key;
    filter = "全て";
    $("#srch").value = QUERY = "";
    refresh();
    $("#chosen").scrollIntoView({ block: "start" });
  };
  $("#bingo").onclick = (e) => {
    const btn = e.target.closest("[data-bingo]");
    if (!btn) return;
    const i = +btn.dataset.bingo;
    captureGoal({ label: BNAMES[i], hint: bingoHints[i], ok: (b) => THEMES[i].test(b.f) });
  };
}
function rememberBook() {
  colScroll = $("main").scrollTop;
  colShown = Math.max(SHOWN, 24);
}
function restoreBook() {
  while (SHOWN < Math.min(colShown, LIST.length)) more();
  $("main").scrollTop = colScroll;
}
