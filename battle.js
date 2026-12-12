/* ---------- battle ---------- */
const ADV = {
  炎: ["氷", "生命", "鋼"],
  水: ["炎", "大地"],
  風: ["大地", "生命"],
  雷: ["水", "風"],
  氷: ["風", "大地"],
  大地: ["雷", "鋼"],
  光: ["闇"],
  闇: ["光", "幻"],
  生命: ["水", "大地"],
  鋼: ["氷", "幻"],
  幻: ["光"],
};
const SN = { burn: "火傷", para: "麻痺", defUp: "防↑", resUp: "抗↑", regen: "再生", guard: "防御" };
const beats = (a, d) => a.els.some((x) => d.els.some((y) => (ADV[x] || []).includes(y)));
const mult = (a, d) => (beats(a, d) ? 1.5 : beats(d, a) ? 0.7 : 1);
let B = null,
  ac;
function snd(f, d = 0.12, t = "square", v = 0.06, s = 0.5) {
  if (MUTE) return;
  try {
    ac = ac || new AudioContext();
    const o = ac.createOscillator(),
      g = ac.createGain(),
      n = ac.currentTime;
    o.type = t;
    o.frequency.setValueAtTime(f, n);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f * s), n + d);
    g.gain.setValueAtTime(v, n);
    g.gain.exponentialRampToValueAtTime(0.001, n + d);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(n + d);
  } catch (e) {}
}
function rng(s) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function guestBlob(seed) {
  const R = rng(seed),
    c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d"),
    h = R() * 360;
  const g = x.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, `hsl(${h},${40 + R() * 50}%,${15 + R() * 30}%)`);
  g.addColorStop(1, `hsl(${(h + 40 + R() * 120) % 360},${50 + R() * 40}%,${35 + R() * 35}%)`);
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14; i++) {
    x.globalAlpha = 0.15 + R() * 0.4;
    x.fillStyle = `hsl(${(h + R() * 200) % 360},80%,${30 + R() * 50}%)`;
    x.beginPath();
    x.arc(R() * 256, R() * 256, 10 + R() * 70, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
  x.strokeStyle = "#fff8";
  const k = (R() * 10) | 0;
  for (let i = 0; i < k; i++) {
    x.beginPath();
    x.moveTo(R() * 256, R() * 256);
    x.lineTo(R() * 256, R() * 256);
    x.stroke();
  }
  return new Promise((r) => c.toBlob((b) => r(b), "image/png"));
}
const bsum = (b) => Object.values(b.stats).reduce((a, c) => a + c, 0);
const party = () => {
  const p = meta.pt.map((id) => beasts.find((b) => b.id === id)).filter(Boolean);
  return p.length ? p : [...beasts].sort((a, b) => bsum(b) - bsum(a)).slice(0, 3);
};
function batHome() {
  modeView();
  const ps = party();
  $("#bparty").innerHTML = ps.length
    ? ps.map((b) => `<div>${cardHTML(b, urlOf(b))}</div>`).join("")
    : `<div class="empty" style="grid-column:1/-1">登録した幻獣がいないため、仮の味方で戦います。</div>`;
}
function unit(b, mul, guest) {
  const lv = 1 + Math.floor((b.exp || 0) / 100),
    k = (1 + 0.03 * (lv - 1)) * mul,
    s = effStats(b),
    mhp = Math.round((s.HP * 2.6 + 50) * k);
  return {
    b,
    guest,
    mhp,
    hp: mhp,
    atk: s.ATK * k,
    mag: s.MAG * k,
    def: s.DEF * k,
    res: s.RES * k,
    spd: s.SPD * k,
    luk: s.LUK,
    cd: 0,
    st: {},
    url: cardSource(b),
  };
}
const sideOf = (u) => (B.P.includes(u) ? "p" : "e"),
  foes = (s) => (s === "p" ? B.E : B.P),
  allies = (s) => (s === "p" ? B.P : B.E),
  nm = (u) => u.b.name;
const elOf = (u) => document.getElementById(sideOf(u) + (sideOf(u) === "p" ? B.P : B.E).indexOf(u));
const lg = (t) => {
  $("#blog").textContent = t;
};
const mini = (u, i, s) =>
  `<div class="bu" id="${s}${i}" data-i="${i}"><div class="card" data-r="${u.b.rarity}" style="--el:${EC[u.b.els[0]]}"><span class="rb">${u.b.rarity}</span><div class="in"><div class="art"><img class="${u.url.startsWith("data:image/svg") ? "spirit" : ""}" src="${u.url}" alt=""></div><div class="info"><div class="nm">${nm(u)}</div><div class="hp"><b></b></div></div></div></div><span class="stt"></span></div>`;
function draw() {
  [...B.P, ...B.E].forEach((u) => {
    const e = elOf(u);
    e.querySelector(".hp b").style.width = (u.hp / u.mhp) * 100 + "%";
    e.classList.toggle("dead", u.hp <= 0);
    e.querySelector(".stt").innerHTML = Object.keys(u.st)
      .map((k) => `<i>${SN[k]}</i>`)
      .join("");
  });
  $("#gb").style.width = B.g + "%";
  $("#en").innerHTML =
    `<span>味方　<b style="color:#5ac8ff">${"●".repeat(B.en.p)}</b><b style="color:#2c2652">${"●".repeat(8 - B.en.p)}</b></span><span>敵　<b style="color:#ff7aa8">${"●".repeat(B.en.e)}</b><b style="color:#2c2652">${"●".repeat(8 - B.en.e)}</b></span>`;
  $("#bt").classList.toggle("full", B.g >= 100);
  $("#bt").classList.toggle("last", B.E.filter((x) => x.hp > 0).length === 1);
}
async function hit(t, dmg, m, crit, col) {
  const e = elOf(t);
  if (t.b.aw >= 2 && !t.nd && dmg >= t.hp) {
    t.nd = 1;
    dmg = Math.max(0, t.hp - 1);
  }
  const _bh = t.hp;
  t.hp = Math.max(0, t.hp - dmg);
  if (B && B.o && B.o.boss && B.E.includes(t)) B.dmg = (B.dmg || 0) + (_bh - t.hp);
  const b = document.createElement("i");
  b.className = "fxb";
  b.style.setProperty("--fc", col);
  e.appendChild(b);
  setTimeout(() => b.remove(), 700);
  const d = document.createElement("span");
  d.className = "dn";
  d.style.color = m > 1 ? "#ffe05a" : m < 1 ? "#9ab" : "#fff";
  d.textContent = (crit ? "会心 " : "") + dmg + (m > 1 ? " 効果抜群" : m < 1 ? " いまいち" : "");
  e.appendChild(d);
  setTimeout(() => d.remove(), 1000);
  e.classList.add("sh");
  setTimeout(() => e.classList.remove("sh"), 360);
  {
    const h = HS[B.el] || [200, "sawtooth"];
    snd(crit ? h[0] * 2 : h[0], 0.15, h[1], 0.07);
    if (t.hp <= 0) snd(120, 0.5, "sawtooth", 0.08, 0.3);
  }
  draw();
  await sleep(380);
}
function heal(t, v) {
  t.hp = Math.min(t.mhp, t.hp + v);
  const e = elOf(t),
    d = document.createElement("span");
  d.className = "dn";
  d.style.color = "#5aff9a";
  d.textContent = "+" + v;
  e.appendChild(d);
  setTimeout(() => d.remove(), 1000);
  snd(660, 0.25, "sine", 0.06, 1.6);
  draw();
}
async function strike(u, t, pow, kind, o = {}) {
  const s = sideOf(u),
    a = kind === "m" ? u.mag : u.atk,
    d = kind === "m" ? t.res * (t.st.resUp ? 1.4 : 1) : t.def * (t.st.defUp ? 1.4 : 1),
    m = o.ig ? 1.2 : mult(u.b, t.b),
    lk = allies(s).some((x) => x !== u && x.hp > 0 && x.b.els.some((e) => u.b.els.includes(e))) ? 1.1 : 1,
    crit = Math.random() < 0.06 + u.luk / 1500 + (o.crit || 0);
  let dmg =
    pow *
    Math.max(0.55, Math.min(1.8, a / d)) *
    0.9 *
    m *
    lk *
    (crit ? 1.5 : 1) *
    (0.92 + Math.random() * 0.16);
  if (t.st.guard) dmg *= 0.5;
  if (u.b.aw >= 3) dmg *= 1.15;
  dmg = Math.max(1, Math.round(dmg));
  B.g = Math.min(100, B.g + (s === "p" ? 12 + (crit ? 6 : 0) : 7));
  if (s === "e" && B.d === 2) B.eg = Math.min(100, (B.eg || 0) + 14);
  B.el = u.b.els[0];
  await hit(t, dmg, m, crit, EC[u.b.els[0]]);
}
async function skill(u, s, a) {
  const sk = { ...u.b.skill, pow: Math.round(u.b.skill.pow * (1 + 0.12 * ((u.b.sl || 1) - 1))) },
    N = sk.name,
    fo = foes(s).filter((x) => x.hp > 0),
    al = allies(s).filter((x) => x.hp > 0),
    st = (t, k, n, p) => {
      if (t.hp > 0 && Math.random() < p) t.st[k] = n;
    };
  B.en[s] -= scost(u.b);
  u.us = 1;
  lg(`${nm(u)}の「${N}」`);
  await sleep(450);
  const T = a.tg && a.tg.hp > 0 ? a.tg : fo[0];
  skfx(u, N, T);
  if (N === "紅蓮爆発") {
    for (const t of fo) {
      await strike(u, t, sk.pow * 0.7, "m");
      st(t, "burn", 3, 0.6);
    }
  } else if (N === "深海障壁") {
    al.forEach((t) => (t.st.resUp = 3));
    lg("味方全体のRESが上がった");
    snd(500, 0.3, "sine", 0.06, 1.5);
    await sleep(600);
  } else if (N === "閃光斬") await strike(u, T, sk.pow, "p", { crit: 0.25 });
  else if (N === "完全防御") {
    u.st.guard = 3;
    u.st.defUp = 3;
    lg(`${nm(u)}は鉄壁の構え`);
    snd(260, 0.3, "triangle");
    await sleep(600);
  } else if (N === "虹彩共鳴") await strike(u, T, sk.pow, "m", { ig: 1 });
  else if (N === "幻影乱舞") {
    for (let i = 0; i < 3; i++) {
      const f = foes(s).filter((x) => x.hp > 0);
      if (!f.length) break;
      const t = f[Math.floor(Math.random() * f.length)];
      await strike(u, t, sk.pow, "m");
      st(t, "para", 2, 0.25);
    }
  } else if (N === "翠命再生") {
    const t = [...al].sort((x, y) => x.hp / x.mhp - y.hp / y.mhp)[0];
    heal(t, Math.round(t.mhp * 0.35));
    t.st.regen = 3;
    await sleep(600);
  } else if (N === "紫電連鎖") {
    await strike(u, T, sk.pow, "m");
    st(T, "para", 2, 0.4);
    const o = foes(s).filter((x) => x.hp > 0 && x !== T)[0];
    if (o) {
      await strike(u, o, sk.pow * 0.6, "m");
      st(o, "para", 2, 0.3);
    }
  } else await strike(u, T, sk.pow || 50, "p");
}
async function ult(u) {
  const s = sideOf(u);
  if (s === "p") B.g = 0;
  else B.eg = 0;
  draw();
  lg(`${nm(u)}の必殺技`);
  await ultfx(u);
  for (const t of foes(s).filter((x) => x.hp > 0)) await strike(u, t, 80, "m");
}
function ai(u, s = "e") {
  if (s === "p" && B.g >= 100) return { t: "ult" };
  if (s === "e" && B.d === 2 && (B.eg || 0) >= 100) return { t: "ult" };
  const tg = foes(s).filter((x) => x.hp > 0),
    sc = (t) => mult(u.b, t.b) * 2 - t.hp / t.mhp,
    t = tg.sort((a, b) => sc(b) - sc(a))[0],
    sk = u.b.skill;
  if (B.en[s] >= scost(u.b) && Math.random() < (s === "p" ? 0.8 : [0.5, 0.75, 1][B.d])) {
    if (sk.name === "翠命再生" && !allies(s).some((x) => x.hp > 0 && x.hp / x.mhp < 0.6))
      return { t: "atk", tg: t };
    if (sk.name === "完全防御" && u.st.guard) return { t: "atk", tg: t };
    return { t: "sk", tg: t };
  }
  if (u.hp / u.mhp < 0.3 && Math.random() < 0.3) return { t: "def" };
  return { t: "atk", tg: t };
}
function pick(u) {
  return new Promise((res) => {
    const sk = u.b.skill,
      pan = $("#pan"),
      single = ["閃光斬", "虹彩共鳴", "紫電連鎖"].includes(sk.name);
    elOf(u).classList.add("act");
    B.pk = res;
    B.pu = u;
    pan.innerHTML = `<div class="who">${nm(u)}の行動</div><div class="acts"><button data-a="atk">通常攻撃</button><button data-a="sk" ${B.en.p < scost(u.b) ? "disabled" : ""}>${sk.name}　EN${scost(u.b)}</button><button data-a="def">防御</button><button data-a="ult" ${B.g < 100 ? "disabled" : ""}>必殺技</button></div>`;
    pan.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      const a = b.dataset.a,
        done = (tg) => {
          B.pk = null;
          pan.innerHTML = "";
          pan.onclick = null;
          $$(".bu").forEach((x) => x.classList.remove("tg", "act"));
          B.tgfn = null;
          res({ t: a, tg });
        };
      if (a === "atk" || (a === "sk" && single)) {
        pan.innerHTML = `<div class="who">対象の敵をタップ</div>`;
        $$("#erow .bu").forEach((x, i) => {
          if (B.E[i].hp > 0) {
            x.classList.add("tg");
            const m = mult(u.b, B.E[i].b);
            x.dataset.m = m > 1 ? "有利" : m < 1 ? "不利" : "";
          }
        });
        B.tgfn = (i) => done(B.E[i]);
      } else done(null);
    };
  });
}
async function act(u, s) {
  if (u.st.burn) {
    await hit(u, Math.round(u.mhp * 0.08), 1, 0, "#ff6a3a");
    if (u.hp <= 0) {
      lg(`${nm(u)}は火傷で倒れた`);
      return;
    }
  }
  if (u.st.regen) heal(u, Math.round(u.mhp * 0.08));
  if (u.st.para && Math.random() < 0.5) {
    lg(`${nm(u)}は麻痺で動けない`);
    snd(120, 0.2);
    await sleep(700);
    return endAct(u);
  }
  const a = s === "p" && !AUTO ? await pick(u) : ai(u, s),
    e = elOf(u);
  e.classList.add("lg");
  setTimeout(() => e.classList.remove("lg"), 430);
  if (a.t === "def") {
    B.en[s] = Math.min(8, B.en[s] + 1);
    u.st.guard = 2;
    lg(`${nm(u)}は身を守っている`);
    snd(300, 0.15, "triangle");
    await sleep(600);
  } else if (a.t === "atk") {
    B.en[s] = Math.min(8, B.en[s] + 1);
    lg(`${nm(u)}の攻撃`);
    await sleep(250);
    const t = a.tg && a.tg.hp > 0 ? a.tg : foes(s).find((x) => x.hp > 0);
    await strike(u, t, 40, "p");
  } else if (a.t === "sk") await skill(u, s, a);
  else await ult(u);
  endAct(u);
}
function endAct(u) {
  for (const k in u.st) if (--u.st[k] <= 0) delete u.st[k];
  if (u.us) u.us = 0;
  else u.cd = Math.max(0, u.cd - 1);
  draw();
}
function end(w) {
  if (B.o.demo) return finishSample(w);
  const win = w === "p",
    gain = win ? 40 + B.d * 20 : 12,
    ups = [];
  B.P.forEach((u) => {
    if (!u.guest) {
      const o = 1 + Math.floor((u.b.exp || 0) / 100);
      u.b.exp = (u.b.exp || 0) + gain;
      const l = 1 + Math.floor(u.b.exp / 100);
      if (l > o) ups.push(`${nm(u)} が Lv.${l} に上がった`);
      dbPut({ ...u.b, _u: undefined });
    }
  });
  const sh = win ? 30 + B.d * 10 + B.d * B.d * 15 : 8,
    shE = B.o.end ? (win ? 15 + B.o.end * 5 : 5) : sh;
  let drop = null;
  meta.sh += shE;
  if (win && Math.random() < 0.6) {
    drop = EQ[(Math.random() * EQ.length) | 0];
    meta.inv[drop.id] = (meta.inv[drop.id] || 0) + 1;
  }
  let bonus = "";
  if (win && B.o.st != null && (meta.story || 0) === B.o.st) {
    meta.story = B.o.st + 1;
    const r = 80 + B.o.st * 40,
      q = EQ[(Math.random() * EQ.length) | 0];
    meta.sh += r;
    meta.inv[q.id] = (meta.inv[q.id] || 0) + 1;
    bonus = `初クリア報酬 結晶 +${r}／${q.n}${B.o.st === 4 ? "　全章クリア！" : ""}`;
  } else if (win && B.o.cid) {
    meta.ch = meta.ch || {};
    const c = CH.find((x) => x.id === B.o.cid);
    if (c && !meta.ch[c.id]) {
      meta.ch[c.id] = 1;
      meta.sh += c.r;
      bonus = `初クリア報酬 結晶 +${c.r}`;
    }
  }
  if (win) meta.wins = (meta.wins || 0) + 1;
  saveMeta();
  win ? fin() : snd(180, 0.8, "sawtooth", 0.06, 0.4);
  B.busy = 0;
  lg(win ? "敵を倒した" : "味方が全滅した");
  if (B.o.end) {
    if (win) meta.end = Math.max(meta.end || 0, B.o.end);
    saveMeta();
    $("#pan").innerHTML = win
      ? `<div class="res w"><h2 class="serif" style="margin:0">Wave ${B.o.end} クリア！</h2><p style="margin:2px 0 10px">経験値 +${gain}　結晶 +${shE}${drop ? `<br>装備を入手：${drop.n}` : ""}${ups.length ? "<br>" + ups.join("<br>") : ""}<br>自己ベスト：Wave ${meta.end || 0} クリア</p><button class="btn" id="nxw">Wave ${B.o.end + 1}へ進む</button><button class="btn g" id="bx" style="margin-top:8px">やめる</button></div>`
      : `<div class="res l"><h2 class="serif" style="margin:0">Wave ${B.o.end} で敗北</h2><p style="margin:2px 0 10px">経験値 +${gain}　結晶 +${shE}${ups.length ? "<br>" + ups.join("<br>") : ""}<br>自己ベスト：Wave ${meta.end || 0} クリア</p><button class="btn" id="bx">戻る</button></div>`;
    $("#bx").onclick = () => {
      $("#bt").classList.remove("on");
      go("bat");
    };
    const nx = $("#nxw");
    if (nx)
      nx.onclick = () => {
        const wv = B.o.end + 1;
        startBattle(1, { end: wv, mul: 0.8 + 0.15 * (wv - 1), seed: (Date.now() % 99991) + wv * 131 });
      };
    return;
  }
  if (B.o.boss) {
    const bs = bossState(),
      mx = bossMax(),
      dealt = B.dmg || 0;
    let bt = "";
    if (!bs.done) {
      bs.dmg = Math.min(mx, bs.dmg + dealt);
      if (bs.dmg >= mx) {
        bs.done = 1;
        meta.bossKills = (meta.bossKills || 0) + 1;
        meta.sh += 200;
        bt = `<br>巨大幻獣を倒しきった！　討伐ボーナス 結晶 +200`;
      }
    }
    saveMeta();
    const pct = Math.round((bs.dmg / mx) * 100);
    $("#pan").innerHTML =
      `<div class="res ${win ? "w" : "l"}"><h2 class="serif" style="margin:0">${win ? "巨大幻獣に勝利" : "巨大幻獣に敗北"}</h2><p style="margin:2px 0 10px">今回のダメージ：${dealt}<br>累計ダメージ：${bs.dmg} / ${mx}（${pct}%）<br>経験値 +${gain}　結晶 +${shE}${bt}${drop ? `<br>装備を入手：${drop.n}` : ""}${ups.length ? "<br>" + ups.join("<br>") : ""}</p><button class="btn" id="bx">戻る</button></div>`;
    $("#bx").onclick = () => {
      $("#bt").classList.remove("on");
      go("bat");
    };
    checkAch();
    return;
  }
  $("#pan").innerHTML =
    `<div class="res ${win ? "w" : "l"}"><h2 class="serif" style="margin:0">${win ? "勝利" : "敗北"}</h2><p style="margin:2px 0 10px">経験値 +${gain}　結晶 +${sh}${bonus ? `<br>${bonus}` : ""}${drop ? `<br>装備を入手：${drop.n}` : ""}${ups.length ? "<br>" + ups.join("<br>") : ""}</p><button class="btn" id="bx">戻る</button></div>`;
  $("#bx").onclick = () => {
    $("#bt").classList.remove("on");
    go("bat");
  };
}
const UST = {
  炎: "rise",
  生命: "rise",
  水: "sweep",
  風: "sweep",
  鋼: "sweep",
  光: "burst",
  氷: "burst",
  無: "burst",
  幻: "burst",
  雷: "strobe",
  闇: "dark",
  大地: "quake",
};
function cap(t, c, sz) {
  const e = document.createElement("div");
  e.className = "ucap";
  e.style.setProperty("--fc", c);
  if (sz) e.style.fontSize = sz;
  e.textContent = t;
  document.body.appendChild(e);
  setTimeout(() => e.remove(), 950);
}
function scr(s, c) {
  const f = document.createElement("div");
  f.className = "ufx " + s;
  f.style.setProperty("--fc", c);
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1000);
}
async function ultfx(u) {
  const el = u.b.els[0],
    s = UST[el] || "burst";
  scr(s, EC[el]);
  cap(u.b.skill.name + "・極", EC[el]);
  if (s === "quake") {
    $("#bt").classList.add("qk");
    setTimeout(() => $("#bt").classList.remove("qk"), 900);
  }
  snd(110, 0.7, "sawtooth", 0.09, 3);
  snd(660, 0.5, "sine", 0.05, 2);
  await sleep(900);
}
async function intro() {
  const us = [...B.E.map((u, i) => [u, "e" + i]), ...B.P.map((u, i) => [u, "p" + i])];
  $$("#bt .bu").forEach((x) => x.classList.add("hid"));
  cap("戦闘開始", "#9a7bff");
  await sleep(700);
  for (const [u, id] of us) {
    const e = document.getElementById(id),
      ri = RAR.indexOf(u.b.rarity);
    e.classList.remove("hid");
    e.classList.add("sm");
    snd(300 + ri * 90, 0.25, "triangle", 0.06, 2);
    if (ri >= 3) {
      scr("burst", EC[u.b.els[0]]);
      cap(u.b.rarity + " " + u.b.name, EC[u.b.els[0]], "22px");
      await sleep(750);
    } else await sleep(260);
    setTimeout(() => e.classList.remove("sm"), 700);
  }
  lg("バトル開始");
  await sleep(300);
}
async function loop() {
  for (let r = 1; ; r++) {
    $("#btt").textContent = "ラウンド " + r;
    const order = [...B.P.map((u) => [u, "p"]), ...B.E.map((u) => [u, "e"])]
      .filter((x) => x[0].hp > 0)
      .sort((a, b) => b[0].spd - a[0].spd);
    $("#ord").innerHTML = order.map(([u, s]) => `<img class="${s}" src="${u.url}" alt="">`).join("");
    for (const [u, s] of order) {
      if (u.hp <= 0) continue;
      await act(u, s);
      const w = B.E.every((x) => x.hp <= 0) ? "p" : B.P.every((x) => x.hp <= 0) ? "e" : 0;
      if (w) return end(w);
      await sleep(300);
    }
  }
}
async function startBattle(d, o = {}) {
  if (B && B.busy) return;
  const mul = o.mul || [0.8, 1, 1.5][d],
    mk = async (seed) => {
      const bl = await guestBlob(seed),
        r = await analyze(bl);
      return { ...r, opponent: true, blob: bl, nick: "", th: await mkTh(bl) };
    };
  B = { busy: 1, P: [], E: [], g: 0, d, o, en: { p: 2, e: d === 2 ? 3 : 2 } };
  const P = (o.lead ? [o.lead] : party()).map((b) => unit(b, 1, !!o.demo));
  for (let g = 0; P.length < 3 && !o.noGuest; g++) P.push(unit(await mk(777 + g * 31), 1, 1));
  const sd = o.seed ?? Date.now() % 99991,
    E = [];
  if (o.foes && o.foes.length) {
    for (const fb of o.foes) E.push(unit(fb, 1));
  } else for (let i = 0; i < 3; i++) E.push(unit(await mk(sd + i * 97), mul));
  B.P = P;
  B.E = E;
  B.g = P.some((u) => (u.b.aw || 0) >= 1) ? 20 : 0;
  $("#bt").innerHTML =
    `<div class="bw" style="--bc:${bcol(o)};background:radial-gradient(420px 260px at 50% 10%,${bcol(o)}44,transparent),radial-gradient(420px 260px at 50% 92%,${EC[P[0].b.els[0]]}44,transparent)"><div class="bbg">${Array.from({ length: 14 }, (_, i) => `<s style="left:${i * 7 + 3}%;animation-delay:${-i * 0.8}s;animation-duration:${5 + (i % 4)}s"></s>`).join("")}</div><div class="bh"><span id="btt"></span><span class="bb"><button id="auto">オート</button><button id="fast">倍速</button><button id="mute">${MUTE ? "消音" : "音"}</button></span><div class="ord" id="ord"></div></div><div class="row3" id="erow">${E.map((u, i) => mini(u, i, "e")).join("")}</div><div class="mid"><div id="blog"></div><div class="gg"><b id="gb"></b></div><div class="en" id="en"></div></div><div class="row3" id="prow">${P.map((u, i) => mini(u, i, "p")).join("")}</div><div id="pan"></div></div>`;
  $("#bt").classList.add("on");
  $("#auto").classList.toggle("on", !!AUTO);
  $("#fast").classList.toggle("on", !!FAST);
  draw();
  await intro();
  loop();
}
$(".dif").onclick = (e) => {
  const b = e.target.closest("[data-d]");
  if (b) startBattle(+b.dataset.d);
};
$("#bt").addEventListener("click", (e) => {
  const x = e.target.closest("#erow .bu.tg");
  if (x && B.tgfn) B.tgfn(+x.dataset.i);
});
let AUTO = 0,
  FAST = 0,
  MUTE = 0;
