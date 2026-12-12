"use strict";
const RV = "v0.2-proto";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const RAR = ["N", "R", "SR", "SSR", "UR", "LR", "MR"],
  RN = {
    N: "ノーマル",
    R: "レア",
    SR: "スーパーレア",
    SSR: "スペシャルレア",
    UR: "ウルトラレア",
    LR: "レジェンドレア",
    MR: "ミシックレア",
  };
const EC = {
  炎: "#ff6a3a",
  水: "#3a9bff",
  風: "#6ae6b4",
  雷: "#ffe03a",
  氷: "#9ae6ff",
  大地: "#b88a4a",
  光: "#fff3b0",
  闇: "#8a4aff",
  生命: "#5ae65a",
  鋼: "#b4bccc",
  幻: "#ff7ad0",
  無: "#d0d0d0",
};
let beasts = [],
  filter = "全て",
  SORT = "new",
  QUERY = "";
/* ---------- IndexedDB (best effort) ---------- */
let db = null;
function openDB() {
  return new Promise((r) => {
    try {
      const q = indexedDB.open("chroma", 1);
      q.onupgradeneeded = () => q.result.createObjectStore("b", { keyPath: "id" });
      q.onsuccess = () => {
        db = q.result;
        r();
      };
      q.onerror = () => r();
    } catch (e) {
      r();
    }
  });
}
function dbAll() {
  return new Promise((resolve) => {
    if (!db) return resolve([]);
    function fail() {
      db?.close();
      db = null;
      resolve([]);
    }
    try {
      const q = db.transaction("b").objectStore("b").getAll();
      q.onsuccess = () => resolve(q.result);
      q.onerror = fail;
    } catch {
      fail();
    }
  });
}
function commitData(items, remove = [], insert = false) {
  return new Promise((resolve, reject) => {
    if (!db) return reject(Error("storage unavailable"));
    const tx = db.transaction("b", "readwrite"),
      store = tx.objectStore("b");
    tx.oncomplete = () => resolve(true);
    tx.onabort = () => reject(tx.error || Error("aborted"));
    try {
      for (const obj of items)
        store[insert && obj.id !== "__meta" ? "add" : "put"]({ ...obj, _u: undefined });
      for (const id of remove) store.delete(id);
    } catch (e) {
      tx.abort();
      reject(e);
    }
  });
}
function dbPut(o) {
  return commitData([o]).catch(() => {
    storageWarning();
    return false;
  });
}
function storageWarning() {
  if (!document.getElementById("dbWarn"))
    $("main").insertAdjacentHTML(
      "afterbegin",
      '<p id="dbWarn" role="alert">端末に保存できません。空き容量やブラウザ設定をご確認ください。</p>',
    );
}

