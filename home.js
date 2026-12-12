"use strict";
const windowState = () => meta;
const icons = {
  star: "M12 1Q13 11 23 12Q13 13 12 23Q11 13 1 12Q11 11 12 1ZM3 3v4M1 5h4M20 17v6M17 20h6",
  home: "M3 10 12 3 21 10V21H15V14H9V21H3Z",
  reg: "M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15M12 7Q13 11 17 12Q13 13 12 17Q11 13 7 12Q11 11 12 7",
  col: "M12 6Q6 3 2 5V19Q6 17 12 20Q18 17 22 19V5Q18 3 12 6V20M6 9L9 10M15 10L18 9",
  par: "M8 3H16V17H8ZM5 7L1 8L4 21L9 20M19 7L23 8L20 21L15 20",
  bat: "M12 2L21 6Q21 18 12 22Q3 18 3 6ZM12 7L15 12L12 16L9 12Z",
  gear: "M12 2L20.7 7V17L12 22L3.3 17V7ZM16 12A4 4 0 1 0 8 12A4 4 0 1 0 16 12",
  cam: "M2 7H7L9 4H15L17 7H22V20H2ZM16.5 13A4.5 4.5 0 1 0 7.5 13A4.5 4.5 0 1 0 16.5 13",
  photo: "M3 4H21V20H3ZM3 16L9 10L15 16L18 13L21 16M15 8h1v1h-1Z",
};
function icon(k) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
}
let sampleIndex = 0,
  samples = [],
  registering = false;
const sampleLabels = ["赤い折り紙", "青い布", "緑の葉"];
const reduced = () =>
  document.body.classList.contains("quiet") || matchMedia("(prefers-reduced-motion: reduce)").matches;
