"use strict";
// Personal backups contain photos. Public ghost teams use a separate format in vault.js.
async function exportData() {
  const dm = $("#dm"),
    size = 60,
    total = Math.max(1, Math.ceil(beasts.length / size)),
    at = Date.now();
  const savedMeta = JSON.parse(JSON.stringify(meta)),
    all = beasts.slice();
  $("#exp").disabled = true;
  try {
    for (let i = 0; i < total; i++) {
      dm.textContent = `写真を保存中　${i + 1} / ${total}`;
      const items = [];
      for (const b of all.slice(i * size, (i + 1) * size)) {
        const { id, nick, exp, sl, aw, eq, eql, fav, at, lock } = b;
        items.push({
          id,
          nick,
          exp,
          sl,
          aw,
          eq,
          eql,
          fav,
          at,
          lock,
          a: { id, f: b.f, ph: b.ph },
          img: await b64(b.blob),
        });
      }
      const filename = total > 1 ? `snap-beasts-backup-${i + 1}of${total}.json` : "snap-beasts-backup.json";
      await dlSave(
        filename,
        JSON.stringify({
          app: "chroma-beasts",
          v: 2,
          rv: RV,
          at,
          part: i + 1,
          total,
          items,
          meta: savedMeta,
        }),
      );
      if (i + 1 < total) await sleep(420);
    }
    dm.textContent = `${all.length}体を${total}個のファイルにしました。すべてのファイルが保存されたことを確認してください。`;
  } catch {
    dm.textContent = "バックアップを作成できませんでした。";
  } finally {
    $("#exp").disabled = false;
  }
}
const clampInt = (v, lo = 0, hi = 1e9) =>
  Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : lo;
