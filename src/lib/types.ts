export type Stage =
	| "lead"
	| "kyc"
	| "bureau"
	| "bank_analysis"
	| "credit_review"
	| "sanction"
	| "disbursal"
	| "disbursed"
	| "rejected"
	| "withdrawn";

export const STAGE_ORDER: Stage[] = [
	"lead",
	"kyc",
	"bureau",
	"bank_analysis",
	"credit_review",
	"sanction",
	"disbursal",
	"disbursed",
];

export const STAGE_LABEL: Record<Stage, string> = {
	lead: "Lead captured",
	kyc: "KYC & identity",
	bureau: "Bureau pull",
	bank_analysis: "Bank analysis",
	credit_review: "Credit review",
	sanction: "Sanction & e-sign",
	disbursal: "Disbursal",
	disbursed: "Disbursed",
	rejected: "Rejected",
	withdrawn: "Withdrawn",
};

export type RiskBand = "A" | "B" | "C" | "D";
export type Decision = "approve" | "reject" | "refer" | null;

export interface CheckResult {
	id: string;
	label: string;
	status: "pass" | "fail" | "warn" | "pending";
	detail: string;
}

export interface PolicyRule {
	code: string;
	label: string;
	status: "pass" | "fail" | "warn";
	observed: string;
	threshold: string;
	hard: boolean;
}

export interface TimelineEvent {
	at: string;
	stage: Stage;
	actor: string;
	action: string;
	note?: string;
}

export interface BankAnalysis {
	accountType: string;
	bank: string;
	monthsAnalysed: number;
	avgMonthlyCredit: number;
	avgMonthlyDebit: number;
	avgBalance: number;
	salaryCreditsDetected: number;
	bouncedCheques: number;
	existingEmiOutflow: number;
	gamblingTxnFlags: number;
	inflowStability: number;
}

export interface Bureau {
	vendor: "CIBIL" | "CRIF" | "Experian";
	score: number;
	enquiries3m: number;
	activeLoans: number;
	totalExposure: number;
	dpd30Plus12m: number;
	writtenOff: boolean;
	oldestTradelineMonths: number;
	thin: boolean;
}

export interface Applicant {
	name: string;
	gender: "M" | "F";
	age: number;
	phone: string;
	email: string;
	pan: string;
	city: string;
	state: string;
	employment: "Salaried" | "Self-employed" | "Gig worker";
	employer: string;
	monthlyIncome: number;
}

export interface DocumentItem {
	name: string;
	type: string;
	status: "verified" | "pending" | "rejected";
	uploadedAt: string;
}

export interface Application {
	id: string;
	createdAt: string;
	updatedAt: string;
	stage: Stage;
	subStatus: string;
	applicant: Applicant;
	product: string;
	channel: string;
	appVersion: string;
	requestedAmount: number;
	requestedTenureDays: number;
	offeredAmount: number;
	offeredTenureDays: number;
	interestRatePa: number;
	processingFeePct: number;
	bureau: Bureau;
	bank: BankAnalysis;
	kycChecks: CheckResult[];
	policyRules: PolicyRule[];
	documents: DocumentItem[];
	riskScore: number;
	riskBand: RiskBand;
	pdPct: number;
	foirPct: number;
	fraudFlags: string[];
	assignedTo: string;
	slaDueAt: string;
	priority: "high" | "medium" | "low";
	rejectionReason?: string;
	stuckReason?: string;
	decision: Decision;
	decidedBy?: string;
	decidedAt?: string;
	decisionNote?: string;
	disbursedAt?: string;
	utr?: string;
	lender: string;
	timeline: TimelineEvent[];
	tatHours: number;
}

export type Role = "credit" | "operations" | "management";
