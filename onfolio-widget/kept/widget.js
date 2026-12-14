// Contagem regressiva para o lançamento do ONFOLIO, 18 de dezembro de 2026.
const LAUNCH_YMD = [2026, 12, 18];   // vem uma vez: o ano é fixo
const START_YMD = [2026, 12, 14];    // o dia em que a contagem começou

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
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
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark });
// Identidade ON-Folio: fundo papel #F4F2EE, tinta #111111, suave #E7E3DC, acento #E8452C. No escuro: fundo tinta, letras papel.
const S = system({ ground: P("#F4F2EE", "#111111"), well: P("#E7E3DC", "#222222"), ink: P("#111111", "#F4F2EE"), gray: P("#111111B3", "#F4F2EEB3"), accent: P("#C2341D", "#FF6B4F"), muted: P("#1111119E", "#F4F2EE8C") });
const { t, second, hero, box, root: base } = S;
const ACC = S.accent, TRACK = { color: P("#111111", "#F4F2EE"), opacity: 0.15 }, FILL = "#E8452C", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const LAUNCH = dayAt(...LAUNCH_YMD), START = dayAt(...START_YMD), RUN = daysFrom(START, LAUNCH - START + 1);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const launchMs = () => new Date(LAUNCH_YMD[0], LAUNCH_YMD[1] - 1, LAUNCH_YMD[2]).getTime();
const startMs = () => new Date(START_YMD[0], START_YMD[1] - 1, START_YMD[2]).getTime();

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  relevantNow(ctx) { const n = daysUntil(LAUNCH, ctx.now, ctx.timeZone); return n === 0 || n === 1; },
  render(ctx) {
    const f = ctx.family, today = dayOf(ctx.now, ctx.timeZone), n = LAUNCH - today, loc = ctx.locale || "pt-BR";
    const root = { ...base, align: "leading", spacing: 0 }, gap = min => Spacer({ minLength: min });
    const big = n > 0 ? hero("ONFOLIO em", count(n, "dia"), 34, { minScale: 0.8 }) : n === 0 ? hero("ONFOLIO", "É hoje!") : hero("ONFOLIO no ar", "há " + count(-n, "dia"), f === "small" ? 28 : 34, { minScale: 0.8 });
    const shortDate = sayDay(LAUNCH, loc, { weekday: "short", day: "numeric", month: "short" });
    const longDate = cap(sayDay(LAUNCH, loc, { weekday: "long", day: "numeric", month: "long" }));
    const timer = (font, o = {}) => Text({ date: launchMs(), style: "timer" }, { font, weight: "semibold", color: S.ink, monospacedDigit: true, fixedSize: true, hidden: n <= 0, ...o });

    // A pista: 1 cápsula por dia até o lançamento. Passou: meia cor. Hoje: cheia. Por vir: trilho. Lançamento: contorno.
    const seg = (d, h) => ZStack({ maxWidth: "infinity", height: h },
      Capsule({ fill: d <= today ? FILL : TRACK, opacity: d < today && d !== LAUNCH ? 0.5 : 1 }),
      d === LAUNCH && d > today ? Capsule({ stroke: FILL, lineWidth: 2 }) : null);
    const runway = (h, labels) => HStack({ spacing: 6, maxWidth: "infinity" }, RUN.map(d => VStack({ spacing: 4, maxWidth: "infinity" }, seg(d, h),
      labels ? t(partsOf(d).n, 13, d === LAUNCH || d === today ? "bold" : "regular", { color: d === LAUNCH ? ACC : d === today ? S.ink : S.muted }) : null)));

    if (f === "small") return VStack(root, big, gap(8), runway(14, false), gap(8), second(shortDate, 13));

    if (f === "medium") return VStack(root,
      HStack({ align: "top", spacing: 12 }, big, gap(0), VStack({ align: "trailing", spacing: 4 }, second(shortDate, 15), timer(20))),
      gap(12), runway(14, true));

    const word = d => d === LAUNCH ? (d === today ? "hoje · lançamento" : d < today ? "lançado" : "lançamento") : d === today ? "hoje" : d < today ? "passou" : "em " + count(d - today, "dia");
    const mark = d => d === LAUNCH ? Icon("rocket-launch", { font: 17, style: "fill", color: ACC, width: 28, label: "Lançamento" })
      : Icon(d < today ? "check-circle" : d === today ? "circle" : "circle", { font: 17, style: d <= today ? "fill" : "regular", color: d < today ? S.muted : d === today ? ACC : S.muted, width: 28, label: d < today ? "Passou" : d === today ? "Hoje" : "Por vir" });
    const row = d => HStack({ spacing: 12, height: 36, maxWidth: "infinity" }, mark(d),
      t(cap(sayDay(d, loc, { weekday: "long", day: "numeric", month: "short" })), 15, d === today || d === LAUNCH ? "semibold" : "regular", { color: d < today ? S.muted : S.ink, ...LEFT }),
      t(word(d), 15, d === LAUNCH ? "semibold" : "regular", { color: d === LAUNCH ? ACC : S.gray, fixedSize: true }));
    const head = HStack({ align: "top", spacing: 12 }, big, gap(0), VStack({ align: "trailing", spacing: 4 }, second(shortDate, 15), timer(20)));
    const rows = VStack({ spacing: 0 }, RUN.map(row));

    if (f === "large") return VStack(root, head, gap(16), runway(14, false), gap(16), rows);

    const live = box({ spacing: 8, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 }, padding: 16 },
      second(n > 0 ? "Até o lançamento" : "O ONFOLIO está no ar", 15),
      n > 0 ? timer(34, { weight: "bold", hidden: false }) : t(longDate, 28, "bold", { minScale: 0.8 }),
      Progress({ timerInterval: [startMs(), launchMs()], tint: FILL }));
    return VStack(root, head, gap(16), runway(14, false), gap(16), rows, gap(16), live);
  },
};
