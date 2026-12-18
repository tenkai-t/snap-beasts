"use strict";
const forms = {
  炎: "火尾のキツネ",
  水: "波乗りウミヘビ",
  風: "風渡りの小鳥",
  雷: "雷鳴ウサギ",
  氷: "雪のアザラシ",
  大地: "岩山ガメ",
  光: "星角のシカ",
  闇: "月夜のコウモリ",
  生命: "芽吹きネコ",
  鋼: "銀のカブトムシ",
  幻: "夢見チョウ",
  無: "しずくの精霊",
};
const hues = [6, 29, 50, 87, 141, 166, 191, 216, 260, 280, 317, 345];
const baseHues = [12, 209, 169, 49, 187, 28, 44, 263, 120, 216, 311, 244];
function artDNA(b) {
  const f = b.f,
    i = Object.keys(forms).indexOf(b.els[0]),
    base = baseHues[i] ?? 242;
  const seed = parseInt(b.id.slice(0, 8), 16) >>> 0,
    R = rng(seed);
  const hue =
    (base +
      (((hues[f.dom] - base + 540) % 360) - 180) *
        (f.sat < 0.12 ? 0.04 : [6, 9].includes(i) ? 0.09 : 0.37) +
      (R() - 0.5) * 11 +
      360) %
    360;
  const accent = f.sec2 > 0.08 ? hues[f.sec] : base + [36, 175, 315][seed % 3];
  return { hue, accent, seed };
}
// The original transparent paintings share a square coordinate system. Points are
// on fur, feathers or shells (never the face) for each photograph's markings.
const paintings = {
  炎:   ["fox",       205, 194, -24],
  水:   ["serpent",   224, 222, -33],
  風:   ["bird",      191, 119, -36],
  雷:   ["hare",      189, 214, -16],
  氷:   ["seal",      177, 206,   0],
  大地: ["tortoise",  138, 120, -23],
  光:   ["deer",      143, 160,  13],
  闇:   ["bat",       210,  93, -26],
  生命: ["cat",        68, 157,  23],
  鋼:   ["beetle",    202, 171,  18],
  幻:   ["butterfly",  76,  66,  57],
  無:   ["drop",      101, 182,  12],
};

function sprite(b) {
  const file = b.dragon ? (b.els[0] === "水" ? "dragon-water" : "dragon-fire")
    : b.guardian === "gatekeeper" || b.guardian === "mirror" ? b.guardian : paintings[b.els[0]][0];
  return `./art/${file}.webp?v=${document.body.dataset.release}`;
}
const showPhoto = (b) => !!(meta.photos && b.blob && !b.opponent);
const cardSource = (b) => showPhoto(b) ? urlOf(b) : sprite(b);
function inkFilter(b) {
  if (!b.f || b.demo || b.guardian || b.dragon) return "";
  const { hue } = artDNA(b);
  const base = baseHues[Object.keys(forms).indexOf(b.els[0])];
  const angle = ((hue - base + 540) % 360) - 180;
  const h = Math.round(Math.max(-22, Math.min(22, angle)));
  const s = Math.round(82 + 32 * b.f.sat);
  const v = Math.round(91 + 14 * b.f.val);
  return `hue-rotate(${h}deg) saturate(${s}%) brightness(${v}%)`;
}

function marks(b, dna) {
  if (!dna || b.demo || b.guardian || b.dragon) return "";
  const { f } = b;
  const [, x, y, a] = paintings[b.els[0]];
  const n = 1 + Math.round(3 * f.sym);
  const lift = (dna.seed % 7) - 3;
  let d = "";
  for (let i = 0; i < n; ++i) {
    const dx = (i - (n - 1) * .5) * 9;
    const size = (1 - i * .1) * (.7 + f.edge * .6);
    d += `<path transform="translate(${dx} ${i % 2 ? lift : 0}) scale(${size})"
      d="${f.tex > .3 ? "M-3 6Q-5 0 4-8Q5 3-3 6" : "M-4 0Q-3-6 3-4Q7 1 1 4Q-5 5-4 0"}"/>`;
  }
  const color = b.els[1] ? EC[b.els[1]] : `hsl(${dna.accent} 75% 82%)`;
  return `<svg aria-hidden="true" viewBox="0 0 288 288"><g transform="translate(${x} ${y}) rotate(${a})" fill="${color}" opacity="${.43 + .35 * f.con}">${d}</g></svg>`;
}

