// note・X の記事「この家族の場合は？」で使う家族の設定（/example?id=… でサイトにも読み込める）。
// 数字はすべてこのシミュレーターの計算（lib/v4/calc）で出す。記事に書く数字は compute.ts の出力から取る。
// 設定の根拠は 70_invention/lifeplan-sns/research/2026_1129_ライフプラン家族の例の調査_ver1.md（vault の中）
import { DEFAULT_PLAN, EMPTY_PLAN } from "./calc/defaults";
import type { HomeLoanPart, Job, Kid, PlanInput, SchoolType } from "./calc/types";

const MAN = 10_000;
// 記事の基準日（年齢はこの日で数える）
export const BASE_DATE = "2026-12-01";
const BASE_YEAR = 2026;
const birthOf = (age: number) => `${BASE_YEAR - age - 1}-12-15`; // 基準日の時点でちょうど age 歳

const job = (o: Partial<Job> & { inc: number }): Job => ({ name: "勤務先", start: 22, end: 60, raise: 1.5, sev: 0, sevAge: 60, ...o });

export const kid = (age: number, selfAge: number, o: { name?: string; s?: Partial<Record<"k" | "e" | "j" | "h" | "u" | "g", SchoolType>> } = {}): Kid => ({
  name: o.name ?? "子",
  birth: birthOf(age),
  offset: selfAge - age,
  s: { k: "pub", e: "pub", j: "pub", h: "pub", u: "pub", g: "none", ...(o.s ?? {}) },
  opt: { ronin: false, dorm: false, send: 0 },
});

const NO_JUKU = { pre: 0, e13: 0, e46: 0, jh: 0, hs: 0, ronin: 0 };

// 共通の土台: 空の入力から、記事でそろえる前提（物価1.5%・利回り4%・100歳まで・詳細税）
function base(selfAge: number, o: Partial<PlanInput>): PlanInput {
  return {
    ...DEFAULT_PLAN,
    ...EMPTY_PLAN,
    baseDate: BASE_DATE,
    selfBirth: birthOf(selfAge),
    curAge: selfAge,
    endAge: 100,
    // 記事は物価1.5%で書いてある。サイトの初期値（2%。2026-11-30）とは別に、ここで固定する
    infl: 1.5,
    penIndex: 1.0,
    taxMode: "detailed",
    cashFloor: 100 * MAN,
    jukuM: NO_JUKU,
    nisaR: 4,
    tokuR: 4,
    dcR: 4,
    hlDeduct: false,
    ...o,
  } as PlanInput;
}

// NISA・特定口座の残高（画面の内訳にも同じ値を入れる）
const nisa = (bal: number, tsumitateM = 0, growthM = 0, endAge = 60): Partial<PlanInput> => ({
  nisaBal: bal,
  nisaCost: 0,
  nisaTsumitateM: tsumitateM,
  nisaGrowthM: growthM,
  nisaEndAge: endAge,
  nisaSplit: { on: true, fundBal: bal, fundR: 4, stockBal: 0, stockR: 6, oldBal: 0, oldR: 4 },
});
const toku = (bal: number): Partial<PlanInput> => ({ tokuBal: bal, tokuCost: 0, tokuSplit: { on: true, fundBal: bal, fundR: 4, stockBal: 0, stockR: 6 } });

const kosei = (years: number, avg: number) => ({ mode: "auto" as const, category: "kosei" as const, koseiYears: years, koseiAvgIncome: avg, kokuminMonths: 480, manualMonth: 0 });
const dependent = () => ({ mode: "auto" as const, category: "dependent" as const, koseiYears: 0, koseiAvgIncome: 0, kokuminMonths: 480, manualMonth: 0 });
const kokumin = () => ({ mode: "auto" as const, category: "kokumin" as const, koseiYears: 0, koseiAvgIncome: 0, kokuminMonths: 480, manualMonth: 0 });

