import { useState, useMemo, useCallback } from "react";

// ─── 定数 ────────────────────────────────────────────────────────────────────

const DEFAULT_H0 = 0.83;
const DEFAULT_D = 0.58;
const FRICTION = { low: 0.5, normal: 1.5, high: 3.0 };

const SCENARIOS = {
  optimistic: { label: "楽観的", d: 0.75, fDelta: +1.0 },
  base: { label: "基準", d: DEFAULT_D, fDelta: 0 },
  aggressive: { label: "積極的", d: 0.45, fDelta: -0.5 },
};

// ─── 職種プリセット ────────────────────────────────────────────────────────────

const ROLE_PRESETS = [
  {
    id: "routine_analyst",
    label: "ルーティン系アナリスト／コーディネーター",
    T: 2,
    F: 1.5,
    displacementProfile: "compressed first",
    defensibility: ["説明責任"],
    analystNote:
      "タスクの反復性が高く文脈の深さが低いため、この職種は最も早期に業務圧縮に直面します。説明責任の要件が短期的な緩衝材となっています。",
  },
  {
    id: "junior_software",
    label: "ジュニアソフトウェア／コーディング中心職",
    T: 4,
    F: 1.0,
    displacementProfile: "rapidly reshaped",
    defensibility: ["判断力", "説明責任"],
    analystNote:
      "コーディングタスクはAIによる拡張に非常に適しています。この職種は生成よりも高度な判断とレビューへと急速に移行しています。",
  },
  {
    id: "content_ops",
    label: "基本的なコピー／コンテンツ運用",
    T: 2,
    F: 1.0,
    displacementProfile: "highly exposed",
    defensibility: ["ブランド判断"],
    analystNote:
      "タスクのホライズンが短く規制上の摩擦も少ないため、この職種は最もリスクにさらされています。ブランドや表現の判断が主要な人間の強みです。",
  },
  {
    id: "mid_knowledge",
    label: "中堅ナレッジワーカー",
    T: 8,
    F: 1.5,
    displacementProfile: "gradually reshaped",
    defensibility: ["判断力", "説得力", "説明責任"],
    analystNote:
      "総合的な判断や領域横断的な思考を要する長いタスクが意味ある猶予期間を与えています。移行は急激な置き換えではなく、段階的なワークフロー圧縮を通じて進む可能性が高いです。",
  },
  {
    id: "manager_strategy",
    label: "マネージャー／戦略／クロスファンクショナルリード",
    T: 16,
    F: 2.5,
    displacementProfile: "judgment protected",
    defensibility: ["判断力", "説得力", "信頼", "説明責任"],
    analystNote:
      "数日から数週間にわたるタスクのホライズンと高い社会的・政治的複雑性が、この職種を近期の自動化圧力から守っています。AIは代替ではなく力の増幅器として機能します。",
  },
  {
    id: "regulated_professional",
    label: "高信頼度・規制業種の専門職",
    T: 8,
    F: 3.5,
    displacementProfile: "adoption constrained",
    defensibility: ["規制", "信頼", "説明責任"],
    analystNote:
      "規制・責任フレームワークが導入速度を大幅に制限します。技術能力が成熟しても、制度的なゲートキーピングにより展開タイムラインは大幅に遅延します。",
  },
  {
    id: "people_facing",
    label: "対人・リレーションシップ職",
    T: 6,
    F: 3.0,
    displacementProfile: "trust protected",
    defensibility: ["信頼", "説得力", "判断力"],
    analystNote:
      "人間関係への期待と信頼ベースのインタラクションの社会的ダイナミクスが、顧客対応の文脈でAI代替に対する強い摩擦を生み出しています。",
  },
  {
    id: "physical_robotics",
    label: "フィジカル／ロボティクス依存職",
    T: 12,
    F: 4.0,
    displacementProfile: "robotics gated",
    defensibility: ["物理世界の複雑性", "信頼"],
    analystNote:
      "移行はソフトウェア能力よりもロボティクスハードウェアの成熟度と展開コストに依存しています。物理環境の多様性が大きな摩擦を加えています。",
  },
  {
    id: "web_developer",
    label: "Webデベロッパー",
    T: 6,
    F: 1.0,
    displacementProfile: "rapidly reshaped",
    defensibility: ["判断力", "システム設計", "説明責任"],
    analystNote:
      "フロントエンドのコーディングタスクはAIによる自動補完・生成に非常に適しており、定型的な実装は急速に圧縮されます。アーキテクチャ判断・パフォーマンス最適化・クロスブラウザ対応などの上位判断が人間の強みとして残ります。",
  },
  {
    id: "ux_designer",
    label: "UXデザイナー",
    T: 10,
    F: 2.0,
    displacementProfile: "gradually reshaped",
    defensibility: ["判断力", "共感", "説得力", "信頼"],
    analystNote:
      "ワイヤーフレーム生成や情報設計の定型作業はAIが担いやすい一方、ユーザーの文脈理解・ステークホルダーとの交渉・体験の意図設計は人間固有の判断領域です。ツール層での変化は速くても、役割の核心は比較的安定しています。",
  },
  {
    id: "ui_designer",
    label: "UIデザイナー",
    T: 5,
    F: 1.5,
    displacementProfile: "compressed first",
    defensibility: ["ブランド判断", "審美眼", "説明責任"],
    analystNote:
      "ビジュアルコンポーネントの生成・バリアント展開はAIが最も得意とする領域の一つです。定型的なUI制作は早期に圧縮されますが、ブランドの一貫性維持・デザインシステムの統治・クリエイティブな意思決定は人間の役割として残ります。",
  },
  {
    id: "ux_researcher",
    label: "UXリサーチャー",
    T: 16,
    F: 2.5,
    displacementProfile: "judgment protected",
    defensibility: ["共感", "判断力", "信頼", "説得力"],
    analystNote:
      "定量分析や文字起こしはAIが代替しますが、インタビュー設計・参加者との信頼構築・洞察の解釈・組織への説得は、人間の存在と判断に強く依存します。リサーチの核心は人間関係と意味の構築にあります。",
  },
  {
    id: "service_designer",
    label: "サービスデザイナー",
    T: 20,
    F: 3.0,
    displacementProfile: "judgment protected",
    defensibility: ["判断力", "説得力", "信頼", "システム思考"],
    analystNote:
      "複数のステークホルダー・部門・タッチポイントにまたがるサービス設計は、高度な文脈理解と政治的判断を要します。タスクホライズンが長く社会的複雑性が高いため、近期の自動化圧力には比較的強い耐性があります。",
  },
  {
    id: "backend_developer",
    label: "バックエンドデベロッパー",
    T: 8,
    F: 1.2,
    displacementProfile: "rapidly reshaped",
    defensibility: ["判断力", "システム設計", "説明責任"],
    analystNote:
      "CRUD実装・API定型処理・ボイラープレートコードはAIが得意とする領域です。しかしデータモデリング・スケーラビリティ設計・セキュリティ判断・障害対応はシステム全体の理解と責任を要し、人間の判断が中核であり続けます。",
  },
];