/* ---------- analysis ---------- */
async function decode(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  return bmp;
}
function px(bmp, w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high";
  x.drawImage(bmp, 0, 0, w, h);
  return x.getImageData(0, 0, w, h).data;
}
async function sha(bytes) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return h;
}
const hex = (a) => [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
function rgb2hsv(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const M = Math.max(r, g, b),
    m = Math.min(r, g, b),
    d = M - m;
  let h = 0;
  if (d) {
    h = M == r ? ((g - b) / d) % 6 : M == g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, M ? d / M : 0, M];
}
function features(d, N) {
  const hh = new Array(12).fill(0),
    V = new Float32Array(N * N);
  let sS = 0,
    sV = 0,
    sw = 0;
  for (let i = 0; i < N * N; i++) {
    const [h, s, v] = rgb2hsv(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
    V[i] = v;
    sS += s;
    sV += v;
    hh[Math.floor(h / 30) % 12] += s * v + 0.001;
  }
  const mS = sS / (N * N),
    mV = sV / (N * N);
  let sd = 0;
  for (const v of V) sd += (v - mV) ** 2;
  const con = Math.min(1, Math.sqrt(sd / (N * N)) * 3.2);
  const tot = hh.reduce((a, b) => a + b, 0);
  let ent = 0;
  hh.forEach((x) => {
    const p = x / tot;
    if (p > 0) ent -= p * Math.log2(p);
  });
  ent = Math.min(1, ent / 3.4);
  let ed = 0,
    tx = 0,
    sym = 0,
    symv = 0;
  for (let y = 1; y < N - 1; y++)
    for (let x = 1; x < N - 1; x++) {
      const i = y * N + x,
        gx = V[i + 1] - V[i - 1],
        gy = V[i + N] - V[i - N];
      const g = Math.hypot(gx, gy);
      if (g > 0.12) ed++;
      tx += Math.abs(V[i] - (V[i - 1] + V[i + 1] + V[i - N] + V[i + N]) / 4);
    }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N / 2; x++) {
      sym += Math.abs(V[y * N + x] - V[y * N + N - 1 - x]);
      symv += Math.abs(V[y * N + x] - V[(N - 1 - y) * N + x]);
    }
  const e = Math.min(1, (ed / (N - 2) ** 2) * 3),
    t = Math.min(1, (tx / (N - 2) ** 2) * 14),
    sy = Math.max(0, 1 - (sym / ((N * N) / 2)) * 3.5),
    sy2 = Math.max(0, 1 - (symv / ((N * N) / 2)) * 3.5);
  let cell = [];
  for (let gy = 0; gy < 3; gy++)
    for (let gx = 0; gx < 3; gx++) {
      let a = 0,
        c = 0;
      for (let y = Math.floor((gy * N) / 3); y < Math.floor(((gy + 1) * N) / 3); y++)
        for (let x = Math.floor((gx * N) / 3); x < Math.floor(((gx + 1) * N) / 3); x++) {
          a += V[y * N + x];
          c++;
        }
      cell.push(a / c);
    }
  let cm = cell.reduce((a, b) => a + b) / 9,
    cv = Math.sqrt(cell.reduce((a, b) => a + (b - cm) ** 2, 0) / 9);
  const reg = Math.max(0, 1 - cv * 4) * 0.5 + Math.max(sy, sy2) * 0.5,
    cx = Math.min(1, e * 0.5 + t * 0.3 + ent * 0.2);
  const dom = hh.indexOf(Math.max(...hh)),
    hs = [...hh].sort((a, b) => b - a);
  const q = (v) => Math.round(v * 1000) / 1000;
  return {
    dom,
    sat: q(mS),
    val: q(mV),
    con: q(con),
    ent: q(ent),
    edge: q(e),
    tex: q(t),
    sym: q(Math.max(sy, sy2)),
    reg: q(reg),
    cx: q(cx),
    sec: hh.indexOf(hs[1]),
    sec2: hs[1] / tot,
  };
}
const HN = ["紅蓮", "橙炎", "黄金", "若葉", "深緑", "翡翠", "碧海", "蒼海", "紫電", "紫苑", "桃源", "薔薇"];
const HE = ["炎", "炎", "光", "生命", "生命", "風", "水", "水", "雷", "幻", "幻", "炎"];
function build(f, H) {
  const hb = H;
  let el1 = HE[f.dom],
    el2 = null;
  if (f.sat < 0.12) {
    el1 = f.val > 0.7 ? "光" : f.val < 0.3 ? "闇" : f.sym > 0.6 ? "鋼" : "無";
  } else if (f.val < 0.25) el2 = "闇";
  else if (f.val > 0.82 && f.sat < 0.4) el2 = "光";
  else if (f.dom >= 6 && f.dom <= 8 && f.edge > 0.35) el2 = "雷";
  else if (f.dom >= 5 && f.dom <= 7 && f.val > 0.7 && f.sat < 0.45) el2 = "氷";
  else if (f.ent > 0.75) el2 = "幻";
  else if (f.sym > 0.8) el2 = "鋼";
  else if (f.tex > 0.5 && f.dom >= 2 && f.dom <= 4) el2 = "大地";
  if (el2 === el1) el2 = null;
  let hw = f.sat < 0.12 ? (f.val > 0.7 ? "白銀" : f.val < 0.3 ? "漆黒" : "灰青") : HN[f.dom];
  const sc = [
    [f.edge > 0.4, "嵐"],
    [f.sym > 0.78, "守護"],
    [f.con < 0.25, "静寂"],
    [f.val > 0.75, "残光"],
    [f.cx > 0.6, "幻影"],
    [f.tex > 0.45, "息吹"],
    [f.reg > 0.7, "結界"],
    [f.val < 0.3, "夜想"],
    [true, "夕景"],
  ];
  const sw = sc.find((s) => s[0])[1],
    tails = ["", "", "の主", "の使い", "の化身"];
  const name = hw + "の" + sw + tails[H[0] % 5];
  const sf = Math.max(f.ent, 0.05);
  const w = {
    ATK: 0.5 + f.con + 0.5 * f.edge,
    MAG: 0.5 + f.tex + f.cx * 0.8,
    DEF: 0.5 + f.sym + 0.5 * f.reg,
    RES: 0.5 + f.reg + 0.5 * f.sat,
    SPD: 0.5 + f.edge - 0.4 * f.sym + 0.2 * f.con,
    HP: 0.8 + f.val + 0.3 * f.sym,
    LUK: 0.3 + f.ent * 1.2,
  };
  const bal = 1 - Math.min(1, (Math.max(...Object.values(w)) - Math.min(...Object.values(w))) / 2);
  const bst = Math.round(400 + bal * 100 + (H[1] % 61) * 1.0);
  const sum = Object.values(w).reduce((a, b) => a + b);
  const st = {};
  for (const k in w) st[k] = Math.max(40, Math.min(200, Math.round((bst * w[k]) / sum)));
  /* rarity (provisional thresholds; to be calibrated on a reference set) */
  let s =
    0.26 * f.ent +
    0.18 * f.sym +
    0.2 * f.cx +
    0.14 * f.con +
    0.12 * Math.min(1, f.sat * 1.6) +
    0.1 * (H[2] / 255) +
    0.06 * Math.abs(f.reg - 0.5) * 2;
  s = Math.max(0, Math.min(1, s));
  let ri = rarIdx(s, f);

  /* skills */
  const SK = [
    [
      f.dom <= 1 || f.dom == 11,
      f.sat + f.val * 0.5,
      "紅蓮爆発",
      "炎の衝撃で敵全体を焼く",
      90,
      85,
      3,
      "火傷",
    ],
    [f.dom >= 6 && f.dom <= 7, f.sat + 0.3, "深海障壁", "味方全体のRESを上げる", 0, 100, 2, "RES上昇"],
    [true, f.con, "閃光斬", "敵単体へ高威力の一撃", 110, 80, 3, "急所率上昇"],
    [true, f.sym, "完全防御", "2ターン被ダメージを半減", 0, 100, 2, "DEF上昇"],
    [true, f.ent, "虹彩共鳴", "属性相性を無視して攻撃", 75, 95, 3, "相性補正"],
    [true, f.cx, "幻影乱舞", "3回連続の小ダメージ", 45, 75, 4, "麻痺"],
    [f.dom >= 3 && f.dom <= 4, f.sat + f.tex, "翠命再生", "味方1体のHPを回復", 0, 100, 3, "継続回復"],
    [f.dom >= 8 && f.dom <= 9, f.edge + f.sat * 0.5, "紫電連鎖", "雷が敵を連鎖して貫く", 70, 90, 3, "麻痺"],
  ]
    .filter((x) => x[0])
    .sort((a, b) => b[1] - a[1])[0];
  const sk = { name: SK[2], desc: SK[3], pow: SK[4], acc: SK[5], cd: SK[6], fx: SK[7], cost: 10 + ri * 3 };
  return {
    name,
    rarity: RAR[ri],
    els: el2 ? [el1, el2] : [el1],
    stats: st,
    skill: sk,
    score: Math.round(s * 1000) / 1000,
  };
}
async function analyze(file) {
  const bmp = await decode(file);
  const long = Math.max(bmp.width, bmp.height),
    k = 256 / long;
  const w = Math.max(1, Math.round(bmp.width * k)),
    h = Math.max(1, Math.round(bmp.height * k));
  const norm = px(bmp, w, h);
  const head = new TextEncoder().encode(bmp.width + "x" + bmp.height + ":");
  const buf = new Uint8Array(head.length + norm.length);
  buf.set(head);
  buf.set(norm, head.length);
  const H = await sha(buf),
    id = hex(H);
  const f = features(px(bmp, 64, 64), 64);
  const b = build(f, H),
    ph = phash(bmp);
  bmp.close();
  return { id, f, ...b, ph, rv: RV };
}
/* ---------- card ---------- */
function cardHTML(b, url, full) {
  const pts = Array.from(
    { length: 9 },
    (_, i) =>
      `<s style="left:${(i * 11 + 6) % 96}%;animation-delay:${-(i * 0.47)}s;animation-duration:${3 + (i % 3)}s"></s>`,
  ).join("");
  return `<div class="card${meta.frame && !b.opponent ? " prism" : ""}" data-r="${b.rarity}" style="--el:${EC[b.els[0]]}"><div class="holo"></div><span class="rb">${b.rarity}</span><span class="eb">${b.els.map((e) => `<i>${e}</i>`).join("")}</span>
 <div class="in"><div class="art"><img class="${meta.photos && b.blob && !b.opponent ? "" : "spirit"}" src="${cardSource(b)}" alt="${b.name}"><div class="pt">${pts}</div></div><div class="info"><div class="nm">${b.nick || b.name}</div><div class="mt"><span>Lv.${Math.min(99, 1 + Math.floor((b.exp || 0) / 100))}${"★".repeat(b.aw || 0)}</span><span>${locked(b) ? "◆ " : ""}${b.fav ? "★ " : ""}${b.id.slice(0, 4)}</span></div></div></div></div>`;
}
function tilt(el) {
  const c = el.querySelector(".card");
  if (!c) return;
  const mv = (e) => {
    const r = c.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    c.style.setProperty("--ry", x * 22 + "deg");
    c.style.setProperty("--rx", -y * 22 + "deg");
    c.style.setProperty("--hx", (x + 0.5) * 100 + "%");
  };
  el.onpointermove = mv;
  el.onpointerleave = () => {
    c.style.setProperty("--rx", "0deg");
    c.style.setProperty("--ry", "0deg");
  };
}
const urlOf = (b) => (!b.blob ? "" : b.th || b._u || (b._u = URL.createObjectURL(b.blob)));
function detailHTML(b) {
  const c = document.createElement("div");
  const mx = 200;
  const bars = Object.entries(b.stats)
    .map(
      ([k, v]) =>
        `<div class="bar"><em>${k}</em><u><b style="width:${(v / mx) * 100}%"></b></u><span>${v}</span></div>`,
    )
    .join("");
  return `<div class="stage">${cardHTML(b, urlOf(b))}</div><h2 class="serif" style="text-align:center;margin:0">${b.name}</h2><p class="sub" style="text-align:center">${RN[b.rarity]} ・ ${b.els.join(" / ")}</p>
 <div class="bars" style="--c1:${EC[b.els[0]]};--c2:#fff">${bars}</div>
 <div class="skill"><b>${b.skill.name}</b><p>${skillInfo(b).detail}</p><p>${skillInfo(b).value} ／ エネルギー消費 ${scost(b)}</p></div>
 <p class="id">画像ID：${b.id}<br>ルール：${b.rv}<br>希少度スコア：${b.score}</p>`;
}
/* ---------- flow ---------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms / (FAST ? 2 : 1)));
const FN = [
  ["con", "コントラスト"],
  ["ent", "色の多様性"],
  ["edge", "エッジ密度"],
  ["tex", "テクスチャ"],
  ["sym", "対称性"],
  ["reg", "規則性"],
];
/* ---------- daily theme ---------- */
const todayStr = () => {
  const d = new Date();
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
};
const THEMES = [
  { t: "赤・紅のものを撮ろう", test: (f) => f.dom === 0 || f.dom === 11 },
  { t: "青・水色のものを撮ろう", test: (f) => f.dom === 6 || f.dom === 7 },
  { t: "緑のものを撮ろう", test: (f) => f.dom === 3 || f.dom === 4 },
  { t: "明るいものを撮ろう", test: (f) => f.val >= 0.7 },
  { t: "暗い・夜のものを撮ろう", test: (f) => f.val <= 0.35 },
  { t: "カラフルなものを撮ろう", test: (f) => f.ent >= 0.55 },
  { t: "左右対称のものを撮ろう", test: (f) => f.sym >= 0.55 },
  { t: "細かい模様のものを撮ろう", test: (f) => f.tex >= 0.4 },
  { t: "くっきりしたものを撮ろう", test: (f) => f.con >= 0.5 },
  { t: "黄色・金色のものを撮ろう", test: (f) => f.dom === 2 },
];
const themeOf = (ts) => THEMES[Math.floor(Date.parse(ts + "T00:00:00") / 86400000) % THEMES.length];
/* ---------- weekly bingo / giant beast / achievements ---------- */
const weekKey = (d = new Date()) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return (
    x.getFullYear() +
    "-" +
    String(x.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(x.getDate()).padStart(2, "0")
  );
};
const weekSeed = (wk) => {
  let h = 7;
  for (const c of wk) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};
const BNAMES = [
  "赤・紅",
  "青・水色",
  "緑",
  "明るい",
  "暗い・夜",
  "カラフル",
  "左右対称",
  "細かい模様",
  "くっきり",
  "黄色・金色",
];
function bingoState(meta = windowState(), persist = true) {
  const wk = weekKey();
  if (!meta.bingo || meta.bingo.wk !== wk) {
    let sd = weekSeed(wk),
      idx = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (let i = idx.length - 1; i > 0; i--) {
      sd = (sd * 1103515245 + 12345) >>> 0;
      const j = sd % (i + 1);
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    meta.bingo = { wk, cells: idx.slice(0, 9), done: [0, 0, 0, 0, 0, 0, 0, 0, 0], lines: 0, full: 0 };
    if (persist) saveMeta();
  }
  return meta.bingo;
}
const BLINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
const lineCount = (d) => BLINES.filter((L) => L.every((i) => d[i])).length;
function applyBingo(f, meta) {
  const bs = bingoState(meta, false),
    hits = [];
  bs.cells.forEach((ti, i) => {
    if (!bs.done[i] && THEMES[ti].test(f)) {
      bs.done[i] = 1;
      hits.push(BNAMES[ti]);
    }
  });
  let gain = 0;
  if (hits.length) {
    const nl = lineCount(bs.done);
    if (nl > (bs.lines || 0)) {
      gain += 100 * (nl - (bs.lines || 0));
      meta.blines = (meta.blines || 0) + (nl - (bs.lines || 0));
      bs.lines = nl;
    }
    if (bs.done.every((x) => x) && !bs.full) {
      bs.full = 1;
      gain += 300;
      meta.bfull = (meta.bfull || 0) + 1;
    }
    if (gain) meta.sh += gain;
  }
  return { hits, gain, lines: bs.lines, full: !!bs.full };
}
const bossMax = () => 4000 + (weekSeed(weekKey()) % 5) * 500;
function bossState() {
  const wk = weekKey();
  if (!meta.boss || meta.boss.wk !== wk) {
    meta.boss = { wk, dmg: 0, done: 0 };
    saveMeta();
  }
  return meta.boss;
}
let BOSSB = null,
  BOSSWK = "";
async function bossBeast() {
  const wk = weekKey();
  if (BOSSB && BOSSWK === wk) return BOSSB;
  const bl = await guestBlob((weekSeed(wk) % 90000) + 12345),
    r = await analyze(bl),
    b = { ...r, opponent: true, blob: bl, nick: "", th: await mkTh(bl) };
  for (const k of ["ATK", "MAG", "DEF", "RES", "SPD"]) b.stats[k] = Math.round(b.stats[k] * 2.2);
  BOSSB = b;
  BOSSWK = wk;
  return b;
}
const tabCount = () => {
  const s = new Set();
  beasts.forEach((b) => b.els.forEach((e) => s.add(e + "|" + b.rarity)));
  return s.size;
};
const ACH = [
  {
    id: "rainbow",
    n: "虹を編む者",
    d: "外伝「色をなくした写真帳」の全3話をクリア",
    ok: () => meta.tale >= 3,
  },
  { id: "a10", n: "はじめの一歩", d: "幻獣を10体登録する", ok: () => beasts.length >= 10 },
  { id: "a50", n: "コレクター", d: "幻獣を50体登録する", ok: () => beasts.length >= 50 },
  { id: "a100", n: "大コレクター", d: "幻獣を100体登録する", ok: () => beasts.length >= 100 },
  { id: "a300", n: "図鑑の主", d: "幻獣を300体登録する", ok: () => beasts.length >= 300 },
  {
    id: "els12",
    n: "全属性の探究者",
    d: "12属性すべてを集める",
    ok: () => new Set(beasts.flatMap((b) => b.els)).size >= 12,
  },
  { id: "tab42", n: "色彩の収集家", d: "属性×レア度を42マス埋める", ok: () => tabCount() >= 42 },
  { id: "tab84", n: "完全収集家", d: "属性×レア度を84マスすべて埋める", ok: () => tabCount() >= 84 },
  {
    id: "ssr10",
    n: "高位召喚士",
    d: "SSR以上の幻獣を10体集める",
    ok: () => beasts.filter((b) => RAR.indexOf(b.rarity) >= 3).length >= 10,
  },
  {
    id: "lv30",
    n: "育成の達人",
    d: "いずれかの幻獣をLv.30にする",
    ok: () => beasts.some((b) => lvOf(b) >= 30),
  },
  { id: "aw3", n: "覚醒者", d: "覚醒3の幻獣を作る", ok: () => beasts.some((b) => (b.aw || 0) >= 3) },
  { id: "win50", n: "歴戦の勇者", d: "バトルで50勝する", ok: () => (meta.wins || 0) >= 50 },
  { id: "end5", n: "深淵への挑戦者", d: "エンドレスでWave 5をクリア", ok: () => (meta.end || 0) >= 5 },
  { id: "end10", n: "深淵の覇者", d: "エンドレスでWave 10をクリア", ok: () => (meta.end || 0) >= 10 },
  { id: "daily7", n: "毎日の撮影者", d: "今日のお題を7日達成する", ok: () => (meta.dcnt || 0) >= 7 },
  {
    id: "bingo1",
    n: "ビンゴマスター",
    d: "週間ビンゴで1ラインそろえる",
    ok: () => (meta.blines || 0) >= 1,
  },
  { id: "bingoF", n: "全マスの覇者", d: "週間ビンゴを全マス埋める", ok: () => (meta.bfull || 0) >= 1 },
  { id: "boss1", n: "巨獣ハンター", d: "巨大幻獣を討伐する", ok: () => (meta.bossKills || 0) >= 1 },
];
function checkAch(silent) {
  meta.ach = meta.ach || {};
  const got = [];
  for (const a of ACH) {
    if (!meta.ach[a.id] && a.ok()) {
      meta.ach[a.id] = 1;
      got.push(a);
    }
  }
  if (got.length) {
    saveMeta();
    if (!silent) got.forEach((a) => toast("実績解除：" + a.n));
  }
  return got;
}
function openAch() {
  checkAch(1);
  const rows = ACH.map((a) => {
    const has = !!(meta.ach && meta.ach[a.id]);
    return `<div class="skill"><b>${has ? "★ " : ""}${a.n}</b><p>${a.d}　―　${has ? "達成済み" : "未達成"}</p>${has ? (meta.title === a.id ? `<p>現在の称号に設定中です</p>` : `<button data-tid="${a.id}">称号にする</button>`) : ""}</div>`;
  }).join("");
  $("#rvw").innerHTML =
    `<h3 class="serif" style="margin-top:18px">実績・称号</h3><p class="sub">達成した実績は称号としてホーム画面に表示できます。</p>${rows}<button class="btn g" id="ok" style="margin-top:14px">閉じる</button>`;
  $("#rv").classList.add("on");
  $("#rv").scrollTop = 0;
  $("#ok").onclick = () => {
    $("#rv").classList.remove("on");
    refresh();
  };
  $("#rvw").onclick = (e) => {
    const t = e.target.closest("[data-tid]");
    if (t) {
      meta.title = t.dataset.tid;
      saveMeta();
      openAch();
    }
  };
}
function refresh() {
  $("#n-all").textContent = beasts.length + "/" + MAXB;
  $("#rst").textContent = beasts.length
    ? "レア度の内訳：" +
      RAR.map((r) => {
        const n = beasts.filter((b) => b.rarity === r).length;
        return r + " " + n + "（" + Math.round((n / beasts.length) * 100) + "%）";
      }).join(" / ") +
      "　スコア（最小・中央・最大）：" +
      (() => {
        const s = beasts
          .map((b) => b.score)
          .filter((x) => x != null)
          .sort((a, b) => a - b);
        return s.length ? [s[0], s[s.length >> 1], s[s.length - 1]].join("・") : "-";
      })()
    : "";
  $("#n-top").textContent = beasts.length
    ? beasts.reduce((a, b) => (RAR.indexOf(b.rarity) > RAR.indexOf(a) ? b.rarity : a), "N")
    : "-";
  $("#n-el").textContent = new Set(beasts.flatMap((b) => b.els)).size;
  const _td = todayStr(),
    _th = themeOf(_td);
  $("#daily").innerHTML =
    `<div class="skill" style="margin-top:14px"><b>今日のお題</b><p>${_th.t}　―　${meta.daily === _td ? "達成済み（結晶+30 獲得済み）" : "幻獣を登録すると自動で判定されます"}</p></div>`;
  const _bs = bingoState();
  $("#bingo").innerHTML =
    `<div class="skill" style="margin-top:14px"><b>今週のお題ビンゴ</b><p>${_bs.lines || 0}ライン達成／残り${9 - _bs.done.filter((x) => x).length}マス（月曜に更新。1ライン結晶+100、全マス+300）</p><div class="bgrid">${_bs.cells.map((ti, i) => `<button data-bingo="${ti}" ${_bs.done[i] ? "disabled" : ""}>${BNAMES[ti]}${_bs.done[i] ? " ✓" : ""}</button>`).join("")}</div></div>`;
  const _ta = ACH.find((a) => a.id === meta.title);
  $("#ttl").innerHTML =
    _ta && meta.ach && meta.ach[_ta.id]
      ? `<div class="skill" style="margin-top:14px"><b>称号</b><p>★ ${_ta.n}</p></div>`
      : "";
  checkAch();
  const _own = {};
  beasts.forEach((b) =>
    b.els.forEach((e) => {
      const k = e + "|" + b.rarity;
      _own[k] = (_own[k] || 0) + 1;
    }),
  );
  const _els = Object.keys(EC),
    _rows = ["MR", "LR", "UR", "SSR", "SR", "R", "N"],
    _got = Object.keys(_own).length;
  albumTable(_own, _got);
  const top =
      beasts.find((b) => b.id === meta.buddy) ||
      [...beasts].sort((a, b) => RAR.indexOf(b.rarity) - RAR.indexOf(a.rarity))[0],
    hero = $("#hero");
  renderHome(top);
  const els = ["全て", ...new Set(beasts.flatMap((b) => b.els))];
  if (!els.includes(filter)) filter = "全て";
  $("#flt").innerHTML = ["全て", ...RAR.filter((r) => beasts.some((b) => b.rarity === r)), ...els.slice(1)]
    .map((x) => `<button class="${x === filter ? "on" : ""}" data-f="${x}">${x}</button>`)
    .join("");
  let list = beasts.filter(
    (b) =>
      (!cell || b.els.some((e) => e + "|" + b.rarity === cell)) &&
      (filter === "全て" || b.rarity === filter || b.els.includes(filter)) &&
      (!QUERY || (b.name + (b.nick || "") + b.els.join("")).includes(QUERY)),
  );
  const _sk = {
    new: (a, b) => b.at - a.at,
    rar: (a, b) => RAR.indexOf(b.rarity) - RAR.indexOf(a.rarity) || bsum(b) - bsum(a),
    lv: (a, b) => lvOf(b) - lvOf(a) || (b.exp || 0) - (a.exp || 0),
    pow: (a, b) => bsum(b) - bsum(a),
    name: (a, b) => (a.nick || a.name).localeCompare(b.nick || b.name, "ja"),
  };
  list.sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || _sk[SORT](a, b));
  SHOWN = 0;
  LIST = list;
  $("#grid").innerHTML = "";
  if (list.length) {
    SHOWN = 0;
    more();
  } else {
    $("#more").hidden = true;
    $("#grid").innerHTML =
      `<div class="empty" style="grid-column:1/-1">${beasts.length ? "条件に合う幻獣がいません。" : "最初の1枚を撮ると、ここに幻獣が並びます。"}</div>`;
  }
}
function go(n) {
  if ($("#s-col").classList.contains("on")) rememberBook();
  document.activeElement?.blur();
  $$(".scr").forEach((s) => s.classList.toggle("on", s.id === "s-" + n));
  $$("nav button").forEach((b) => b.classList.toggle("on", b.dataset.go === n));
  $("main").scrollTop = 0;
  if (n === "col" || n === "home") refresh();
  if (n === "col") restoreBook();
  if (n === "bat") batHome();
  if (n === "par") partyView();
  if (n === "home") sizeInfo();
}
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-go]");
  if (g) go(g.dataset.go);
  const f = e.target.closest("[data-f]");
  if (f) {
    cell = null;
    filter = f.dataset.f;
    refresh();
  }
  const c = e.target.closest("#grid [data-id]");
  if (c) {
    if (SEL) toggleSel(c);
    else openDetail(c.dataset.id);
  }
});
$("#srch").oninput = (e) => {
  cell = null;
  QUERY = e.target.value.trim();
  refresh();
};
$("#srt").onchange = (e) => {
  SORT = e.target.value;
  refresh();
};
$("#pick").onclick = () => $("#f1").click();
$("#cam").onclick = () => $("#f2").click();
["f1", "f2"].forEach(
  (i) =>
    ($("#" + i).onchange = (e) => {
      const fl = [...e.target.files];
      e.target.value = "";
      fl.length > 1 ? batch(fl) : handle(fl[0]);
    }),
);
const dz = $("#drop");
["dragenter", "dragover"].forEach((t) =>
  dz.addEventListener(t, (e) => {
    e.preventDefault();
    dz.classList.add("h");
  }),
);
["dragleave", "drop"].forEach((t) =>
  dz.addEventListener(t, (e) => {
    e.preventDefault();
    dz.classList.remove("h");
  }),
);
dz.addEventListener("drop", (e) => {
  const fl = [...e.dataTransfer.files];
  fl.length > 1 ? batch(fl) : handle(fl[0]);
});
function phash(bmp) {
  const N = 32,
    d = px(bmp, N, N),
    g = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  const c = [];
  for (let u = 0; u < 8; u++)
    for (let v = 0; v < 8; v++) {
      let s = 0;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++)
          s +=
            g[y * N + x] *
            Math.cos(((2 * x + 1) * v * Math.PI) / 64) *
            Math.cos(((2 * y + 1) * u * Math.PI) / 64);
      c.push(s);
    }
  const m = c.slice(1).sort((a, b) => a - b)[31];
  let h = "";
  for (let i = 0; i < 64; i += 4) {
    let n = 0;
    for (let j = 0; j < 4; j++) n = n * 2 + (c[i + j] > m ? 1 : 0);
    h += n.toString(16);
  }
  return h;
}
function ham(a, b) {
  let n = 0;
  for (let i = 0; i < 16; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) {
      n += x & 1;
      x >>= 1;
    }
  }
  return n;
}
const b64 = (bl) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(bl);
  });
