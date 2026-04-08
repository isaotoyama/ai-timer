import { useState, useMemo, useCallback } from "react";

const DEFAULT_H0 = 0.83;
const DEFAULT_D = 0.58;

const SCENARIOS = {
  optimistic: { labelJa: "楽観的", labelEn: "Optimistic", d: 0.75, fDelta: +1.0 },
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
    displacementProfile: "compressed first",
    defensibilityJa: ["説明責任"],
    defensibilityEn: ["Accountability"],
    analystNoteJa:
      "タスクの反復性が高く文脈の深さが低いため、この職種は最も早期に業務圧縮に直面します。説明責任の要件が短期的な緩衝材となっています。",
    analystNoteEn:
      "Because the work is highly repetitive and light on context depth, this role faces compression earlier than most. Accountability requirements provide a modest short-term buffer.",
  },
  {
    id: "junior_software",
    labelJa: "ジュニアソフトウェア／コーディング中心職",
    labelEn: "Junior Software / Coding-Focused",
    T: 4,
    F: 1.0,
    displacementProfile: "rapidly reshaped",
    defensibilityJa: ["判断力", "説明責任"],
    defensibilityEn: ["Judgment", "Accountability"],
    analystNoteJa:
      "コーディングタスクはAIによる拡張に非常に適しています。この職種は生成よりも高度な判断とレビューへと急速に移行しています。",
    analystNoteEn:
      "Coding tasks are highly compatible with AI augmentation. This role is shifting quickly from raw generation work toward higher-order judgment and review.",
  },
  {
    id: "content_ops",
    labelJa: "基本的なコピー／コンテンツ運用",
    labelEn: "Basic Copy / Content Operations",
    T: 2,
    F: 1.0,
    displacementProfile: "highly exposed",
    defensibilityJa: ["ブランド判断"],
    defensibilityEn: ["Brand Judgment"],
    analystNoteJa:
      "タスクのホライズンが短く規制上の摩擦も少ないため、この職種は最もリスクにさらされています。ブランドや表現の判断が主要な人間の強みです。",
    analystNoteEn:
      "With a short task horizon and limited regulatory friction, this role is among the most exposed. Brand and expression judgment remain the main human advantages.",
  },
  {
    id: "mid_knowledge",
    labelJa: "中堅ナレッジワーカー",
    labelEn: "Mid-Level Knowledge Worker",
    T: 8,
    F: 1.5,
    displacementProfile: "gradually reshaped",
    defensibilityJa: ["判断力", "説得力", "説明責任"],
    defensibilityEn: ["Judgment", "Persuasion", "Accountability"],
    analystNoteJa:
      "総合的な判断や領域横断的な思考を要する長いタスクが意味ある猶予期間を与えています。移行は急激な置き換えではなく、段階的なワークフロー圧縮を通じて進む可能性が高いです。",
    analystNoteEn:
      "Longer tasks that require synthesis and cross-domain thinking provide meaningful runway. Change is more likely to arrive through gradual workflow compression than sudden replacement.",
  },
  {
    id: "manager_strategy",
    labelJa: "マネージャー／戦略／クロスファンクショナルリード",
    labelEn: "Manager / Strategy / Cross-Functional Lead",
    T: 16,
    F: 2.5,
    displacementProfile: "judgment protected",
    defensibilityJa: ["判断力", "説得力", "信頼", "説明責任"],
    defensibilityEn: ["Judgment", "Persuasion", "Trust", "Accountability"],
    analystNoteJa:
      "数日から数週間にわたるタスクのホライズンと高い社会的・政治的複雑性が、この職種を近期の自動化圧力から守っています。AIは代替ではなく力の増幅器として機能します。",
    analystNoteEn:
      "Task horizons spanning days or weeks plus high social and political complexity protect this role from near-term automation pressure. AI acts more as a force multiplier than a direct substitute.",
  },
  {
    id: "regulated_professional",
    labelJa: "高信頼度・規制業種の専門職",
    labelEn: "High-Trust Regulated Professional",
    T: 8,
    F: 3.5,
    displacementProfile: "adoption constrained",
    defensibilityJa: ["規制", "信頼", "説明責任"],
    defensibilityEn: ["Regulation", "Trust", "Accountability"],
    analystNoteJa:
      "規制・責任フレームワークが導入速度を大幅に制限します。技術能力が成熟しても、制度的なゲートキーピングにより展開タイムラインは大幅に遅延します。",
    analystNoteEn:
      "Regulatory and liability frameworks materially slow adoption. Even when technology is ready, institutional gatekeeping can delay deployment for years.",
  },
  {
    id: "people_facing",
    labelJa: "対人・リレーションシップ職",
    labelEn: "People-Facing Relationship Role",
    T: 6,
    F: 3.0,
    displacementProfile: "trust protected",
    defensibilityJa: ["信頼", "説得力", "判断力"],
    defensibilityEn: ["Trust", "Persuasion", "Judgment"],
    analystNoteJa:
      "人間関係への期待と信頼ベースのインタラクションの社会的ダイナミクスが、顧客対応の文脈でAI代替に対する強い摩擦を生み出しています。",
    analystNoteEn:
      "Social expectations around human relationships and trust-based interaction create strong friction against AI substitution in customer-facing settings.",
  },
  {
    id: "physical_robotics",
    labelJa: "フィジカル／ロボティクス依存職",
    labelEn: "Physical / Robotics-Dependent Role",
    T: 12,
    F: 4.0,
    displacementProfile: "robotics gated",
    defensibilityJa: ["物理世界の複雑性", "信頼"],
    defensibilityEn: ["Physical Complexity", "Trust"],
    analystNoteJa:
      "移行はソフトウェア能力よりもロボティクスハードウェアの成熟度と展開コストに依存しています。物理環境の多様性が大きな摩擦を加えています。",
    analystNoteEn:
      "The transition depends less on software progress and more on robotics maturity and deployment cost. Real-world environmental variability adds major friction.",
  },
  {
    id: "web_developer",
    labelJa: "Webデベロッパー",
    labelEn: "Web Developer",
    T: 6,
    F: 1.0,
    displacementProfile: "rapidly reshaped",
    defensibilityJa: ["判断力", "システム設計", "説明責任"],
    defensibilityEn: ["Judgment", "System Design", "Accountability"],
    analystNoteJa:
      "フロントエンドのコーディングタスクはAIによる自動補完・生成に非常に適しており、定型的な実装は急速に圧縮されます。アーキテクチャ判断・パフォーマンス最適化・クロスブラウザ対応などの上位判断が人間の強みとして残ります。",
    analystNoteEn:
      "Frontend coding is highly compatible with AI-assisted completion and generation, so routine implementation work compresses quickly. Architecture, performance optimization, and cross-browser judgment remain strong human domains.",
  },
  {
    id: "ux_designer",
    labelJa: "UXデザイナー",
    labelEn: "UX Designer",
    T: 10,
    F: 2.0,
    displacementProfile: "gradually reshaped",
    defensibilityJa: ["判断力", "共感", "説得力", "信頼"],
    defensibilityEn: ["Judgment", "Empathy", "Persuasion", "Trust"],
    analystNoteJa:
      "ワイヤーフレーム生成や情報設計の定型作業はAIが担いやすい一方、ユーザーの文脈理解・ステークホルダーとの交渉・体験の意図設計は人間固有の判断領域です。ツール層での変化は速くても、役割の核心は比較的安定しています。",
    analystNoteEn:
      "AI can handle routine wireframing and information architecture tasks, but user context interpretation, stakeholder negotiation, and intentional experience design remain deeply human judgments.",
  },
  {
    id: "ui_designer",
    labelJa: "UIデザイナー",
    labelEn: "UI Designer",
    T: 5,
    F: 1.5,
    displacementProfile: "compressed first",
    defensibilityJa: ["ブランド判断", "審美眼", "説明責任"],
    defensibilityEn: ["Brand Judgment", "Taste", "Accountability"],
    analystNoteJa:
      "ビジュアルコンポーネントの生成・バリアント展開はAIが最も得意とする領域の一つです。定型的なUI制作は早期に圧縮されますが、ブランドの一貫性維持・デザインシステムの統治・クリエイティブな意思決定は人間の役割として残ります。",
    analystNoteEn:
      "Generating visual components and variations is one of AI's strongest areas. Routine UI production compresses early, while brand consistency, design-system governance, and creative decision-making remain human-led.",
  },
  {
    id: "ux_researcher",
    labelJa: "UXリサーチャー",
    labelEn: "UX Researcher",
    T: 16,
    F: 2.5,
    displacementProfile: "judgment protected",
    defensibilityJa: ["共感", "判断力", "信頼", "説得力"],
    defensibilityEn: ["Empathy", "Judgment", "Trust", "Persuasion"],
    analystNoteJa:
      "定量分析や文字起こしはAIが代替しますが、インタビュー設計・参加者との信頼構築・洞察の解釈・組織への説得は、人間の存在と判断に強く依存します。リサーチの核心は人間関係と意味の構築にあります。",
    analystNoteEn:
      "AI can replace transcription and much of the quantitative analysis, but interview design, participant trust-building, insight interpretation, and organizational persuasion remain strongly human.",
  },
  {
    id: "service_designer",
    labelJa: "サービスデザイナー",
    labelEn: "Service Designer",
    T: 20,
    F: 3.0,
    displacementProfile: "judgment protected",
    defensibilityJa: ["判断力", "説得力", "信頼", "システム思考"],
    defensibilityEn: ["Judgment", "Persuasion", "Trust", "Systems Thinking"],
    analystNoteJa:
      "複数のステークホルダー・部門・タッチポイントにまたがるサービス設計は、高度な文脈理解と政治的判断を要します。タスクホライズンが長く社会的複雑性が高いため、近期の自動化圧力には比較的強い耐性があります。",
    analystNoteEn:
      "Service design across multiple stakeholders, functions, and touchpoints requires deep context and political judgment. Long task horizons and social complexity make it comparatively resilient in the near term.",
  },
  {
    id: "backend_developer",
    labelJa: "バックエンドデベロッパー",
    labelEn: "Backend Developer",
    T: 8,
    F: 1.2,
    displacementProfile: "rapidly reshaped",
    defensibilityJa: ["判断力", "システム設計", "説明責任"],
    defensibilityEn: ["Judgment", "System Design", "Accountability"],
    analystNoteJa:
      "CRUD実装・API定型処理・ボイラープレートコードはAIが得意とする領域です。しかしデータモデリング・スケーラビリティ設計・セキュリティ判断・障害対応はシステム全体の理解と責任を要し、人間の判断が中核であり続けます。",
    analystNoteEn:
      "CRUD implementation, standard API patterns, and boilerplate code are well suited to AI. But data modeling, scalability design, security judgment, and incident response still require whole-system understanding and accountability.",
  },
];

