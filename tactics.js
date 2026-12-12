"use strict";
function skillInfo(b, lv = b.sl || 1) {
  const k = lv - 1,
    sk = b.skill,
    pow = Math.round(sk.pow * (1 + 0.12 * k)),
    res = 40 + k * 8,
    heal = 35 + 5 * k,
    block = 50 + 5 * k;
  const detail =
    {
      深海障壁: `味方全体の魔法防御 +${res}%`,
      完全防御: `2ターン、受けるダメージを${block}%減らし、防御力を40%上げる`,
      翠命再生: `残りHPの割合が最も低い味方を最大HPの${heal}%回復し、再生を付ける`,
      幻影乱舞: "ランダムに3回魔法攻撃。1回ごとに25%で麻痺",
      紅蓮爆発: "全体魔法攻撃。1体ごとに60%で火傷",
      閃光斬: "単体物理攻撃。会心率が25ポイント上がる",
      虹彩共鳴: "単体魔法攻撃。属性相性を無視して常に1.2倍",
      紫電連鎖: "1体と別の1体に魔法攻撃。ときどき麻痺",
    }[sk.name] || sk.desc;
  const value =
    sk.name === "深海障壁"
      ? `魔法防御 +${res}%`
      : sk.name === "完全防御"
        ? `軽減 ${block}%`
        : sk.name === "翠命再生"
          ? `回復 ${heal}%`
          : `威力 ${pow}`;
  return { ...sk, pow, detail, value, res, heal, block };
}
function trainingText(b) {
  const l = b.sl || 1;
  return skillInfo(b).value + (l < 5 ? " → " + skillInfo(b, l + 1).value + "　" : "");
}
function matchup(a, d, ignore = false) {
  if (ignore) return "相性無視 ×1.2";
  const m = mult(a, d);
  for (const x of a.els)
    for (const y of d.els) {
      if (m === 1.5 && ADV[x]?.includes(y)) return `${x} → ${y}　有利 ×1.5`;
      if (m === 0.7 && ADV[y]?.includes(x)) return `${x} → ${y}　不利 ×0.7`;
    }
  return "互角 ×1.0";
}
function statsPanel(u) {
  const b = u.b,
    st = u.st,
    sk = skillInfo(b),
    effects = {
      burn: "毎ターン最大HPの8%減少",
      para: "50%で動けない",
      defUp: "物理防御 +40%",
      resUp: `魔法防御 +${u.resBonus || 40}%`,
      regen: "毎ターン最大HPの8%回復",
      guard: `ダメージを${u.block || 50}%軽減`,
    };
  const rows = Object.keys(st)
    .map((k) => `<p>${SN[k]} ・ 残り${st[k]}ターン　${effects[k]}</p>`)
    .join("");
  overlay(`<h2>${nm(u)}</h2><p>${b.els.join(" / ")}属性　HP ${u.hp} / ${u.mhp}</p>
 <div class="skill"><b>${sk.name}　EN ${scost(b)}</b><p>${sk.detail}</p><p>${sk.value}</p></div>
 <div class="skill"><b>今の状態</b>${rows || "<p>状態変化なし</p>"}<p>${allies(sideOf(u)).some((c) => c !== u && c.hp > 0 && linked(b, c.b)) ? "同じ属性の仲間と攻撃ダメージ +10%" : ""}</p></div><p class="note">通常攻撃・防御でエネルギーが1回復。味方全体で共有します。</p><button class="btn" id="statusOK">戻る</button>`);
  $("#statusOK").onclick = dismiss;
}
function draw() {
  for (const u of [...B.P, ...B.E]) {
    const e = elOf(u);
    e.querySelector(".hp b").style.width = (u.hp / u.mhp) * 100 + "%";
    e.classList.toggle("dead", u.hp <= 0);
    e.querySelector(".numHP").textContent = `HP ${u.hp} / ${u.mhp}`;
    e.querySelector(".stt").innerHTML = Object.keys(u.st)
      .map((k) => `<i>${SN[k]} ${u.st[k]}</i>`)
      .join("");
  }
  $("#gb").style.width = B.g + "%";
  $("#en").innerHTML = `<span>味方のエネルギー <b>${B.en.p}/8</b></span><span>敵 ${B.en.e}/8</span>`;
  $("#glabel").textContent = B.g === 100 ? "必殺技が使える！" : `必殺技まであと${100 - B.g}％`;
  $("#bt").classList.toggle("full", B.g >= 100);
  $("#bt").classList.toggle("last", B.E.filter((x) => x.hp > 0).length === 1);
}
function pick(u) {
  return new Promise((resolve) => {
    const pan = $("#pan"),
      sk = skillInfo(u.b),
      single = ["閃光斬", "虹彩共鳴", "紫電連鎖"].includes(sk.name);
    const clear = () => {
      $$(".bu.tg").forEach((e) => {
        e.classList.remove("tg");
        e.querySelector(".targetTag").textContent = "";
      });
      B.tgfn = null;
    };
    function finish(action) {
      if (B.pk !== finish) return;
      clear();
      B.pk = null;
      pan.innerHTML = "";
      pan.onclick = null;
      elOf(u).classList.remove("act");
      resolve(action);
    }
    function actions() {
      clear();
      pan.innerHTML = `<div class="who">${nm(u)} の行動</div><div class="acts">
 <button data-a="atk">通常攻撃<small>敵1体　EN +1</small></button>
 <button data-a="sk" ${B.en.p < scost(u.b) ? "disabled" : ""}>${sk.name}<small>${sk.value}　EN ${scost(u.b)}</small></button>
 <button data-a="def">防御<small>半減　EN +1</small></button>
 <button data-a="ult" ${B.g < 100 ? "disabled" : ""}>必殺技<small>敵全体</small></button></div>`;
    }
    B.pk = finish;
    B.pu = u;
    elOf(u).classList.add("act");
    actions();
    pan.onclick = (e) => {
      const btn = e.target.closest("button");
      if (!btn || btn.disabled) return;
      const a = btn.dataset.a;
      if (a === "back") return actions();
      if (a !== "atk" && !(a === "sk" && single)) return finish({ t: a });
      pan.innerHTML =
        '<div class="who">攻撃する相手をタップ</div><button class="btn g" data-a="back">↶ 行動を選び直す</button>';
      B.E.forEach((t) => {
        if (t.hp <= 0) return;
        const el = elOf(t);
        el.classList.add("tg");
        const label = matchup(u.b, t.b, a === "sk" && sk.name === "虹彩共鳴");
        const span = el.querySelector(".targetTag");
        span.textContent = label;
        span.dataset.good = label.includes("有利") ? "yes" : label.includes("不利") ? "no" : "";
      });
      B.tgfn = (i) => {
        if (B.E[i]?.hp > 0) finish({ t: a, tg: B.E[i] });
      };
    };
  });
}
function postBattleTip() {
  if (B.o.demo) return;
  const loss = Object.entries(B.pressure).sort((a, b) => b[1] - a[1])[0];
  if (!loss) return;
  const [el, damage] = loss,
    targets = Object.keys(ADV).filter((k) => ADV[k].includes(el));
  const counter = targets.find((k) => beasts.some((b) => b.els.includes(k))) || targets[0];
  const owned = counter && beasts.some((b) => b.els.includes(counter));
  const text = counter ? `${counter}属性が有利です。` : "仲間の属性をそろえて攻撃を強めよう。";
  const wrap = $("#pan .res");
  if (!wrap) return;
  const box = document.createElement("div");
  box.className = "tip";
  box.innerHTML = `${el}属性の敵から ${damage} ダメージ。${text}<button class="btn g">${owned || !counter ? "編成を見直す" : counter + "の撮り方を見る"}</button>`;
  box.querySelector("button").onclick = () => {
    $("#bt").classList.remove("on");
    if (owned || !counter) {
      teamEl = counter || "";
      teamRole = "";
      go("par");
    } else {
      go("bat");
      guide(counter);
    }
  };
  wrap.insertBefore(box, wrap.querySelector("#bx"));
}
function battleInspect(e) {
  const el = e.target.closest(".bu");
  if (!el || el.classList.contains("tg") || !B?.busy) return;
  const us = el.parentElement.id === "prow" ? B.P : B.E;
  statsPanel(us[+el.dataset.i]);
}
$("#bt").addEventListener("click", battleInspect);
$("#bt").addEventListener("keydown", (e) => {
  const item = e.target.closest(".bu");
  if (item && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    item.click();
  }
});