// The backdrop is separate from the artwork so the reveal has a clean silhouette.
function sky(b, dna) {
  const R = rng((dna?.seed || 42) + 1);
  const hue = dna?.accent ?? 46, alt = b.els[1];
  let dots = "";
  for (let i = 0; i < 5 + Math.round((b.f?.val ?? .6) * 7); ++i) {
    const x = Math.floor(R() * 265) + 12, y = Math.floor(R() * 246) + 16;
    const k = (.23 + .75 * R()).toFixed(2);
    dots += `<path transform="translate(${x} ${y}) scale(${k})" fill="${i % 3 ? "#fff8d9" : "hsl("+hue+" 85% 78%)"}" d="M0-7Q.6-.4 5 0Q.6.4 0 7Q-.6.4-5 0Q-.6-.4 0-7"/>`;
  }
  return `<svg viewBox="0 0 288 288" aria-hidden="true">
    <g stroke="#ffebbe" fill="none" stroke-width="1.3" opacity=".41">
    <circle cx="144" cy="144" r="112"/><path d="M144 19L252 206H36ZM144 269L36 82H252Z"/></g>
    ${dots}<ellipse cx="144" cy="264" rx="87" ry="10" fill="#100b29" opacity=".41"/>
    ${alt ? `<path d="M21 212L31 233L21 254L11 233Z" fill="${EC[alt]}" stroke="#fff5d8" stroke-width="2"/><path d="M21 217V241L14 233Z" fill="white" opacity=".7"/>` : ""}
  </svg>`;
}
function portrait(b, photo = showPhoto(b)) {
  if (photo) return `<img class="photo" src="${urlOf(b)}" alt="もとの写真">`;
  const dna = b.f ? artDNA(b) : null;
  return `<span class="painting">${sky(b, dna)}
    <img class="spirit" src="${sprite(b)}" alt="${esc(b.name || forms[b.els[0]])}" style="--ink-tone:${inkFilter(b) || "brightness(1)"}">
    ${marks(b, dna)}</span>`;
}