$("#bt").addEventListener("click", (e) => {
  const b = e.target.closest("#auto,#fast,#mute");
  if (!b || !B) return;
  if (b.id === "mute") {
    MUTE = MUTE ? 0 : 1;
    b.classList.toggle("on", !!MUTE);
    b.textContent = MUTE ? "消音" : "音";
    return;
  }
  if (b.id === "fast") {
    FAST = FAST ? 0 : 1;
    b.classList.toggle("on", !!FAST);
    return;
  }
  AUTO = AUTO ? 0 : 1;
  b.classList.toggle("on", !!AUTO);
  if (AUTO && B.pk) {
    const r = B.pk,
      u = B.pu;
    B.pk = null;
    $$(".bu").forEach((x) => x.classList.remove("tg", "act"));
    $("#pan").onclick = null;
    $("#pan").innerHTML = "";
    B.tgfn = null;
    r(ai(u, "p"));
  }
});
let MODE = "cpu",
  FRP = null;
const ST = [
  {
    t: "第1章　色彩の目覚め",
    s: "あなたの写真が光り始めた。最初の試練は、色を失った小さな幻獣たち。",
    mul: 0.7,
    sd: 2001,
    d: 0,
  },
  {
    t: "第2章　灰色の回廊",
    s: "彩度を奪われた回廊。光を宿す幻獣だけが先へ進める。",
    mul: 0.85,
    sd: 2002,
    d: 0,
  },
  { t: "第3章　虹彩の森", s: "色が混ざり合う森で、迷い込んだ幻獣たちが牙をむく。", mul: 1, sd: 2003, d: 1 },
  { t: "第4章　無彩の城", s: "全ての色を呑み込む城。守護者たちは強大だ。", mul: 1.25, sd: 2004, d: 1 },
  { t: "終章　色彩の王", s: "色彩を支配する王との最終決戦。", mul: 1.55, sd: 2005, d: 2 },
];
const rI = (b) => RAR.indexOf(b.rarity);
const CH = [
  {
    id: "c1",
    t: "炎の試練",
    d: "炎属性の幻獣だけで挑む",
    ok: (p) => p.every((b) => b.els.includes("炎")),
    mul: 1.1,
    sd: 1101,
    dd: 1,
    r: 60,
  },
  {
    id: "c2",
    t: "静かなる水面",
    d: "水属性の幻獣だけで挑む",
    ok: (p) => p.every((b) => b.els.includes("水")),
    mul: 1.1,
    sd: 1102,
    dd: 1,
    r: 60,
  },
  {
    id: "c3",
    t: "低レアの意地",
    d: "N・Rの幻獣だけで挑む",
    ok: (p) => p.every((b) => rI(b) <= 1),
    mul: 0.9,
    sd: 1103,
    dd: 1,
    r: 80,
  },
  {
    id: "c4",
    t: "同属性の絆",
    d: "2体以上、全員が共通の属性を持つ",
    ok: (p) => p.length >= 2 && Object.keys(EC).some((e) => p.every((b) => b.els.includes(e))),
    mul: 1.2,
    sd: 1104,
    dd: 1,
    r: 70,
  },
  {
    id: "c5",
    t: "少数精鋭",
    d: "1体だけで3体に挑む",
    ok: (p) => p.length === 1,
    mul: 0.8,
    sd: 1105,
    dd: 2,
    r: 120,
  },
  {
    id: "c6",
    t: "高みへ",
    d: "SSR以上の幻獣だけで挑む",
    ok: (p) => p.every((b) => rI(b) >= 3),
    mul: 1.4,
    sd: 1106,
    dd: 2,
    r: 150,
  },
];
function modeView() {
  $$(".mm").forEach((x) => (x.hidden = x.id !== "m-" + MODE));
  $$("#bmode button").forEach((b) => b.classList.toggle("on", b.dataset.m === MODE));
  if (MODE === "story")
    $("#m-story").innerHTML = ST.map((c, i) => {
      const open = (meta.story || 0) >= i,
        dn = (meta.story || 0) > i;
      return `<div class="skill"><b>${c.t}${dn ? "　クリア" : ""}</b><p>${c.s}</p><button class="btn ${open ? "" : "g"}" data-st="${i}" ${open ? "" : "disabled"} style="margin-top:8px">${open ? (dn ? "もう一度挑む" : "挑戦する") : "前の章をクリアで解放"}</button></div>`;
    }).join("");
  if (MODE === "fr")
    $("#m-fr").innerHTML =
      `<div class="skill"><b>フレンドバトル（ゴースト対戦）</b><p>フレンドから受け取ったパーティファイルを読み込むと、そのパーティと戦えます（相手の操作はAIが行います）。報酬はCPUバトル「ふつう」と同じです。読み込んだパーティは、この画面を開いている間だけ有効です。</p>${FRP ? `<div class="grid3" style="margin-top:10px">${FRP.map((b) => `<div>${cardHTML(b, urlOf(b))}</div>`).join("")}</div><button class="btn" data-fr="1" style="margin-top:8px">このパーティと戦う</button>` : ""}<button class="btn g" data-frl="1" style="margin-top:8px">${FRP ? "別のファイルを読み込む" : "パーティファイルを読み込む"}</button></div><input type="file" id="ff1" accept="application/json,.json" hidden>`;
  if (MODE === "boss") {
    const bs = bossState(),
      mx = bossMax(),
      pct = Math.min(100, Math.round((bs.dmg / mx) * 100));
    $("#m-boss").innerHTML =
      `<div class="skill"><b>巨大幻獣チャレンジ（今週の幻獣）</b><p>週替わりで現れる巨大幻獣に、何度も挑んでダメージを積み重ねます。倒しきると討伐ボーナス結晶 +200。週が変わると次の幻獣が現れます。</p><div id="bossc"></div><p>与えたダメージ合計：${bs.dmg} / ${mx}（${pct}%）${bs.done ? "　討伐完了！" : ""}</p><div class="hpbar"><b style="width:${100 - pct}%"></b></div><button class="btn" data-boss="1" style="margin-top:8px">${bs.done ? "討伐済み（フルHPで練習できます）" : "巨大幻獣に挑む"}</button></div>`;
    bossBeast().then((b) => {
      const c = document.getElementById("bossc");
      if (c) c.innerHTML = `<div style="max-width:220px;margin:8px auto">${cardHTML(b, urlOf(b))}</div>`;
    });
  }
  if (MODE === "end")
    $("#m-end").innerHTML =
      `<div class="skill"><b>エンドレスバトル</b><p>勝つたびに敵が少しずつ強くなります（Waveごとに敵の強さ約+15%）。自己ベスト：Wave ${meta.end || 0} クリア</p><button class="btn" data-end="1" style="margin-top:8px">Wave 1から挑戦する</button></div>`;
  if (MODE === "ch") {
    const p = party();
    $("#m-ch").innerHTML = CH.map((c) => {
      const ok = p.length && c.ok(p),
        dn = (meta.ch || {})[c.id];
      return `<div class="skill"><b>${c.t}${dn ? "　クリア" : ""}</b><p>${c.d}　初回報酬：結晶 ${c.r}</p><button class="btn ${ok ? "" : "g"}" data-ch="${c.id}" style="margin-top:8px">${ok ? "挑戦する" : "編成が条件を満たしていません"}</button></div>`;
    }).join("");
  }
}
function showStory(c, cb) {
  $("#rvw").innerHTML =
    `<div style="padding-top:18vh;text-align:center"><h2 class="serif">${c.t}</h2><p class="sub">${c.s}</p><button class="btn" id="sg">戦いに向かう</button><button class="btn g" id="sx" style="margin-top:10px">戻る</button></div>`;
  $("#rvw").onclick = null;
  $("#rv").classList.add("on");
  $("#sg").onclick = () => {
    $("#rv").classList.remove("on");
    cb();
  };
  $("#sx").onclick = () => $("#rv").classList.remove("on");
}
$("#s-bat").addEventListener("click", async (e) => {
  const m = e.target.closest("[data-m]");
  if (m) {
    MODE = m.dataset.m;
    modeView();
    return;
  }
  const en = e.target.closest("[data-end]");
  if (en) {
    startBattle(1, { end: 1, mul: 0.8, seed: (Date.now() % 99991) + 131 });
    return;
  }
  const fl2 = e.target.closest("[data-frl]");
  if (fl2) {
    $("#ff1").click();
    return;
  }
  const fg = e.target.closest("[data-fr]");
  if (fg && FRP && FRP.length) {
    startBattle(1, { fr: 1, foes: FRP });
    return;
  }
  const bo = e.target.closest("[data-boss]");
  if (bo) {
    const bs = bossState(),
      bb = await bossBeast();
    bb.stats.HP = bs.done
      ? Math.round((bossMax() - 50) / 2.6)
      : Math.max(30, Math.round((bossMax() - bs.dmg - 50) / 2.6));
    startBattle(1, { boss: 1, foes: [bb] });
    return;
  }
  const s = e.target.closest("[data-st]");
  if (s && !s.disabled) {
    const i = +s.dataset.st,
      c = ST[i];
    showStory(c, () => startBattle(c.d, { st: i, mul: c.mul, seed: c.sd }));
    return;
  }
  const h = e.target.closest("[data-ch]");
  if (h) {
    const c = CH.find((x) => x.id === h.dataset.ch),
      p = party();
    if (!p.length) return toast("編成した幻獣が必要です");
    if (!c.ok(p)) return toast("編成が条件を満たしていません");
    startBattle(c.dd, { cid: c.id, mul: c.mul, seed: c.sd, noGuest: 1 });
  }
});
const HS = {
  炎: [160, "sawtooth"],
  水: [330, "sine"],
  雷: [900, "square"],
  氷: [1100, "triangle"],
  風: [500, "triangle"],
  大地: [110, "sawtooth"],
  光: [880, "sine"],
  闇: [90, "square"],
  生命: [440, "sine"],
  鋼: [700, "square"],
  幻: [600, "triangle"],
  無: [250, "sawtooth"],
};
const bcol = (o) =>
  o.st != null ? ["#ff9a5a", "#9aa0b8", "#5aff9a", "#8a6aff", "#ff3a5a"][o.st] : EC[B.E[0].b.els[0]];