const rent = (m: number): Partial<PlanInput> => ({ homeOwned: false, useHomeLoan: false, hlBal: 0, rentM: m, homeTaxY: 0 });
const loanPart = (bal: number, years: number, rate: number, o: Partial<HomeLoanPart> = {}): HomeLoanPart => ({
  label: "住宅ローン",
  bal,
  years,
  rate,
  rateType: "variable",
  method: "annuity",
  rule5y: true,
  ...o,
});

export interface Variant {
  id: string;
  label: string; // グラフ・記事で使う短い名前（「金利2%」など）
  patch: (p: PlanInput) => PlanInput;
}
export interface Family {
  id: string;
  title: string; // note の見出し案
  who: string; // 誰に刺さるか
  plan: PlanInput;
  variants: Variant[];
  note?: string; // 記事で必ず断る前提
}

// ── 1. 25歳・独身・NISAを始めたばかり ──
const f01: Family = {
  id: "f01-25sai-nisa",
  title: "手取り22万の25歳。NISA月3万は無理しすぎ？30歳・40歳・65歳の通帳を先に見てみた",
  who: "社会人1〜5年目",
  plan: base(25, {
    jobs: [job({ start: 22, end: 65, inc: 380 * MAN, raise: 2, sev: 1000 * MAN, sevAge: 65 })],
    selfPension: kosei(43, 450 * MAN),
    penStartA: 65,
    ...rent(7.5 * MAN),
    livingM: 11 * MAN,
    specialY: 20 * MAN,
    cashBal: 150 * MAN,
    ...nisa(0, 3 * MAN, 0, 65),
  }),
  variants: [
    { id: "n1", label: "NISA月1万", patch: (p) => ({ ...p, nisaTsumitateM: 1 * MAN }) },
    { id: "n3", label: "NISA月3万", patch: (p) => p },
    { id: "n5", label: "NISA月5万", patch: (p) => ({ ...p, nisaTsumitateM: 5 * MAN }) },
    { id: "ideco", label: "NISA月3万＋iDeCo月2万", patch: (p) => ({ ...p, saveDcM: 2 * MAN, dcJoinAge: 25, saveDcEndAge: 65, dcStartAge: 65 }) },
  ],
};

// ── 2. 30代・共働き・ペアローン×金利上昇 ──
const pair = (rateAfter?: number): HomeLoanPart[] =>
  (["self", "spouse"] as const).map((owner) =>
    loanPart(3000 * MAN, 35, 0.9, {
      label: owner === "self" ? "夫のローン" : "妻のローン",
      owner,
      ...(rateAfter ? { rateType: "fixedPeriod" as const, fixedUntilAge: 39, rateAfter } : {}),
    }),
  );
const f02: Family = {
  id: "f02-pair-loan",
  title: "共働き600万×2、子ども2人。6,500万のマンションをペアローンで買って、金利が2%になっても老後は足りる？",
  who: "30代で家を買うか迷っている・買ったばかりの共働き",
  note: "金利は「5年後に一気に上がる」形で置いた（実際は少しずつ動く）。ローンは2026年に借りたばかり、残り35年",
  plan: base(34, {
    spouseBirth: birthOf(33),
    spouseWork: "work",
    spWork: "employee",
    jobs: [job({ start: 22, end: 65, inc: 600 * MAN, raise: 1.5, sev: 1500 * MAN, sevAge: 65 })],
    spJobs: [job({ name: "妻の勤務先", start: 22, end: 65, inc: 600 * MAN, raise: 1.5, sev: 1200 * MAN, sevAge: 65 })],
    selfPension: kosei(43, 650 * MAN),
    spousePension: kosei(43, 620 * MAN),
    useSpousePen: true,
    penStartA: 65,
    penStartB: 65,
    kids: [kid(3, 34, { name: "上の子" }), kid(0, 34, { name: "下の子" })],
    jukuM: { pre: 0, e13: 10_000, e46: 20_000, jh: 30_000, hs: 30_000, ronin: 0 },
    homeOwned: true,
    homePropType: "mansion",
    homeStructure: "rc",
    homeBuiltYear: 2026,
    homePurchasePrice: 6500 * MAN,
    homeLandRatio: 30,
    useHomeLoan: true,
    hlStart: 34,
    hlParts: pair(),
    hlBal: 6000 * MAN,
    hlTerm: 35,
    hlRate: 0.9,
    hlDeduct: true,
    hlDeductEndAge: 47,
    hlDeductLimit: 3000 * MAN,
    rentM: 3 * MAN, // 管理費・修繕積立金
    homeTaxY: 18 * MAN,
    livingM: 30 * MAN,
    specialY: 50 * MAN,
    cashBal: 600 * MAN,
    ...nisa(0, 3 * MAN, 0, 60),
    spNisaTsumitateM: 3 * MAN,
    spNisaEndAge: 60,
    risk: { ...DEFAULT_PLAN.risk, danshin: true },
  }),
  variants: [
    { id: "r09", label: "金利0.9%のまま", patch: (p) => p },
    { id: "r20", label: "5年後に金利2%", patch: (p) => ({ ...p, hlParts: pair(2.0) }) },
    { id: "r30", label: "5年後に金利3%", patch: (p) => ({ ...p, hlParts: pair(3.0) }) },
    { id: "jitan", label: "金利2%＋妻が5年時短（年収450万）", patch: (p) => ({ ...p, hlParts: pair(2.0), spJobs: [job({ name: "妻の勤務先（時短）", start: 22, end: 38, inc: 450 * MAN, raise: 0 }), job({ name: "妻の勤務先", start: 38, end: 65, inc: 620 * MAN, raise: 1.5, sev: 1200 * MAN, sevAge: 65 })] }) },
  ],
};

