// Contagem regressiva para o lançamento, 18 de dezembro de 2026. Estilo pixel: o degradê da marca em quadradinhos.
const LAUNCH_YMD = [2026, 12, 18];   // vem uma vez: o ano é fixo
const START_YMD = [2026, 12, 14];    // o dia em que a contagem começou

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysUntil = (when, now, zone) => dayOf(when, zone) - dayOf(now, zone);
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark });
const RED = "#D8494B", HOT = "#FF6B73", INK = P("#141414", "#FFFFFF"), INK2 = P("#141414B3", "#FFFFFFB3"), W = "#FFFFFF", W2 = "#FFFFFFB3";
// O degradê da marca, de dentro para fora: centro quase preto, vermelho, rosa, papel. Cada faixa é uma volta de pixels.
const RINGS = [
  [0.30, P("#212121", "#141213")], [0.40, P("#4A2426", "#22141A")], [0.50, P("#A43C3D", "#5A1E23")], [0.60, P("#C64549", "#7A2530")],
  [0.70, P("#D8494B", "#8E2A33")], [0.80, P("#DE6B76", "#6A2630")], [0.90, P("#EBB3C0", "#3A1D24")], [1.00, P("#EFD3E1", "#261C20")], [9, P("#F1EBED", "#1C1A1B")]];
const DIGITS = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111"];
const STAR = "1010101110111110111010101";   // o asterisco, em 5 x 5
const LAUNCH = dayAt(...LAUNCH_YMD), START = dayAt(...START_YMD), RUN = daysFrom(START, LAUNCH - START + 1);
const launchMs = () => new Date(LAUNCH_YMD[0], LAUNCH_YMD[1] - 1, LAUNCH_YMD[2]).getTime();
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const mono = (s, color = INK2) => t("( " + s + " )", 13, "medium", { design: "monospaced", textCase: "uppercase", color });

// O fundo: o brilho em pixels, com um xadrez nas bordas de cada faixa, como num pixel art.
const K = 0.58;   // how wide the glow is: a share of the height
const glow = (ctx, cell, cy) => {
  const w = ctx.width, h = ctx.height, cols = Math.round(w / cell), rows = Math.round(h / cell), cw = w / cols, ch = h / rows, data = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const d = Math.hypot(((i + 0.5) * cw - w / 2) / h * 0.9, ((j + 0.5) * ch - h * cy) / h) + ((i + j) % 2 ? 0.015 : -0.015);
    data.push(RINGS.find(r => d < r[0] * K)[1]);
  }
  return Dots({ data, columns: cols, gap: 0.08, shape: "square", width: w, height: h });
};
const pixels = (bits, cols, px, color, label) => Dots({ data: [...bits].map(b => (b === "1" ? color : null)), columns: cols, gap: 0.12, shape: "square", width: cols * px, height: (bits.length / cols) * px, label });
const number = (n, px) => { const s = String(n), rows = [0, 1, 2, 3, 4].map(r => [...s].map(c => DIGITS[+c].slice(r * 3, r * 3 + 3)).join("0")).join("");
  return pixels(rows, s.length * 4 - 1, px, INK, s + (n === 1 ? " dia" : " dias")); };
const star = px => pixels(STAR, 5, px, RED, "Asterisco");

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  relevantNow(ctx) { const n = daysUntil(LAUNCH, ctx.now, ctx.timeZone); return n === 0 || n === 1; },
  render(ctx) {
    const f = ctx.family, today = dayOf(ctx.now, ctx.timeZone), n = LAUNCH - today, loc = ctx.locale || "pt-BR";
    const small = f === "small", px = small ? 7 : f === "medium" ? 8 : 12;
    const date = sayDay(LAUNCH, loc, { day: "numeric", month: "short" }).replace(".", "");
    const hero = n > 0
      ? VStack({ align: "leading", spacing: 6 }, HStack({ align: "baseline", spacing: 6, maxWidth: "infinity", frameAlign: "leading" }, t(n, 48, "bold", { contentTransition: "numericText", accentable: true }), t(n === 1 ? "dia" : "dias", small ? 15 : 17, "bold")), t("pro lançamento", small ? 13 : 15, "semibold"))
      : VStack({ align: "leading", spacing: 4 }, t(n === 0 ? "É hoje!" : "No ar", small ? 28 : 34, "bold", { accentable: true }), t(n === 0 ? "dia do lançamento" : "há " + -n + (n === -1 ? " dia" : " dias"), small ? 13 : 15, "semibold"));
    const timer = (font, color, o = {}) => Text({ date: launchMs(), style: "timer" }, { font, weight: "semibold", design: "monospaced", color, monospacedDigit: true, fixedSize: true, hidden: n <= 0, ...o });

    // A pista: 1 pixel grande por dia. Passou: meio apagado. Hoje: aceso, com anel. Por vir: fraco. Lançamento: no vermelho da marca.
    // Os dias antes do lançamento são pixels brancos (passou: meio, hoje: cheio com anel, por vir: fraco); o dia do lançamento é o asterisco.
    const BEFORE = RUN.slice(0, -1);
    const runway = size => HStack({ spacing: 0 }, Dots({ data: BEFORE.map(d => (d < today ? 0.5 : d === today ? 1 : 0.2)), color: W, empty: "#FFFFFF33", columns: BEFORE.length, gap: 0.3, shape: "square",
      today: BEFORE.indexOf(today) >= 0 ? BEFORE.indexOf(today) : undefined, width: BEFORE.length * size * 1.3, height: size, label: "Dias até o lançamento" }),
      ZStack({ width: size * 1.3, height: size }, pixels(STAR, 5, size / 5, today >= LAUNCH ? W : HOT, "Dia do lançamento")));
    const labels = size => HStack({ spacing: 0, width: RUN.length * size * 1.3 }, RUN.map(d => t(partsOf(d).n, 13, d === LAUNCH || d === today ? "bold" : "regular", { color: d === LAUNCH || d === today ? W : W2, design: "monospaced", maxWidth: "infinity", textAlign: "center" })));
    const center = { maxWidth: "infinity", frameAlign: "center" };

    const cy = small ? 1.1 : f === "medium" ? 1.15 : f === "large" ? 1.1 : 1.05;
    const layer = (...kids) => VStack({ align: "leading", spacing: 0, padding: 20, ...FULL }, kids);
    const root = (...kids) => ZStack({ align: "topLeading", fullBleed: true, padding: 0, containerBackground: RINGS.at(-1)[1], tint: RED, color: INK, ...FULL }, glow(ctx, small ? 10 : 11, cy), layer(...kids));

    if (small) return root(hero, Spacer({ minLength: 4 }), HStack(center, runway(14)));

    const head = HStack({ align: "top", spacing: 12 }, hero, Spacer({ minLength: 0 }),
      VStack({ align: "trailing", spacing: 6 }, HStack({ spacing: 6, align: "center" }, star(3), mono(date)), timer(17, INK)));
    if (f === "medium") return root(head, Spacer({ minLength: 4 }), HStack(center, runway(16)));

    const foot = HStack(center, runway(24));
    if (f === "large") return root(head, Spacer({ minLength: 8 }), foot);

    return root(head, Spacer({ minLength: 20, maxHeight: 28 }),
      VStack({ align: "leading", spacing: 4 }, mono(n > 0 ? "até o lançamento" : "no ar"), n > 0 ? timer(34, INK, { weight: "bold" }) : t(date, 34, "bold")),
      Spacer({ minLength: 16 }), foot);
  },
};