const safeClamp = (val, min = 0.01, max = 100) =>
  Math.min(max, Math.max(min, Number(val) || min));

const calculateYearsToAutomation = (T, H0, D, F) => {
  const safeT = safeClamp(T, 0.01);
  const safeH0 = safeClamp(H0, 0.01);
  const safeD = safeClamp(D, 0.01);
  const safeF = safeClamp(F, 0);
  return Math.log2(safeT / safeH0) * safeD + safeF;
};

const addFractionalYears = (date, years) => {
  const wholeYears = Math.floor(years);
  const fractionalPart = years - wholeYears;
  const result = new Date(date);
  result.setFullYear(result.getFullYear() + wholeYears);
  result.setDate(result.getDate() + Math.round(fractionalPart * 365.2425));
  return result;
};

const diffToYMD = (startDate, endDate) => {
  const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

  if (end <= start) {
    return { years: 0, months: 0, days: 0 };
  }

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    const prevMonthDays = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    days += prevMonthDays;
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return { years: Math.max(0, years), months: Math.max(0, months), days: Math.max(0, days) };
};

const getInterpretationBand = (years) => {
  if (years < 3) return "near-term";
  if (years <= 6) return "medium-term";
  return "long-term";
};

const getScenarioAdjustedValues = (role, scenarioKey) => {
  const scenario = SCENARIOS[scenarioKey];
  const F = safeClamp(role.F + scenario.fDelta, 0);
  return { D: scenario.d, F };
};

