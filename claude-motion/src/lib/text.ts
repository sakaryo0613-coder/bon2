// All copy lives here (also used to preload exactly the glyphs we need).

export const INTRO_LINES = [
  { en: "Every note you hear,", jp: "聴こえる音も、" },
  { en: "every frame you see,", jp: "見える一コマも、" },
  { en: "written in code.", jp: "すべてコードから。" },
];

export const SCENE_TITLES = {
  reason: { no: "01", en: "Reason.", jp: "考える" },
  code: { no: "02", en: "Code.", jp: "書く" },
  data: { no: "03", en: "Analyze.", jp: "読み解く" },
  understand: { no: "04", en: "Understand.", jp: "伝わる" },
  create: { no: "05", en: "Create.", jp: "創る" },
};

export const GREETINGS = [
  "Hello", "こんにちは", "Bonjour", "Hola", "你好", "안녕하세요", "Ciao", "Olá", "Привет",
  "مرحبا", "नमस्ते", "Hallo", "Merhaba", "Xin chào", "Γεια σου", "Hej", "Habari",
];

export const MONTAGE = [
  { en: "Write", jp: "書く" },
  { en: "Code", jp: "コード" },
  { en: "Reason", jp: "推論" },
  { en: "Analyze", jp: "分析" },
  { en: "Translate", jp: "翻訳" },
  { en: "Summarize", jp: "要約" },
  { en: "Design", jp: "設計" },
  { en: "Debug", jp: "デバッグ" },
  { en: "Research", jp: "調査" },
  { en: "Teach", jp: "教える" },
  { en: "Plan", jp: "計画" },
  { en: "Compose", jp: "作曲" },
  { en: "Imagine", jp: "想像" },
  { en: "Build", jp: "つくる" },
];

export const OUTRO = {
  word: "Claude",
  tagline: "Ideas, made real.",
  taglineJp: "アイデアを、かたちに。",
  credits: [
    "Soundtrack synthesized in NumPy",
    "Motion rendered with Remotion",
    "1920×1080 · 60 fps · 3,600 frames",
  ],
  creditsJp: "音も、映像も、そのコードも — Claude がつくりました。",
};

export const JP_TEXT = [
  ...INTRO_LINES.map((l) => l.jp),
  ...Object.values(SCENE_TITLES).map((s) => s.jp),
  ...MONTAGE.map((m) => m.jp),
  OUTRO.taglineJp,
  OUTRO.creditsJp,
  "こんにちは推論分析小節拍",
].join("");

export const WORLD_TEXT = GREETINGS.join("");
