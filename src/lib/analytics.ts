import type { Application, Stage } from "@/lib/types";
import { STAGE_ORDER } from "@/lib/types";

export interface Kpis {
	total: number;
	disbursed: number;
	rejected: number;
	inPipeline: number;
	approvalRate: number;
	disbursedValue: number;
	avgTicket: number;
	avgTatHours: number;
	slaBreaches: number;
	exceptions: number;
	avgApprovedRoi: number;
	straightThroughPct: number;
}

export function kpis(apps: Application[], now: Date): Kpis {
	const disbursed = apps.filter((a) => a.stage === "disbursed");
	const rejected = apps.filter((a) => a.stage === "rejected");
	const decided = disbursed.length + rejected.length;
	const pipeline = apps.filter((a) => !["disbursed", "rejected", "withdrawn"].includes(a.stage));
	const value = disbursed.reduce((s, a) => s + a.offeredAmount, 0);
	const breaches = pipeline.filter((a) => new Date(a.slaDueAt).getTime() < now.getTime()).length;
	const stp = apps.filter((a) => a.decision !== null && a.decisionNote?.includes("Auto")).length;
	return {
		total: apps.length,
		disbursed: disbursed.length,
		rejected: rejected.length,
		inPipeline: pipeline.length,
		approvalRate: decided ? (disbursed.length / decided) * 100 : 0,
		disbursedValue: value,
		avgTicket: disbursed.length ? value / disbursed.length : 0,
		avgTatHours: disbursed.length ? disbursed.reduce((s, a) => s + a.tatHours, 0) / disbursed.length : 0,
		slaBreaches: breaches,
		exceptions: apps.filter((a) => !!a.stuckReason).length,
		avgApprovedRoi: disbursed.length ? disbursed.reduce((s, a) => s + a.interestRatePa, 0) / disbursed.length : 0,
		straightThroughPct: apps.length ? (stp / apps.length) * 100 : 0,
	};
}

/** Cumulative funnel: how many applications reached each stage or beyond. */
export function funnel(apps: Application[]) {
	const rank = (s: Stage) => STAGE_ORDER.indexOf(s);
	return STAGE_ORDER.map((stage) => {
		const reached = apps.filter((a) => {
			if (a.stage === "rejected" || a.stage === "withdrawn") {
				// terminal apps are credited with the furthest stage their timeline shows
				const deepest = a.timeline.reduce((m, e) => Math.max(m, rank(e.stage)), 0);
				return deepest >= rank(stage);
			}
			return rank(a.stage) >= rank(stage);
		}).length;
		return { stage, label: stage, count: reached };
	});
}

export function byDay(apps: Application[], days: number, now: Date) {
	const out: { date: string; received: number; disbursed: number; rejected: number; value: number }[] = [];
	for (let i = days - 1; i >= 0; i--) {
		const d = new Date(now.getTime() - i * 86400_000);
		const key = d.toISOString().slice(0, 10);
		const received = apps.filter((a) => a.createdAt.slice(0, 10) === key);
		const disb = apps.filter((a) => a.disbursedAt?.slice(0, 10) === key);
		out.push({
			date: key,
			received: received.length,
			disbursed: disb.length,
			rejected: received.filter((a) => a.stage === "rejected").length,
			value: disb.reduce((s, a) => s + a.offeredAmount, 0),
		});
	}
	return out;
}

