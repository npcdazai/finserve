"use client";

import { BandBadge, Button, Card, Empty, PageHeader, Pill, Progress, StageBadge, StatusDot } from "@/components/ui";
import { inr, pct } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Application } from "@/lib/types";
import {
	AlertTriangle,
	ArrowRight,
	CheckCircle2,
	Gauge,
	Keyboard,
	ShieldCheck,
	SkipForward,
	Timer,
	Wallet,
	XCircle,
	Zap,
} from "lucide-react";
import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useState } from "react";

/**
 * Rapid decisioning cockpit.
 *
 * At ~5,000 applications a day the bottleneck is not the data, it is the number of
 * clicks and page loads per decision. This screen removes both: one application fills
 * the screen, the evidence an underwriter actually reads is pre-summarised, and a
 * decision is a single keystroke that auto-advances to the next file.
 */
export default function ReviewPage() {
	const { apps, now, decide, notify } = useStore();
	const [i, setI] = useState(0);
	const [skipped, setSkipped] = useState<string[]>([]);
	const [session, setSession] = useState({ approved: 0, rejected: 0, referred: 0, startedAt: Date.now() });

	const queue = useMemo(
		() =>
			apps
				.filter((a) => a.stage === "credit_review" && !skipped.includes(a.id))
				.sort((a, b) => new Date(a.slaDueAt).getTime() - new Date(b.slaDueAt).getTime()),
		[apps, skipped],
	);

	const a: Application | undefined = queue[Math.min(i, Math.max(0, queue.length - 1))];

	const hardFails = useMemo(() => a?.policyRules.filter((r) => r.hard && r.status === "fail") ?? [], [a]);
	const warns = useMemo(() => a?.policyRules.filter((r) => r.status === "warn") ?? [], [a]);

	/** The engine's own call, so the analyst is confirming or overruling rather than starting cold. */
	const recommendation = useMemo(() => {
		if (!a) return null;
		if (hardFails.length > 0) return { verdict: "reject" as const, why: `${hardFails.length} hard policy breach: ${hardFails.map((h) => h.label).join(", ")}` };
		if (a.fraudFlags.length > 0) return { verdict: "refer" as const, why: "Fraud / device signals need a second pair of eyes" };
		if (a.riskBand === "A" || a.riskBand === "B") return { verdict: "approve" as const, why: `Band ${a.riskBand}, all hard rules pass, FOIR ${a.foirPct}%` };
		if (a.riskBand === "C") return { verdict: "refer" as const, why: "Band C — approve only with a haircut or stronger bank signals" };
		return { verdict: "reject" as const, why: `Band D, PD ${a.pdPct}% — outside appetite at any price` };
	}, [a, hardFails]);

	const act = useCallback(
		(d: "approve" | "reject" | "refer") => {
			if (!a) return;
			const note =
				d === "approve"
					? `Rapid review — ${recommendation?.why ?? "within policy"}`
					: d === "reject"
						? recommendation?.why ?? "Outside policy"
						: "Referred from rapid review for a second opinion";
			decide(a.id, d, { amount: a.offeredAmount, tenure: a.offeredTenureDays, roi: a.interestRatePa, note });
			setSession((s) => ({
				...s,
				approved: s.approved + (d === "approve" ? 1 : 0),
				rejected: s.rejected + (d === "reject" ? 1 : 0),
				referred: s.referred + (d === "refer" ? 1 : 0),
			}));
			setI(0);
		},
		[a, decide, recommendation],
	);

	const skip = useCallback(() => {
		if (!a) return;
		setSkipped((s) => [...s, a.id]);
		notify(`${a.id} skipped — stays in the queue for later`, "info");
	}, [a, notify]);

	// Keyboard-first: the whole point of the screen.
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
			const k = e.key.toLowerCase();
			if (k === "a") act("approve");
			else if (k === "r") act("reject");
			else if (k === "f") act("refer");
			else if (k === "s") skip();
			else if (k === "enter" && recommendation) act(recommendation.verdict);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [act, skip, recommendation]);

	const done = session.approved + session.rejected + session.referred;
	const mins = Math.max(1, (Date.now() - session.startedAt) / 60000);

	if (!a) {
		return (
			<div className="space-y-8">
				<PageHeader title="Rapid Review" subtitle="One application at a time, one keystroke per decision." />
				<Card icon={CheckCircle2} title="Queue clear" subtitle="Nothing is waiting on a credit decision right now.">
					<Empty text="Every application in credit review has been actioned. Reset the demo data to run through it again." />
				</Card>
			</div>
		);
	}

	const breached = new Date(a.slaDueAt) < now;

	return (
		<div className="space-y-8">
			<PageHeader
				title="Rapid Review"
				subtitle="One application at a time, one keystroke per decision."
				right={
					<div className="flex items-center gap-3">
						<Pill tone="blue">
							<Keyboard size={12} /> A approve · R reject · F refer · S skip · ⏎ accept recommendation
						</Pill>
						<Link href="/queue" className="text-sm font-bold text-[#FF6B1A] hover:underline">
							Full queue →
						</Link>
					</div>
				}
			/>

			{/* Session progress */}
			<div className="bg-[#333333] rounded-3xl shadow-xl border border-[#FF6B1A]/20 p-6">
				<div className="flex flex-wrap items-center gap-6">
					<div>
						<p className="text-xs text-white/50 font-medium">This session</p>
						<p className="text-2xl font-bold text-white tabular-nums">{done} decided</p>
					</div>
					<div className="flex gap-3">
						<Pill tone="green">{session.approved} approved</Pill>
						<Pill tone="red">{session.rejected} rejected</Pill>
						<Pill tone="amber">{session.referred} referred</Pill>
					</div>
					<div className="ml-auto text-right">
						<p className="text-xs text-white/50 font-medium">Throughput</p>
						<p className="text-2xl font-bold text-[#FF6B1A] tabular-nums">{(done / mins).toFixed(1)}/min</p>
					</div>
					<div className="text-right">
						<p className="text-xs text-white/50 font-medium">Still queued</p>
						<p className="text-2xl font-bold text-white tabular-nums">{queue.length}</p>
					</div>
				</div>
			</div>

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
				{/* The file */}
				<div className="xl:col-span-2 space-y-8">
					<Card
						icon={Gauge}
						title={a.applicant.name}
						subtitle={`${a.id} · ${a.applicant.age} yrs · ${a.applicant.employment} at ${a.applicant.employer} · ${a.applicant.city}`}
						right={
							<div className="flex items-center gap-2">
								<BandBadge band={a.riskBand} />
								<StageBadge stage={a.stage} />
								{breached && <Pill tone="red">SLA breached</Pill>}
							</div>
						}
					>
						<div className="grid grid-cols-2 md:grid-cols-4 gap-5">
							<Stat label="Requested" value={inr(a.requestedAmount)} sub={`${a.requestedTenureDays} days`} />
							<Stat label="Monthly income" value={inr(a.applicant.monthlyIncome)} sub={`${a.bank.salaryCreditsDetected}/${a.bank.monthsAnalysed} salary credits`} />
							<Stat label="FOIR" value={`${a.foirPct}%`} sub={a.foirPct > 50 ? "Above 50% ceiling" : "Within policy"} bad={a.foirPct > 50} />
							<Stat label="Bureau" value={a.bureau.thin ? "Thin file" : String(a.bureau.score)} sub={`${a.bureau.activeLoans} active · ${a.bureau.enquiries3m} enquiries`} bad={!a.bureau.thin && a.bureau.score < 650} />
						</div>
					</Card>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-8">
						<Card icon={ShieldCheck} title="Exceptions on the file" subtitle="Only what needs a human eye">
							<div className="space-y-2.5">
								{hardFails.length === 0 && warns.length === 0 && a.fraudFlags.length === 0 && (
									<p className="text-sm text-emerald-700 font-semibold">Nothing flagged — all rules and checks pass.</p>
								)}
								{hardFails.map((r) => (
									<div key={r.code} className="flex items-start gap-3">
										<StatusDot status="fail" />
										<p className="text-xs text-[#333333]/80">
											<span className="font-bold">{r.label}</span> — {r.observed} vs {r.threshold}
										</p>
									</div>
								))}
								{warns.map((r) => (
									<div key={r.code} className="flex items-start gap-3">
										<StatusDot status="warn" />
										<p className="text-xs text-[#333333]/80">
											<span className="font-bold">{r.label}</span> — {r.observed} vs {r.threshold}
										</p>
									</div>
								))}
								{a.fraudFlags.map((f) => (
									<div key={f} className="flex items-start gap-3">
										<StatusDot status="fail" />
										<p className="text-xs text-red-700 font-semibold">{f}</p>
									</div>
								))}
								{a.kycChecks
									.filter((c) => c.status !== "pass")
									.map((c) => (
										<div key={c.id} className="flex items-start gap-3">
											<StatusDot status={c.status} />
											<p className="text-xs text-[#333333]/80">
												<span className="font-bold">{c.label}</span> — {c.detail}
											</p>
										</div>
									))}
							</div>
						</Card>

						<Card icon={Wallet} title="Bank behaviour" subtitle={`${a.bank.monthsAnalysed} months · ${a.bank.bank}`}>
							<div className="space-y-3">
								<Line label="Avg monthly credit" value={inr(a.bank.avgMonthlyCredit)} />
								<Line label="Avg balance" value={inr(a.bank.avgBalance)} />
								<Line label="Existing EMI outflow" value={inr(a.bank.existingEmiOutflow)} />
								<Line label="Bounced ECS / cheques" value={String(a.bank.bouncedCheques)} bad={a.bank.bouncedCheques > 0} />
								{a.bank.gamblingTxnFlags > 0 && <Line label="Gaming / betting txns" value={String(a.bank.gamblingTxnFlags)} bad />}
								<div className="pt-1">
									<p className="text-xs text-[#333333]/50 mb-1.5 font-medium">Inflow stability</p>
									<Progress value={a.bank.inflowStability} tone={a.bank.inflowStability > 70 ? "green" : a.bank.inflowStability > 50 ? "amber" : "red"} />
								</div>
							</div>
						</Card>
					</div>
				</div>

				{/* The call */}
				<div className="space-y-8">
					<Card icon={Zap} title="Engine recommendation" subtitle="Confirm it, or overrule it on the evidence">
						{recommendation && (
							<div className="space-y-4">
								<div
									className={`rounded-2xl p-5 border ${
										recommendation.verdict === "approve"
											? "bg-emerald-500/10 border-emerald-500/30"
											: recommendation.verdict === "reject"
												? "bg-red-500/10 border-red-500/30"
												: "bg-amber-500/10 border-amber-500/30"
									}`}
								>
									<p
										className={`text-2xl font-bold uppercase ${
											recommendation.verdict === "approve" ? "text-emerald-700" : recommendation.verdict === "reject" ? "text-red-700" : "text-amber-700"
										}`}
									>
										{recommendation.verdict}
									</p>
									<p className="text-xs text-[#333333]/70 mt-1.5">{recommendation.why}</p>
								</div>

								<div className="rounded-2xl bg-gray-50 border border-[#FF6B1A]/20 p-4 space-y-2 text-xs">
									<Line label="Offer on the table" value={`${inr(a.offeredAmount)} / ${a.offeredTenureDays}d`} />
									<Line label="APR" value={`${a.interestRatePa}%`} />
									<Line label="Probability of default" value={pct(a.pdPct)} />
									<Line label="Risk score" value={`${a.riskScore}/100`} />
								</div>

								<div className="grid grid-cols-3 gap-2">
									<Button size="sm" variant="success" onClick={() => act("approve")}>
										<span className="flex items-center justify-center gap-1.5">
											<CheckCircle2 size={14} /> A
										</span>
									</Button>
									<Button size="sm" variant="danger" onClick={() => act("reject")}>
										<span className="flex items-center justify-center gap-1.5">
											<XCircle size={14} /> R
										</span>
									</Button>
									<Button size="sm" variant="outline" onClick={() => act("refer")}>
										<span className="flex items-center justify-center gap-1.5">
											<AlertTriangle size={14} /> F
										</span>
									</Button>
								</div>

								<Button variant="primary" className="w-full" onClick={() => act(recommendation.verdict)}>
									<span className="flex items-center justify-center gap-2">
										Accept recommendation <ArrowRight size={15} />
									</span>
								</Button>

								<div className="flex gap-2">
									<Button size="sm" variant="ghost" className="flex-1" onClick={skip}>
										<span className="flex items-center justify-center gap-1.5">
											<SkipForward size={13} /> Skip (S)
										</span>
									</Button>
									<Link
										href={`/applications/${a.id}`}
										className="flex-1 text-center px-4 py-2 text-xs font-semibold rounded-xl bg-[#FF6B1A]/10 text-[#FF6B1A] border border-[#FF6B1A]/20 hover:bg-[#FF6B1A] hover:text-white transition-all duration-300"
									>
										Open full file
									</Link>
								</div>
							</div>
						)}
					</Card>

					<Card icon={Timer} title="Why this one is next" subtitle="Queue is ordered by SLA urgency">
						<div className="space-y-2 text-xs">
							<Line label="In queue ahead of" value={`${queue.length - 1} others`} />
							<Line label="Priority" value={a.priority} />
							<Line label="SLA" value={breached ? "Breached" : "On track"} bad={breached} />
							<Line label="Owner" value={a.assignedTo} />
						</div>
					</Card>
				</div>
			</div>
		</div>
	);
}

function Stat({ label, value, sub, bad }: { label: string; value: string; sub?: string; bad?: boolean }) {
	return (
		<div>
			<p className="text-xs text-[#333333]/50 font-medium">{label}</p>
			<p className={`text-lg font-bold mt-1 ${bad ? "text-red-600" : "text-[#333333]"}`}>{value}</p>
			{sub && <p className="text-xs text-[#333333]/40 mt-0.5">{sub}</p>}
		</div>
	);
}

function Line({ label, value, bad }: { label: string; value: string; bad?: boolean }) {
	return (
		<div className="flex items-center justify-between gap-3">
			<span className="text-[#333333]/50">{label}</span>
			<span className={`font-bold text-right ${bad ? "text-red-600" : "text-[#333333]"}`}>{value}</span>
		</div>
	);
}
