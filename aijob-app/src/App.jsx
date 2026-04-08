import { useEffect, useMemo, useState } from "react";

const DEFAULT_H0 = 0.83;
const DEFAULT_D = 0.58;

const SCENARIOS = {
  optimistic: { labelJa: "楽観的", labelEn: "Optimistic", d: 0.75, fDelta: 1.0 },
  base: { labelJa: "基準", labelEn: "Base", d: DEFAULT_D, fDelta: 0 },
  aggressive: { labelJa: "積極的", labelEn: "Aggressive", d: 0.45, fDelta: -0.5 },
};

const ROLE_PRESETS = [
  {
    id: "routine_analyst",
    labelJa: "ルーティン系アナリスト／コーディネーター",
    labelEn: "Routine Analyst / Coordinator",
    T: 2,
    F: 1.5,
    profileJa: "早期圧縮",
    profileEn: "Compressed Early",
    defensibilityJa: ["説明責任"],
    defensibilityEn: ["Accountability"],
    noteJa: "反復性が高く文脈の深さが低いため、比較的早く業務圧縮に直面しやすい職種です。",
    noteEn: "Because the work is repetitive and light on context depth, this role is exposed to workflow compression relatively early.",
  },
  {
    id: "junior_software",
    labelJa: "ジュニアソフトウェア／コーディング中心職",
    labelEn: "Junior Software / Coding-Focused",
    T: 4,
    F: 1.0,
    profileJa: "急速に再編",
    profileEn: "Rapidly Reshaped",
    defensibilityJa: ["判断力", "説明責任"],
    defensibilityEn: ["Judgment", "Accountability"],
    noteJa: "定型実装はAIに吸収されやすく、レビューや設計判断へ役割が移行しやすい領域です。",
    noteEn: "Routine implementation is readily absorbed by AI, pushing the role toward review and design judgment.",
  },
  {
    id: "content_ops",
    labelJa: "基本的なコピー／コンテンツ運用",
    labelEn: "Basic Copy / Content Operations",
    T: 2,
    F: 1.0,
    profileJa: "高リスク",
    profileEn: "Highly Exposed",
    defensibilityJa: ["ブランド判断"],
    defensibilityEn: ["Brand Judgment"],
    noteJa: "短いタスクと低い摩擦により、早期に再編されやすい職種です。",
    noteEn: "Short tasks and low friction make this role more likely to be reshaped early.",
  },
  {
    id: "web_developer",
    labelJa: "Webデベロッパー",
    labelEn: "Web Developer",
    T: 6,
    F: 1.0,
    profileJa: "急速に再編",
    profileEn: "Rapidly Reshaped",
    defensibilityJa: ["判断力", "システム設計", "説明責任"],
    defensibilityEn: ["Judgment", "System Design", "Accountability"],
    noteJa: "定型UI実装やボイラープレート生成は強く圧縮される一方、設計判断は残りやすいです。",
    noteEn: "Boilerplate and routine UI implementation compress quickly, while architecture and tradeoff judgment remain human-heavy.",
  },
  {
    id: "ui_designer",
    labelJa: "UIデザイナー",
    labelEn: "UI Designer",
    T: 5,
    F: 1.5,
    profileJa: "早期圧縮",
    profileEn: "Compressed Early",
    defensibilityJa: ["ブランド判断", "審美眼"],
    defensibilityEn: ["Brand Judgment", "Taste"],
    noteJa: "定型的なバリアント制作は自動化されやすい一方、デザイン統治は人間に残りやすいです。",
    noteEn: "Routine visual variants are easier to automate, while design governance remains more human-led.",
  },
  {
    id: "ux_designer",
    labelJa: "UXデザイナー",
    labelEn: "UX Designer",
    T: 10,
    F: 2.0,
    profileJa: "段階的に再編",
    profileEn: "Gradually Reshaped",
    defensibilityJa: ["判断力", "共感", "説得力", "信頼"],
    defensibilityEn: ["Judgment", "Empathy", "Persuasion", "Trust"],
    noteJa: "生成作業は効率化されても、体験設計の意図や文脈理解は人間の強みとして残ります。",
    noteEn: "Generative tasks speed up, but intent, context, and product experience judgment remain durable human strengths.",
  },
  {
    id: "mid_knowledge",
    labelJa: "中堅ナレッジワーカー",
    labelEn: "Mid-Level Knowledge Worker",
    T: 8,
    F: 1.5,
    profileJa: "段階的に再編",
    profileEn: "Gradually Reshaped",
    defensibilityJa: ["判断力", "説得力", "説明責任"],
    defensibilityEn: ["Judgment", "Persuasion", "Accountability"],
    noteJa: "長めのタスクと統合的判断が、急激な置き換えよりも段階的な圧縮をもたらします。",
    noteEn: "Longer tasks and synthesis-heavy judgment lead more to gradual compression than sudden replacement.",
  },
  {
    id: "manager_strategy",
    labelJa: "マネージャー／戦略／クロスファンクショナルリード",
    labelEn: "Manager / Strategy / Cross-Functional Lead",
    T: 16,
    F: 2.5,
    profileJa: "判断力で保護",
    profileEn: "Judgment Protected",
    defensibilityJa: ["判断力", "説得力", "信頼", "説明責任"],
    defensibilityEn: ["Judgment", "Persuasion", "Trust", "Accountability"],
    noteJa: "長い意思決定サイクルと政治的・社会的複雑性が、近い将来の完全代替を抑えます。",
    noteEn: "Long decision cycles and social-political complexity reduce the odds of near-term full replacement.",
  },
  {
    id: "regulated_professional",
    labelJa: "高信頼度・規制業種の専門職",
    labelEn: "High-Trust Regulated Professional",
    T: 8,
    F: 3.5,
    profileJa: "導入制約あり",
    profileEn: "Adoption Constrained",
    defensibilityJa: ["規制", "信頼", "説明責任"],
    defensibilityEn: ["Regulation", "Trust", "Accountability"],
    noteJa: "技術の成熟よりも制度・責任・監査要件が導入速度を遅らせる典型的な領域です。",
    noteEn: "Institutional, liability, and audit constraints slow deployment more than raw technical capability.",
  },
  {
    id: "people_facing",
    labelJa: "対人・リレーションシップ職",
    labelEn: "People-Facing Relationship Role",
    T: 6,
    F: 3.0,
    profileJa: "信頼で保護",
    profileEn: "Trust Protected",
    defensibilityJa: ["信頼", "説得力", "判断力"],
    defensibilityEn: ["Trust", "Persuasion", "Judgment"],
    noteJa: "人間関係と信頼構築が主要価値のため、単純代替には摩擦が強く働きます。",
    noteEn: "Because trust and relationship-building are core value drivers, simple substitution faces strong friction.",
  },
  {
    id: "physical_robotics",
    labelJa: "フィジカル／ロボティクス依存職",
    labelEn: "Physical / Robotics-Dependent Role",
    T: 12,
    F: 4.0,
    profileJa: "ロボティクス依存",
    profileEn: "Robotics Gated",
    defensibilityJa: ["物理世界の複雑性", "信頼"],
    defensibilityEn: ["Physical Complexity", "Trust"],
    noteJa: "ソフトウェア性能だけでなく、現場導入とハードウェアの制約が大きく影響します。",
    noteEn: "Deployment depends not just on software capability, but on hardware maturity and real-world execution.",
  },
];