// Enlarge the original art without replacing the gallery or resetting scroll.
function inspectPainting(list, index) {
  const viewer = document.createElement("dialog");
  viewer.className = "artZoom";
  viewer.setAttribute("aria-labelledby", "paintingName");
  viewer.innerHTML = `<button class="closeX" aria-label="閉じる" autofocus>×</button>
    <div class="eyebrow"></div><h2 id="paintingName" aria-live="polite"></h2>
    <div class="art"></div><p></p>${list.length > 1 ? '<div class="row"><button class="btn g">前へ</button><button class="btn g">次へ</button></div>' : ""}`;
  function select(i) {
    index = (i + list.length) % list.length;
    const b = list[index], el = b.els[0];
    viewer.style.setProperty("--el", EC[el]);
    viewer.querySelector(".eyebrow").textContent = el + "属性" + (list.length > 1 ? "　" + (index + 1) + " / " + list.length : "");
    viewer.querySelector("h2").textContent = b.name;
    viewer.querySelector(".art").innerHTML = portrait(b, false);
    viewer.querySelector("p").textContent = !b.opponent ? fieldGuide[el] : "";
  }
  viewer.querySelectorAll(".row button").forEach((btn, n) => btn.onclick = () => select(index + (n ? 1 : -1)));
  viewer.querySelector(".closeX").onclick = () => viewer.close();
  viewer.onclose = () => viewer.remove();
  viewer.onkeydown = (e) => {
    if (e.key === "ArrowLeft") select(index - 1);
    if (e.key === "ArrowRight") select(index + 1);
  };
  select(index);
  document.body.append(viewer);
  viewer.showModal();
}
function initArt() {
  $("#artPrefs").innerHTML =
    `<label class="switch"><input type="checkbox" id="photoView" ${meta.photos ? "checked" : ""}> 写真の面を表にする</label><button class="btn g" id="species">12属性の幻獣をみる</button>`;
  $("#photoView").onchange = (e) => {
    meta.photos = e.target.checked;
    saveMeta();
    refresh();
  };
  $("#species").onclick = speciesBook;
}
function speciesBook() {
  const list = Object.keys(forms).map((el) => ({ els: [el], name: forms[el] }));
  const entries = list.map((b, i) => {
    const el = b.els[0];
    return `<button class="spec" style="--el:${EC[el]}" data-painting="${i}"><img src="${sprite(b)}" alt=""><b>${el}</b>${b.name}</button>`;
  });
  const box = overlay(
    `<button class="closeX" id="specClose" aria-label="閉じる">×</button><h2>12属性の幻獣</h2>
    <p class="sub">タップで大きく表示します。色やもようは写真ごとに変わります。</p>
    <div class="species">${entries.join("")}</div><button class="btn g" id="closeList">閉じる</button>`,
  );
  box.querySelectorAll(".spec").forEach((btn, i) => btn.onclick = () => inspectPainting(list, i));
  $("#specClose").onclick = $("#closeList").onclick = dismiss;
}
function flipControl(b) {
  if (!b.blob) return;
  const card = $("#rvw .stage .card");
  if (!card) return;
  const art = card.querySelector(".art");
  let photo = showPhoto(b);
  function relabel() {
    const v = photo ? "幻獣の姿" : "もとの写真";
    card.setAttribute("aria-label", v + "を見る");
    button.textContent = "↻　" + v;
  }
  const button = document.createElement("button");
  button.className = "flip";
  card.closest(".stage").after(button);
  card.setAttribute("role", "button");
  card.tabIndex = 0;
  relabel();
  card.onclick = button.onclick = () => {
    photo = !photo;
    art.firstElementChild.outerHTML = portrait(b, photo);
    relabel();
    if (!reduced())
      card.animate([{ transform: "rotateY(88deg)" }, { transform: "rotateY(0)" }], {
        duration: 340,
        easing: "ease-out",
      });
  };
  card.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      card.click();
    }
  };
}
function reveal(b) {
  if (reduced()) return;
  const fx = document.createElement("button");
  fx.className = "summon preparing";
  const { accent } = artDNA(b);
  fx.style.setProperty("--el", EC[b.els[0]]);
  fx.innerHTML = `<span class="summonDisc"><img class="snapOrig" src="${urlOf(b)}" alt=""><span class="rays">${Array.from({ length: 24 }, (_, j) => `<i style="--a:${15 * j}deg;--c:${j % 2 ? EC[b.els[0]] : `hsl(${accent} 90% 75%)`}"></i>`).join("")}</span>
 <img class="shadowArt" src="${sprite(b)}" alt=""><span class="wake">${portrait(b, false)}</span></span><b>${forms[b.els[0]]}</b><small>タップしてスキップ</small>`;
  document.body.append(fx);
  // A first visit can be slower than the animation. Keep the photo visible
  // and the skip action usable until the artwork is ready.
  const timeout = setTimeout(stop, 4500);
  const timers = [timeout];
  function stop() {
    timers.forEach(clearTimeout);
    fx.remove();
  }
  fx.onclick = stop;
  const img = fx.querySelector(".shadowArt");
  function play() {
    if (!fx.isConnected) return;
    clearTimeout(timeout);
    fx.classList.remove("preparing");
    timers.push(
      setTimeout(() => snd(440, 0.28, "sine", 0.045, 1.6), 400),
      setTimeout(() => snd(740, 0.5, "sine", 0.055, 1.5), 1350),
      setTimeout(stop, 2140),
    );
  }
  if (img.complete && img.naturalWidth) play();
  else img.decode().then(play, stop);
}