// ── 3. 30代後半・パートの妻と年収の壁 ──
const partPlan = (inc: number, kind: "dependent" | "kokumin" | "kosei"): Partial<PlanInput> => ({
  spJobs: [job({ name: "パート", start: 36, end: 60, inc, raise: 0 })],
  spousePension: kind === "kosei" ? kosei(24, inc) : kind === "dependent" ? dependent() : kokumin(),
});
const f03: Family = {
  id: "f03-nenshu-no-kabe",
  title: "パート年収100万の妻。130万の壁を超えて160万・200万働くと、家族の手取りと老後はどう変わる？",
  who: "扶養内でパートをしている人と、その夫",
  note: "160万は社会保険に入らない勤め先（国民年金・国民健康保険を自分で払う）、200万は勤め先の厚生年金に入る、として置いた。税の扶養の線（配偶者控除・配偶者特別控除）はシミュレーターの計算どおり",
  plan: base(38, {
    spouseBirth: birthOf(36),
    spouseWork: "work",
    spWork: "part",
    jobs: [job({ start: 22, end: 65, inc: 550 * MAN, raise: 1, sev: 1000 * MAN, sevAge: 65 })],
    selfPension: kosei(43, 560 * MAN),
    useSpousePen: true,
    penStartA: 65,
    penStartB: 65,
    ...partPlan(100 * MAN, "dependent"),
    kids: [kid(8, 38, { name: "上の子" }), kid(5, 38, { name: "下の子" })],
    homeOwned: true,
    homePropType: "house",
    homeStructure: "wood",
    homeBuiltYear: 2021,
    homePurchasePrice: 4000 * MAN,
    useHomeLoan: true,
    hlStart: 33,
    hlBal: 2800 * MAN,
    hlTerm: 25,
    hlRate: 0.8,
    rentM: 1 * MAN,
    homeTaxY: 12 * MAN,
    livingM: 21 * MAN,
    specialY: 30 * MAN,
    cashBal: 400 * MAN,
    ...nisa(0, 2 * MAN, 0, 60),
  }),
  variants: [
    { id: "p100", label: "扶養内100万", patch: (p) => p },
    { id: "p160", label: "160万（国保・国民年金を自分で）", patch: (p) => ({ ...p, ...partPlan(160 * MAN, "dependent") }) },
    { id: "p200", label: "200万（厚生年金に入る）", patch: (p) => ({ ...p, spWork: "employee", ...partPlan(200 * MAN, "kosei") }) },
    { id: "p200n", label: "200万＋増えた分を妻のNISAへ月4万", patch: (p) => ({ ...p, spWork: "employee", ...partPlan(200 * MAN, "kosei"), spNisaTsumitateM: 4 * MAN, spNisaEndAge: 60 }) },
  ],
};