const buildComparisonDataset = (H0, scenarioKey, language) => {
  return ROLE_PRESETS.map((role) => {
    const { D, F } = getScenarioAdjustedValues(role, scenarioKey);
    const years = calculateYearsToAutomation(role.T, H0, D, F);
    return {
      id: role.id,
      label: language === "ja" ? role.labelJa : role.labelEn,
      years,
    };
  }).sort((a, b) => a.years - b.years);
};

const formatYears = (y) => Math.max(0, y).toFixed(1);

const formatDateLabel = (date, language) =>
  new Intl.DateTimeFormat(language === "ja" ? "ja-JP" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);

const getRoleOutcomeLabel = (profile, language) => {
  const map = {
    "compressed first": { ja: "早期圧縮", en: "Compressed Early" },
    "rapidly reshaped": { ja: "急速に再編", en: "Rapidly Reshaped" },
    "highly exposed": { ja: "高リスク", en: "Highly Exposed" },
    "gradually reshaped": { ja: "段階的に再編", en: "Gradually Reshaped" },
    "judgment protected": { ja: "判断力で保護", en: "Protected by Judgment" },
    "adoption constrained": { ja: "導入制約あり", en: "Adoption Constrained" },
    "trust protected": { ja: "信頼で保護", en: "Protected by Trust" },
    "robotics gated": { ja: "ロボティクス依存", en: "Robotics Gated" },
  };
  return map[profile]?.[language] || profile;
};