const TAB_KEYS = ["settings", "assessment", "comparison", "formula"];

const copy = {
  ja: {
    appTitle: "SKYNET 代替タイマー",
    appSub: "役割別の失業を可視化するカウントダウン",
    live: "ライブモデル",
    toggle: "EN",
    until: "失業日まで",
    targetDate: "失業日",
    selectedRole: "対象職種",
    tabs: {
      settings: "モデル設定",
      assessment: "職種アセスメント",
      comparison: "職種間比較",
      formula: "モデル計算式",
    },
    scenario: "シナリオ",
    role: "職種",
    reset: "リセット",
    taskHorizon: "T – タスクホライズン",
    aiHorizon: "H₀ – AIホライズン",
    doubling: "D – 倍増時間",
    friction: "F – 摩擦バッファ",
    hours: "時間",
    years: "年",
    pressure: "自動化圧力",
    note: "分析メモ",
    defenses: "人間の防御要因",
    comparisonCaption: "すべての職種の推計年数（昇順）",
    formulaTitle: "モデル計算式",
    formulaExplain1: "自動化までの年数 = log₂(T / H₀) × D + F",
    formulaExplain2: "技術性能だけでなく、導入摩擦・信頼・規制が実際のタイムラインを大きく左右します。",
    labels: {
      years: "年",
      months: "ヶ月",
      days: "日",
      hours: "時間",
      minutes: "分",
      seconds: "秒",
    },
    reliability: "これは職業の完全消滅予測ではなく、意味のある自動化圧力が始まる時期の推計です。",
    countdownMeta: "秒まで表示",
    roleCount: "比較対象職種",
  },
  en: {
    appTitle: "SKYNET Job Displacement Timer",
    appSub: "A clearer countdown view of automation pressure by role",
    live: "Live Model",
    toggle: "JP",
    until: "Target jobloss date",
    targetDate: "Estimated jobloss date",
    selectedRole: "Selected role",
    tabs: {
      settings: "Settings",
      assessment: "Assessment",
      comparison: "Comparison",
      formula: "Formula",
    },
    scenario: "Scenario",
    role: "Role",
    reset: "Reset",
    taskHorizon: "T – Task Horizon",
    aiHorizon: "H₀ – AI Horizon",
    doubling: "D – Doubling Time",
    friction: "F – Friction Buffer",
    hours: "hrs",
    years: "yrs",
    pressure: "Automation Pressure",
    note: "Analyst Note",
    defenses: "Human Defenses",
    comparisonCaption: "Estimated years across all roles, sorted ascending",
    formulaTitle: "Model Formula",
    formulaExplain1: "Years to automation = log₂(T / H₀) × D + F",
    formulaExplain2: "The timeline depends not just on technical performance, but also on rollout friction, trust, and regulation.",
    labels: {
      years: "YEARS",
      months: "MONTHS",
      days: "DAYS",
      hours: "HOURS",
      minutes: "MINUTES",
      seconds: "SECONDS",
    },
    reliability: "This is not a prediction of total job extinction. It estimates when meaningful automation pressure begins.",
    countdownMeta: "Showing all the way to seconds",
    roleCount: "Roles compared",
  },
};