// ── 4. 40代・中学受験 ──
const juku = { pre: 0, e13: 15_000, e46: 60_000, jh: 40_000, hs: 40_000, ronin: 0 };
const f04: Family = {
  id: "f04-chugaku-juken",
  title: "世帯年収1,000万、子ども2人とも中学受験したら、うちのお金は何歳で尽きる？",
  who: "都市部で小学生を育てている40代",
  plan: base(42, {
    spouseBirth: birthOf(40),
    spouseWork: "work",
    spWork: "employee",
    jobs: [job({ start: 22, end: 65, inc: 700 * MAN, raise: 1, sev: 1500 * MAN, sevAge: 65 })],
    spJobs: [job({ name: "妻の勤務先（時短）", start: 22, end: 60, inc: 300 * MAN, raise: 0.5, sev: 300 * MAN, sevAge: 60 })],
    selfPension: kosei(43, 700 * MAN),
    spousePension: kosei(38, 380 * MAN),
    useSpousePen: true,
    penStartA: 65,
    penStartB: 65,
    kids: [kid(10, 42, { name: "上の子" }), kid(7, 42, { name: "下の子" })],
    jukuM: juku,
    homeOwned: true,
    homePropType: "mansion",
    homeStructure: "rc",
    homeBuiltYear: 2019,
    homePurchasePrice: 5500 * MAN,
    useHomeLoan: true,
    hlStart: 35,
    hlBal: 4000 * MAN,
    hlTerm: 27,
    hlRate: 0.8,
    rentM: 3 * MAN,
    homeTaxY: 15 * MAN,
    livingM: 26 * MAN,
    specialY: 40 * MAN,
    cashBal: 800 * MAN,
    ...nisa(300 * MAN, 3 * MAN, 0, 60),
    spNisaTsumitateM: 2 * MAN,
    spNisaEndAge: 60,
  }),
  variants: [
    { id: "pub", label: "2人とも公立（大学から私立）", patch: (p) => ({ ...p, jukuM: { ...juku, e46: 20_000 }, kids: p.kids.map((k) => ({ ...k, s: { ...k.s, j: "pub" as const, h: "pub" as const, u: "pri" as const } })) }) },
    { id: "one", label: "上の子だけ中学から私立", patch: (p) => ({ ...p, kids: p.kids.map((k, i) => ({ ...k, s: i === 0 ? { ...k.s, j: "pri" as const, h: "pri" as const, u: "pri" as const } : { ...k.s, u: "pri" as const } })) }) },
    { id: "both", label: "2人とも中学から私立", patch: (p) => ({ ...p, kids: p.kids.map((k) => ({ ...k, s: { ...k.s, j: "pri" as const, h: "pri" as const, u: "pri" as const } })) }) },
    { id: "both-full", label: "2人とも私立＋妻がフルタイム（年収450万）", patch: (p) => ({ ...p, kids: p.kids.map((k) => ({ ...k, s: { ...k.s, j: "pri" as const, h: "pri" as const, u: "pri" as const } })), spJobs: [job({ name: "妻の勤務先", start: 22, end: 60, inc: 450 * MAN, raise: 1, sev: 500 * MAN, sevAge: 60 })] }) },
  ],
};