const getSensitivitySummary = (role, H0, scenarioKey, language) => {
  const baseAdj = getScenarioAdjustedValues(role, "base");
  const scenAdj = getScenarioAdjustedValues(role, scenarioKey);
  const baseYears = calculateYearsToAutomation(role.T, H0, DEFAULT_D, baseAdj.F);
  const scenYears = calculateYearsToAutomation(role.T, H0, scenAdj.D, scenAdj.F);
  const delta = scenYears - baseYears;
  const absDelta = Math.abs(delta);

  const copy = {
    ja: {
      unchanged: "変化なし",
      delayed: "後ろ倒し",
      accelerated: "前倒し",
      stable: "比較的安定",
      moderate: "中程度の感度",
      high: "高感度",
      scenarioDesc: {
        optimistic: "能力の倍増ペースが遅く、摩擦の仮定が高いため、推計が延長されます。",
        base: "デフォルトの仮定が適用されており、調整はありません。",
        aggressive: "倍増ペースが速く、摩擦の仮定が低いため、推計が短縮されます。",
      },
    },
    en: {
      unchanged: "No change",
      delayed: "delayed",
      accelerated: "pulled forward",
      stable: "Relatively stable",
      moderate: "Moderately sensitive",
      high: "Highly sensitive",
      scenarioDesc: {
        optimistic: "The estimate stretches because capability doubles more slowly and friction assumptions are higher.",
        base: "Default assumptions are applied, so there is no scenario adjustment.",
        aggressive: "The estimate shortens because capability doubles faster and friction assumptions are lower.",
      },
    },
  }[language];

  const direction = delta > 0 ? copy.delayed : copy.accelerated;
  const sensitivity = absDelta < 0.5 ? copy.stable : absDelta < 2 ? copy.moderate : copy.high;

  return { delta, absDelta, direction, sensitivity, unchanged: copy.unchanged, description: copy.scenarioDesc[scenarioKey] };
};

