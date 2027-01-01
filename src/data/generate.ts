import type {
	Application,
	BankAnalysis,
	Bureau,
	CheckResult,
	DocumentItem,
	PolicyRule,
	RiskBand,
	Stage,
	TimelineEvent,
} from "@/lib/types";

/** Deterministic PRNG so server and client render identical data. */
function mulberry32(seed: number) {
	let a = seed >>> 0;
	return function () {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const rand = mulberry32(20260101);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const int = (lo: number, hi: number) => Math.floor(lo + rand() * (hi - lo + 1));
const chance = (p: number) => rand() < p;

const FIRST_M = ["Rohit", "Arjun", "Vikram", "Sandeep", "Imran", "Karthik", "Manish", "Aditya", "Rahul", "Suresh", "Nitin", "Faisal", "Gaurav", "Pranav", "Deepak", "Yogesh", "Anand", "Varun", "Harsh", "Siddharth"];
const FIRST_F = ["Priya", "Anjali", "Sneha", "Meera", "Kavya", "Divya", "Pooja", "Ritu", "Shreya", "Neha", "Aarti", "Swati", "Nisha", "Fatima", "Lakshmi", "Tanvi", "Ishita", "Rupa"];
const LAST = ["Sharma", "Verma", "Patel", "Reddy", "Nair", "Iyer", "Singh", "Gupta", "Joshi", "Desai", "Kulkarni", "Mehta", "Chauhan", "Pillai", "Banerjee", "Das", "Khan", "Rao", "Shetty", "Yadav"];

const CITIES: [string, string][] = [
	["Mumbai", "Maharashtra"], ["Pune", "Maharashtra"], ["Nagpur", "Maharashtra"],
	["Bengaluru", "Karnataka"], ["Mysuru", "Karnataka"],
	["Hyderabad", "Telangana"], ["Chennai", "Tamil Nadu"], ["Coimbatore", "Tamil Nadu"],
	["Delhi", "Delhi"], ["Gurugram", "Haryana"], ["Noida", "Uttar Pradesh"], ["Lucknow", "Uttar Pradesh"],
	["Jaipur", "Rajasthan"], ["Ahmedabad", "Gujarat"], ["Surat", "Gujarat"],
	["Kolkata", "West Bengal"], ["Bhopal", "Madhya Pradesh"], ["Patna", "Bihar"], ["Kochi", "Kerala"],
];

const EMPLOYERS_SAL = ["Infosys Ltd", "TCS Ltd", "Wipro Ltd", "HDFC Bank", "Reliance Retail", "Flipkart India", "Tech Mahindra", "Accenture India", "Hinduja Global", "Maruti Suzuki"];
const EMPLOYERS_SE = ["Self — Kirana retail", "Self — Textile trading", "Self — Auto workshop", "Self — Catering", "Self — Electrical contracts"];
const EMPLOYERS_GIG = ["Swiggy partner", "Zomato partner", "Uber driver-partner", "Ola driver-partner", "Urban Company pro", "Amazon Flex"];

const BANKS = ["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank", "Kotak Mahindra", "Bank of Baroda", "Union Bank", "IndusInd Bank"];
const PRODUCTS = ["QuickCash 30D", "QuickCash 60D", "SalaryAdvance 90D", "FlexiPay 120D"];
const CHANNELS = ["Android App — Organic", "Android App — Paid (Google)", "Android App — Referral", "Partner API — Paytm", "Partner API — Cred"];
const LENDERS = ["Finserv (own book)", "Northern Arc (co-lend)", "Vivriti Capital (co-lend)", "Credit Saison (co-lend)"];
const APP_VERSIONS = ["4.8.2", "4.8.1", "4.7.9", "4.9.0-beta"];

const CREDIT_OFFICERS = ["Ananya Rao", "Vikas Menon", "Shruti Jain", "Nikhil Bose", "Rehan Qureshi", "Pooja Shetty"];
const OPS_OFFICERS = ["Ops — Tarun K", "Ops — Meghna D", "Ops — Salim A", "Ops — Jyoti N"];

const REJECTION_REASONS = [
	"Bureau score below cut-off",
	"FOIR above policy limit",
	"Negative bureau — write-off / settled",
	"KYC name mismatch unresolved",
	"Income below minimum threshold",
	"Bank statement — insufficient salary credits",
	"Fraud flag — device / velocity",
	"Negative geography / pin code",
	"Multiple recent enquiries (credit hungry)",
	"Employer in negative list",
];

const STUCK_REASONS = [
	"Penny-drop bank verification failed",
	"e-NACH mandate registration failed",
	"DigiLocker Aadhaar fetch timed out",
	"e-Sign OTP not completed by customer",
	"Bureau vendor timeout — retry pending",
	"Selfie / liveness mismatch",
	"Customer did not upload bank statement",
	"Lender API rejected disbursal payload",
];

const FRAUD_FLAGS = [
	"Device fingerprint seen on 4 other applications",
	"PAN used on a previously rejected application",
	"GPS location differs from stated city",
	"Rooted / emulator device detected",
	"Velocity — 3 applications in 24h from same IP",
];

const hrs = (d: Date, h: number) => new Date(d.getTime() + h * 3600_000);
const iso = (d: Date) => d.toISOString();

const NOW = new Date("2026-12-31T11:30:00.000Z");

function panFor(name: string, n: number) {
	const a = name.replace(/[^A-Za-z]/g, "").toUpperCase();
	return `${a.slice(0, 3).padEnd(3, "X")}P${a.slice(3, 4) || "K"}${String(1000 + (n % 9000))}${String.fromCharCode(65 + (n % 26))}`;
}

function bandOf(score: number): RiskBand {
	if (score >= 78) return "A";
	if (score >= 62) return "B";
	if (score >= 46) return "C";
	return "D";
}

function makeBureau(): Bureau {
	const thin = chance(0.14);
	const score = thin ? 0 : int(560, 830);
	return {
		vendor: pick(["CIBIL", "CRIF", "Experian"] as const),
		score,
		enquiries3m: Math.floor(Math.pow(rand(), 1.8) * 10),
		activeLoans: int(0, 6),
		totalExposure: int(0, 14) * 25000,
		dpd30Plus12m: chance(0.22) ? int(1, 4) : 0,
		writtenOff: chance(0.05),
		oldestTradelineMonths: thin ? int(0, 6) : int(8, 140),
		thin,
	};
}

function makeBank(income: number): BankAnalysis {
	const credit = Math.round(income * (0.85 + rand() * 0.5));
	return {
		accountType: pick(["Savings", "Salary", "Current"]),
		bank: pick(BANKS),
		monthsAnalysed: pick([3, 6, 6, 6, 12]),
		avgMonthlyCredit: credit,
		avgMonthlyDebit: Math.round(credit * (0.7 + rand() * 0.28)),
		avgBalance: Math.round(income * (0.08 + rand() * 0.6)),
		salaryCreditsDetected: chance(0.78) ? int(3, 6) : int(0, 2),
		bouncedCheques: chance(0.18) ? int(1, 3) : 0,
		existingEmiOutflow: chance(0.6) ? int(2, 30) * 500 : 0,
		gamblingTxnFlags: chance(0.08) ? int(1, 12) : 0,
		inflowStability: Math.round(40 + rand() * 59),
	};
}

function makeKyc(nameMismatch: boolean, pending: boolean): CheckResult[] {
	return [
		{ id: "aadhaar", label: "Aadhaar — DigiLocker", status: pending ? "pending" : "pass", detail: pending ? "Awaiting customer consent on DigiLocker" : "XXXX XXXX 4412 · fetched from DigiLocker" },
		{ id: "pan", label: "PAN — NSDL verification", status: "pass", detail: "Active, linked to Aadhaar" },
		{ id: "name", label: "Name match (PAN vs bank)", status: nameMismatch ? "fail" : "pass", detail: nameMismatch ? "Fuzzy match 71% — below 85% threshold" : "Exact match" },
		{ id: "liveness", label: "Selfie liveness & face match", status: chance(0.9) ? "pass" : "warn", detail: "Face match 93.4%" },
		{ id: "address", label: "Address — geo vs Aadhaar", status: chance(0.86) ? "pass" : "warn", detail: "Within 18 km of Aadhaar address" },
		{ id: "pennydrop", label: "Bank account — penny drop", status: chance(0.88) ? "pass" : "fail", detail: "₹1 credited, beneficiary name returned" },
	];
}

function makePolicy(b: Bureau, foir: number, income: number, age: number): PolicyRule[] {
	return [
		{ code: "P01", label: "Minimum bureau score", status: b.thin ? "warn" : b.score >= 650 ? "pass" : "fail", observed: b.thin ? "Thin file" : String(b.score), threshold: "≥ 650", hard: true },
		{ code: "P02", label: "FOIR ceiling", status: foir <= 50 ? "pass" : foir <= 60 ? "warn" : "fail", observed: `${foir}%`, threshold: "≤ 50%", hard: true },
		{ code: "P03", label: "Minimum monthly income", status: income >= 18000 ? "pass" : "fail", observed: `₹${income.toLocaleString("en-IN")}`, threshold: "≥ ₹18,000", hard: true },
		{ code: "P04", label: "Applicant age", status: age >= 21 && age <= 58 ? "pass" : "fail", observed: `${age} yrs`, threshold: "21 – 58", hard: true },
		{ code: "P05", label: "Bureau enquiries (3m)", status: b.enquiries3m <= 4 ? "pass" : b.enquiries3m <= 6 ? "warn" : "fail", observed: String(b.enquiries3m), threshold: "≤ 4", hard: false },
		{ code: "P06", label: "No write-off / settled", status: b.writtenOff ? "fail" : "pass", observed: b.writtenOff ? "Write-off reported" : "Clean", threshold: "None", hard: true },
		{ code: "P07", label: "DPD 30+ in last 12m", status: b.dpd30Plus12m === 0 ? "pass" : b.dpd30Plus12m <= 2 ? "warn" : "fail", observed: `${b.dpd30Plus12m} instance(s)`, threshold: "0", hard: false },
	];
}

function makeDocs(created: Date): DocumentItem[] {
	const d: DocumentItem[] = [
		{ name: "Aadhaar XML (DigiLocker)", type: "KYC", status: "verified", uploadedAt: iso(hrs(created, 0.2)) },
		{ name: "PAN card image", type: "KYC", status: "verified", uploadedAt: iso(hrs(created, 0.3)) },
		{ name: "Selfie / liveness capture", type: "KYC", status: "verified", uploadedAt: iso(hrs(created, 0.4)) },
		{ name: "Bank statement (6 months)", type: "Income", status: chance(0.85) ? "verified" : "pending", uploadedAt: iso(hrs(created, 1.1)) },
	];
	if (chance(0.5)) d.push({ name: "Salary slip — latest", type: "Income", status: chance(0.8) ? "verified" : "pending", uploadedAt: iso(hrs(created, 1.4)) });
	if (chance(0.3)) d.push({ name: "Employment ID card", type: "Employment", status: chance(0.7) ? "verified" : "rejected", uploadedAt: iso(hrs(created, 1.6)) });
	return d;
}

/** Stage mix tuned to a live pipeline: most applications are already terminal. */
function drawStage(): Stage {
	const r = rand();
	if (r < 0.3) return "disbursed";
	if (r < 0.56) return "rejected";
	if (r < 0.61) return "withdrawn";
	if (r < 0.7) return "credit_review";
	if (r < 0.77) return "bank_analysis";
	if (r < 0.83) return "kyc";
	if (r < 0.87) return "bureau";
	if (r < 0.93) return "sanction";
	if (r < 0.97) return "disbursal";
	return "lead";
}

function buildTimeline(app: Application, created: Date): TimelineEvent[] {
	const t: TimelineEvent[] = [];
	const idx = ["lead", "kyc", "bureau", "bank_analysis", "credit_review", "sanction", "disbursal", "disbursed"].indexOf(app.stage);
	const reached = idx === -1 ? int(2, 5) : idx;
	let cursor = 0;
	const push = (stage: Stage, actor: string, action: string, note?: string) => {
		cursor += 0.4 + rand() * 6;
		t.push({ at: iso(hrs(created, cursor)), stage, actor, action, note });
	};
	push("lead", `${app.applicant.name} (app)`, "Application started", `${app.channel} · app v${app.appVersion}`);
	if (reached >= 1) push("kyc", "KYC engine", "Aadhaar fetched via DigiLocker", "PAN verified against NSDL");
	if (reached >= 2) push("bureau", `${app.bureau.vendor} API`, "Bureau report pulled", app.bureau.thin ? "Thin file — no score returned" : `Score ${app.bureau.score}`);
	if (reached >= 3) push("bank_analysis", "Account Aggregator", "Bank statement analysed", `${app.bank.monthsAnalysed} months · ${app.bank.bank}`);
	if (reached >= 4) push("credit_review", "Decision engine", "Policy rules evaluated", `Risk band ${app.riskBand} · PD ${app.pdPct}%`);
	if (app.decision === "approve") push("sanction", app.decidedBy || "Credit", "Approved", `₹${app.offeredAmount.toLocaleString("en-IN")} for ${app.offeredTenureDays} days`);
	if (app.decision === "reject") push("rejected", app.decidedBy || "Credit", "Rejected", app.rejectionReason);
	if (reached >= 5 && app.decision === "approve") push("sanction", `${app.applicant.name} (app)`, "Sanction letter e-signed", "Aadhaar e-Sign · NACH mandate registered");
	if (reached >= 6) push("disbursal", "Disbursal service", "Queued in payout batch", app.lender);
	if (app.stage === "disbursed") push("disbursed", "Disbursal service", "Amount disbursed", `UTR ${app.utr}`);
	if (app.stage === "withdrawn") push("withdrawn", `${app.applicant.name} (app)`, "Application abandoned", "No activity for 72 hours");
	if (app.stuckReason) push(app.stage, "System", "Exception raised", app.stuckReason);
	return t;
}

/** Give a declined application a reason that matches the rule it actually failed. */
function reasonFor(policy: PolicyRule[], b: Bureau, bank: BankAnalysis, fraud: string[]): string {
	if (fraud.length) return "Fraud flag — device / velocity";
	const failed = policy.find((r) => r.status === "fail");
	if (failed) {
		switch (failed.code) {
			case "P01":
				return "Bureau score below cut-off";
			case "P02":
				return "FOIR above policy limit";
			case "P03":
				return "Income below minimum threshold";
			case "P04":
				return "Applicant outside permitted age band";
			case "P05":
				return "Multiple recent enquiries (credit hungry)";
			case "P06":
				return "Negative bureau — write-off / settled";
			case "P07":
				return "Adverse repayment history (DPD 30+)";
		}
	}
	if (bank.salaryCreditsDetected < 3) return "Bank statement — insufficient salary credits";
	if (b.writtenOff) return "Negative bureau — write-off / settled";
	return pick(REJECTION_REASONS);
}

function makeApplication(n: number): Application {
	const gender = chance(0.62) ? "M" : "F";
	const name = `${gender === "M" ? pick(FIRST_M) : pick(FIRST_F)} ${pick(LAST)}`;
	const [city, state] = pick(CITIES);
	const employment = (() => {
		const r = rand();
		return r < 0.56 ? "Salaried" : r < 0.8 ? "Gig worker" : "Self-employed";
	})() as "Salaried" | "Self-employed" | "Gig worker";
	const income = employment === "Salaried" ? int(22, 120) * 1000 : employment === "Gig worker" ? int(16, 45) * 1000 : int(25, 150) * 1000;
	const age = int(21, 56);

	const ageDays = Math.floor(Math.pow(rand(), 1.4) * 30);
	const created = new Date(NOW.getTime() - ageDays * 86400_000 - int(0, 23) * 3600_000 - int(0, 59) * 60_000);

	const bureau = makeBureau();
	const bank = makeBank(income);
	const product = pick(PRODUCTS);
	const tenure = product.includes("30D") ? 30 : product.includes("60D") ? 60 : product.includes("90D") ? 90 : 120;
	const instalments = Math.max(1, Math.round(tenure / 30));

	/*
	 * Customers ask for what they think they can repay, so the ticket is derived from
	 * income and tenure rather than drawn at random. Targeting a FOIR spread of roughly
	 * 18–72% puts most applicants inside the 50% policy ceiling and leaves a realistic
	 * tail outside it — which is what makes the rejection mix and the policy simulator
	 * behave like the real book.
	 */
	const targetFoir = int(18, 72);
	const roomForNewEmi = Math.max(2500, (income * targetFoir) / 100 - bank.existingEmiOutflow);
	const requestedAmount = Math.min(
		300000,
		Math.max(5000, Math.round(((roomForNewEmi * instalments) / 1.05) / 5000) * 5000),
	);

	const emiEstimate = Math.round((requestedAmount * 1.05) / instalments);
	const foir = Math.min(99, Math.round(((bank.existingEmiOutflow + emiEstimate) / income) * 100));

	// Composite risk score — the same inputs an underwriter reads on screen.
	let score = 50;
	if (!bureau.thin) score += Math.round((bureau.score - 650) / 6);
	else score -= 12;
	score -= Math.max(0, foir - 45) * 0.8;
	score -= bureau.dpd30Plus12m * 6;
	score -= bureau.writtenOff ? 22 : 0;
	score -= Math.max(0, bureau.enquiries3m - 4) * 3;
	score += bank.salaryCreditsDetected >= 3 ? 8 : -6;
	score -= bank.bouncedCheques * 4;
	score -= bank.gamblingTxnFlags > 0 ? 9 : 0;
	score += (bank.inflowStability - 60) * 0.12;
	score = Math.max(5, Math.min(97, Math.round(score)));

	const band = bandOf(score);
	const pdPct = Math.round((100 - score) * 0.22 * 10) / 10;

	const stage = drawStage();
	const nameMismatch = chance(0.07);
	const kyc = makeKyc(nameMismatch, stage === "kyc" && chance(0.5));
	const policy = makePolicy(bureau, foir, income, age);

	const fraudFlags: string[] = [];
	if (chance(0.09)) fraudFlags.push(pick(FRAUD_FLAGS));
	if (chance(0.03)) fraudFlags.push(pick(FRAUD_FLAGS));

	const roi = band === "A" ? 18 + rand() * 4 : band === "B" ? 22 + rand() * 4 : band === "C" ? 26 + rand() * 6 : 32 + rand() * 4;
	const haircut = band === "A" ? 1 : band === "B" ? 0.9 : band === "C" ? 0.7 : 0.5;
	const offered = Math.round((requestedAmount * haircut) / 1000) * 1000;

	const terminal = stage === "disbursed" || stage === "rejected";
	const decision = stage === "rejected" ? "reject" : ["sanction", "disbursal", "disbursed"].includes(stage) ? "approve" : null;
	const decidedBy = decision ? pick(CREDIT_OFFICERS) : undefined;

	const slaHours = { high: 4, medium: 8, low: 24 } as const;
	const priority = fraudFlags.length > 0 || requestedAmount >= 200000 ? "high" : band === "D" ? "high" : chance(0.4) ? "medium" : "low";

	const tat = terminal ? Math.round((2 + rand() * 40) * 10) / 10 : Math.round(((NOW.getTime() - created.getTime()) / 3600_000) * 10) / 10;

	const stuck = !terminal && stage !== "withdrawn" && chance(0.3) ? pick(STUCK_REASONS) : undefined;

	const app: Application = {
		id: `FS-${String(100000 + n)}`,
		createdAt: iso(created),
		updatedAt: iso(hrs(created, Math.min(tat, 60))),
		stage,
		subStatus: stuck ? "Exception — action needed" : terminal ? "Closed" : "In progress",
		applicant: {
			name,
			gender,
			age,
			phone: `+91 ${int(70, 99)}${int(10000000, 99999999)}`.slice(0, 15),
			email: `${name.split(" ")[0].toLowerCase()}.${name.split(" ")[1].toLowerCase()}${n % 97}@example.com`,
			pan: panFor(name, n),
			city,
			state,
			employment,
			employer: employment === "Salaried" ? pick(EMPLOYERS_SAL) : employment === "Gig worker" ? pick(EMPLOYERS_GIG) : pick(EMPLOYERS_SE),
			monthlyIncome: income,
		},
		product,
		channel: pick(CHANNELS),
		appVersion: pick(APP_VERSIONS),
		requestedAmount,
		requestedTenureDays: tenure,
		offeredAmount: decision === "approve" ? offered : offered,
		offeredTenureDays: tenure,
		interestRatePa: Math.round(roi * 10) / 10,
		processingFeePct: band === "A" ? 2 : band === "B" ? 2.5 : 3,
		bureau,
		bank,
		kycChecks: kyc,
		policyRules: policy,
		documents: makeDocs(created),
		riskScore: score,
		riskBand: band,
		pdPct,
		foirPct: foir,
		fraudFlags,
		assignedTo: ["kyc", "bureau", "bank_analysis", "disbursal"].includes(stage) ? pick(OPS_OFFICERS) : pick(CREDIT_OFFICERS),
		slaDueAt: iso(hrs(created, slaHours[priority as "high" | "medium" | "low"])),
		priority,
		rejectionReason: stage === "rejected" ? reasonFor(policy, bureau, bank, fraudFlags) : undefined,
		stuckReason: stuck,
		decision,
		decidedBy,
		decidedAt: decision ? iso(hrs(created, Math.min(tat, 36))) : undefined,
		decisionNote: decision === "reject" ? "Auto-declined by policy engine" : decision === "approve" ? "Within policy — approved at offered terms" : undefined,
		disbursedAt: stage === "disbursed" ? iso(hrs(created, tat)) : undefined,
		utr: stage === "disbursed" ? `UTR${int(100000000000, 999999999999)}` : undefined,
		lender: pick(LENDERS),
		timeline: [],
		tatHours: tat,
	};

	app.timeline = buildTimeline(app, created);
	return app;
}

export const SAMPLE_SIZE = 2400;
export const WINDOW_DAYS = 30;

/** The volume the brief specifies: ~5,000 applications a day. */
export const PRODUCTION_PER_DAY = 5000;

/**
 * The browser holds a statistically representative sample, not the whole book —
 * 150,000 rows a month cannot be filtered client-side. Every sampled record is worth
 * SAMPLE_SCALE real applications, so any count or value can be lifted to production
 * scale by one multiplication. Because every figure scales by the same factor, the
 * funnel, the KPIs and the trend all stay consistent with each other.
 */
export const SAMPLE_SCALE = (PRODUCTION_PER_DAY * WINDOW_DAYS) / SAMPLE_SIZE;

export const APPLICATIONS: Application[] = Array.from({ length: SAMPLE_SIZE }, (_, i) => makeApplication(i + 1));

export const DATASET_NOTE = `${SAMPLE_SIZE.toLocaleString("en-IN")} synthetic applications over ${WINDOW_DAYS} days — a 1-in-${Math.round(SAMPLE_SCALE)} sample of the ~${PRODUCTION_PER_DAY.toLocaleString("en-IN")}/day production volume, fixed seed.`;

export const TODAY = NOW;