// ── 5. 30代後半・子なし共働き（DINKs）・サイドFIRE ──
const fireJobs = (quit: number): Partial<PlanInput> => ({
  jobs: [job({ start: 22, end: quit, inc: 650 * MAN, raise: 1.5, sev: quit < 60 ? 600 * MAN : 1500 * MAN, sevAge: quit })],
  spJobs: [job({ name: "妻の勤務先", start: 22, end: quit - 1, inc: 450 * MAN, raise: 1.5, sev: quit < 60 ? 400 * MAN : 1000 * MAN, sevAge: quit - 1 })],
  sideJobs: quit < 60 ? [{ name: "副業（ゆるく働く）", start: quit, end: 60, inc: 8 * 12 * MAN }] : [],
  spSideJobs: quit < 60 ? [{ name: "副業（ゆるく働く）", start: quit - 1, end: 59, inc: 8 * 12 * MAN }] : [],
});
const f05: Family = {
  id: "f05-side-fire",
  title: "子なし共働き・世帯年収1,100万。45歳でサイドFIREしても、100歳までお金はもつ？",
  who: "FIRE・サイドFIREに関心のある30代の共働き",
  note: "FIRE後は夫婦それぞれ副業で月8万（60歳まで）。厚生年金の加入期間は辞めた年齢までで計算",
  plan: base(37, {
    spouseBirth: birthOf(36),
    spouseWork: "work",
    spWork: "employee",
    ...fireJobs(60),
    selfPension: kosei(38, 700 * MAN),
    spousePension: kosei(38, 480 * MAN),
    useSpousePen: true,
    penStartA: 65,
    penStartB: 65,
    ...rent(14 * MAN),
    livingM: 25 * MAN,
    specialY: 60 * MAN,
    cashBal: 500 * MAN,
    ...nisa(1000 * MAN, 10 * MAN, 0, 60),
    spNisaBal: 1000 * MAN,
    spNisaTsumitateM: 10 * MAN,
    spNisaEndAge: 59,
  }),
  variants: [
    { id: "q60", label: "60歳まで働く", patch: (p) => p },
    { id: "q50", label: "50歳でサイドFIRE", patch: (p) => ({ ...p, ...fireJobs(50), selfPension: kosei(28, 700 * MAN), spousePension: kosei(27, 480 * MAN), nisaEndAge: 50, spNisaEndAge: 49 }) },
    { id: "q45", label: "45歳でサイドFIRE", patch: (p) => ({ ...p, ...fireJobs(45), selfPension: kosei(23, 680 * MAN), spousePension: kosei(22, 460 * MAN), nisaEndAge: 45, spNisaEndAge: 44 }) },
  ],
};

// ── 6. 30代・シングルマザー ──
const f06: Family = {
  id: "f06-single-mother",
  title: "シングルマザー・年収320万。子ども1人を大学まで行かせて、私の老後のお金は残る？",
  who: "ひとり親",
  note: "養育費は入れていない（入れる場合は「臨時収入」ではなく毎年の収入として考える）。児童扶養手当は入れていない",
  plan: base(36, {
    jobs: [job({ start: 22, end: 65, inc: 320 * MAN, raise: 1, sev: 400 * MAN, sevAge: 65 })],
    selfPension: kosei(43, 330 * MAN),
    penStartA: 65,
    kids: [kid(8, 36, { name: "子" })],
    ...rent(6.5 * MAN),
    livingM: 10 * MAN,
    specialY: 8 * MAN,
    cashBal: 150 * MAN,
    ...nisa(0, 1 * MAN, 0, 60),
    risk: { ...DEFAULT_PLAN.risk, who: "self", deathAge: 45, spouseSex: "female", livingRate: 70 },
  }),
  variants: [
    { id: "kokuritsu", label: "大学は国公立・自宅から", patch: (p) => p },
    { id: "shiritsu", label: "大学は私立文系", patch: (p) => ({ ...p, kids: p.kids.map((k) => ({ ...k, s: { ...k.s, u: "pri" as const } })) }) },
    { id: "shiritsu-ideco", label: "私立文系＋iDeCo月1万", patch: (p) => ({ ...p, kids: p.kids.map((k) => ({ ...k, s: { ...k.s, u: "pri" as const } })), saveDcM: 1 * MAN, dcJoinAge: 36, saveDcEndAge: 65 }) },
  ],
};