function unb64(u) {
  const [h, d] = u.split(","),
    m = (h.match(/:(.*?);/) || [])[1] || "image/png",
    s = atob(d),
    a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return new Blob([a], { type: m });
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
let meta = {
  id: "__meta",
  sh: 0,
  pt: [],
  inv: {},
  end: 0,
  daily: "",
  wins: 0,
  dcnt: 0,
  bossKills: 0,
  blines: 0,
  bfull: 0,
  ach: {},
  title: "",
  bingo: null,
  boss: null,
};
const saveMeta = () => dbPut(meta);
const TH = [0.553, 0.621, 0.674, 0.72, 0.76, 0.8];
function rarIdx(s, f) {
  let r = TH.filter((t) => s > t).length;
  if (f.ent < 0.15 && f.edge < 0.03) r = Math.min(r, 1);
  return r;
}
const scost = (b) => 1 + (RAR.indexOf(b.rarity) >> 1);
const MAXB = 300;
let SEL = null,
  PL = 60;
let LIST = [],
  SHOWN = 0;
function more() {
  const n = LIST.slice(SHOWN, SHOWN + 24);
  if (!n.length) return;
  $("#grid").insertAdjacentHTML(
    "beforeend",
    n.map((b) => `<div data-id="${b.id}">${cardHTML(b, urlOf(b))}</div>`).join(""),
  );
  SHOWN += n.length;
  $("#more").hidden = SHOWN >= LIST.length;
  if (SEL) selView();
}
new IntersectionObserver(
  (es) => {
    if (es.some((e) => e.isIntersecting)) more();
  },
  { root: $("main"), rootMargin: "400px" },
).observe($("#more"));
async function mkStore(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }),
    k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  if (k === 1 && file.size < 900000) {
    bmp.close();
    return file;
  }
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const x = c.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.fillStyle = "#000";
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const bl = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.86));
  return bl && bl.size < file.size ? bl : file;
}
async function sizeInfo() {
  try {
    const e = await navigator.storage.estimate();
    $("#sz").textContent =
      `保存容量：約${(e.usage / 1048576).toFixed(0)}MB 使用中` +
      (e.quota ? `（上限の目安 約${(e.quota / 1048576).toFixed(0)}MB）` : "");
  } catch (x) {
    $("#sz").textContent = "";
  }
}
async function shrinkAll() {
  const dm = $("#dm");
  let n = 0,
    saved = 0;
  dm.textContent = "縮小しています…";
  for (const b of beasts) {
    try {
      const nb = await mkStore(b.blob);
      if (nb !== b.blob) {
        saved += b.blob.size - nb.size;
        b.blob = nb;
        if (b._u) {
          URL.revokeObjectURL(b._u);
          b._u = null;
        }
        dbPut({ ...b, _u: undefined });
        n++;
      }
    } catch (e) {}
  }
  dm.textContent = n
    ? `${n}枚を縮小しました（約${(saved / 1048576).toFixed(1)}MB削減）。`
    : "縮小できる画像はありませんでした。";
  sizeInfo();
}
let sc = 0;
$("#shr").onclick = async (e) => {
  const b = e.currentTarget,
    t = "保存容量を減らす（画像を縮小）";
  if (!sc) {
    sc = 1;
    b.textContent = "もう一度押すと実行します（元の画像には戻せません）";
    setTimeout(() => {
      sc = 0;
      b.textContent = t;
    }, 5000);
    return;
  }
  sc = 0;
  b.textContent = t;
  await shrinkAll();
};
const okf = (f) =>
  f &&
  ["sat", "val", "con", "ent", "edge", "tex", "sym", "reg", "cx", "sec2"].every(
    (k) => typeof f[k] === "number" && f[k] >= 0 && f[k] <= 1,
  ) &&
  Number.isInteger(f.dom) &&
  f.dom >= 0 &&
  f.dom < 12 &&
  Number.isInteger(f.sec) &&
  f.sec >= 0 &&
  f.sec < 12;