const clamp = (value, min = 0.01, max = 100) =>
  Math.min(max, Math.max(min, Number(value) || min));

const calculateYearsToAutomation = (T, H0, D, F) => {
  const safeT = clamp(T, 0.01);
  const safeH0 = clamp(H0, 0.01);
  const safeD = clamp(D, 0.01);
  const safeF = clamp(F, 0);
  return Math.log2(safeT / safeH0) * safeD + safeF;
};

const getBand = (years) => {
  if (years < 3) return "near";
  if (years <= 6) return "mid";
  return "long";
};

const getBandStyles = (band) => {
  if (band === "near") {
    return {
      pageGlow: "from-red-500/10 via-orange-500/5 to-transparent",
      accent: "text-red-300",
      pill: "border-red-300/45 bg-red-300/12 text-red-100",
      segment: "border-red-200/30 bg-white/[0.08]",
      headerBar: "from-red-400 via-orange-300 to-amber-200",
      dot: "bg-red-300",
      selected: "border-red-300/45 bg-red-300/12",
      meter: "from-red-500 via-orange-400 to-amber-300",
    };
  }
  if (band === "mid") {
    return {
      pageGlow: "from-amber-400/10 via-yellow-300/5 to-transparent",
      accent: "text-amber-200",
      pill: "border-amber-200/45 bg-amber-200/12 text-amber-50",
      segment: "border-amber-200/25 bg-white/[0.08]",
      headerBar: "from-amber-300 via-yellow-200 to-lime-200",
      dot: "bg-amber-200",
      selected: "border-amber-200/45 bg-amber-200/12",
      meter: "from-amber-400 via-yellow-300 to-lime-300",
    };
  }
  return {
    pageGlow: "from-emerald-400/10 via-cyan-300/5 to-transparent",
    accent: "text-emerald-200",
    pill: "border-emerald-200/45 bg-emerald-200/12 text-emerald-50",
    segment: "border-emerald-200/25 bg-white/[0.08]",
    headerBar: "from-emerald-300 via-cyan-200 to-sky-200",
    dot: "bg-emerald-200",
    selected: "border-emerald-200/45 bg-emerald-200/12",
    meter: "from-emerald-400 via-cyan-300 to-sky-300",
  };
};

