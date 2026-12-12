"use strict";
// All sprite geometry is in a 310 x 320 viewBox. The same renderer is used on both sides of a battle.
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
  const sat = i === 9 ? 31 : i === 11 ? 12 : Math.round(67 + 28 * f.sat);
  const accent = f.sec2 > 0.08 ? hues[f.sec] : base + [36, 175, 315][seed % 3];
  return { hue, sat, accent, seed };
}
function portraitSVG(b, closed = false) {
  const f = b.f,
    { hue: h, sat, accent, seed } = artDNA(b),
    el = b.dragon ? "水" : b.els[0],
    alt = b.els[1],
    R = rng(seed + 1);
  const tint = (d, l, s = sat) => `hsl(${(h + d + 360) % 360} ${s}% ${l}%)`;
  const A = tint(0, 56 + 12 * f.val),
    D = tint(-16, 34),
    H = tint(12, 79 + 10 * f.val),
    C = `hsl(${accent} 90% 72%)`;
  const K = "#1e1635",
    W = "#fff6db",
    G = "#ffcd6b",
    M = "#75466b",
    T = "#fffefa",
    F = "url(#fur)",
    I = "url(#ice)",
    Z = "url(#tip)",
    J = "url(#gem)";
  const path = (d, c = F, s = 0, k = K, op = 1) =>
    `<path d="${d}" fill="${c}" stroke="${s ? k : "none"}" stroke-width="${s}" opacity="${op}"/>`;
  const oval = (x, y, rx, ry, c, s = 0) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${s ? K : "none"}" stroke-width="${s}"/>`;
  const tr = (t, body) => `<g transform="${t}">${body}</g>`,
    pair = (body) => body + tr("scale(-1 1)", body);
  const gem = (x, y, w, c = J) =>
    tr(
      `translate(${x} ${y}) scale(${w / 10})`,
      path("M0 -15L10 0L0 15L-10 0Z", c, 2) + path("M0 -12V3L-7 0Z", T, 0, K, 0.68),
    );
  const star = (x, y, r, col = W) =>
    tr(
      `translate(${x} ${y}) scale(${r / 10})`,
      path("M0 -13Q1 -1 10 0Q1 1 0 13Q-1 1 -10 0Q-1 -1 0 -13", col),
    );
  function grad(id, cols, radial = false) {
    const tag = radial ? "radialGradient" : "linearGradient";
    return `<${tag} id="${id}" ${radial ? 'cx=".45" cy=".34" r=".72"' : 'x1=".35" y1="0" x2=".55" y2="1"'}>${cols.map((c, i) => `<stop offset="${i / (cols.length - 1)}" stop-color="${c}"/>`).join("")}</${tag}>`;
  }
  let defs =
    grad("fur", [H, A, A, D], true) +
    grad("ice", [T, W, tint(-15, 80, 48)]) +
    grad("tip", [W, G, C, D]) +
    grad("gem", [T, C, A, D]) +
    grad("iris", [K, "#3d2852", C, "#ffed97"]) +
    grad("shell", [K, D, A, H]) +
    grad("mist", [tint(4, 75), A, D], "r");
  const plume = path("M0 0Q-23 -28 1 -73Q31 -38 0 0", F, 3) + path("M0 -6Q-2 -48 1 -63Q13 -40 0 -6", H);
  let back = "",
    front = "",
    face = "",
    ears = "",
    tuft = "",
    body = "",
    extra = "";
  const pattern = f.con * 0.69 + 0.24;
  const n = 2 + Math.round(f.edge * 4),
    tiltAngle = 4 + Math.round(f.edge * 14);
  const stripes = Array.from({ length: n }, (_, j) =>
    tr(`translate(${j * 0.65} ${j * 6})`, path("M67 119Q59 123 47 124L65 128Z", D, 0, K, pattern)),
  ).join("");
  const flame =
    path(
      "M0 0C-23 -5 -22 -29 -8 -40Q-9 -31 -1 -28Q9 -41 2 -64C32 -42 11 -32 19 -23Q24 -24 25 -34Q36 -6 0 0",
      Z,
      2.5,
    ) + path("M0 -3Q-13 -13 3 -31Q2 -22 11 -17Q16 -8 0 -3", W);
  const leaf =
    path("M0 0Q-39 -35 -3 -72Q35 -25 0 0", F, 3) + path("M0 -3Q-10 -37 -3 -68L1 -30L11 -39L1 -20Z", H);
  const feather = path("M0 0Q-36 -34 1 -83Q26 -25 0 0", I, 3) + path("M0 -5L-9 -35L0 -21L2 -64L7 -32Z", A);
  const bigTail =
    path(
      "M22 257C104 260 132 217 124 168Q144 177 142 196Q155 159 118 125Q106 105 115 82Q57 114 74 164Q57 156 58 138C38 216 112 198 19 223Z",
      F,
      4,
    ) +
    path("M89 161Q64 135 112 88Q101 109 120 132Q140 155 138 173L122 158L119 184L104 153L98 172Z", I) +
    path("M47 241Q117 220 91 170Q130 208 97 230Z", D, 0, K, pattern);
  const paw = oval(34, 261, 24, 17, I, 3.5) + path("M32 277L33 270M45 274L43 267", "none", 2.5, D);
  const haunch = oval(43, 238, 31, 32, F, 3.8);
  const animal =
    pair(haunch) +
    path("M-52 176Q-73 260 -17 266H17Q73 260 52 176", F, 4) +
    oval(0, 217, 31, 45, I) +
    pair(paw) +
    pair(
      path("M13 217Q8 226 8 264Q-1 291 29 280Q47 280 42 266L46 226", F, 3.5) +
        path("M10 263L24 268L41 261Q47 280 24 279Q2 283 10 263", I, 2.6) +
        path("M19 278L20 273M31 278V272", "none", 2, D),
    );
  const fluffy =
    path(
      "M-52 169L-75 192L-60 191L-69 208L-47 202L-39 224L-22 216L0 239L22 216L39 224L47 202L69 208L60 191L75 192L52 169Z",
      I,
      3.5,
    ) + path("M-53 186Q0 213 53 186L36 207L18 201L0 217L-18 201L-36 207Z", tint(-16, 78, 43));
  const catEar =
    path("M29 118Q43 72 83 51Q92 91 66 139Z", F, 4) +
    path("M40 112Q56 82 77 65L69 121Z", D) +
    path("M49 111L73 78L62 124", C) +
    path("M42 119L50 98L54 109L60 96L63 122", I);
  const necklace = pair(path("M0 219Q31 209 46 195", "none", 4, G)) + gem(0, 218, 10);
  const wide = el === "炎" || el === "生命",
    smooth = ["氷", "無", "鋼"].includes(el);
  const generic = wide
    ? "M0 86C40 86 64 103 69 136L80 129L74 149L88 154L70 164L78 171Q46 198 0 197Q-46 198 -78 171L-70 164L-88 154L-74 149L-80 129L-69 136C-64 103 -40 86 0 86Z"
    : "M0 85C50 84 71 113 72 151Q76 195 0 201Q-76 195 -72 151C-71 113 -50 84 0 85Z";
  face = path(generic, el === "鋼" ? "url(#shell)" : F, 4);
  const cheek = path(
    "M0 175Q-15 157 -28 164Q-61 167 -76 151L-67 164L-72 170Q-35 194 0 195Q35 194 72 170L67 164L76 151Q61 167 28 164Q15 157 0 175",
    I,
  );
  if (wide) face += cheek;
  if (!smooth)
    face += stripes + tr("scale(-1 1) translate(0 " + Math.round((1 - f.sym) * 8) + ")", stripes);
  let mouth =
    path("M-6 167Q0 164 6 167Q4 174 0 174Q-4 174 -6 167Z", K) +
    path("M-10 179Q-5 183 0 176Q5 183 10 179", "none", 2.8);
  const eye = closed
    ? path("M15 153Q34 165 50 148", "none", 5)
    : path("M13 148Q19 121 48 135L55 130L50 145Z", K) +
      oval(33, 148, 17.8, 20.5, K) +
      oval(33, 149, 15, 17, "url(#iris)") +
      oval(33, 145, 8.5, 13, K) +
      oval(26, 139, 6.5, 6, T) +
      oval(40, 154, 2.8, 3, W) +
      path("M23 159Q31 162 39 158Q34 168 23 159", W);
  let eyeSize = 0.93 + R() * 0.15;
  let crest = gem(0, 110, 7) + pair(path("M9 112Q24 95 40 103L20 106Z", W));
  switch (el) {
    case "炎":
      back = bigTail + tr("translate(-98 237) rotate(-20)", flame);
      if (f.edge > 0.25) back += tr("translate(-116 174) rotate(-30) scale(.62)", flame);
      ears = pair(tr(`rotate(${tiltAngle - 19} 57 118)`, catEar));
      body = animal + fluffy + necklace;
      tuft =
        path("M-38 99Q-37 84 -10 84Q-25 73 -8 60Q-8 71 3 73Q26 61 26 49Q42 72 20 83L42 81L27 99", F, 3) +
        path("M-14 89Q9 84 21 71L17 88Z", W);
      crest = tr("translate(0 131) scale(.51)", flame);
      break;
    case "水":
      back = path("M-80 232Q-149 219 -99 177Q-104 195 -72 190Q-98 212 -80 232", J, 4);
      body =
        path(
          "M-50 175C-67 235 29 213 48 246Q-44 262 -94 205C-153 276 33 312 90 267C134 225 32 206 45 166Z",
          F,
          4,
        ) +
        path("M-47 183C-47 224 68 218 52 253Q-34 271 -91 221C-89 267 47 304 85 251Q87 213 22 193Z", I) +
        path(
          "M31 199L22 211M52 208L44 220M72 221L62 231M83 238L69 240M75 259L60 252M51 273L45 258M20 276L22 258M-13 273L-10 258M-40 265L-34 251",
          "none",
          3,
          D,
          0.55,
        );
      ears = pair(
        path("M42 132Q70 93 128 91L105 117L115 139L83 143L86 168L47 159", J, 4) +
          path("M61 134L112 102L71 139L100 135L65 151", W),
      );
      tuft =
        pair(tr("translate(21 100) rotate(23) scale(.83)", feather)) +
        tr("translate(0 106) scale(.81)", plume);
      mouth =
        oval(0, 173, 26, 14, I) + pair(oval(6, 170, 2, 3, K)) + path("M-14 178Q0 186 14 177", "none", 2.5);
      front = pair(
        path("M13 176C30 192 92 164 106 198Q107 210 98 211", "none", 3, W) + oval(97, 210, 4, 5, G),
      );
      break;
    case "風":
      back = pair(
        Array.from({ length: 5 }, (_, i) =>
          tr(
            `translate(34 ${221 + i * 4}) rotate(${39 + i * 16 + tiltAngle}) scale(.95 ${1.57 - i * 0.16})`,
            i % 2 ? feather : plume,
          ),
        ).join(""),
      );
      body =
        pair(tr("translate(14 233) rotate(153) scale(.73)", plume)) +
        oval(0, 205, 51, 63, F, 4) +
        oval(0, 222, 39, 42, I) +
        pair(oval(22, 261, 12, 8, G, 3)) +
        necklace;
      tuft = pair(tr("translate(17 102) rotate(42)", feather)) + tr("translate(0 101) rotate(18)", plume);
      face += pair(oval(33, 148, 30, 32, I));
      mouth = path("M-12 163L0 156L12 163L0 179Z", G, 3);
      break;
    case "雷":
      back = path("M28 242L86 159L97 179L139 122L126 204L109 189L73 251Z", G, 4);
      ears = pair(
        tr(
          `rotate(${tiltAngle} 39 120)`,
          path("M26 105Q-3 17 43 8Q72 28 52 119Z", F, 4) +
            path("M15 51Q17 15 43 10Q58 19 59 45L48 38L46 55L31 41L27 56Z", K) +
            path("M33 100Q15 53 38 43Q53 45 46 98", C),
        ),
      );
      crest = path("M4 90L-15 113L0 111L-6 131L16 104H3L13 90Z", W, 2.5, D);
      body = animal + fluffy + necklace;
      face += pair(oval(50, 167, 11, 6, C));
      break;
    case "氷":
      back =
        tr("translate(96 219) rotate(28)", feather) +
        tr("translate(96 223) rotate(67) scale(.82)", feather);
      body =
        path("M-49 165Q-108 202 -69 251Q-21 301 110 230L109 191Q74 228 52 164Z", F, 4) +
        oval(-7, 230, 60, 37, I) +
        pair(path("M33 208C84 184 120 293 70 265L31 233", F, 3.5));
      face += oval(0, 165, 52, 31, I) + pair(oval(54, 165, 12, 6, "#ffb5bf"));
      front = pair(path("M18 174L62 170M17 178L55 186", "none", 2, D));
      tuft = pair(gem(19, 87, 12)) + gem(0, 74, 18);
      body += necklace;
      break;
    case "大地":
      back =
        pair(oval(66, 242, 28, 22, D, 4)) +
        path("M-116 214Q-125 111 0 107Q127 112 116 214L63 248L-59 248Z", F, 4) +
        pair(
          path("M58 138L90 134L113 170L99 208L55 199Z", Z, 4) +
            path("M-2 249L97 210L122 181L128 214L78 247", I, 4),
        );
      body =
        pair(oval(45, 243, 27, 29, F, 4)) + oval(0, 212, 47, 46, I, 4) + pair(gem(44, 246, 10)) + necklace;
      tuft = pair(path("M0 92L17 62L37 68L49 91L40 100Z", J, 3)) + gem(0, 82, 19);
      mouth = path("M-20 173Q0 185 20 173", "none", 3) + pair(oval(6, 165, 2, 3, D));
      break;

    case "光":
      ears = pair(
        path("M29 114Q67 66 114 80Q103 129 54 130Z", F, 4) +
          path("M51 115Q75 86 101 89Q91 118 51 115", I) +
          path(
            "M28 100Q44 73 32 50L15 34L15 21L26 24L40 41L53 11L63 16L56 52L83 43L92 25L102 30L97 56L54 71L44 111Z",
            Z,
            3,
          ) +
          star(55, 14, 12) +
          star(96, 29, 8),
      );
      body =
        oval(0, 215, 45, 38, F, 4) +
        pair(
          path("M18 224L31 220L40 272Q35 285 18 282L16 270Z", I, 3) +
            path("M18 268L39 265L41 281L15 281Z", D, 3) +
            star(36, 213, 5, W),
        ) +
        necklace;
      face += oval(0, 172, 24, 20, I) + pair(star(52, 164, 6));
      tuft = star(0, 103, 22);
      crest = "";
      break;
    case "闇":
      back = pair(
        path("M38 187Q120 135 143 103Q117 171 149 221Q108 200 99 241Q65 222 28 260Z", D, 4) +
          path("M51 194L131 131L107 160L97 227L93 168L62 229Z", C) +
          path("M54 178L134 118L118 149L72 180Z", F, 3),
      );
      ears = pair(tr("rotate(11 40 116)", catEar));
      body = pair(oval(21, 250, 12, 16, D, 4)) + oval(0, 211, 46, 51, F, 4) + fluffy + necklace;
      crest = path("M16 112A20 20 0 1 1 -8 87Q-17 117 16 112", G);
      mouth += pair(path("M2 179L10 179L7 189Z", W, 1.5));
      break;
    case "生命":
      back =
        path("M31 246Q122 264 109 177C100 107 143 102 139 163Q144 272 39 267", F, 4) +
        tr("translate(117 160) rotate(-24)", leaf) +
        tr("translate(117 168) rotate(20)", leaf);
      body = animal + necklace;
      ears = pair(tr("rotate(7 64 121)", catEar));
      tuft =
        tr("translate(0 96) rotate(-48) scale(.9)", leaf) +
        tr("translate(0 90) rotate(37)", leaf) +
        star(0, 81, 13);
      front = pair(path("M56 168L91 165M52 175L85 184", "none", 2.5, W));
      break;
    case "鋼":
      back = pair(
        [182, 216, 242]
          .map((y, i) =>
            tr(
              `translate(51 ${y}) rotate(${i * 21 - 20})`,
              path("M0 0L42 -28L73 0L49 -9L15 14Z", "url(#shell)", 4) + oval(37, -16, 8, 8, G, 3),
            ),
          )
          .join(""),
      );
      body =
        oval(0, 214, 66, 66, "url(#shell)", 4) +
        pair(path("M4 190Q-4 259 53 275Q104 229 56 167", F, 4) + path("M16 210L41 250L28 203", H)) +
        gem(0, 232, 11);
      face += path("M-74 136Q-62 78 0 77Q62 78 74 136L22 127L0 151L-22 127Z", F, 4);
      tuft =
        path(
          "M-13 105L-9 66L-36 35L-30 7L-19 38L0 49L19 38L30 7L36 35L9 66L13 105L0 119Z",
          "url(#shell)",
          4,
        ) + gem(0, 69, 9);
      mouth = pair(path("M0 176L34 163L31 185L0 199Z", D, 3));
      crest = "";
      break;
    case "幻":
      back = pair(
        path("M0 179Q-41 90 -132 55Q-161 149 -86 175Q-151 188 -86 279Q-14 270 0 179Z", K, 4) +
          path("M6 178Q-52 92 -126 66Q-143 145 -74 168L-24 189Q-151 157 -82 268Q-15 244 6 178", Z) +
          path("M-90 151L-120 81L-51 161L-108 126Z", W) +
          oval(-79, 218, 20, 26, F, 4) +
          gem(-79, 218, 11) +
          star(-108, 103, 12, C),
      );
      ears = pair(path("M18 100Q35 27 76 45", "none", 4, G) + star(75, 44, 14, C));
      body = oval(0, 193, 28, 77, F, 4) + necklace + gem(0, 245, 8);
      tuft = pair(tr("translate(8 101) rotate(32) scale(.53)", feather));
      eyeSize = 1.08;
      break;
    case "無":
      back = pair(oval(81, 191, 21, 28, I, 3) + oval(109, 134, 9, 9, J, 2) + oval(94, 104, 5, 5, W));
      face =
        path(
          "M0 53C-7 110 -104 122 -85 208Q-67 251 -24 239Q0 256 24 239Q67 251 85 208C104 122 7 110 0 53Z",
          I,
          4,
        ) +
        path("M-79 190Q-30 209 13 189Q69 167 82 193Q72 241 23 235Q0 248 -25 235Q-71 245 -79 190", F) +
        oval(-38, 120, 10, 5, T) +
        star(0, 210, 17, W);
      tuft = gem(0, 42, 13);
      crest = star(0, 115, 9, C);
      break;
  }
  // Photometric traits control markings independently of the species silhouette.
  if (alt) {
    const color = EC[alt],
      crystal = path("M0 -26L9 -9L1 7L-8 -6Z", color, 2) + path("M0 -23L2 1L-6 -7Z", T, 0, K, 0.54);
    extra =
      tr("translate(-72 220) rotate(-20)", crystal) +
      tr("translate(-87 225) rotate(-55) scale(.69)", crystal) +
      tr("translate(-58 224) rotate(15) scale(.63)", crystal) +
      star(-72, 220, 6);
  }
  if (b.dragon) {
    back =
      pair(
        path("M44 174L115 86Q147 122 146 178L118 168L101 212L74 201", F, 4) +
          path("M80 173L116 97L116 163L105 147L93 188", Z),
      ) + back;
    tuft += pair(path("M24 101L44 38L55 53L81 18L63 71L49 67L43 105", Z, 4));
    crest = gem(0, 108, 11) + pair(star(18, 108, 6));
  }
  const glints = Array.from({ length: 9 + Math.round(f.val * 12) }, (_, j) =>
    star(Math.round((R() - 0.5) * 284), Math.round(12 + R() * 280), 2 + R() * 5, j % 3 ? W : C),
  ).join("");
  const marks = pair(
    Array.from({ length: 1 + Math.floor(f.sym * 3) }, (_, i) =>
      oval(24 + 8 * i, 173 + Math.round((1 - f.sym) * R() * 7), 2, 2, C),
    ).join(""),
  );
  const eyes = pair(tr(`translate(33 148) scale(${eyeSize}) translate(-33 -148)`, eye));
  const head = tr(
    `rotate(${Math.round(R() * 10 - 5)} 0 151)`,
    ears + face + tuft + crest + eyes + mouth + marks,
  );
  const rune = path(
    "M-123 157A123 123 0 1 1 123 157A123 123 0 1 1 -123 157M0 25L114 223L-114 223Z M0 289L-114 91H114Z",
    "none",
    1.5,
    H,
    0.56,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-155 0 310 320" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${rune}${glints}${oval(0, 282, 92, 10, "#0b0b2d77")}${back}${body}${el === "幻" ? tr("translate(0 32) scale(.76)", head) : head}${front}${extra}${star(-109, 248, 9)}${star(102, 74, 9, C)}</svg>`;
}
const artURLs = new WeakMap();
function sprite(b, closed = false) {
  if (!b.f) return urlOf(b);
  let prev = artURLs.get(b),
    key = b.els.join();
  if (!prev || prev.key !== key) {
    prev = { key };
    artURLs.set(b, prev);
  }
  return (prev[+closed] ??=
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(portraitSVG(b, closed)));
}
const cardSource = (b) => (meta.photos && b.blob && !b.opponent ? urlOf(b) : sprite(b));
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
async function speciesBook() {
  overlay("<p>見本を準備しています…</p>");
  if (!samples.length) await prepareSamples();
  const list = Object.keys(forms).map((el, i) => {
    const sample = samples[i % 3],
      b = {
        ...sample,
        id: (i + 20).toString(16) + sample.id.slice(2),
        els: [el],
        name: forms[el],
        opponent: true,
      };
    return `<div class="spec" style="--el:${EC[el]}"><img src="${sprite(b)}" alt="${el}"><b>${el}</b>${forms[el]}</div>`;
  });
  overlay(
    `<button class="closeX" id="specClose" aria-label="閉じる">×</button><h2>12属性の幻獣</h2><p class="sub">姿の見本です。色やもようは写真ごとに変わります。</p><div class="species">${list.join("")}</div><button class="btn g" id="closeList">閉じる</button>`,
  );
  $("#specClose").onclick = $("#closeList").onclick = dismiss;
}
function flipControl(b) {
  if (!b.blob) return;
  const card = $("#rvw .stage .card");
  if (!card) return;
  const img = card.querySelector(".art img");
  let photo = !!meta.photos;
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
    img.src = photo ? urlOf(b) : sprite(b);
    img.classList.toggle("spirit", !photo);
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
  fx.className = "summon";
  fx.style.setProperty("--el", EC[b.els[0]]);
  fx.innerHTML = `<span class="summonDisc"><img class="snapOrig" src="${urlOf(b)}" alt=""><span class="rays">${Array.from({ length: 24 }, (_, j) => `<i style="--a:${15 * j}deg;--c:${j % 2 ? EC[b.els[0]] : artDNA(b).accent ? `hsl(${artDNA(b).accent} 90% 75%)` : "#fff"}"></i>`).join("")}</span>
 <img class="shadowArt" src="${sprite(b, true)}" alt=""><img class="wake" src="${sprite(b)}" alt=""></span><b>${forms[b.els[0]]}</b><small>タップしてスキップ</small>`;
  document.body.append(fx);
  const timers = [
    setTimeout(() => snd(440, 0.28, "sine", 0.045, 1.6), 400),
    setTimeout(() => snd(740, 0.5, "sine", 0.055, 1.5), 1350),
    setTimeout(stop, 2140),
  ];
  function stop() {
    timers.forEach(clearTimeout);
    fx.remove();
  }
  fx.onclick = stop;
}