async function restoreAnalysis(it, bl) {
  const a = it.a;
  if (a && typeof a.id === "string" && /^[0-9a-f]{64}$/.test(a.id) && okf(a.f)) {
    const H = Uint8Array.from(a.id.match(/../g).map((h) => parseInt(h, 16))),
      f = {};
    for (const k of ["dom", "sec", "sec2", "sat", "val", "con", "ent", "edge", "tex", "sym", "reg", "cx"])
      f[k] = a.f[k];
    return {
      id: a.id,
      f,
      ...build(f, H),
      ph: /^[0-9a-f]{16}$/.test(a.ph || "") ? a.ph : phash(await createImageBitmap(bl)),
      rv: RV,
    };
  }
  return analyze(bl);
}
setTimeout(sizeInfo, 800);
document.addEventListener("DOMContentLoaded", async () => {
  await openDB();
  const all = await dbAll(),
    mt = all.find((x) => x.id === "__meta");
  if (mt) meta = { ...meta, ...mt };
  beasts = all.filter((x) => x.id !== "__meta").sort((a, b) => b.at - a.at); // Existing identities and rarity rolls are permanent.
  for (const b of beasts)
    if (!b.th) {
      try {
        b.th = await mkTh(b.blob);
        dbPut({ ...b, _u: undefined });
      } catch (e) {}
    }
  initHome();
  initArt();
  initAlbum();
  refresh();
  $("#app").inert = false;
  if (!db) storageWarning();
  for (const b of beasts)
    if (!b.ph) {
      try {
        b.ph = phash(await createImageBitmap(b.blob, { imageOrientation: "from-image" }));
        dbPut({ ...b, _u: undefined });
      } catch (e) {}
    }
});