const getFutureDate = (yearsFromNow) =>
  new Date(Date.now() + yearsFromNow * 365.25 * 24 * 60 * 60 * 1000);

const formatDate = (date, lang) =>
  new Intl.DateTimeFormat(lang === "ja" ? "ja-JP" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);

function getDetailedCountdown(targetDate) {
  const now = new Date();
  let cursor = new Date(now);
  const end = new Date(targetDate);

  if (end <= cursor) {
    return { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  let years = end.getFullYear() - cursor.getFullYear();
  let probe = new Date(cursor);
  probe.setFullYear(probe.getFullYear() + years);
  if (probe > end) {
    years -= 1;
    probe = new Date(cursor);
    probe.setFullYear(probe.getFullYear() + years);
  }
  cursor = probe;

  let months = 0;
  while (months < 12) {
    const next = new Date(cursor);
    next.setMonth(next.getMonth() + 1);
    if (next <= end) {
      cursor = next;
      months += 1;
    } else {
      break;
    }
  }

  const remaining = Math.max(0, end.getTime() - cursor.getTime());
  const dayMs = 24 * 60 * 60 * 1000;
  const hourMs = 60 * 60 * 1000;
  const minuteMs = 60 * 1000;

  const days = Math.floor(remaining / dayMs);
  const hours = Math.floor((remaining % dayMs) / hourMs);
  const minutes = Math.floor((remaining % hourMs) / minuteMs);
  const seconds = Math.floor((remaining % minuteMs) / 1000);

  return { years, months, days, hours, minutes, seconds };
}

function Tag({ children }) {
  return (
    <span className="inline-flex items-center rounded-full border border-white/16 bg-white/10 px-3 py-1 text-xs font-semibold text-white">
      {children}
    </span>
  );
}

function SliderRow({ label, value, min, max, step, onChange, valueLabel }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <label className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">{label}</label>
        <span className="rounded-lg border border-white/15 bg-black/20 px-2.5 py-1 text-sm font-bold text-white">
          {valueLabel}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
      />
      <div className="flex justify-between text-[11px] text-white/50">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

function TimeUnit({ value, label, styles, urgent = false }) {
  const display = String(Math.max(0, value)).padStart(2, "0");

  return (
    <div className="flex min-w-[96px] flex-col items-center gap-3 sm:min-w-[108px] lg:min-w-[120px]">
      <div
        className={`relative w-full overflow-hidden rounded-[22px] border px-3 py-4 shadow-[0_12px_30px_rgba(0,0,0,0.25)] ${styles.segment} ${
          urgent ? "ring-1 ring-white/15" : ""
        }`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[48%] bg-[linear-gradient(180deg,rgba(255,255,255,0.18),rgba(255,255,255,0.04))]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%] bg-[linear-gradient(180deg,rgba(0,0,0,0.06),rgba(0,0,0,0.28))]" />
        <div className="pointer-events-none absolute inset-x-3 top-1/2 h-px -translate-y-1/2 bg-white/18" />
        <div className="relative z-10 text-center text-[2.6rem] font-black leading-none text-white sm:text-[3rem] lg:text-[3.6rem]">
          {display}
        </div>
      </div>
      <div className="text-center text-[11px] font-bold uppercase tracking-[0.28em] text-white/75">{label}</div>
    </div>
  );
}

function ComparisonRow({ label, years, maxYears, isSelected, rowBand }) {
  const width = Math.max(6, (years / Math.max(1, maxYears)) * 100);
  const rowColor =
    rowBand === "near"
      ? "bg-red-300"
      : rowBand === "mid"
      ? "bg-amber-200"
      : "bg-emerald-200";

  return (
    <div className={`rounded-2xl border px-4 py-3 ${isSelected ? "border-white/25 bg-white/12" : "border-white/10 bg-white/[0.05]"}`}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-white">{label}</span>
        <span className="text-sm font-black text-white/85">{years.toFixed(1)}</span>
      </div>
      <div className="h-2.5 rounded-full bg-black/25">
        <div className={`h-2.5 rounded-full ${rowColor}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState("ja");
  const [activeTab, setActiveTab] = useState("settings");
  const [selectedRoleId, setSelectedRoleId] = useState("web_developer");
  const [scenario, setScenario] = useState("base");
  const [H0, setH0] = useState(DEFAULT_H0);
  const [customT, setCustomT] = useState(null);
  const [customD, setCustomD] = useState(null);
  const [customF, setCustomF] = useState(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => setTick((v) => v + 1), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const t = copy[lang];
  const role = useMemo(
    () => ROLE_PRESETS.find((item) => item.id === selectedRoleId) || ROLE_PRESETS[0],
    [selectedRoleId]
  );
  const scenarioAdjustment = SCENARIOS[scenario];

  const T = customT ?? role.T;
  const D = customD ?? scenarioAdjustment.d;
  const F = customF ?? Math.max(0, role.F + scenarioAdjustment.fDelta);

  const yearsToAutomation = useMemo(
    () => calculateYearsToAutomation(T, H0, D, F),
    [T, H0, D, F]
  );
  const band = getBand(yearsToAutomation);
  const styles = getBandStyles(band);
  const targetDate = useMemo(() => getFutureDate(yearsToAutomation), [yearsToAutomation]);
  const countdown = getDetailedCountdown(targetDate);

  const comparisonRows = useMemo(() => {
    return ROLE_PRESETS.map((item) => {
      const scenarioF = Math.max(0, item.F + scenarioAdjustment.fDelta);
      const years = calculateYearsToAutomation(item.T, H0, scenarioAdjustment.d, scenarioF);
      return {
        id: item.id,
        label: lang === "ja" ? item.labelJa : item.labelEn,
        years,
        band: getBand(years),
      };
    }).sort((a, b) => a.years - b.years);
  }, [H0, lang, scenarioAdjustment]);

  const maxComparisonYears = Math.max(...comparisonRows.map((item) => item.years));
  const roleLabel = lang === "ja" ? role.labelJa : role.labelEn;
  const roleProfile = lang === "ja" ? role.profileJa : role.profileEn;
  const roleDefenses = lang === "ja" ? role.defensibilityJa : role.defensibilityEn;
  const roleNote = lang === "ja" ? role.noteJa : role.noteEn;

  const handleReset = () => {
    setScenario("base");
    setSelectedRoleId("web_developer");
    setH0(DEFAULT_H0);
    setCustomT(null);
    setCustomD(null);
    setCustomF(null);
  };

  const timeUnits = [
    { key: "years", value: countdown.years, label: t.labels.years },
    { key: "months", value: countdown.months, label: t.labels.months },
    { key: "days", value: countdown.days, label: t.labels.days },
    { key: "hours", value: countdown.hours, label: t.labels.hours },
    { key: "minutes", value: countdown.minutes, label: t.labels.minutes },
    { key: "seconds", value: countdown.seconds, label: t.labels.seconds },
  ];

  return (
    <div className="min-h-screen bg-[#07111b] text-white">
      <div className={`pointer-events-none fixed inset-0 bg-gradient-to-br ${styles.pageGlow}`} />
      <header className="sticky top-0 z-30 border-b border-white/12 bg-[#08121d]/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-lg font-black tracking-tight text-white sm:text-xl">{t.appTitle}</h1>
            <p className="text-sm text-white/70">{t.appSub}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`hidden rounded-full border px-3 py-1 text-xs font-bold sm:inline-flex ${styles.pill}`}>
              {t.live}
            </span>
            <button
              onClick={() => setLang((prev) => (prev === "ja" ? "en" : "ja"))}
              className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-black tracking-[0.2em] text-white transition hover:bg-white/16"
            >
              {t.toggle}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <section className="overflow-hidden rounded-[32px] border border-white/12 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.28)] sm:p-8">
          <div className={`mb-5 h-1.5 w-full rounded-full bg-gradient-to-r ${styles.headerBar}`} />

          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full border px-3 py-1 text-xs font-black uppercase tracking-[0.22em] ${styles.pill}`}>
                  {t.pressure}
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.22em] text-white/75">
                  {lang === "ja" ? SCENARIOS[scenario].labelJa : SCENARIOS[scenario].labelEn}
                </span>
                <span className={`h-2.5 w-2.5 rounded-full ${styles.dot}`} />
              </div>

              <div>
                <h2 className="text-3xl font-black leading-none text-white sm:text-5xl lg:text-6xl">
                  {t.until}
                </h2>
                <p className={`mt-3 text-base font-semibold ${styles.accent}`}>{roleLabel}</p>
              </div>
            </div>

            <div className="grid gap-2 rounded-3xl border border-white/14 bg-black/18 p-4 text-sm text-white/85 sm:min-w-[320px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-white/65">{t.selectedRole}</span>
                <span className="text-right font-bold text-white">{roleLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-white/65">{t.targetDate}</span>
                <span className="text-right font-bold text-white">{formatDate(targetDate, lang)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-white/65">{t.roleCount}</span>
                <span className="font-bold text-white">{ROLE_PRESETS.length}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-center gap-3 sm:gap-4 lg:gap-5">
            {timeUnits.map((unit, index) => (
              <div key={unit.key} className="flex items-center gap-3">
                <TimeUnit
                  value={unit.value}
                  label={unit.label}
                  styles={styles}
                  urgent={band === "near" || unit.key === "seconds" || unit.key === "days"}
                />
                {index < timeUnits.length - 1 && (
                  <div className="hidden pb-9 text-3xl font-black text-white/30 md:block">:</div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-white/88">{t.reliability}</p>
            <p className="text-sm font-bold text-white/70">{t.countdownMeta}</p>
          </div>
        </section>

        <section className="rounded-[28px] border border-white/12 bg-white/[0.05] p-3 sm:p-4">
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {TAB_KEYS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-2xl px-4 py-3 text-sm font-black transition ${
                  activeTab === tab
                    ? `border ${styles.selected} text-white shadow-[0_8px_30px_rgba(0,0,0,0.20)]`
                    : "border border-white/10 bg-white/[0.03] text-white/80 hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                {t.tabs[tab]}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-[28px] border border-white/12 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.18)] sm:p-6">
          {activeTab === "settings" && (
            <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="space-y-5">
                <div>
                  <div className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-white/65">{t.role}</div>
                  <select
                    value={selectedRoleId}
                    onChange={(e) => {
                      setSelectedRoleId(e.target.value);
                      setCustomT(null);
                      setCustomD(null);
                      setCustomF(null);
                    }}
                    className="w-full rounded-2xl border border-white/16 bg-[#0b1826] px-4 py-3 text-sm font-semibold text-white outline-none"
                  >
                    {ROLE_PRESETS.map((item) => (
                      <option key={item.id} value={item.id} className="bg-[#0b1826] text-white">
                        {lang === "ja" ? item.labelJa : item.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-white/65">{t.scenario}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(SCENARIOS).map(([key, item]) => (
                      <button
                        key={key}
                        onClick={() => {
                          setScenario(key);
                          setCustomD(null);
                          setCustomF(null);
                        }}
                        className={`rounded-2xl border px-4 py-3 text-sm font-black transition ${
                          scenario === key
                            ? `text-white ${styles.selected}`
                            : "border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/[0.08]"
                        }`}
                      >
                        {lang === "ja" ? item.labelJa : item.labelEn}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-5">
                  <SliderRow label={`${t.taskHorizon} (${t.hours})`} value={T} min={0.5} max={48} step={0.5} onChange={setCustomT} valueLabel={`${T} ${t.hours}`} />
                  <SliderRow label={`${t.aiHorizon} (${t.hours})`} value={H0} min={0.1} max={8} step={0.05} onChange={setH0} valueLabel={`${H0.toFixed(2)} ${t.hours}`} />
                  <SliderRow label={`${t.doubling} (${t.years})`} value={D} min={0.2} max={3} step={0.05} onChange={setCustomD} valueLabel={`${D.toFixed(2)} ${t.years}`} />
                  <SliderRow label={`${t.friction} (${t.years})`} value={F} min={0} max={8} step={0.1} onChange={setCustomF} valueLabel={`${F.toFixed(1)} ${t.years}`} />
                </div>
              </div>

              <div className="space-y-4 rounded-[24px] border border-white/14 bg-black/18 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.2em] text-white/60">T / H₀ / D / F</div>
                    <div className="mt-2 text-4xl font-black text-white">
                      {yearsToAutomation.toFixed(1)} {t.years}
                    </div>
                  </div>
                  <button
                    onClick={handleReset}
                    className="rounded-xl border border-white/16 bg-white/8 px-3 py-2 text-xs font-black text-white hover:bg-white/14"
                  >
                    {t.reset}
                  </button>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-black/25">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${styles.meter}`}
                    style={{ width: `${Math.min(100, (yearsToAutomation / 10) * 100)}%` }}
                  />
                </div>
                <p className="text-sm leading-7 text-white/80">
                  {lang === "ja"
                    ? "色は近い将来ほど強く、遠い将来ほど穏やかになります。"
                    : "The color intensity increases as the estimate moves closer in time."}
                </p>
              </div>
            </div>
          )}

          {activeTab === "assessment" && (
            <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="space-y-4 rounded-[24px] border border-white/14 bg-black/18 p-5">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.2em] text-white/60">{t.selectedRole}</div>
                  <div className="mt-2 text-2xl font-black text-white">{roleLabel}</div>
                </div>
                <div>
                  <div className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-white/60">{t.pressure}</div>
                  <Tag>{roleProfile}</Tag>
                </div>
                <div>
                  <div className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-white/60">{t.defenses}</div>
                  <div className="flex flex-wrap gap-2">
                    {roleDefenses.map((item) => (
                      <Tag key={item}>{item}</Tag>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-white/14 bg-black/18 p-5">
                <div className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-white/60">{t.note}</div>
                <p className="text-base leading-8 text-white/92">{roleNote}</p>
              </div>
            </div>
          )}

          {activeTab === "comparison" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-semibold text-white/82">{t.comparisonCaption}</div>
                <div className="text-sm font-bold text-white/70">{ROLE_PRESETS.length}</div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {comparisonRows.map((item) => (
                  <ComparisonRow
                    key={item.id}
                    label={item.label}
                    years={item.years}
                    maxYears={maxComparisonYears}
                    isSelected={item.id === selectedRoleId}
                    rowBand={item.band}
                  />
                ))}
              </div>
            </div>
          )}

          {activeTab === "formula" && (
            <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="rounded-[24px] border border-white/14 bg-black/18 p-6 text-center">
                <div className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-white/60">{t.formulaTitle}</div>
                <div className="text-2xl font-black text-white sm:text-3xl">log₂(T / H₀) × D + F</div>
              </div>
              <div className="space-y-4 rounded-[24px] border border-white/14 bg-black/18 p-6">
                <p className="text-base font-semibold text-white">{t.formulaExplain1}</p>
                <p className="text-sm leading-7 text-white/82">{t.formulaExplain2}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Tag>T = {lang === "ja" ? "典型タスク時間" : "typical uninterrupted task time"}</Tag>
                  <Tag>H₀ = {lang === "ja" ? "現在のAIホライズン" : "current AI task horizon"}</Tag>
                  <Tag>D = {lang === "ja" ? "能力倍増時間" : "capability doubling time"}</Tag>
                  <Tag>F = {lang === "ja" ? "制度・導入摩擦" : "institutional / deployment friction"}</Tag>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