// ── 8. 45歳・独身・賃貸 ──
const f08: Family = {
  id: "f08-ohitorisama",
  title: "45歳・独身・賃貸、貯金200万。このまま100歳まで家賃を払い続けられる？",
  who: "おひとりさまの40〜50代",
  plan: base(45, {
    jobs: [job({ start: 22, end: 65, inc: 420 * MAN, raise: 0.5, sev: 500 * MAN, sevAge: 65 })],
    selfPension: kosei(43, 400 * MAN),
    penStartA: 65,
    ...rent(8 * MAN),
    livingM: 13 * MAN,
    specialY: 20 * MAN,
    cashBal: 200 * MAN,
    ...nisa(0, 2 * MAN, 0, 65),
  }),
  variants: [
    { id: "rent", label: "賃貸のまま・65歳で引退", patch: (p) => p },
    { id: "work70", label: "70歳まで働き、年金も70歳から", patch: (p) => ({ ...p, jobs: [job({ start: 22, end: 70, inc: 420 * MAN, raise: 0.5, sev: 500 * MAN, sevAge: 65 })], penStartA: 70, nisaEndAge: 70 }) },
    { id: "ideco", label: "70歳まで働く＋iDeCo月2万", patch: (p) => ({ ...p, jobs: [job({ start: 22, end: 70, inc: 420 * MAN, raise: 0.5, sev: 500 * MAN, sevAge: 65 })], penStartA: 70, nisaEndAge: 70, saveDcM: 2 * MAN, dcJoinAge: 45, saveDcEndAge: 65, dcStartAge: 70 }) },
  ],
};

// ── 9. 50歳・就職氷河期世代の夫婦 ──
const f09: Family = {
  id: "f09-hyogaki-ideco",
  title: "50歳・貯金500万の就職氷河期夫婦。iDeCoが月6.2万に増える今から、老後は間に合う？",
  who: "50代前半の就職氷河期世代",
  plan: base(50, {
    spouseBirth: birthOf(48),
    spouseWork: "work",
    spWork: "part",
    jobs: [job({ start: 24, end: 65, inc: 480 * MAN, raise: 0.5, sev: 600 * MAN, sevAge: 65 })],
    spJobs: [job({ name: "パート", start: 40, end: 60, inc: 110 * MAN, raise: 0 })],
    selfPension: kosei(41, 430 * MAN),
    spousePension: dependent(),
    useSpousePen: true,
    penStartA: 65,
    penStartB: 65,
    kids: [kid(17, 50, { name: "子", s: { u: "pri" } })],
    ...rent(9 * MAN),
    livingM: 21 * MAN,
    specialY: 25 * MAN,
    cashBal: 500 * MAN,
    ...nisa(0, 2 * MAN, 0, 65),
    dcType: "employee-none",
  }),
  variants: [
    { id: "base", label: "今のまま（65歳まで）", patch: (p) => p },
    { id: "ideco62", label: "iDeCo月6.2万（65歳まで）", patch: (p) => ({ ...p, saveDcM: 6.2 * MAN, dcJoinAge: 50, saveDcEndAge: 65, dcStartAge: 65 }) },
    { id: "work70", label: "iDeCo月6.2万＋70歳まで働き年金も70歳から", patch: (p) => ({ ...p, saveDcM: 6.2 * MAN, dcJoinAge: 50, saveDcEndAge: 70, dcStartAge: 70, jobs: [job({ start: 24, end: 70, inc: 480 * MAN, raise: 0.5, sev: 600 * MAN, sevAge: 65 })], selfPension: kosei(46, 430 * MAN), penStartA: 70 }) },
    { id: "wife", label: "70歳まで働く＋妻も厚生年金で年収200万（65歳まで）", patch: (p) => ({ ...p, jobs: [job({ start: 24, end: 70, inc: 480 * MAN, raise: 0.5, sev: 600 * MAN, sevAge: 65 })], selfPension: kosei(46, 430 * MAN), penStartA: 70, spWork: "employee", spJobs: [job({ name: "妻の勤務先", start: 48, end: 65, inc: 200 * MAN, raise: 0 })], spousePension: kosei(17, 200 * MAN) }) },
  ],
};

