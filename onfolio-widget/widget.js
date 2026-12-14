// Contagem regressiva para o lançamento do ONFOLIO, 18 de dezembro de 2026.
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
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// Identidade ONFOLIO: o degradê que vai do branco, passa pelo vermelho e chega ao quase preto; letras brancas sobre o vermelho, rótulos em mono maiúsculo.
const P = (light, dark) => ({ light, dark });
const RED = "#D8494B", HOT = "#FF6B73", INK = P("#141414", "#FFFFFF"), INK2 = P("#141414B3", "#FFFFFFB3"), W = "#FFFFFF", W2 = "#FFFFFFB3";
const GLOW = { light: { mesh: ["#F1EBED", "#EFD3E1", "#F1EBED", "#F1E4E7", "#EDBFC4", "#F1E4E7", "#C64549", "#212121", "#C64549"] },
  dark: { mesh: ["#1C1A1B", "#221C1E", "#1C1A1B", "#4A1D23", "#8E2A33", "#4A1D23", "#7A2530", "#141213", "#7A2530"] } };   // o degradê da marca: claro em cima, vermelho, centro quase preto embaixo
// O ícone da marca, sem o nome: um círculo com o asterisco no vermelho da marca.
const badge = () => ZStack({ width: 30, height: 30, label: "Ícone do lançamento" }, Circle({ fill: INK }), Icon("asterisk", { font: 28, weight: "bold", color: RED }));

const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const LAUNCH = dayAt(...LAUNCH_YMD), START = dayAt(...START_YMD), RUN = daysFrom(START, LAUNCH - START + 1);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const launchMs = () => new Date(LAUNCH_YMD[0], LAUNCH_YMD[1] - 1, LAUNCH_YMD[2]).getTime();
const startMs = () => new Date(START_YMD[0], START_YMD[1] - 1, START_YMD[2]).getTime();
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const mono = (s, color = INK2) => t("( " + s + " )", 13, "medium", { design: "monospaced", textCase: "uppercase", color });

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  relevantNow(ctx) { const n = daysUntil(LAUNCH, ctx.now, ctx.timeZone); return n === 0 || n === 1; },
  render(ctx) {
    const f = ctx.family, today = dayOf(ctx.now, ctx.timeZone), n = LAUNCH - today, loc = ctx.locale || "pt-BR";
    const root = { containerBackground: GLOW, tint: RED, color: INK, lineGap: 3, padding: 4, ...FULL, align: "leading", spacing: 0 }, gap = min => Spacer({ minLength: min });
    const value = n > 0 ? count(n, "dia") : n === 0 ? "É hoje!" : "No ar";
    const sub = n > 0 ? "pro lançamento" : n === 0 ? "dia de lançar" : "há " + count(-n, "dia");
    const big = VStack({ align: "leading", spacing: 2 }, t(value, f === "extraLarge" ? 48 : 34, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.8 }), t(sub, f === "small" ? 13 : 15, "semibold", { color: INK }));
    const shortDate = sayDay(LAUNCH, loc, { day: "numeric", month: "short" }).replace(".", "");
    const timer = (font, color, o = {}) => Text({ date: launchMs(), style: "timer" }, { font, weight: "semibold", design: "monospaced", color, monospacedDigit: true, fixedSize: true, hidden: n <= 0, ...o });

    // A pista: 1 cápsula por dia até o lançamento. Passou: meia força. Hoje: cheia. Por vir: trilho. Lançamento: contorno.
    const seg = (d, h) => ZStack({ maxWidth: "infinity", height: h },
      Capsule({ fill: d <= today ? W : { color: W, opacity: 0.25 }, opacity: d < today && d !== LAUNCH ? 0.55 : 1 }),
      d === LAUNCH && d > today ? Capsule({ stroke: W, lineWidth: 2 }) : null);
    const runway = (h, labels) => HStack({ spacing: 6, maxWidth: "infinity" }, RUN.map(d => VStack({ spacing: 4, maxWidth: "infinity" }, seg(d, h),
      labels ? t(partsOf(d).n, 13, d === LAUNCH || d === today ? "bold" : "regular", { color: d === LAUNCH || d === today ? W : W2, design: "monospaced" }) : null)));

    if (f === "small") return VStack(root, badge(), gap(8), big, gap(8), runway(14, false));

    const head = HStack({ align: "top", spacing: 12 }, VStack({ align: "leading", spacing: 10 }, badge(), big), gap(0),
      VStack({ align: "trailing", spacing: 6 }, mono(shortDate), timer(17, INK)));

    if (f === "medium") return VStack(root, head, gap(10), runway(12, false));

    const word = d => d === LAUNCH ? (d === today ? "hoje · lançamento" : d < today ? "lançado" : "lançamento") : d === today ? "hoje" : d < today ? "passou" : "em " + count(d - today, "dia");
    const mark = d => d === LAUNCH ? Icon("asterisk", { font: 17, weight: "bold", color: HOT, width: 24, label: "Lançamento" })
      : Icon(d < today ? "check-circle" : "circle", { font: 17, style: d <= today ? "fill" : "regular", color: d === today ? W : W2, width: 24, label: d < today ? "Passou" : d === today ? "Hoje" : "Por vir" });
    const row = d => HStack({ spacing: 10, height: f === "extraLarge" ? 44 : 33, maxWidth: "infinity" }, mark(d),
      t(cap(sayDay(d, loc, { weekday: "long", day: "numeric", month: "short" })), 15, d === today || d === LAUNCH ? "semibold" : "regular", { color: d < today ? W2 : W, ...LEFT }),
      t(word(d), 15, d === LAUNCH ? "bold" : "regular", { color: d === LAUNCH ? W : W2, fixedSize: true }));
    const panel = (...kids) => VStack({ align: "leading", spacing: 0, padding: 16, background: "#212121", cornerRadius: "concentric", maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, kids);

    if (f === "large") return VStack(root, head, gap(12), panel(runway(10, false), Spacer({ minLength: 10, maxHeight: 10 }), VStack({ spacing: 0 }, RUN.map(row))));

    return VStack(root, head, gap(12), panel(runway(10, false), Spacer({ minLength: 10, maxHeight: 10 }), VStack({ spacing: 0 }, RUN.map(row)),
      Spacer({ minLength: 16, maxHeight: 16 }),
      VStack({ align: "leading", spacing: 8 }, mono(n > 0 ? "até o lançamento" : "no ar", W2),
        n > 0 ? timer(34, W, { weight: "bold" }) : t(cap(sayDay(LAUNCH, loc, { weekday: "long", day: "numeric", month: "long" })), 28, "bold", { color: W, minScale: 0.8 }),
        Progress({ timerInterval: [startMs(), launchMs()], tint: HOT }))));
  },
};