function initHome() {
  $$("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  $$("nav button").forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.go)));
  $("#shoot").onclick = () => $("#cam").click();
  $("#choose").onclick = () => $("#pick").click();
  $("#settings").onclick = () => {
    $("#prefs").open = true;
    $("#prefs").scrollIntoView({ block: "start" });
  };
  $("#reduceFx").checked = !!meta.quiet;
  document.body.classList.toggle("quiet", !!meta.quiet);
  $("#reduceFx").onchange = (e) => {
    meta.quiet = e.target.checked;
    document.body.classList.toggle("quiet", meta.quiet);
    saveMeta();
  };
  $("#demo").onclick = () => {
    if (samples.length) resultScreen(samples[sampleIndex], { demo: true });
  };
  $("#samples").onclick = (e) => {
    const btn = e.target.closest("[data-sample]");
    if (btn) {
      sampleIndex = +btn.dataset.sample;
      renderHome();
    }
  };
  if (!beasts.length) prepareSamples();
  document.body.classList.add("ready");
}
let loadingSamples = false;
async function prepareSamples() {
  if (loadingSamples) return;
  loadingSamples = true;
  try {
    const demo = await Promise.all(
      sampleLabels.map(async (_, i) => {
        const c = document.createElement("canvas");
        c.width = c.height = 360;
        const g = c.getContext("2d");
        function shape(d, fill) {
          g.fillStyle = fill;
          g.fill(new Path2D(d));
        }
        if (i === 0) {
          g.fillStyle = "#871339";
          g.fillRect(0, 0, 360, 360);
          ["#ea302e", "#ff6145", "#d21534", "#ff9274", "#bf1e37", "#fe4435", "#aa1730", "#ff7660"].forEach(
            (color, j) => {
              const v = [
                [0, 0],
                [218, 0],
                [360, 0],
                [360, 205],
                [360, 360],
                [142, 360],
                [0, 360],
                [0, 125],
                [0, 0],
              ];
              shape(`M145 183 L${v[j]} L${v[j + 1]}Z`, color);
            },
          );
        } else if (i === 1) {
          const grad = g.createLinearGradient(0, 0, 235, 140);
          ["#10285e", "#508fe6", "#2680cd", "#16449e", "#89d8ff", "#3063cb", "#193878"].forEach((col, j) =>
            grad.addColorStop(j / 6, col),
          );
          g.fillStyle = grad;
          g.fillRect(0, 0, 360, 360);
          for (let j = 0; j < 480; j += 3) {
            g.fillStyle = "#ffffff25";
            g.fillRect(0, j, 360, 1);
            g.fillRect(j, 0, 1, 360);
          }
        } else {
          g.fillStyle = "#154e38";
          g.fillRect(0, 0, 360, 360);
          for (let j = 0; j < 5; j++) {
            g.save();
            g.translate([15, 350, 220, 40, 0][j], [95, 50, 380, 330, 360][j]);
            g.rotate([0.5, -1.5, -0.32, 1.55, 0.77][j]);
            shape(
              "M0 0 Q-191 -190 0 -465 Q199 -210 0 0",
              ["#57b746", "#76bd3a", "#3d883a", "#54952a", "#53ab38"][j],
            );
            g.strokeStyle = "#cef995a8";
            g.lineWidth = 5;
            g.stroke(new Path2D("M0 0V-452"));
            g.lineWidth = 2;
            for (let n = 0; n < 8; n++)
              g.stroke(new Path2D(`M0 ${-n * 45 - 32}l81 -72 M0 ${-n * 45 - 32}l-82 -72`));
            g.restore();
          }
        }
        const bl = await new Promise((r) => c.toBlob(r));
        return { ...(await analyze(bl)), th: await mkTh(bl), blob: bl, demo: true };
      }),
    );
    samples = demo;
    if (!beasts.length) renderHome();
  } catch {
    if (!beasts.length) $("#hero").textContent = "写真を選んで召喚しよう";
  } finally {
    loadingSamples = false;
  }
}
function renderHome(top) {
  const empty = !beasts.length,
    b = empty ? samples[sampleIndex] : top;
  $("#samples").hidden = $("#demo").hidden = !empty;
  if (empty && !b) {
    $("#demo").disabled = true;
    prepareSamples();
    return;
  }
  $("#demo").disabled = false;
  const h = $("#hero");
  h.innerHTML = `<div class="starwell"></div><span class="badge">${empty ? "おためし" : b.id === meta.buddy ? "★ 相棒" : "最高レア"}</span>
 <div class="stage">${cardHTML(b, urlOf(b))}</div><div class="homeCaption">${empty ? sampleLabels[sampleIndex] + "から誕生" : forms[b.els[0]]}</div>`;
  h.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      h.click();
    }
  };
  h.onclick = () => (empty ? $("#demo").click() : openDetail(b.id));
  if (empty)
    $("#samples").innerHTML = sampleLabels
      .map(
        (v, i) =>
          `<button data-sample="${i}" aria-pressed="${sampleIndex === i}"><img src="${samples[i].th}" alt="">${v}</button>`,
      )
      .join("");
  tilt(h);
}
function secrets(b) {
  const f = b.f;
  if (!f) return b.els.join("・") + "属性";
  const first =
    f.sat < 0.12
      ? f.val > 0.7
        ? "白に近い明るい色から、光属性に。"
        : f.val < 0.3
          ? "暗くて色が少ないから、闇属性に。"
          : f.sym > 0.6
            ? "色が少なく、形が対称だから鋼属性に。"
            : "落ち着いた灰色の世界から、無属性に。"
      : `${["赤", "オレンジ", "黄", "黄緑", "緑", "青緑", "水色", "青", "青紫", "紫", "ピンク", "紅"][f.dom]}が多いから、${b.els[0]}属性に。`;
  const plus = Object.entries(b.stats).sort((a, b) => b[1] - a[1])[0][0];
  const second = {
    ATK: "明暗の差や輪郭が、攻撃力のもと。",
    MAG: "細かい模様が、魔法の力に。",
    DEF: "整った形が、守りの力に。",
    RES: "色の鮮やかさや規則性が、魔法への守りに。",
    HP: "光の明るさや対称性が、体力のもと。",
    LUK: "色の豊かさが、幸運のもと。",
    SPD: "輪郭や明暗の差が、すばやさに。",
  }[plus];
  return `<div class="secret"><b>この子のひみつ</b><p>${first}<br>${second}</p></div>`;
}
function overlay(markup) {
  const box = $("#rvw");
  box.onclick = null;
  box.innerHTML = markup;
  $("#rv").className = "on";
  $("#rv").scrollTop = 0;
  return box;
}
function dismiss() {
  $("#rv").className = "";
  $("#rvw").onclick = null;
  $("#rvw").replaceChildren();
}
function resultScreen(b, { demo = false, duplicate = false, revisit = false, notes = "" } = {}) {
  const label = demo ? "おためし召喚" : duplicate ? "登録済みの幻獣です" : "図鑑に登録しました";
  const body = detailHTML(b).split('<div class="bars"')[1];
  const box = overlay(`<div class="born"><div class="eyebrow">✧　${label}　✧</div>
 <div class="stage">${cardHTML(b, urlOf(b))}</div>${secrets(b)}
 <button class="btn" id="lead">${demo ? "おためしバトル" : "この子で戦う"}</button>
 <div class="row"><button class="btn g" id="again">${demo ? "写真を撮る" : "もう1枚撮る"}</button><button class="btn g" id="see">${demo ? "ホームへ" : "図鑑で見る"}</button></div>
 <p class="note">${demo ? "見本の幻獣とバトルの結果は保存されません。" : duplicate ? "同じ写真なので新たな登録はありません。" : ""}${notes}</p>
 <div id="afterSnap"></div><details><summary>能力とスキル</summary><div class="bars"${body}</details></div>`);
  tilt(box);
  flipControl(b);
  if (!demo) resultExtras(b);
  if (!duplicate && !revisit) reveal(b);
  $("#lead").onclick = () => {
    dismiss();
    startBattle(0, { lead: b, demo });
  };
  $("#again").onclick = () => {
    dismiss();
    go("reg");
    $("#cam").click();
  };
  $("#see").onclick = () => {
    dismiss();
    if (!demo) {
      go("col");
      openDetail(b.id);
    }
  };
}
function finishSample(w) {
  B.busy = 0;
  $("#pan").innerHTML =
    `<div class="res"><h2>おためし　${w === "p" ? "勝利！" : "もう一歩！"}</h2><button class="btn" id="bx">ホームへ戻る</button></div>`;
  $("#bx").onclick = () => {
    $("#bt").classList.remove("on");
    go("home");
  };
}
async function registerFile(file, bulk) {
  if (!file || (!file.type.startsWith("image/") && !/\.(jpe?g|webp|png|heic)$/i.test(file.name || "")))
    throw Error("format");
  const r = await analyze(file),
    dupe = beasts.find((x) => x.id === r.id);
  if (dupe) return { b: dupe, duplicate: true };
  if (beasts.length >= MAXB) throw Error("limit");
  const th = bulk ? await mkTh(file) : $("#apv").src || (await mkTh(file)),
    blob = await mkStore(file).catch(() => file),
    b = { ...r, th, blob, at: Date.now(), nick: "" };
  const sim = !bulk && beasts.find((x) => x.ph && ham(x.ph, r.ph) <= 10);
  const next = JSON.parse(JSON.stringify(meta)),
    date = todayStr(),
    theme = themeOf(date),
    hit = next.daily !== date && theme.test(b.f);
  if (hit) {
    next.daily = date;
    next.sh += 30;
    next.dcnt = (next.dcnt || 0) + 1;
  }
  const bonus = applyBingo(b.f, next);
  try {
    await commitData([b, next], [], true);
  } catch {
    throw Error("storage");
  }
  meta = next;
  beasts.unshift(b);
  const notes = [
    sim ? `「${sim.name}」に似た写真から、別の幻獣が生まれたよ。` : "",
    hit ? `お題「${theme.t}」達成！ 結晶 +30` : "",
    bonus.hits.length ? `ビンゴ　${bonus.hits.join("・")} ${bonus.gain ? "結晶 +" + bonus.gain : ""}` : "",
  ]
    .filter(Boolean)
    .join("<br>");
  return { b, notes, gain: bonus.gain + (hit ? 30 : 0) };
}
async function handle(file) {
  if (file) return batch([file]);
}
async function batch(files) {
  if (registering || !files.length) return;
  registering = true;
  const bulk = files.length > 1;
  let added = 0,
    dup = 0,
    total = 0,
    top = null,
    failed = [],
    why = "";
  $("#ana").classList.add("on");
  $("#apv").src = await mkTh(files[0]).catch(() => "");
  $("#aft").textContent = "";
  try {
    for (const [i, file] of files.entries()) {
      $("#atx").textContent = bulk
        ? `写真を解析中　${i + 1} / ${files.length}`
        : "色と形を読み取っています…";
      try {
        const result = await registerFile(file, bulk);
        if (!bulk) {
          refresh();
          resultScreen(result.b, result);
          return;
        }
        if (result.duplicate) dup++;
        else {
          added++;
          total += result.gain || 0;
          if (!top || rI(result.b) > rI(top)) top = result.b;
        }
      } catch (err) {
        failed.push(file);
        why = err.message;
        if (why === "storage" || why === "limit") {
          failed.push(...files.slice(i + 1));
          break;
        }
      }
    }
    refresh();
    const errText =
      why === "storage"
        ? "保存できません。端末の空き容量とブラウザの設定をご確認ください。"
        : why === "limit"
          ? "300体が上限です。図鑑を整理してください。"
          : "読み込めない写真がありました。JPEGやPNGをお試しください。";
    overlay(`<h2>${failed.length ? "未登録の写真があります" : "登録完了"}</h2><p>登録 ${added}体　登録済み ${dup}体　未登録 ${failed.length}枚</p>
 ${top ? `<div class="stage">${cardHTML(top, urlOf(top))}</div><p>最高レア度 ${top.rarity}　結晶 +${total}</p>` : ""}
 ${failed.length ? `<p>${errText}</p><button class="btn" id="retry">未登録分を再試行</button>` : ""}
 <button class="btn g" id="done">${failed.length ? "キャンセル" : "図鑑を見る"}</button>`);
    if (failed.length)
      $("#retry").onclick = () => {
        dismiss();
        batch(failed);
      };
    $("#done").onclick = () => {
      dismiss();
      if (!failed.length) go("col");
    };
  } finally {
    registering = false;
    $("#ana").classList.remove("on");
    $("#apv").removeAttribute("src");
    sizeInfo();
  }
}
if ("serviceWorker" in navigator)
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {}),
  );