const isPhotoId = (id) => typeof id === "string" && /^[0-9a-f]{64}$/.test(id);
const idsOnly = (ids) => (Array.isArray(ids) ? [...new Set(ids.filter(isPhotoId))].slice(0, 3) : []);
const unescapeNick = (s) =>
  String(s || "").replace(/&#(38|60|62|34|39);/g, (_, n) => String.fromCharCode(+n));
function mergeProfile(m, s) {
  if (!s || typeof s !== "object") return;
  for (const k of ["wins", "dcnt", "bossKills", "blines", "bfull", "sh", "end", "story", "tale"]) {
    m[k] = Math.max(m[k] || 0, clampInt(s[k], 0, { story: 5, tale: 3 }[k] || 1e9));
  }
  m.ach ??= {};
  m.ch ??= {};
  for (const a of ACH) if (s.ach?.[a.id]) m.ach[a.id] = 1;
  for (const c of CH) if (s.ch?.[c.id]) m.ch[c.id] = 1;
  if (!m.title && ACH.some((a) => a.id === s.title && m.ach[a.id])) m.title = s.title;
  if (!m.frame && s.frame && m.tale >= 2) m.frame = true;
  if (s.daily === todayStr()) m.daily = s.daily;
  const bb = s.bingo;
  if (
    bb?.wk === weekKey() &&
    Array.isArray(bb.done) &&
    bb.done.length === 9 &&
    Array.isArray(bb.cells) &&
    bb.cells.length === 9 &&
    bb.cells.every((i) => Number.isInteger(i) && i >= 0 && i < 10)
  ) {
    const prev = bingoState(m, false),
      done = prev.cells.map((k, i) => +(!!prev.done[i] || !!bb.done[bb.cells.indexOf(k)]));
    prev.done = done;
    prev.lines = lineCount(done);
    prev.full = +done.every(Boolean);
  }
  if (s.boss?.wk === weekKey()) {
    const dmg = Math.max(m.boss?.wk === weekKey() ? m.boss.dmg : 0, clampInt(s.boss.dmg, 0, bossMax()));
    m.boss = { wk: weekKey(), dmg, done: +(dmg >= bossMax()) };
  }
  if (!m.pt.length) m.pt = idsOnly(s.pt);
  if (!m.buddy && isPhotoId(s.buddy)) m.buddy = s.buddy;
  if (!m.teams?.some((t) => t?.ids?.length) && Array.isArray(s.teams))
    m.teams = s.teams
      .slice(0, 3)
      .map((t) => (t ? { name: String(t.name || "").slice(0, 16), ids: idsOnly(t.ids) } : null));
  if (m.photos == null) m.photos = !!s.photos;
  if (m.quiet == null) m.quiet = !!s.quiet;
  m.gear ??= {};
  for (const e of EQ) {
    const id = e.id,
      n = clampInt(s.inv?.[id], 0, 10000),
      old = clampInt(m.inv[id], 0, 10000);
    const levels = (v, n) =>
      Array.from({ length: n }, (_, i) => clampInt(v?.[i], 1, 5)).sort((a, b) => b - a);
    const a = levels(m.gear[id], old),
      b = levels(s.gear?.[id], n);
    m.inv[id] = Math.max(n, old);
    m.gear[id] = Array.from({ length: m.inv[id] }, (_, i) => Math.max(a[i] || 1, b[i] || 1));
  }
}
async function importData(files) {
  if (!Array.isArray(files)) files = [files];
  if (!files.length || registering) return;
  registering = true;
  const dm = $("#dm"),
    next = JSON.parse(JSON.stringify(meta)),
    added = [],
    ids = new Set(beasts.map((b) => b.id));
  let skip = 0,
    bad = 0,
    valid = 0;
  $("#ana").classList.add("on");
  $("#ana .pv").hidden = true;
  try {
    for (const file of files) {
      $("#atx").textContent = "バックアップを確認しています…";
      try {
        const j = JSON.parse(await file.text());
        if (j.app !== "chroma-beasts" || !Array.isArray(j.items)) throw Error();
        let read = 0;
        for (const it of j.items.slice(0, 500)) {
          try {
            if (!/^data:image\//.test(it.img)) throw Error();
            const bl = unb64(it.img),
              r = await restoreAnalysis(it, bl);
            if (ids.has(r.id)) {
              skip++;
              read++;
              continue;
            }
            if (ids.size >= MAXB) throw Error();
            const th = await mkTh(bl);
            const value = {
              ...r,
              blob: bl,
              at: clampInt(it.at, 0, 1e14) || Date.now(),
              nick: esc(unescapeNick(it.nick).slice(0, 20)),
              exp: clampInt(it.exp, 0, 9800),
              sl: clampInt(it.sl, 1, 5),
              aw: clampInt(it.aw, 0, 3),
              eq: eqOf(it.eq) ? it.eq : null,
              eql: clampInt(it.eql, 1, 5),
              fav: +!!it.fav,
              lock: !!it.lock,
              th,
            };
            added.push(value);
            ids.add(r.id);
            read++;
            $("#atx").textContent = `復元中　${added.length}体`;
          } catch {
            bad++;
          }
        }
        if (read || !j.items.length) {
          mergeProfile(next, j.meta);
          valid++;
        }
      } catch {
        bad++;
      }
    }
    if (!valid) {
      dm.textContent = "復元できませんでした。個人用バックアップと空き枠を確認してください。";
      return;
    }
    await commitData([...added, next], [], true);
    meta = next;
    beasts.push(...added);
    beasts.sort((a, b) => b.at - a.at);
    document.body.classList.toggle("quiet", !!meta.quiet);
    $("#reduceFx").checked = !!meta.quiet;
    initArt();
    refresh();
    dm.textContent = `${added.length}体を復元しました。登録済み ${skip}体、未読込 ${bad}件。`;
  } catch {
    dm.textContent = "復元できませんでした。保存内容は変更していません。容量を確認してください。";
  } finally {
    registering = false;
    $("#ana .pv").hidden = false;
    $("#ana").classList.remove("on");
  }
}