const copy = {
  ja: {
    title: "AI職種代替タイマー",
    subtitle: "タスク自動化圧力モデラー · 労働力シナリオ分析",
    liveModel: "ライブモデル",
    timerUntil: "推計日までのタイマー",
    estimatedDate: "推計日",
    selectedRole: "対象職種",
    noteTitle: "信頼性に関する注記：",
    noteBody:
      "この推計は現在のトレジェクトリ仮定のもとでのタスク自動化圧力を反映しています。実際のタイムラインは規制変化・導入経済・社会的信頼のダイナミクスによって変動します。",
    tabs: { overview: "概要", parameters: "パラメータ", assessment: "職種評価", sensitivity: "感度" },
    years: "年",
    months: "か月",
    days: "日",
    decimalYears: "小数年数",
    modelSettings: "モデル設定",
    reset: "リセット",
    role: "職種",
    scenario: "シナリオ",
    sliders: {
      t: "T – タスクホライズン（時間）",
      h0: "H₀ – AIホライズン（時間）",
      d: "D – 倍増時間（年）",
      f: "F – 摩擦バッファ（年）",
    },
    formulaTitle: "モデル計算式",
    formulaText: "自動化までの年数 = log₂(T / H₀) × D + F",
    definitions: {
      t: "職種における典型的な中断なしタスク時間（時間）",
      h0: "現在のAIが持続できるタスクホライズン（時間）",
      d: "AIの能力倍増時間（年）",
      f: "展開摩擦と制度的なラグ（年）",
    },
    formulaNotes: [
      "能力の成長だけが職業変化の速度を決めるわけではありません。摩擦・規制・信頼のダイナミクスは、生のモデル性能と同様に重要です。",
      "展開遅延・制度的慣性・経済的インセンティブは、技術的準備状況とは独立して導入速度に影響します。",
    ],
    assessmentTitle: "職種アセスメント",
    profile: "代替プロファイル",
    defensibility: "人間の防御要因",
    phases: [
      ["タスク支援", "AIがサブタスクを補助"],
      ["ワークフロー圧縮", "業務の範囲が縮小"],
      ["役割再設計", "人間の役割が根本的に変化"],
    ],
    comparisonTitle: "職種間比較",
    short: "短期",
    medium: "中期",
    long: "長期",
    ascending: "昇順ソート",
    sensitivityTitle: "シナリオ感度",
    diffFromBase: "基準推計との差",
    modelSensitivity: "モデル感度",
    disclaimerTitle: "モデルの限界と免責事項",
    disclaimer1:
      "このツールはタスクの自動化圧力を推計するものであり、職業の完全な消滅を予測するものではありません。実際の結果は導入状況・規制・経済・人間の信頼に依存します。",
    disclaimer2:
      "職業全体は急激に消えるのではなく、段階的に進化するのが一般的です：タスク支援 → ワークフロー圧縮 → 役割再設計 → 部分的代替。このモデルは意味ある圧力の始まりを捉えるものであり、最終的なエンドポイントではありません。",
    narratives: {
      "near-term": "この職種のタスク群は近い将来、自動化の圧力に直面する可能性が高いです。",
      "medium-term": "この職種は広範な代替が起きる前に再編される可能性があります。",
      "long-term": "摩擦・信頼・規制・実世界の複雑性により、この職種は比較的耐性があるとみられます。",
    },
    bandLabels: {
      "near-term": "短期的な自動化圧力",
      "medium-term": "中期的な自動化圧力",
      "long-term": "長期的な自動化圧力",
    },
    currentParameters: "現在のパラメータ",
    taskHorizon: "タスクホライズン",
    aiHorizon: "AIホライズン",
    doublingTime: "倍増時間",
    friction: "摩擦バッファ",
    comparisonMeta: "シナリオ",
    sensitivityHint: "上部のシナリオ切り替えを調整して、仮定の変化がこの推計にどう影響するかを確認してください。",
    sensitivitySentence: (scenarioLabel, years, sensitivity) =>
      `この職種の推計は${scenarioLabel}の仮定のもとで${years}年変動しており、シナリオ選択に対して${sensitivity}であることを示しています。`,
    estimateMoved: (years, direction) => `推計が${years}年${direction}`,
  },
  en: {
    title: "AI Job Displacement Timer",
    subtitle: "Task Automation Pressure Modeler · Workforce Scenario Analysis",
    liveModel: "Live model",
    timerUntil: "Timer until estimated date",
    estimatedDate: "Estimated date",
    selectedRole: "Selected role",
    noteTitle: "Reliability note:",
    noteBody:
      "This estimate reflects task-automation pressure under the current trajectory assumptions. Real timelines can shift based on regulation, adoption economics, and social trust dynamics.",
    tabs: { overview: "Overview", parameters: "Parameters", assessment: "Assessment", sensitivity: "Sensitivity" },
    years: "Years",
    months: "Months",
    days: "Days",
    decimalYears: "Decimal years",
    modelSettings: "Model settings",
    reset: "Reset",
    role: "Role",
    scenario: "Scenario",
    sliders: {
      t: "T – Task Horizon (hours)",
      h0: "H₀ – AI Horizon (hours)",
      d: "D – Doubling Time (years)",
      f: "F – Friction Buffer (years)",
    },
    formulaTitle: "Model formula",
    formulaText: "Years to automation = log₂(T / H₀) × D + F",
    definitions: {
      t: "Typical uninterrupted task time for the role (hours)",
      h0: "Current task horizon AI can sustain (hours)",
      d: "Capability doubling time for AI (years)",
      f: "Deployment friction and institutional lag (years)",
    },
    formulaNotes: [
      "Capability growth alone does not determine the speed of occupational change. Friction, regulation, and trust dynamics matter just as much as raw model performance.",
      "Deployment delays, institutional inertia, and economic incentives affect adoption speed independently of technical readiness.",
    ],
    assessmentTitle: "Role assessment",
    profile: "Displacement profile",
    defensibility: "Human defensibility factors",
    phases: [
      ["Task Assist", "AI supports sub-tasks"],
      ["Workflow Compression", "Scope of work shrinks"],
      ["Role Redesign", "Human role changes fundamentally"],
    ],
    comparisonTitle: "Cross-role comparison",
    short: "Short",
    medium: "Medium",
    long: "Long",
    ascending: "Sorted ascending",
    sensitivityTitle: "Scenario sensitivity",
    diffFromBase: "Difference from base case",
    modelSensitivity: "Model sensitivity",
    disclaimerTitle: "Model limits and disclaimer",
    disclaimer1:
      "This tool estimates task-automation pressure; it does not predict the total disappearance of an occupation. Actual outcomes depend on adoption, regulation, economics, and human trust.",
    disclaimer2:
      "Occupations typically evolve gradually rather than vanish all at once: task assist → workflow compression → role redesign → partial substitution. This model is aimed at the start of meaningful pressure, not a final end state.",
    narratives: {
      "near-term": "This role is likely to face meaningful automation pressure in the near term.",
      "medium-term": "This role may be reshaped before broad replacement occurs.",
      "long-term": "Friction, trust, regulation, and real-world complexity make this role relatively resilient.",
    },
    bandLabels: {
      "near-term": "Near-term automation pressure",
      "medium-term": "Mid-term automation pressure",
      "long-term": "Long-term automation pressure",
    },
    currentParameters: "Current parameters",
    taskHorizon: "Task horizon",
    aiHorizon: "AI horizon",
    doublingTime: "Doubling time",
    friction: "Friction buffer",
    comparisonMeta: "Scenario",
    sensitivityHint: "Switch the scenario above to see how changing assumptions affects this estimate.",
    sensitivitySentence: (scenarioLabel, years, sensitivity) =>
      `Under the ${scenarioLabel} assumptions, this estimate moves by ${years} years, which indicates ${sensitivity.toLowerCase()} to scenario choice.`,
    estimateMoved: (years, direction) => `Estimate ${direction} by ${years} years`,
  },
};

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
    <div className="flex justify-between items-center gap-3">
      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</label>
      <span className="text-sm font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md whitespace-nowrap">
        {displayValue ?? value}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-slate-700"
    />
    <div className="flex justify-between text-xs text-slate-400 font-mono">
      <span>{min}</span>
      <span>{max}</span>
    </div>
  </div>
);