function subfx(t, c, col) {
  const e = elOf(t),
    d = document.createElement("i");
  d.className = c;
  d.style.setProperty("--fc", col);
  e.appendChild(d);
  setTimeout(() => d.remove(), 800);
}
function skfx(u, N, T) {
  const c = EC[u.b.els[0]],
    ch = (a, w, v, k) => a.forEach((f, i) => setTimeout(() => snd(f, w, "sine", v, k), i * 100));
  if (N === "閃光斬" && T) {
    subfx(T, "slash", "#fff");
    snd(900, 0.18, "sawtooth", 0.07, 0.3);
  } else if (N === "完全防御") {
    subfx(u, "ring", c);
    snd(200, 0.3, "triangle", 0.08, 2);
  } else if (N === "虹彩共鳴") {
    scr("burst lite", "#ff7aa8");
    setTimeout(() => scr("burst lite", "#5ac8ff"), 180);
    ch([523, 659, 784, 1047], 0.2, 0.05, 1);
  } else if (N === "紅蓮爆発") {
    scr("rise lite", c);
    snd(90, 0.5, "sawtooth", 0.09, 0.4);
  } else if (N === "深海障壁") {
    scr("sweep lite", c);
    ch([392, 523, 659], 0.3, 0.05, 1.2);
  } else if (N === "翠命再生") {
    scr("rise lite", c);
    ch([523, 659, 784], 0.25, 0.05, 1.3);
  } else if (N === "紫電連鎖") {
    scr("strobe lite", c);
    snd(1200, 0.25, "square", 0.06, 0.2);
  } else if (N === "幻影乱舞") {
    scr("burst lite", c);
    snd(600, 0.2, "triangle", 0.05, 1.8);
  }
}
function fin() {
  [523, 659, 784, 1047, 1319].forEach((f, i) =>
    setTimeout(() => snd(f, 0.35, "triangle", 0.07, 1), i * 120),
  );
  for (let i = 0; i < 40; i++) {
    const d = document.createElement("i");
    d.className = "cf";
    d.style.cssText = `left:${Math.random() * 100}%;background:hsl(${Math.random() * 360},85%,62%);animation-delay:${Math.random() * 0.8}s;animation-duration:${1.8 + Math.random()}s`;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 3200);
  }
}
