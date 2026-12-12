async function exportData() {
  const dm = $("#dm");
  if (!beasts.length) {
    dm.textContent = "保存する幻獣がまだいません。";
    return;
  }
  const dl = window.claude && (await claude.use("downloads").catch(() => null));
  const saveFile = async (filename, data) => {
    if (dl) return dl.save({ filename, data });
    const u = URL.createObjectURL(new Blob([data], { type: "application/json" })),
      a = document.createElement("a");
    a.href = u;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    await new Promise((r) => setTimeout(r, 350));
  };
  const items = [];
  for (const b of beasts)
    items.push({
      id: b.id,
      nick: b.nick || "",
      exp: b.exp || 0,
      sl: b.sl || 1,
      aw: b.aw || 0,
      eq: b.eq || null,
      eql: b.eql || 1,
      fav: b.fav ? 1 : 0,
      at: b.at,
      a: { id: b.id, f: b.f || null, ph: b.ph || null },
      img: await b64(b.blob),
    });
  try {
    const P = 60,
      N = Math.ceil(items.length / P);
    for (let k = 0; k < N; k++) {
      dm.textContent = `保存中 ${k + 1} / ${N}`;
      await saveFile(
        N > 1 ? `snap-beasts-backup-${k + 1}of${N}.json` : "snap-beasts-backup.json",
        JSON.stringify({
          app: "chroma-beasts",
          v: 1,
          rv: RV,
          at: Date.now(),
          items: items.slice(k * P, k * P + P),
          meta: {
            sh: meta.sh,
            inv: meta.inv,
            story: meta.story || 0,
            ch: meta.ch || {},
            end: meta.end || 0,
            daily: meta.daily || "",
            wins: meta.wins || 0,
            dcnt: meta.dcnt || 0,
            bossKills: meta.bossKills || 0,
            blines: meta.blines || 0,
            bfull: meta.bfull || 0,
            ach: meta.ach || {},
            title: meta.title || "",
            bingo: meta.bingo || null,
            boss: meta.boss || null,
          },
        }),
      );
    }
    dm.textContent = `${items.length}体を${N}個のファイルに保存しました。`;
  } catch (e) {
    dm.textContent = e && e.code === "declined" ? "保存をキャンセルしました。" : "保存できませんでした。";
  }
}
async function importData(file) {
  const dm = $("#dm");
  let n = 0,
    s = 0,
    bad = 0;
  dm.textContent = "復元しています…";
  try {
    const j = JSON.parse(await file.text());
    if (j.app !== "chroma-beasts" || !Array.isArray(j.items)) throw 0;
    for (const it of j.items.slice(0, 500)) {
      try {
        if (beasts.length >= MAXB) throw 0;
        if (typeof it.img !== "string" || !it.img.startsWith("data:image/")) throw 0;
        const bl = unb64(it.img),
          r = await restoreAnalysis(it, bl);
        if (beasts.some((x) => x.id === r.id)) {
          s++;
          continue;
        }
        const b = {
          ...r,
          blob: bl,
          at: +it.at || Date.now(),
          nick: esc(String(it.nick || "").slice(0, 20)),
          exp: Math.max(0, Math.min(9800, +it.exp || 0)),
          sl: Math.max(1, Math.min(5, +it.sl || 1)),
          aw: Math.max(0, Math.min(3, +it.aw || 0)),
          eq: eqOf(it.eq) ? it.eq : null,
          eql: Math.max(1, Math.min(5, +it.eql || 1)),
          fav: it.fav ? 1 : 0,
          th: await mkTh(bl),
        };
        beasts.push(b);
        dbPut({ ...b, _u: undefined });
        n++;
      } catch (e) {
        bad++;
      }
    }
    if (j.meta) {
      meta.wins = Math.max(meta.wins || 0, +j.meta.wins || 0);
      meta.dcnt = Math.max(meta.dcnt || 0, +j.meta.dcnt || 0);
      meta.bossKills = Math.max(meta.bossKills || 0, +j.meta.bossKills || 0);
      meta.blines = Math.max(meta.blines || 0, +j.meta.blines || 0);
      meta.bfull = Math.max(meta.bfull || 0, +j.meta.bfull || 0);
      meta.ach = { ...(j.meta.ach || {}), ...(meta.ach || {}) };
      if (j.meta.title && meta.ach[j.meta.title] && !meta.title) meta.title = j.meta.title;
      if (
        j.meta.bingo &&
        j.meta.bingo.wk === weekKey() &&
        (!meta.bingo ||
          meta.bingo.wk !== j.meta.bingo.wk ||
          j.meta.bingo.done.filter((x) => x).length >= (meta.bingo.done || []).filter((x) => x).length)
      )
        meta.bingo = j.meta.bingo;
      if (
        j.meta.boss &&
        j.meta.boss.wk === weekKey() &&
        (!meta.boss || meta.boss.wk !== j.meta.boss.wk || (j.meta.boss.dmg || 0) >= (meta.boss.dmg || 0))
      )
        meta.boss = j.meta.boss;
      meta.end = Math.max(meta.end || 0, Math.min(999, +j.meta.end || 0));
      if (j.meta.daily === todayStr()) meta.daily = j.meta.daily;
      meta.story = Math.max(meta.story || 0, Math.min(5, +j.meta.story || 0));
      meta.ch = {
        ...(meta.ch || {}),
        ...Object.fromEntries(CH.filter((c) => (j.meta.ch || {})[c.id]).map((c) => [c.id, 1])),
      };
      meta.sh = Math.max(meta.sh, Math.min(99999, +j.meta.sh || 0));
      for (const e of EQ)
        meta.inv[e.id] = Math.max(meta.inv[e.id] || 0, Math.min(99, +(j.meta.inv || {})[e.id] || 0));
      saveMeta();
    }
    beasts.sort((a, b) => b.at - a.at);
    refresh();
    dm.textContent = `${n}体を復元しました${s ? `（登録済み${s}体はスキップ）` : ""}${bad ? `（読み込めなかった${bad}件）` : ""}。名前・能力は画像から再計算されます。`;
  } catch (e) {
    dm.textContent = "復元できませんでした。バックアップファイルを確認してください。";
  }
}
const dlSave = async (filename, data) => {
  const dl = window.claude && (await claude.use("downloads").catch(() => null));
  if (dl) return dl.save({ filename, data });
  const u = URL.createObjectURL(new Blob([data], { type: "application/json" })),
    a = document.createElement("a");
  a.href = u;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
};
function shareParty() {
  const ps = party();
  if (!ps.length) return toast("幻獣がまだいません");
  const items = ps.map((b) => ({
    a: { id: b.id, f: b.f },
    exp: b.exp || 0,
    sl: b.sl || 1,
    aw: b.aw || 0,
    eq: b.eq || null,
    eql: b.eql || 1,
  }));
  overlay(`<h2>フレンド対戦</h2><p>共有する内容を確認</p><div class="grid3">${ps.map((b) => cardHTML({ ...b, nick: "", opponent: true })).join("")}</div>
 <div class="skill"><b>幻獣の姿だけ</b><p>姿と能力を再現するための画像ID、色や形の数値、育成・装備を保存します。</p><p>写真、縮小画像、撮影日時、位置情報、ニックネームは含みません。</p></div><button id="shareOK" class="btn">対戦用ファイルを保存</button><button class="btn g" id="shareNo">キャンセル</button>`);
  $("#shareNo").onclick = dismiss;
  $("#shareOK").onclick = async () => {
    try {
      await dlSave("snap-beasts-party.json", JSON.stringify({ app: "chroma-party", v: 2, rv: RV, items }));
      dismiss();
      $("#pmsg").textContent = "写真を含まない対戦用ファイルを作成しました。";
    } catch {
      toast("保存できませんでした");
    }
  };
}
async function loadPartyFile(file) {
  try {
    const j = JSON.parse(await file.text());
    if (j.app !== "chroma-party" || !Array.isArray(j.items) || !j.items.length) throw Error();
    const out = [];
    for (const it of j.items.slice(0, 3)) {
      let r;
      if (it.a && /^[0-9a-f]{64}$/.test(it.a.id) && okf(it.a.f)) {
        const id = it.a.id,
          f = it.a.f;
        r = {
          id,
          f,
          ...build(
            f,
            Uint8Array.from(id.match(/../g), (x) => parseInt(x, 16)),
          ),
          rv: RV,
        };
      } else if (j.v !== 2 && /^data:image\/(jpeg|png|webp);base64,/.test(it.th || ""))
        r = await analyze(unb64(it.th));
      else continue;
      const val = (k, min, max) => Math.min(max, Math.max(min, Math.floor(+it[k] || min)));
      out.push({
        ...r,
        nick: "",
        exp: val("exp", 0, 9800),
        sl: val("sl", 1, 5),
        aw: val("aw", 0, 3),
        eq: eqOf(it.eq) ? it.eq : null,
        eql: val("eql", 1, 5),
        guest: 1,
        opponent: true,
      });
    }
    if (!out.length) throw Error();
    FRP = out;
    modeView();
    toast(`${out.length}体のパーティを読み込みました`);
  } catch {
    toast("パーティファイルを読み込めませんでした");
  }
}