// ─── ビジネスロジック ──────────────────────────────────────────────────────────

const safeClamp = (val, min = 0.01, max = 100) =>
  Math.min(max, Math.max(min, Number(val) || min));

const calculateYearsToAutomation = (T, H0, D, F) => {
  const safeT = safeClamp(T, 0.01);
  const safeH0 = safeClamp(H0, 0.01);
  const safeD = safeClamp(D, 0.01);
  const safeF = safeClamp(F, 0);
  return Math.log2(safeT / safeH0) * safeD + safeF;
};

const getInterpretationBand = (years) => {
  if (years < 3) return "near-term";
  if (years <= 6) return "medium-term";
  return "long-term";
};

const getInterpretationNarrative = (band) => {
  const map = {
    "near-term": "この職種のタスク群は近い将来、自動化の圧力に直面する可能性が高いです。",
    "medium-term": "この職種は広範な代替が起きる前に再編される可能性があります。",
    "long-term":
      "摩擦・信頼・規制・実世界の複雑性により、この職種は比較的耐性があるとみられます。",
  };
  return map[band];
};

const getInterpretationLabel = (band) => {
  const map = {
    "near-term": "短期的な自動化圧力",
    "medium-term": "中期的な自動化圧力",
    "long-term": "長期的な自動化圧力",
  };
  return map[band];
};

