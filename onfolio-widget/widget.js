// Contagem regressiva para o lançamento, 18 de dezembro de 2026. Estilo ASCII: o brilho da marca feito de caracteres, em mono.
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


// Fundo escuro; os caracteres levam as cores da marca, do rosa-papel no alto ao vermelho embaixo. O centro fica vazio: o núcleo escuro.
const GROUND = "#0E0E0E", W = "#FFFFFF", W2 = "#FFFFFFB3", RED = "#D8494B";
const ROWCOLORS = ["#F1EBED", "#EFD3E1", "#EBB3C0", "#E58A95", "#DE6B76", "#D8494B"];
const RAMP = [[0.32, " "], [0.42, "@"], [0.52, "%"], [0.62, "#"], [0.70, "*"], [0.78, "+"], [0.85, "="], [0.91, "-"], [0.96, ":"], [1.02, "."], [9, " "]];
const DIGITS = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111"];
const LAUNCH = dayAt(...LAUNCH_YMD), START = dayAt(...START_YMD), RUN = daysFrom(START, LAUNCH - START + 1);
const launchMs = () => new Date(LAUNCH_YMD[0], LAUNCH_YMD[1] - 1, LAUNCH_YMD[2]).getTime();
const m = (s, font, weight, o = {}) => Text(String(s), { font, weight, design: "monospaced", color: W, lineLimit: 1, ...o });

// O brilho em ASCII: 1 bloco de texto; os caracteres mais densos formam o arco, o centro vazio é o núcleo escuro.
const asciiGlow = (cols, rows) => {
  const lines = Array.from({ length: rows }, (_, j) => { let line = "";
    for (let i = 0; i < cols; i++) {
      const d = Math.hypot((i + 0.5 - cols / 2) * 0.6, (j + 0.5 - rows - 0.6) * 1.2) / (rows * 1.2 * 1.05) + ((i + j) % 2 ? 0.015 : -0.015);
      line += RAMP.find(r => d < r[0])[1];
    }
    return line.replace(/\s+$/, ""); });
  return m(lines.join("\n"), 13, "regular", { color: "#DE6B76", lineLimit: rows, fixedSize: true, label: "Brilho" });
};
// O número em ASCII: cada pixel do dígito vira "##".
const asciiNumber = (n, font = 13) => { const s = String(n);
  return m([0, 1, 2, 3, 4].map(r => [...s].map(c => DIGITS[+c].slice(r * 3, r * 3 + 3).replace(/1/g, "##").replace(/0/g, "  ")).join("  ")).join("\n"), font, "bold",
    { lineLimit: 5, fixedSize: true, accentable: true, label: s + (n === 1 ? " dia" : " dias") }); };

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  relevantNow(ctx) { const n = daysUntil(LAUNCH, ctx.now, ctx.timeZone); return n === 0 || n === 1; },
  render(ctx) {
    const f = ctx.family, today = dayOf(ctx.now, ctx.timeZone), n = LAUNCH - today, loc = ctx.locale || "pt-BR", small = f === "small";
    const date = sayDay(LAUNCH, loc, { day: "numeric", month: "short" }).replace(".", "");
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: RED, color: W, padding: 4, maxWidth: "infinity", maxHeight: "infinity", align: "leading", spacing: 0 };
    const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const timer = (font, o = {}) => Text({ date: launchMs(), style: "timer" }, { font, weight: "semibold", design: "monospaced", color: W, monospacedDigit: true, fixedSize: true, hidden: n <= 0, ...o });
    // A pista: [x] passou, [#] hoje, [ ] por vir, [*] o lançamento.
    const cell = d => (d === LAUNCH ? (d <= today ? "#" : "*") : d < today ? "x" : d === today ? "#" : small ? "_" : " ");
    const runway = font => m(RUN.map(d => (small ? cell(d) : "[" + cell(d) + "]")).join(small ? " " : ""), font, "semibold", { color: W, label: "Dias até o lançamento" });
    const hero = n > 0
      ? m(n, 48, "bold", { contentTransition: "numericText", accentable: true, label: n + (n === 1 ? " dia" : " dias") })
      : m(n === 0 ? "É hoje!" : "No ar", small ? 20 : 34, "bold", { accentable: true });
    const sub = m(n > 0 ? (n === 1 ? "dia" : "dias") + (small ? " p/ lançar" : " pro lançamento") : n === 0 ? "dia de lançar" : "há " + -n + (n === -1 ? " dia" : " dias"), small ? 13 : 15, "semibold", { color: W2 });
    const side = VStack({ align: "trailing", spacing: 4 }, m("( " + date.toUpperCase() + " )", 13, "medium", { color: W2 }), timer(17));

    if (small) return VStack(root, hero, Spacer({ minLength: 6, maxHeight: 6 }), sub, Spacer({ minLength: 4 }), runway(15));

    if (f === "medium") return HStack({ ...root, align: "top", spacing: 8 },
      VStack({ align: "leading", spacing: 0, maxHeight: "infinity" }, hero, Spacer({ minLength: 6, maxHeight: 6 }), sub, Spacer({ minLength: 4 }), runway(15)),
      Spacer({ minLength: 0 }),
      side);

    const head = HStack({ align: "top", spacing: 8 }, VStack({ align: "leading", spacing: 6 }, hero, sub), Spacer({ minLength: 0 }), side);
    if (f === "large") return VStack(root, head, Spacer({ minLength: 8 }), HStack({ maxWidth: "infinity", frameAlign: "center" }, asciiGlow(37, 8)), Spacer({ minLength: 8, maxHeight: 12 }), HStack({ maxWidth: "infinity", frameAlign: "center" }, runway(17)));

    return VStack(root, head, Spacer({ minLength: 16, maxHeight: 24 }),
      VStack({ align: "leading", spacing: 2 }, m(n > 0 ? "( ATÉ O LANÇAMENTO )" : "( NO AR )", 13, "medium", { color: W2 }), n > 0 ? timer(34, { weight: "bold" }) : m(date, 34, "bold")),
      Spacer({ minLength: 8 }), HStack({ maxWidth: "infinity", frameAlign: "center" }, asciiGlow(36, 13)), Spacer({ minLength: 8, maxHeight: 12 }), HStack({ maxWidth: "infinity", frameAlign: "center" }, runway(17)));
  },
};