document.addEventListener("change", (e) => {
  if (e.target && e.target.id === "ff1") {
    const f = e.target.files[0];
    e.target.value = "";
    if (f) loadPartyFile(f);
  }
});
$("#sharep").onclick = shareParty;
$("#achb").onclick = openAch;
$("#exp").onclick = exportData;
$("#imp").onclick = () => $("#f3").click();
$("#f3").onchange = async (e) => {
  const fl = [...e.target.files];
  e.target.value = "";
  const b0 = beasts.length;
  for (const f of fl) await importData(f);
  if (fl.length > 1)
    $("#dm").textContent = `${fl.length}個のファイルから${beasts.length - b0}体を復元しました。`;
};
const EQ = [
  { id: "atk", n: "紅玉の牙", k: "ATK" },
  { id: "def", n: "蒼玉の鱗", k: "DEF" },
  { id: "mag", n: "紫玉の杖", k: "MAG" },
  { id: "res", n: "翠玉の護符", k: "RES" },
  { id: "spd", n: "黄玉の羽", k: "SPD" },
  { id: "hp", n: "金玉の心", k: "HP" },
];
const eqOf = (id) => EQ.find((e) => e.id === id),
  lvOf = (b) => Math.min(99, 1 + Math.floor((b.exp || 0) / 100));