export function groupCount<T extends string>(apps: Application[], key: (a: Application) => T) {
	const m = new Map<T, number>();
	apps.forEach((a) => m.set(key(a), (m.get(key(a)) || 0) + 1));
	return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export function bandPerformance(apps: Application[]) {
	return (["A", "B", "C", "D"] as const).map((band) => {
		const inBand = apps.filter((a) => a.riskBand === band);
		const disb = inBand.filter((a) => a.stage === "disbursed");
		const rej = inBand.filter((a) => a.stage === "rejected");
		return {
			band,
			applications: inBand.length,
			approvalRate: disb.length + rej.length ? (disb.length / (disb.length + rej.length)) * 100 : 0,
			avgPd: inBand.length ? inBand.reduce((s, a) => s + a.pdPct, 0) / inBand.length : 0,
			avgRoi: disb.length ? disb.reduce((s, a) => s + a.interestRatePa, 0) / disb.length : 0,
			value: disb.reduce((s, a) => s + a.offeredAmount, 0),
		};
	});
}

export function stageAging(apps: Application[], now: Date) {
	const pipeline = apps.filter((a) => !["disbursed", "rejected", "withdrawn"].includes(a.stage));
	return STAGE_ORDER.filter((s) => s !== "disbursed").map((stage) => {
		const inStage = pipeline.filter((a) => a.stage === stage);
		const aged = inStage.map((a) => (now.getTime() - new Date(a.updatedAt).getTime()) / 3600_000);
		return {
			stage,
			count: inStage.length,
			avgHours: aged.length ? aged.reduce((s, h) => s + h, 0) / aged.length : 0,
			breaches: inStage.filter((a) => new Date(a.slaDueAt).getTime() < now.getTime()).length,
		};
	});
}

/* ------------------------------------------------------------------ */
/* Policy simulation                                                   */
/* ------------------------------------------------------------------ */

export interface PolicyKnobs {
	minBureauScore: number;
	maxFoirPct: number;
	minMonthlyIncome: number;
	maxEnquiries3m: number;
	maxDpd30Plus: number;
	allowThinFile: boolean;
	allowWrittenOff: boolean;
	autoApproveBands: string[];
}

/** The rules the seeded dataset was generated under — the baseline to compare against. */
export const CURRENT_POLICY: PolicyKnobs = {
	minBureauScore: 650,
	maxFoirPct: 50,
	minMonthlyIncome: 18000,
	maxEnquiries3m: 4,
	maxDpd30Plus: 2,
	allowThinFile: true,
	allowWrittenOff: false,
	autoApproveBands: ["A", "B"],
};

export function passesPolicy(a: Application, p: PolicyKnobs): boolean {
	if (a.bureau.thin) {
		if (!p.allowThinFile) return false;
	} else if (a.bureau.score < p.minBureauScore) return false;
	if (a.foirPct > p.maxFoirPct) return false;
	if (a.applicant.monthlyIncome < p.minMonthlyIncome) return false;
	if (a.bureau.enquiries3m > p.maxEnquiries3m) return false;
	if (a.bureau.dpd30Plus12m > p.maxDpd30Plus) return false;
	if (a.bureau.writtenOff && !p.allowWrittenOff) return false;
	return true;
}

export interface SimResult {
	eligible: number;
	eligibleRate: number;
	autoApproved: number;
	manualReview: number;
	declined: number;
	bookValue: number;
	expectedLoss: number;
	lossRatePct: number;
	avgApr: number;
	avgPd: number;
	bandMix: { band: string; count: number }[];
}

/**
 * Re-runs the rule set over the whole sample. Because the dataset carries the raw
 * inputs (bureau, FOIR, income, enquiries, DPD) rather than just the outcome, a
 * threshold change can be replayed honestly instead of guessed at.
 */
export function simulate(apps: Application[], p: PolicyKnobs): SimResult {
	const considered = apps.filter((a) => a.stage !== "withdrawn");
	const eligible = considered.filter((a) => passesPolicy(a, p));
	const auto = eligible.filter((a) => p.autoApproveBands.includes(a.riskBand));
	const bookValue = eligible.reduce((s, a) => s + a.offeredAmount, 0);
	const expectedLoss = eligible.reduce((s, a) => s + (a.offeredAmount * a.pdPct) / 100, 0);
	return {
		eligible: eligible.length,
		eligibleRate: considered.length ? (eligible.length / considered.length) * 100 : 0,
		autoApproved: auto.length,
		manualReview: eligible.length - auto.length,
		declined: considered.length - eligible.length,
		bookValue,
		expectedLoss,
		lossRatePct: bookValue ? (expectedLoss / bookValue) * 100 : 0,
		avgApr: eligible.length ? eligible.reduce((s, a) => s + a.interestRatePa, 0) / eligible.length : 0,
		avgPd: eligible.length ? eligible.reduce((s, a) => s + a.pdPct, 0) / eligible.length : 0,
		bandMix: (["A", "B", "C", "D"] as const).map((band) => ({ band, count: eligible.filter((a) => a.riskBand === band).length })),
	};
}
