"use strict";
const CHRONICLE = [
  {
    name: "消えた青",
    place: "星明かりの水門",
    el: "炎",
    foe: "焔の門番",
    power: 340,
    line: "「川に映っていた青を、覚えてる？」 写真帳から小さな声がした。門の向こうで川の音がする。水の力で、炎に包まれた水門を開こう。",
    hint: "青いノートを大きく写してみよう。水属性なら炎の門番に1.5倍のダメージ。",
    aim: "水",
    reward: "挿絵「星明かりの水門」",
    outro: "閉ざされていた水門が開く。夜の川が、真っ青な星の色を連れてきた。",
  },
  {
    name: "鏡の森",
    place: "こだまの泉",
    el: "鋼",
    foe: "鏡の番人",
    power: 440,
    line: "「泉の向こうにいるのは、ぼく？」 水面に映った仲間が光りだした。光の波が来る前に、みんなで身を守ろう。",
    hint: "左右に同じ形の積み木を置くと鋼属性をねらえます。予告が出たら、番人の大技より先に防御しよう。",
    aim: "鋼",
    reward: "挿絵「こだまの泉」と星鏡のカード枠",
    outro: "水面に波紋がひとつ。木々に緑が戻り、葉の先に小さな光が宿った。",
  },
  {
    name: "虹を編む竜",
    place: "七色の岬",
    el: "炎",
    foe: "虹を編む竜",
    power: 585,
    line: "「最後の色は、きみが選んで」 岬で待つ竜が空に輪を描いた。炎はやがて雨に変わる。集めた色を重ねて、虹を取り戻そう。",
    hint: "竜はHPが半分になると炎から水に変わります。水属性と、青紫の紙から生まれる雷属性が活躍します。",
    aim: "雷",
    reward: "挿絵「七色の岬」と称号「虹を編む者」",
    outro:
      "最後の一色が空を渡り、写真帳が閉じた。「今度はどんな色を見つける？」 その答えは、まだ白い次のページに。",
  },
];
function panorama(i, mode = "") {
  const [top, bottom, moon, far, near, water] = [
      ["#151039", "#ef8f87", "#ffefb6", "#675496", "#272555", "#2aade2"],
      ["#10233d", "#d2f5ba", "#ffec9b", "#358385", "#0f4655", "#59d9af"],
      ["#352771", "#ffbe8a", "#fffbd0", "#8864a1", "#453971", "#7196ed"],
    ][i],
    R = rng(700 + i);
  const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
  const stars = Array.from(
    { length: 38 },
    () =>
      `<circle cx="${R() * 420}" cy="${R() * 106}" r="${0.4 + R() * 1.3}" fill="${moon}" opacity="${R() * 0.6 + 0.4}"/>`,
  ).join("");
  const trees = Array.from({ length: 35 }, (_, j) => {
    const x = j * 12,
      h = 9 + Math.abs(x - 200) * (0.12 + R() * 0.52);
    return path(`M${x - 12} 115l12 -${h} 12 ${h}Z`, j % 2 ? near : far);
  }).join("");
  const glints = Array.from(
    { length: 45 },
    (_, j) =>
      `<rect x="${(i === 1 ? 144 : 268) + (R() - 0.5) * (28 + j * 4)}" y="${120 + R() * 56}" width="${R() * 23}" height="1.5" rx="1" fill="${moon}" opacity=".72"/>`,
  ).join("");
  const gate =
    path(
      "M62 135L69 47H82L89 135H77L74 90L72 135ZM139 135L146 47H158L165 135ZM48 59H177V67H48ZM51 40H176V51H51Z",
      near,
    ) +
    path("M33 24Q110 43 194 24L181 42Q111 54 45 42Z", near) +
    path("M104 48H122V64H104Z", moon);
  const arch = Array.from(
    { length: 7 },
    (_, j) =>
      `<path d="M66 118A136 121 0 0 1 338 118" transform="translate(0 ${j * 5 + 19})" stroke="${["#ff7e88", "#ffac75", "#ffe899", "#79edbc", "#61cef8", "#999dff", "#e499ff"][j]}" fill="none" stroke-width="5.2"/>`,
  ).join("");
  const fg = path(
    "M0 113L77 125L24 128L98 139L175 180H0ZM420 116L339 125L398 135L305 147L264 180H420Z",
    near,
  );
  const pic = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 180"><defs><linearGradient id="air" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient><linearGradient id="sea" x2="0" y2="1"><stop stop-color="${water}"/><stop offset="1" stop-color="${top}"/></linearGradient></defs><path fill="url(#air)" d="M0 0H420V126H0Z"/>${stars}<circle cx="${i === 1 ? 144 : 280}" cy="59" r="29" fill="${moon}"/>${i === 2 ? arch : ""}${path("M0 84L36 53L134 99L179 71L250 109L329 60L362 72L420 47V122H0Z", far)}
 ${i === 1 ? trees : path("M0 61L110 95L176 107L201 114L350 93L420 68V122H0Z", near)}
 <path d="M0 115H420V180H0Z" fill="url(#sea)"/>${glints}${fg}${i === 0 ? gate : ""}${i === 1 ? stars : ""}</svg>`;
  return `<img alt="${CHRONICLE[i].place}" class="view ${mode}" src="data:image/svg+xml,${encodeURIComponent(pic)}">`;
}
function taleMenu() {
  const done = meta.tale || 0;
  if ((meta.story || 0) < ST.length)
    return '<div class="skill"><b>外伝　色をなくした写真帳</b><p>終章「色彩の王」をクリアすると、3つの物語が始まります。</p></div>';
  return `<section class="chronicle"><div class="eyebrow">✦ 外伝　${done} / 3 ✦</div><h2>色をなくした写真帳</h2><div class="pages">${CHRONICLE.map((ch, i) => `<button data-tale="${i}" ${i > done ? "disabled" : ""}>${panorama(i, i >= done ? "mono" : "")}<span>第${i + 1}話　${ch.name}</span><small>${i < done ? "読了　›" : i === done ? "挑戦する　›" : "未解放"}</small></button>`).join("")}</div>
 ${done >= 2 ? `<button id="taleFrame" class="btn g">星鏡のカード枠　${meta.frame ? "使用中 ｜ 外す" : "装着する"}</button>` : ""}
 ${done === 3 ? '<button id="taleTitle" class="btn g">称号「虹を編む者」をつける</button>' : ""}</section>`;
}
async function taleBoss(index) {
  const c = CHRONICLE[index],
    bl = await guestBlob(9301 + index),
    base = await analyze(bl);
  const atk = [68, 74, 82][index],
    boss = {
      ...base,
      els: [c.el],
      name: c.foe,
      rarity: ["SSR", "UR", "LR"][index],
      opponent: true,
      guardian: ["gatekeeper", "mirror"][index],
      dragon: index === 2,
      stats: {
        HP: c.power,
        ATK: atk,
        MAG: atk,
        DEF: 76 + index * 8,
        RES: 74 + index * 7,
        SPD: 64 + index * 3,
        LUK: 65,
      },
      skill: { ...base.skill, name: ["紅蓮爆発", "閃光斬", "虹彩共鳴"][index], pow: [65, 83, 80][index] },
    };
  return boss;
}
async function openTale(i) {
  if ((meta.story || 0) < 5 || i > (meta.tale || 0) || !CHRONICLE[i]) return;
  const ch = CHRONICLE[i],
    done = i < (meta.tale || 0);
  const box =
    overlay(`<div class="eyebrow">色をなくした写真帳 ／ 第${i + 1}話</div>${panorama(i, done ? "" : "mono")}<h2 class="episode">${ch.name}</h2><p>${ch.line}</p>
 <div class="mission"><button id="bossPreview" disabled aria-label="${ch.foe}を拡大"></button><div><b>${ch.foe} · ${ch.el}</b><p>${ch.hint}</p></div></div>
 ${done ? `<p class="epilogue">${ch.outro}</p>` : ""}<p class="note">${done ? "獲得済み" : "初回報酬"}　${ch.reward}</p>
 <button class="btn" id="beginTale" disabled>手持ちで挑戦する</button>
 <div class="row"><button class="btn g" id="storyCamera">撮りに行く</button><button class="btn g" id="quitTale">戻る</button></div>`);
  $("#quitTale").onclick = dismiss;
  $("#storyCamera").onclick = () =>
    captureGoal({ label: ch.aim + "属性", hint: ch.hint, ok: (b) => b.els.includes(ch.aim) });
  const goButton = $("#beginTale"),
    boss = await taleBoss(i);
  if (!goButton.isConnected) return;
  const preview = box.querySelector("#bossPreview");
  preview.innerHTML = `<img alt="" src="${sprite(boss)}">拡大`;
  preview.disabled = false;
  const art = [boss];
  if (boss.dragon) {
    const water = { ...boss, els: ["水"], f: { ...boss.f, dom: 7, sec: 6 } };
    // Warm the second image for combat. Both portraits stay viewable after the clear.
    new Image().src = sprite(water);
    if (done) art.push(water);
  }
  preview.onclick = () => inspectPainting(art, 0);
  goButton.disabled = false;
  goButton.onclick = () => {
    dismiss();
    startBattle(1, { tale: i, foes: [boss] });
  };
}
function taleResult(i, first, gain, sh, drop, ups) {
  const c = CHRONICLE[i];
  $("#pan").innerHTML = `<div class="res w"><h2>${c.name}　クリア</h2>
 ${panorama(i, reduced() ? "" : "bloom")}<p>${c.outro}</p><div class="epilogue">${first ? "初回報酬" : "獲得済み"}　${c.reward}</div>
 <p>経験値 +${gain}　結晶 +${sh}${drop ? "　" + drop.n : ""}${ups.length ? "<br>" + ups.join("<br>") : ""}</p>
 ${i < 2 ? '<button id="nextPage" class="btn">次の話へ</button>' : ""}<button class="btn g" id="bx">写真帳へ</button></div>`;
  const exit = () => {
    $("#bt").classList.remove("on");
    MODE = "story";
    go("bat");
  };
  $("#bx").onclick = exit;
  if ($("#nextPage"))
    $("#nextPage").onclick = () => {
      exit();
      openTale(i + 1);
    };
}
$("#m-story").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn || btn.disabled) return;
  if (btn.hasAttribute("data-tale")) openTale(+btn.dataset.tale);
  if (btn.id === "taleFrame") {
    meta.frame = !meta.frame;
    saveMeta();
    batHome();
    toast(meta.frame ? "星鏡の枠を装着しました" : "カード枠を戻しました");
  }
  if (btn.id === "taleTitle") {
    meta.title = "rainbow";
    saveMeta();
    toast("称号を変更しました");
  }
});
function telegraph() {
  const i = B.o.tale,
    r = B.round,
    weekly = B.o.boss;
  let message = "";
  if (weekly || i === 1) {
    const name = weekly ? "星落とし" : "反射の波";
    if (r % 3 === 1) message = `予告　次のラウンドに全体技「${name}」`;
    if (r % 3 === 2) message = `「${name}」が来る！　防御で半減`;
  } else if (i === 2)
    message = B.changed ? "竜は水属性。雷と生命が有利！" : "予告　HPが半分になると炎から水へ";
  else if (i === 0) message = "炎の門番には、水属性が有利！";
  const tag = $("#omen");
  tag.hidden = !message;
  tag.textContent = message;
}
async function scriptedAttack(u, s) {
  if (s !== "e" || (!B.o.boss && B.o.tale !== 1) || B.round % 3 !== 2) return false;
  const weekly = B.o.boss,
    name = weekly ? "星落とし" : "反射の波";
  $("#omen").hidden = true;
  lg(nm(u) + "の「" + name + "」");
  cap(name, EC[u.b.els[0]]);
  await sleep(500);
  for (const ally of B.P.filter((x) => x.hp > 0)) await strike(u, ally, weekly ? 59 : 88, "m");
  endAct(u);
  return true;
}
function transformDragon(t) {
  if (B.o.tale !== 2 || B.changed || t !== B.E[0] || t.hp > t.mhp / 2) return;
  B.changed = true;
  t.hp = Math.ceil(t.mhp / 2);
  t.b.els = ["水"];
  t.b.f = { ...t.b.f, dom: 7, sec: 6 };
  t.url = sprite(t.b);
  elOf(t).outerHTML = mini(t, 0, "e");
  telegraph();
  lg("竜が水属性に変わった！");
  document.querySelectorAll("#ord img.e").forEach((img) => (img.src = t.url));
  cap("炎から水へ", "#98e6ff");
  snd(680, 0.4, "sine");
  $("#bt .bw").style.setProperty("--bc", EC.水);
}