function effStats(b) {
  const m = 1 + 0.08 * (b.aw || 0),
    s = {};
  for (const k in b.stats) s[k] = b.stats[k] * m;
  const e = eqOf(b.eq);
  if (e) s[e.k] *= 1 + 0.15 + 0.05 * ((b.eql || 1) - 1);
  return s;
}
async function mkTh(bl) {
  const bmp = await createImageBitmap(bl, { imageOrientation: "from-image" }),
    k = Math.min(1, 480 / Math.max(bmp.width, bmp.height)),
    c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const x = c.getContext("2d");
  x.fillStyle = "#000";
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.88);
}
function toast(t) {
  const e = document.createElement("div");
  e.className = "ucap";
  e.style.cssText = "top:12%;font-size:16px;--fc:#9a7bff";
  e.textContent = t;
  document.body.appendChild(e);
  setTimeout(() => e.remove(), 950);
}
function growHTML(b) {
  const sl = b.sl || 1,
    aw = b.aw || 0,
    e = eqOf(b.eq),
    inv = EQ.filter((x) => meta.inv[x.id]),
    TR = [
      "闘気：戦闘開始時にゲージが溜まっている",
      "不屈：致命の一撃を1度だけ耐える",
      "共鳴：与えるダメージ+15%",
    ];
  return `<div class="grow"><h3 class="serif">育成　<small>結晶 ${meta.sh}</small></h3>
<div class="skill"><b>スキル強化 Lv.${sl}/5</b><p>威力が12%ずつ上がります。${sl < 5 ? `必要：結晶 ${40 * sl}` : "最大です"}</p>${sl < 5 ? `<button data-g="sk">強化する</button>` : ""}</div>
<div class="skill"><b>覚醒 ${aw}/3</b><p>全能力+8%。${TR.map((t, i) => `<br>${i < aw ? "解放" : "未解放"}　${t}`).join("")}</p>${aw < 3 ? `<p>必要：Lv.${[5, 10, 20][aw]} ／ 結晶 ${100 * (aw + 1)}</p><button data-g="aw">覚醒する</button>` : ""}</div>
<div class="skill"><b>装備：${e ? e.n + " Lv." + (b.eql || 1) + "（" + e.k + "+" + (15 + 5 * ((b.eql || 1) - 1)) + "%）" : "なし"}</b><p>${inv.length || e ? "持っている装備から選びます。" : "バトルに勝つと手に入ります。"}</p>${e ? ((b.eql || 1) < 5 ? `<p>強化で効果が+5%上がります。必要：結晶 ${60 * (b.eql || 1)}</p><button data-g="eup">装備を強化する</button>` : `<p>装備Lv.は最大です。</p>`) : ""}<div class="eqs">${inv.map((x) => `<button data-g="eq" data-v="${x.id}">${x.n}（${x.k}+15%）×${meta.inv[x.id]}</button>`).join("")}${e ? `<button data-g="eq" data-v="">外す</button>` : ""}</div></div></div>`;
}
function openDetail(id) {
  const b = beasts.find((x) => x.id === id);
  if (!b) return;
  const y = $("#rv").scrollTop;
  $("#rvw").innerHTML =
    detailHTML(b) +
    growHTML(b) +
    `<button class="btn g" id="nickb" style="margin-top:14px">${b.nick ? "名前を変更する" : "名前を付ける"}</button><button class="btn g" id="favb" style="margin-top:10px">${b.fav ? "★ お気に入り（タップで解除）" : "☆ お気に入りに追加"}</button><button class="btn g" id="del" style="margin-top:10px">この幻獣を削除</button><button class="btn g" id="ok" style="margin-top:10px">閉じる</button>`;
  $("#rv").classList.add("on");
  tilt($("#rvw"));
  flipControl(b);
  $("#rv").scrollTop = y;
  $("#ok").onclick = () => {
    $("#rv").classList.remove("on");
    refresh();
  };
  $("#nickb").onclick = () => {
    const n = prompt("ニックネーム（20文字まで。空にすると消えます）", b.nick || "");
    if (n === null) return;
    b.nick = esc(n.trim().slice(0, 20));
    dbPut({ ...b, _u: undefined });
    openDetail(b.id);
  };
  $("#favb").onclick = () => {
    b.fav = b.fav ? 0 : 1;
    dbPut({ ...b, _u: undefined });
    openDetail(b.id);
  };
  dtap($("#del"), "この幻獣を削除", () => {
    $("#rv").classList.remove("on");
    delIds([b.id]);
  });
  $("#rvw").onclick = (e) => {
    const a = e.target.closest("[data-g]");
    if (a) grow(b, a.dataset.g, a.dataset.v);
  };
}
function grow(b, t, v) {
  if (t === "sk") {
    const c = 40 * (b.sl || 1);
    if ((b.sl || 1) >= 5) return;
    if (meta.sh < c) return toast("結晶が足りません");
    meta.sh -= c;
    b.sl = (b.sl || 1) + 1;
  } else if (t === "aw") {
    const a = b.aw || 0,
      c = 100 * (a + 1);
    if (a >= 3) return;
    if (lvOf(b) < [5, 10, 20][a]) return toast(`Lv.${[5, 10, 20][a]}が必要です`);
    if (meta.sh < c) return toast("結晶が足りません");
    meta.sh -= c;
    b.aw = a + 1;
  } else if (t === "eq") {
    if (b.eq) meta.inv[b.eq] = (meta.inv[b.eq] || 0) + 1;
    if (v) {
      if (!meta.inv[v]) return;
      meta.inv[v]--;
      b.eq = v;
    } else b.eq = null;
    b.eql = 1;
  } else if (t === "eup") {
    const lv = b.eql || 1,
      c = 60 * lv;
    if (!b.eq || lv >= 5) return;
    if (meta.sh < c) return toast("結晶が足りません");
    meta.sh -= c;
    b.eql = lv + 1;
  }
  saveMeta();
  dbPut({ ...b, _u: undefined });
  openDetail(b.id);
}
function partyView() {
  meta.pt = meta.pt.filter((id) => beasts.some((b) => b.id === id));
  const sel = meta.pt;
  $("#pslot").innerHTML = [0, 1, 2]
    .map((i) => {
      const b = beasts.find((x) => x.id === sel[i]);
      return b
        ? `<div data-pid="${b.id}">${cardHTML(b, urlOf(b))}</div>`
        : `<div class="slot" style="width:100%;font-size:12px">空き</div>`;
    })
    .join("");
  $("#plist").innerHTML = beasts.length
    ? beasts
        .slice(0, PL)
        .map(
          (b) =>
            `<div data-pid="${b.id}" class="${sel.includes(b.id) ? "sel" : ""}">${cardHTML(b, urlOf(b))}</div>`,
        )
        .join("") +
      (beasts.length > PL
        ? `<button class="btn g" id="plm" style="grid-column:1/-1">さらに表示（残り${beasts.length - PL}体）</button>`
        : "")
    : `<div class="empty" style="grid-column:1/-1">図鑑に幻獣を登録すると編成できます。</div>`;
  $("#pinfo").textContent = sel.length
    ? `${sel.length}体を編成中。足りない分は仮の味方が入ります。`
    : "未設定のときは、能力の高い3体が自動で選ばれます。";
}
$("#s-par").addEventListener("click", (e) => {
  if (e.target.closest("#plm")) {
    PL += 60;
    partyView();
    return;
  }
  const c = e.target.closest("[data-pid]");
  if (!c) return;
  const id = c.dataset.pid,
    i = meta.pt.indexOf(id);
  if (i >= 0) meta.pt.splice(i, 1);
  else if (meta.pt.length < 3) meta.pt.push(id);
  else return toast("3体までです");
  saveMeta();
  partyView();
});
function dtap(b, t, fn) {
  let s = 0;
  b.onclick = () => {
    if (!s) {
      s = 1;
      b.textContent = "もう一度押すと削除します（元に戻せません）";
      setTimeout(() => {
        s = 0;
        b.textContent = t;
      }, 4000);
      return;
    }
    fn();
  };
}
function delIds(ids) {
  for (const id of ids) {
    const i = beasts.findIndex((b) => b.id === id);
    if (i < 0) continue;
    const b = beasts[i];
    if (b._u) URL.revokeObjectURL(b._u);
    if (b.eq) meta.inv[b.eq] = (meta.inv[b.eq] || 0) + 1;
    beasts.splice(i, 1);
    try {
      if (db) db.transaction("b", "readwrite").objectStore("b").delete(id);
    } catch (e) {}
  }
  meta.pt = meta.pt.filter((x) => beasts.some((b) => b.id === x));
  saveMeta();
  refresh();
  selView();
  sizeInfo();
}
function selView() {
  const on = !!SEL;
  $("#selx").hidden = !on;
  $("#selb").textContent = on
    ? SEL.size
      ? `選択した${SEL.size}体を削除`
      : "削除する幻獣をタップ"
    : "選択して削除";
  $$("#grid [data-id]").forEach((x) => x.classList.toggle("sel", on && SEL.has(x.dataset.id)));
}
function toggleSel(c) {
  const id = c.dataset.id;
  SEL.has(id) ? SEL.delete(id) : SEL.add(id);
  selView();
}
let sdc = 0;
$("#selb").onclick = () => {
  if (!SEL) {
    SEL = new Set();
    selView();
    return;
  }
  if (!SEL.size) return;
  if (!sdc) {
    sdc = 1;
    $("#selb").textContent = `もう一度押すと${SEL.size}体を削除します`;
    setTimeout(() => {
      sdc = 0;
      selView();
    }, 4000);
    return;
  }
  sdc = 0;
  const ids = [...SEL];
  SEL = null;
  delIds(ids);
  toast(`${ids.length}体を削除しました`);
};
$("#selx").onclick = () => {
  SEL = null;
  selView();
};