const getScenarioAdjustedValues = (role, scenarioKey) => {
  const scenario = SCENARIOS[scenarioKey];
  const F = safeClamp(role.F + scenario.fDelta, 0);
  return { D: scenario.d, F };
};

const getRoleOutcomeLabel = (profile) => {
  const map = {
    "compressed first": "早期圧縮",
    "rapidly reshaped": "急速に再編",
    "highly exposed": "高リスク",
    "gradually reshaped": "段階的に再編",
    "judgment protected": "判断力で保護",
    "adoption constrained": "導入制約あり",
    "trust protected": "信頼で保護",
    "robotics gated": "ロボティクス依存",
  };
  return map[profile] || profile;
};

const buildComparisonDataset = (H0, scenarioKey) => {
  return ROLE_PRESETS.map((role) => {
    const { D, F } = getScenarioAdjustedValues(role, scenarioKey);
    const years = calculateYearsToAutomation(role.T, H0, D, F);
    return { id: role.id, label: role.label, years };
  }).sort((a, b) => a.years - b.years);
};

const formatYears = (y) => {
  const v = Math.max(0, y);
  return v.toFixed(1);
};

const getSensitivitySummary = (role, H0, scenarioKey) => {
  const baseAdj = getScenarioAdjustedValues(role, "base");
  const scenAdj = getScenarioAdjustedValues(role, scenarioKey);
  const baseYears = calculateYearsToAutomation(role.T, H0, DEFAULT_D, baseAdj.F);
  const scenYears = calculateYearsToAutomation(role.T, H0, scenAdj.D, scenAdj.F);
  const delta = scenYears - baseYears;
  const absDelta = Math.abs(delta);
  const direction = delta > 0 ? "後ろ倒し" : "前倒し";
  const sensitivity =
    absDelta < 0.5 ? "比較的安定" : absDelta < 2 ? "中程度の感度" : "高感度";

  const scenarioDesc = {
    optimistic: "能力の倍増ペースが遅く、摩擦の仮定が高いため、推計が延長されます。",
    base: "デフォルトの仮定が適用されており、調整はありません。",
    aggressive: "倍増ペースが速く、摩擦の仮定が低いため、推計が短縮されます。",
  };

  return { delta, absDelta, direction, sensitivity, description: scenarioDesc[scenarioKey] };
};

// ─── サブコンポーネント ────────────────────────────────────────────────────────

const Tag = ({ children, color = "slate" }) => {
  const colors = {
    slate: "bg-slate-100 text-slate-600 border-slate-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
    rose: "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors[color]}`}>
      {children}
    </span>
  );
};

const SliderRow = ({ label, value, min, max, step, onChange, displayValue }) => (
  <div className="space-y-1.5">
    <div className="flex justify-between items-center">
      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</label>
      <span className="text-sm font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
        {displayValue ?? value}
      </span>
    </div>
    <input
      type="range" min={min} max={max} step={step} value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-slate-700"
    />
    <div className="flex justify-between text-xs text-slate-400 font-mono">
      <span>{min}</span><span>{max}</span>
    </div>
  </div>
);