// ── 10. 58歳・退職金でローンを返すか ──
const f10: Family = {
  id: "f10-taishokukin",
  title: "58歳、退職金2,200万。住宅ローン残り800万を一括で返す？それとも運用に回す？",
  who: "定年が近い50代後半の会社員",
  note: "「運用に回す」は、手元の預金から1,000万円を今すぐ夫婦のNISAに移す形で置いた（退職金を受け取ったあとの積み増しは入れていない）",
  plan: base(58, {
    spouseBirth: birthOf(56),
    spouseWork: "work",
    spWork: "part",
    jobs: [job({ start: 22, end: 60, inc: 800 * MAN, raise: 0, sev: 2200 * MAN, sevAge: 60 }), job({ name: "再雇用", start: 60, end: 65, inc: 400 * MAN, raise: 0 })],
    spJobs: [job({ name: "パート", start: 45, end: 65, inc: 90 * MAN, raise: 0 })],
    selfPension: kosei(43, 650 * MAN),
    spousePension: dependent(),
    useSpousePen: true,
    penStartA: 65,
    penStartB: 65,
    homeOwned: true,
    homePropType: "house",
    homeStructure: "wood",
    homeBuiltYear: 2003,
    homePurchasePrice: 4500 * MAN,
    useHomeLoan: true,
    hlStart: 33,
    hlBal: 800 * MAN,
    hlTerm: 10,
    hlRate: 1.2,
    rentM: 1.5 * MAN,
    homeTaxY: 12 * MAN,
    livingM: 28 * MAN,
    specialY: 50 * MAN,
    cashBal: 1200 * MAN,
  }),
  variants: [
    { id: "keep", label: "ローンはそのまま", patch: (p) => p },
    { id: "payoff", label: "60歳で一括返済", patch: (p) => ({ ...p, hlPrepays: [{ age: 60, amount: 0, kind: "full" }] }) },
    { id: "nisa", label: "返さず、1,000万を夫婦のNISAへ", patch: (p) => ({ ...p, cashBal: 200 * MAN, ...nisa(500 * MAN, 0, 0, 65), spNisaBal: 500 * MAN }) },
  ],
};

// ── 11. 63歳・年金をいつから ──
const f11: Family = {
  id: "f11-nenkin-kurisage",
  title: "63歳、再雇用で年収420万。年金は65歳？70歳？在職老齢年金の基準が65万円になった今の答え",
  who: "60代前半",
  plan: base(63, {
    spouseBirth: birthOf(61),
    spouseWork: "work",
    spWork: "part",
    jobs: [job({ name: "再雇用", start: 60, end: 70, inc: 420 * MAN, raise: 0 })],
    spJobs: [job({ name: "パート", start: 50, end: 65, inc: 100 * MAN, raise: 0 })],
    selfPension: kosei(48, 560 * MAN),
    spousePension: dependent(),
    useSpousePen: true,
    penStartA: 65,
    penStartB: 65,
    homeOwned: true,
    homePropType: "house",
    homeStructure: "wood",
    homeBuiltYear: 1995,
    homePurchasePrice: 3500 * MAN,
    useHomeLoan: false,
    rentM: 1 * MAN,
    homeTaxY: 10 * MAN,
    livingM: 27 * MAN,
    specialY: 40 * MAN,
    cashBal: 1500 * MAN,
    ...nisa(1000 * MAN, 0, 0, 65),
  }),
  variants: [
    { id: "p65", label: "年金は65歳から", patch: (p) => p },
    { id: "p68", label: "年金は68歳から", patch: (p) => ({ ...p, penStartA: 68 }) },
    { id: "p70", label: "年金は70歳から", patch: (p) => ({ ...p, penStartA: 70 }) },
  ],
};