const BandPill = ({ band, language }) => {
  const styles = {
    "near-term": "bg-rose-100 text-rose-700 border border-rose-200",
    "medium-term": "bg-amber-100 text-amber-700 border border-amber-200",
    "long-term": "bg-emerald-100 text-emerald-700 border border-emerald-200",
  };
  return <span className={`text-xs font-semibold px-3 py-1 rounded-full ${styles[band]}`}>{copy[language].bandLabels[band]}</span>;
};

const ComparisonBar = ({ item, maxYears, isSelected, language }) => {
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
        <span className={`text-xs font-mono font-bold w-20 text-right ${isSelected ? "text-slate-900" : "text-slate-500"}`}>
          {formatYears(item.years)} {language === "ja" ? "年" : "yrs"}
        </span>
      </div>
    </div>
  );
};

const DetailTabs = ({ activeTab, setActiveTab, language }) => {
  const tabs = Object.entries(copy[language].tabs);
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {tabs.map(([key, label]) => (
        <button
          key={key}
          onClick={() => setActiveTab(key)}
          className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
            activeTab === key ? "bg-slate-900 text-white shadow-sm" : "bg-slate-100 text-slate-500 hover:text-slate-700"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
};

export default function AIJobDisplacementTimer() {
  const [language, setLanguage] = useState("en");
  const [selectedRoleId, setSelectedRoleId] = useState(ROLE_PRESETS[0].id);
  const [scenario, setScenario] = useState("base");
  const [activeTab, setActiveTab] = useState("overview");
  const [H0, setH0] = useState(DEFAULT_H0);
  const [customT, setCustomT] = useState(null);
  const [customF, setCustomF] = useState(null);
  const [customD, setCustomD] = useState(null);

  const t = copy[language];
  const role = useMemo(() => ROLE_PRESETS.find((r) => r.id === selectedRoleId), [selectedRoleId]);
  const roleLabel = language === "ja" ? role.labelJa : role.labelEn;
  const roleDefensibility = language === "ja" ? role.defensibilityJa : role.defensibilityEn;
  const roleNote = language === "ja" ? role.analystNoteJa : role.analystNoteEn;
  const scenarioAdj = useMemo(() => getScenarioAdjustedValues(role, scenario), [role, scenario]);

  const T = customT !== null ? customT : role.T;
  const F = customF !== null ? customF : scenarioAdj.F;
  const D = customD !== null ? customD : scenarioAdj.D;

  const years = useMemo(() => calculateYearsToAutomation(T, H0, D, F), [T, H0, D, F]);
  const targetDate = useMemo(() => addFractionalYears(new Date(), years), [years]);
  const timeBreakdown = useMemo(() => diffToYMD(new Date(), targetDate), [targetDate]);
  const band = getInterpretationBand(years);
  const comparisonData = useMemo(() => buildComparisonDataset(H0, scenario, language), [H0, scenario, language]);
  const maxCompYears = useMemo(() => Math.max(...comparisonData.map((d) => d.years)), [comparisonData]);
  const sensitivity = useMemo(() => getSensitivitySummary(role, H0, scenario, language), [role, H0, scenario, language]);

  const handleRoleChange = useCallback((id) => {
    setSelectedRoleId(id);
    setCustomT(null);
    setCustomF(null);
    setCustomD(null);
  }, []);

  const handleReset = useCallback(() => {
    setCustomT(null);
    setCustomF(null);
    setCustomD(null);
    setScenario("base");
    setH0(DEFAULT_H0);
  }, []);

  const bandAccentMap = {
    "near-term": { ring: "ring-rose-200", text: "text-rose-600", bg: "bg-rose-50" },
    "medium-term": { ring: "ring-amber-200", text: "text-amber-600", bg: "bg-amber-50" },
    "long-term": { ring: "ring-emerald-200", text: "text-emerald-600", bg: "bg-emerald-50" },
  };
  const accent = bandAccentMap[band];

  const scenarioLabel = language === "ja" ? SCENARIOS[scenario].labelJa : SCENARIOS[scenario].labelEn;

  const renderActiveTab = () => {
    if (activeTab === "parameters") {
      return (
        <div className={`${accent.bg} rounded-2xl border ${accent.ring} p-4 text-sm`}>
          <p className="font-bold text-slate-700 text-xs uppercase tracking-wider mb-3">{t.currentParameters}</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              ["T", `${T}h · ${t.taskHorizon}`],
              ["H₀", `${H0.toFixed(2)}h · ${t.aiHorizon}`],
              ["D", `${D.toFixed(2)}y · ${t.doublingTime}`],
              ["F", `${F.toFixed(1)}y · ${t.friction}`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-white/70 p-3 border border-white/70">
                <div className="font-mono font-bold text-slate-700">{k}</div>
                <div className="text-slate-500 text-xs mt-1">{v}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeTab === "assessment") {
      return (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">{t.profile}</p>
              <Tag color="slate">{getRoleOutcomeLabel(role.displacementProfile, language)}</Tag>
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-2">{t.defensibility}</p>
              <div className="flex flex-wrap gap-1.5">
                {roleDefensibility.map((d) => (
                  <Tag key={d} color="blue">{d}</Tag>
                ))}
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 leading-relaxed">
            {roleNote}
          </div>
        </div>
      );
    }

    if (activeTab === "sensitivity") {
      return (
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{t.diffFromBase}</p>
            <p className={`mt-2 text-3xl font-black font-mono ${sensitivity.delta > 0 ? "text-emerald-600" : sensitivity.delta < 0 ? "text-rose-600" : "text-slate-600"}`}>
              {sensitivity.delta > 0 ? "+" : ""}
              {sensitivity.delta.toFixed(1)}
              {language === "ja" ? "年" : "y"}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {sensitivity.absDelta < 0.05 ? sensitivity.unchanged : t.estimateMoved(sensitivity.absDelta.toFixed(1), sensitivity.direction)}
            </p>
          </div>
          <div className="sm:col-span-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{t.modelSensitivity}</p>
            <p className="text-sm font-bold text-slate-800">{sensitivity.sensitivity}</p>
            <p className="text-xs text-slate-500 leading-relaxed">{sensitivity.description}</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              {scenario !== "base"
                ? t.sensitivitySentence(scenarioLabel, sensitivity.absDelta.toFixed(1), sensitivity.sensitivity)
                : t.sensitivityHint}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{t.estimatedDate}</p>
          <p className="mt-2 text-lg font-bold text-slate-900">{formatDateLabel(targetDate, language)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{t.selectedRole}</p>
          <p className="mt-2 text-lg font-bold text-slate-900">{roleLabel}</p>
          <p className="mt-2 text-sm text-slate-500 leading-relaxed">{t.narratives[band]}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white border-b border-slate-100 sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 leading-none">{t.title}</h1>
            <p className="text-xs text-slate-400 mt-0.5 font-medium">{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full bg-slate-100 p-1 border border-slate-200">
              {[
                ["en", "EN"],
                ["ja", "日本語"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setLanguage(value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${language === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-400 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
              {t.liveModel}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <section className={`bg-white rounded-2xl shadow-sm border ${accent.ring} ring-2 p-6 sm:p-8 space-y-5`}>
          <DetailTabs activeTab={activeTab} setActiveTab={setActiveTab} language={language} />

          <div className="flex flex-col lg:flex-row lg:items-stretch gap-6">
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <BandPill band={band} language={language} />
                <span className="text-xs text-slate-400 font-medium">{scenarioLabel} {language === "ja" ? "シナリオ" : "scenario"}</span>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 mb-3">{t.timerUntil}</p>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    [timeBreakdown.years, t.years],
                    [timeBreakdown.months, t.months],
                    [timeBreakdown.days, t.days],
                  ].map(([value, label]) => (
                    <div key={label} className={`${accent.bg} rounded-2xl border ${accent.ring} px-4 py-5 text-center`}>
                      <div className={`text-4xl sm:text-5xl font-black leading-none ${accent.text}`}>{value}</div>
                      <div className="mt-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="text-sm text-slate-500">
                  <span className="font-semibold text-slate-700">{t.decimalYears}:</span> {formatYears(years)}
                </div>
                <div className="text-sm text-slate-500">
                  <span className="font-semibold text-slate-700">{t.estimatedDate}:</span> {formatDateLabel(targetDate, language)}
                </div>
              </div>
            </div>

            <div className="lg:w-[38%]">
              {renderActiveTab()}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
              <strong className="text-slate-500">{t.noteTitle}</strong> {t.noteBody}
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800">{t.modelSettings}</h2>
                <button onClick={handleReset} className="text-xs text-slate-400 hover:text-slate-700 font-semibold underline underline-offset-2 transition-colors">
                  {t.reset}
                </button>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">{t.role}</label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
                >
                  {ROLE_PRESETS.map((r) => (
                    <option key={r.id} value={r.id}>{language === "ja" ? r.labelJa : r.labelEn}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">{t.scenario}</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  {Object.entries(SCENARIOS).map(([key, s]) => (
                    <button
                      key={key}
                      onClick={() => setScenario(key)}
                      className={`text-xs font-semibold py-2 rounded-lg transition-all duration-150 ${scenario === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                    >
                      {language === "ja" ? s.labelJa : s.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-5">
                <SliderRow label={t.sliders.t} value={T} min={0.5} max={48} step={0.5} onChange={(v) => setCustomT(v)} displayValue={`${T}h`} />
                <SliderRow label={t.sliders.h0} value={H0} min={0.1} max={8} step={0.05} onChange={setH0} displayValue={`${H0.toFixed(2)}h`} />
                <SliderRow label={t.sliders.d} value={D} min={0.2} max={3} step={0.05} onChange={(v) => setCustomD(v)} displayValue={`${D.toFixed(2)}y`} />
                <SliderRow label={t.sliders.f} value={F} min={0} max={8} step={0.1} onChange={(v) => setCustomF(safeClamp(v, 0))} displayValue={`${F.toFixed(1)}y`} />
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-800">{t.formulaTitle}</h2>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                <p className="font-mono text-sm font-bold text-slate-800 leading-relaxed">{t.formulaText}</p>
              </div>
              <dl className="space-y-2.5 text-xs">
                {[
                  ["T", t.definitions.t],
                  ["H₀", t.definitions.h0],
                  ["D", t.definitions.d],
                  ["F", t.definitions.f],
                ].map(([k, v]) => (
                  <div key={k} className="flex gap-3">
                    <dt className="font-mono font-bold text-slate-700 w-6 shrink-0">{k}</dt>
                    <dd className="text-slate-500 leading-snug">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="border-t border-slate-100 pt-3 space-y-2 text-xs text-slate-400 leading-relaxed">
                {t.formulaNotes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
              </div>
            </div>
          </section>

          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-800">{t.assessmentTitle}</h2>
              <div className="flex flex-wrap items-start gap-4">
                <div className="flex-1 min-w-[200px]">
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">{t.profile}</p>
                  <Tag color="slate">{getRoleOutcomeLabel(role.displacementProfile, language)}</Tag>
                </div>
                <div className="flex-1 min-w-[200px]">
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">{t.defensibility}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {roleDefensibility.map((d) => <Tag key={d} color="blue">{d}</Tag>)}
                  </div>
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                <p className="text-xs text-slate-500 leading-relaxed">{roleNote}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {t.phases.map(([stage, desc]) => (
                  <div key={stage} className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-center space-y-1">
                    <p className="font-semibold text-slate-700">{stage}</p>
                    <p className="text-slate-400 leading-snug">{desc}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="text-sm font-bold text-slate-800">{t.comparisonTitle}</h2>
                <div className="flex items-center gap-4 text-xs text-slate-400 font-medium">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />{t.short}</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />{t.medium}</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />{t.long}</span>
                </div>
              </div>
              <p className="text-xs text-slate-400">{t.ascending} · {t.comparisonMeta}: {scenarioLabel} · H₀ = {H0.toFixed(2)}h</p>
              <div className="space-y-0.5">
                {comparisonData.map((item) => (
                  <ComparisonBar key={item.id} item={item} maxYears={maxCompYears} isSelected={item.id === selectedRoleId} language={language} />
                ))}
              </div>
            </section>

            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-800">{t.sensitivityTitle}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1">
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{t.diffFromBase}</p>
                  <p className={`text-2xl font-black font-mono ${sensitivity.delta > 0 ? "text-emerald-600" : sensitivity.delta < 0 ? "text-rose-600" : "text-slate-600"}`}>
                    {sensitivity.delta > 0 ? "+" : ""}{sensitivity.delta.toFixed(1)}{language === "ja" ? "年" : "y"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {sensitivity.absDelta < 0.05 ? sensitivity.unchanged : t.estimateMoved(sensitivity.absDelta.toFixed(1), sensitivity.direction)}
                  </p>
                </div>
                <div className="sm:col-span-2 bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2">
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{t.modelSensitivity}</p>
                  <p className="text-sm font-bold text-slate-800">{sensitivity.sensitivity}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{sensitivity.description}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {scenario !== "base"
                      ? t.sensitivitySentence(scenarioLabel, sensitivity.absDelta.toFixed(1), sensitivity.sensitivity)
                      : t.sensitivityHint}
                  </p>
                </div>
              </div>
            </section>

            <section className="bg-slate-800 text-slate-300 rounded-2xl p-5 space-y-3">
              <h2 className="text-xs font-bold text-slate-200 uppercase tracking-wider">{t.disclaimerTitle}</h2>
              <p className="text-xs leading-relaxed">{t.disclaimer1}</p>
              <p className="text-xs text-slate-400 leading-relaxed">{t.disclaimer2}</p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