const BandPill = ({ band }) => {
  const styles = {
    "near-term": "bg-rose-100 text-rose-700 border border-rose-200",
    "medium-term": "bg-amber-100 text-amber-700 border border-amber-200",
    "long-term": "bg-emerald-100 text-emerald-700 border border-emerald-200",
  };
  return (
    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${styles[band]}`}>
      {getInterpretationLabel(band)}
    </span>
  );
};

const ComparisonBar = ({ item, maxYears, isSelected }) => {
  const pct = Math.min(100, (item.years / Math.max(maxYears, 1)) * 100);
  const band = getInterpretationBand(item.years);
  const barColors = { "near-term": "bg-rose-400", "medium-term": "bg-amber-400", "long-term": "bg-emerald-500" };
  return (
    <div className={`group flex items-center gap-3 py-2 px-3 rounded-xl transition-all duration-150 ${isSelected ? "bg-slate-100 ring-1 ring-slate-300" : "hover:bg-slate-50"}`}>
      <div className="w-40 shrink-0">
        <span className={`text-xs leading-snug ${isSelected ? "font-bold text-slate-900" : "font-medium text-slate-600"}`}>
          {item.label}
        </span>
      </div>
      <div className="flex-1 flex items-center gap-2">
        <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
          <div className={`h-2 rounded-full transition-all duration-500 ${barColors[band]}`} style={{ width: `${pct}%` }} />
        </div>
        <span className={`text-xs font-mono font-bold w-12 text-right ${isSelected ? "text-slate-900" : "text-slate-500"}`}>
          {formatYears(item.years)}年
        </span>
      </div>
    </div>
  );
};

// ─── メインアプリ ─────────────────────────────────────────────────────────────

export default function AIJobDisplacementTimer() {
  const [selectedRoleId, setSelectedRoleId] = useState(ROLE_PRESETS[0].id);
  const [scenario, setScenario] = useState("base");
  const [H0, setH0] = useState(DEFAULT_H0);
  const [customT, setCustomT] = useState(null);
  const [customF, setCustomF] = useState(null);
  const [customD, setCustomD] = useState(null);

  const role = useMemo(() => ROLE_PRESETS.find((r) => r.id === selectedRoleId), [selectedRoleId]);
  const scenarioAdj = useMemo(() => getScenarioAdjustedValues(role, scenario), [role, scenario]);

  const T = customT !== null ? customT : role.T;
  const F = customF !== null ? customF : scenarioAdj.F;
  const D = customD !== null ? customD : scenarioAdj.D;

  const years = useMemo(() => calculateYearsToAutomation(T, H0, D, F), [T, H0, D, F]);
  const band = getInterpretationBand(years);
  const comparisonData = useMemo(() => buildComparisonDataset(H0, scenario), [H0, scenario]);
  const maxCompYears = useMemo(() => Math.max(...comparisonData.map((d) => d.years)), [comparisonData]);
  const sensitivity = useMemo(() => getSensitivitySummary(role, H0, scenario), [role, H0, scenario]);

  const handleRoleChange = useCallback((id) => {
    setSelectedRoleId(id);
    setCustomT(null); setCustomF(null); setCustomD(null);
  }, []);

  const handleReset = useCallback(() => {
    setCustomT(null); setCustomF(null); setCustomD(null);
    setScenario("base"); setH0(DEFAULT_H0);
  }, []);

  const bandAccentMap = {
    "near-term": { ring: "ring-rose-200", text: "text-rose-600", bg: "bg-rose-50" },
    "medium-term": { ring: "ring-amber-200", text: "text-amber-600", bg: "bg-amber-50" },
    "long-term": { ring: "ring-emerald-200", text: "text-emerald-600", bg: "bg-emerald-50" },
  };
  const accent = bandAccentMap[band];

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* ── ヘッダー ── */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 leading-none">AI職種代替タイマー</h1>
            <p className="text-xs text-slate-400 mt-0.5 font-medium">タスク自動化圧力モデラー · 労働力シナリオ分析</p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-400 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
            ライブモデル
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* ── ヒーローメトリクスカード ── */}
        <section className={`bg-white rounded-2xl shadow-sm border ${accent.ring} ring-2 p-6 sm:p-8`}>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <BandPill band={band} />
                <span className="text-xs text-slate-400 font-medium">{SCENARIOS[scenario].label}シナリオ</span>
              </div>
              <div>
                <div className={`text-7xl sm:text-8xl font-black tracking-tight leading-none ${accent.text}`}>
                  {formatYears(years)}
                  <span className="text-3xl font-bold ml-2 text-slate-400">年</span>
                </div>
                <p className="mt-2 text-sm text-slate-500 max-w-md leading-relaxed">{getInterpretationNarrative(band)}</p>
              </div>
              <div className="pt-1">
                <p className="text-xs text-slate-400 font-medium">主要なタスク自動化圧力が生じるまでの推計年数（対象職種）：</p>
                <p className="text-base font-bold text-slate-800 mt-0.5">{role.label}</p>
              </div>
            </div>
            <div className={`${accent.bg} rounded-xl p-4 text-xs space-y-2 min-w-[170px] border ${accent.ring}`}>
              <p className="font-bold text-slate-700 text-xs uppercase tracking-wider">現在のパラメータ</p>
              {[
                ["T", `${T}時間 タスクホライズン`],
                ["H₀", `${H0.toFixed(2)}時間 AIホライズン`],
                ["D", `${D.toFixed(2)}年 倍増時間`],
                ["F", `${F.toFixed(1)}年 摩擦バッファ`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <span className="font-mono font-bold text-slate-600">{k}</span>
                  <span className="text-slate-500 text-right">{v}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              <strong className="text-slate-500">信頼性に関する注記：</strong>この推計は現在のトレジェクトリ仮定のもとでのタスク自動化圧力を反映しています。実際のタイムラインは規制変化・導入経済・社会的信頼のダイナミクスによって変動します。
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── コントロールパネル ── */}
          <section className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800">モデル設定</h2>
                <button onClick={handleReset} className="text-xs text-slate-400 hover:text-slate-700 font-semibold underline underline-offset-2 transition-colors">
                  リセット
                </button>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">職種</label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
                >
                  {ROLE_PRESETS.map((r) => (
                    <option key={r.id} value={r.id}>{r.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">シナリオ</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  {Object.entries(SCENARIOS).map(([key, s]) => (
                    <button
                      key={key}
                      onClick={() => setScenario(key)}
                      className={`text-xs font-semibold py-2 rounded-lg transition-all duration-150 ${scenario === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-5">
                <SliderRow label="T – タスクホライズン（時間）" value={T} min={0.5} max={48} step={0.5} onChange={(v) => setCustomT(v)} displayValue={`${T}時間`} />
                <SliderRow label="H₀ – AIホライズン（時間）" value={H0} min={0.1} max={8} step={0.05} onChange={setH0} displayValue={`${H0.toFixed(2)}時間`} />
                <SliderRow label="D – 倍増時間（年）" value={D} min={0.2} max={3} step={0.05} onChange={(v) => setCustomD(v)} displayValue={`${D.toFixed(2)}年`} />
                <SliderRow label="F – 摩擦バッファ（年）" value={F} min={0} max={8} step={0.1} onChange={(v) => setCustomF(safeClamp(v, 0))} displayValue={`${F.toFixed(1)}年`} />
              </div>
            </div>

            {/* 計算式カード */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-800">モデル計算式</h2>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                <p className="font-mono text-sm font-bold text-slate-800 leading-relaxed">
                  自動化までの年数 =<br />
                  <span className="text-slate-600">log₂(T / H₀) × D + F</span>
                </p>
              </div>
              <dl className="space-y-2.5 text-xs">
                {[
                  ["T", "職種における典型的な中断なしタスク時間（時間）"],
                  ["H₀", "現在のAIが持続できるタスクホライズン（時間）"],
                  ["D", "AIの能力倍増時間（年）"],
                  ["F", "展開摩擦と制度的なラグ（年）"],
                ].map(([k, v]) => (
                  <div key={k} className="flex gap-3">
                    <dt className="font-mono font-bold text-slate-700 w-6 shrink-0">{k}</dt>
                    <dd className="text-slate-500 leading-snug">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="border-t border-slate-100 pt-3 space-y-2 text-xs text-slate-400 leading-relaxed">
                <p>能力の成長だけが職業変化の速度を決めるわけではありません。摩擦・規制・信頼のダイナミクスは、生のモデル性能と同様に重要です。</p>
                <p>展開遅延・制度的慣性・経済的インセンティブは、技術的準備状況とは独立して導入速度に影響します。</p>
              </div>
            </div>
          </section>

          {/* ── 右カラム ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* 職種アセスメント */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-800">職種アセスメント</h2>
              <div className="flex flex-wrap items-start gap-4">
                <div className="flex-1 min-w-[200px]">
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">代替プロファイル</p>
                  <Tag color="slate">{getRoleOutcomeLabel(role.displacementProfile)}</Tag>
                </div>
                <div className="flex-1 min-w-[200px]">
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">人間の防御要因</p>
                  <div className="flex flex-wrap gap-1.5">
                    {role.defensibility.map((d) => <Tag key={d} color="blue">{d}</Tag>)}
                  </div>
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                <p className="text-xs text-slate-500 leading-relaxed">{role.analystNote}</p>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                {[
                  { stage: "タスク支援", desc: "AIがサブタスクを補助" },
                  { stage: "ワークフロー圧縮", desc: "業務の範囲が縮小" },
                  { stage: "役割再設計", desc: "人間の役割が根本的に変化" },
                ].map(({ stage, desc }) => (
                  <div key={stage} className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-center space-y-1">
                    <p className="font-semibold text-slate-700">{stage}</p>
                    <p className="text-slate-400 leading-snug">{desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* 比較チャート */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800">職種間比較</h2>
                <div className="flex items-center gap-4 text-xs text-slate-400 font-medium">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />短期</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />中期</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />長期</span>
                </div>
              </div>
              <p className="text-xs text-slate-400">昇順ソート · {SCENARIOS[scenario].label}シナリオ · H₀ = {H0.toFixed(2)}時間</p>
              <div className="space-y-0.5">
                {comparisonData.map((item) => (
                  <ComparisonBar key={item.id} item={item} maxYears={maxCompYears} isSelected={item.id === selectedRoleId} />
                ))}
              </div>
            </section>

            {/* 感度サマリー */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-800">シナリオ感度</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1">
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">基準推計との差</p>
                  <p className={`text-2xl font-black font-mono ${sensitivity.delta > 0 ? "text-emerald-600" : sensitivity.delta < 0 ? "text-rose-600" : "text-slate-600"}`}>
                    {sensitivity.delta > 0 ? "+" : ""}{sensitivity.delta.toFixed(1)}年
                  </p>
                  <p className="text-xs text-slate-500">
                    {sensitivity.absDelta < 0.05 ? "変化なし" : `推計が${sensitivity.absDelta.toFixed(1)}年${sensitivity.direction}`}
                  </p>
                </div>
                <div className="sm:col-span-2 bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2">
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">モデル感度</p>
                  <p className="text-sm font-bold text-slate-800">{sensitivity.sensitivity}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{sensitivity.description}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {scenario !== "base"
                      ? `この職種の推計は${SCENARIOS[scenario].label}の仮定のもとで${sensitivity.absDelta.toFixed(1)}年変動しており、シナリオ選択に対して${sensitivity.sensitivity}であることを示しています。`
                      : "上部のシナリオ切り替えを調整して、仮定の変化がこの推計にどう影響するかを確認してください。"}
                  </p>
                </div>
              </div>
            </section>

            {/* 免責事項 */}
            <section className="bg-slate-800 text-slate-300 rounded-2xl p-5 space-y-3">
              <h2 className="text-xs font-bold text-slate-200 uppercase tracking-wider">モデルの限界と免責事項</h2>
              <p className="text-xs leading-relaxed">
                このツールはタスクの自動化圧力を推計するものであり、職業の完全な消滅を予測するものではありません。実際の結果は導入状況・規制・経済・人間の信頼に依存します。
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                職業全体は急激に消えるのではなく、段階的に進化するのが一般的です：タスク支援 → ワークフロー圧縮 → 役割再設計 → 部分的代替。このモデルは意味ある圧力の始まりを捉えるものであり、最終的なエンドポイントではありません。
              </p>
            </section>

          </div>
        </div>
      </main>
    </div>
  );
}