// ── 12. 年金暮らしの両親と相続 ──
const f12: Family = {
  id: "f12-oya-souzoku",
  title: "年金暮らしの両親、貯金4,000万と実家。相続税はかかる？父が先か母が先かで何が変わる？",
  who: "親の相続が気になる50代の子と、その親",
  note: "相続税は、遺産の分け方を法定相続分にした場合の概算。小規模宅地等の特例（自宅の土地を8割減）を使う前提",
  plan: base(78, {
    spouseBirth: birthOf(75),
    spouseWork: "none",
    spWork: "none",
    jobs: [],
    selfPension: { mode: "manual", category: "kosei", koseiYears: 40, koseiAvgIncome: 500 * MAN, kokuminMonths: 480, manualMonth: 18 * MAN },
    spousePension: { mode: "manual", category: "dependent", koseiYears: 0, koseiAvgIncome: 0, kokuminMonths: 480, manualMonth: 7 * MAN },
    useSpousePen: true,
    penStartA: 65,
    penStartB: 65,
    kids: [kid(52, 78, { name: "長男", s: { k: "none", e: "none", j: "none", h: "none", u: "none" } }), kid(49, 78, { name: "長女", s: { k: "none", e: "none", j: "none", h: "none", u: "none" } })],
    childAllowance: false,
    homeOwned: true,
    homePropType: "house",
    homeStructure: "wood",
    homeBuiltYear: 1990,
    homePurchasePrice: 5000 * MAN,
    homeLandRatio: 80,
    homeCurrentValueOverride: 3000 * MAN,
    useHomeLoan: false,
    rentM: 1 * MAN,
    homeTaxY: 12 * MAN,
    livingM: 25 * MAN,
    specialY: 30 * MAN,
    cashBal: 2500 * MAN,
    ...toku(1500 * MAN),
    inheritSet: { selfSharePct: 90, spouseMode: "legal", smallLand: true },
  }),
  variants: [
    { id: "base", label: "今のまま", patch: (p) => p },
    { id: "care", label: "父が85歳から施設（月20万）", patch: (p) => ({ ...p, careEvents: [{ startAge: 85, durationYears: 5, monthlyCost: 20 * MAN, label: "父の施設" }] }) },
  ],
};

// ── 14. 42歳・配当金を育てたい会社員 ──
const f14: Family = {
  id: "f14-haitou-100man",
  title: "NISAと特定口座で年間配当100万円。42歳の会社員は何歳で届く？税金でいくら違う？",
  who: "高配当株・配当生活に関心のある30〜40代",
  note: "配当利回りは年3.5%と仮置き（特定の銘柄は想定しない）。想定利回りは配当込みで年4%",
  plan: base(42, {
    spouseBirth: birthOf(40),
    spouseWork: "work",
    spWork: "employee",
    jobs: [job({ start: 22, end: 65, inc: 650 * MAN, raise: 1, sev: 1500 * MAN, sevAge: 65 })],
    spJobs: [job({ name: "妻の勤務先", start: 22, end: 60, inc: 380 * MAN, raise: 0.5, sev: 500 * MAN, sevAge: 60 })],
    selfPension: kosei(43, 650 * MAN),
    spousePension: kosei(38, 400 * MAN),
    useSpousePen: true,
    penStartA: 65,
    penStartB: 65,
    kids: [kid(10, 42, { name: "子" })],
    homeOwned: true,
    homePropType: "mansion",
    homeStructure: "rc",
    homeBuiltYear: 2016,
    homePurchasePrice: 4500 * MAN,
    useHomeLoan: true,
    hlStart: 32,
    hlBal: 3000 * MAN,
    hlTerm: 25,
    hlRate: 0.8,
    rentM: 2.5 * MAN,
    homeTaxY: 13 * MAN,
    livingM: 28 * MAN,
    specialY: 40 * MAN,
    cashBal: 400 * MAN,
    ...nisa(0, 0, 10 * MAN, 60),
    ...toku(300 * MAN),
  }),
  variants: [
    { id: "reinvest", label: "配当は再投資（受け取らない）", patch: (p) => p },
    { id: "take60", label: "60歳から配当を受け取る", patch: (p) => ({ ...p, divNisaY: 3.5, divTokuY: 3.5, divStartAge: 60 }) },
    { id: "take60-sp", label: "60歳から受け取る＋妻のNISAも月10万", patch: (p) => ({ ...p, divNisaY: 3.5, divTokuY: 3.5, spDivNisaY: 3.5, divStartAge: 60, spNisaGrowthM: 10 * MAN, spNisaEndAge: 58 }) },
  ],
};

export const FAMILIES: Family[] = [f02, f03, f09, f01, f04, f05, f06, f08, f10, f11, f12, f14];
