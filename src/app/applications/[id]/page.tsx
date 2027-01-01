"use client";

import { BandBadge, Button, Card, Pill, Progress, StageBadge, StatusDot } from "@/components/ui";
import { ago, dt, inr } from "@/lib/format";
import { CURRENT_USERS, useStore } from "@/lib/store";
import type { Application } from "@/lib/types";
import { STAGE_LABEL, STAGE_ORDER } from "@/lib/types";
import {
	AlertTriangle,
	ArrowLeft,
	Building2,
	ChevronRight,
	FileText,
	Gauge,
	Landmark,
	ShieldCheck,
	User,
	Wallet,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import React, { useMemo, useState } from "react";

const REJECT_REASONS = [
	"Bureau score below cut-off",
	"FOIR above policy limit",
	"Negative bureau — write-off / settled",
	"Income below minimum threshold",
	"Bank statement — insufficient salary credits",
	"Fraud flag — device / velocity",
	"Documents not genuine",
];

export default function ApplicationDetail() {
	const { id } = useParams<{ id: string }>();
	const { apps, now, role, decide, reassign, resolveException, advance } = useStore();
	const router = useRouter();
	const app = apps.find((a) => a.id === id);

	const [tab, setTab] = useState<"summary" | "kyc" | "bureau" | "bank" | "docs" | "timeline">("summary");
	const [amount, setAmount] = useState<number | null>(null);
	const [tenure, setTenure] = useState<number | null>(null);
	const [roi, setRoi] = useState<number | null>(null);
	const [note, setNote] = useState("");
	const [reason, setReason] = useState(REJECT_REASONS[0]);

	const hardFails = useMemo(() => app?.policyRules.filter((r) => r.hard && r.status === "fail") ?? [], [app]);

	if (!app) {
		return (
			<div className="py-24 text-center">
				<p className="text-[#333333]/50">Application {id} not found.</p>
				<Link href="/applications" className="text-[#FF6B1A] text-sm hover:underline mt-2 inline-block">
					Back to applications
				</Link>
			</div>
		);
	}

	const a: Application = app;
	const amt = amount ?? a.offeredAmount;
	const ten = tenure ?? a.offeredTenureDays;
	const rate = roi ?? a.interestRatePa;
	const emi = Math.round((amt * (1 + (rate / 100) * (ten / 365))) / Math.max(1, Math.round(ten / 30)));
	const newFoir = Math.round(((a.bank.existingEmiOutflow + emi) / a.applicant.monthlyIncome) * 100);
	const open = !["disbursed", "rejected", "withdrawn"].includes(a.stage);
	const breached = open && new Date(a.slaDueAt) < now;
	const stageIdx = STAGE_ORDER.indexOf(a.stage);

	const submit = (d: "approve" | "reject" | "refer") => {
		const text = d === "reject" ? `${reason}${note ? ` — ${note}` : ""}` : note || (d === "approve" ? "Approved at reviewed terms" : "Referred for second review");
		decide(a.id, d, { amount: amt, tenure: ten, roi: rate, note: text });
		setNote("");
	};

	return (
		<div className="space-y-8">
			<div className="flex flex-wrap items-start gap-3">
				<button onClick={() => router.back()} className="mt-1 text-[#333333]/40 hover:text-[#333333]/80">
					<ArrowLeft size={18} />
				</button>
				<div className="min-w-0">
					<div className="flex flex-wrap items-center gap-2">
						<h1 className="text-3xl font-bold text-[#333333]">{a.applicant.name}</h1>
						<BandBadge band={a.riskBand} />
						<StageBadge stage={a.stage} />
						{breached && <Pill tone="red">SLA breached {ago(a.slaDueAt, now)}</Pill>}
						{a.fraudFlags.length > 0 && <Pill tone="red">{a.fraudFlags.length} fraud flag(s)</Pill>}
					</div>
					<p className="text-sm text-[#333333]/60 mt-1.5">
						{a.id} · {a.product} · {a.channel} · created {ago(a.createdAt, now)} · owner {a.assignedTo}
					</p>
				</div>
				<div className="ml-auto flex items-center gap-2">
					<select
						value={a.assignedTo}
						onChange={(e) => reassign(a.id, e.target.value)}
						className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-[#FF6B1A]/20 bg-white cursor-pointer"
					>
						{[...new Set([a.assignedTo, ...Object.values(CURRENT_USERS).map((u) => u.split(" · ")[0]), "Ananya Rao", "Vikas Menon", "Shruti Jain"])].map((o) => (
							<option key={o} value={o}>
								Assign: {o}
							</option>
						))}
					</select>
				</div>
			</div>

			{/* Stage rail */}
			<div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-[#FF6B1A]/20 shadow-xl px-6 py-5 overflow-x-auto thin-scroll">
				<div className="flex items-center gap-1 min-w-max">
					{STAGE_ORDER.map((s, i) => {
						const done = a.stage === "rejected" || a.stage === "withdrawn" ? i < 4 : i <= stageIdx;
						const current = s === a.stage;
						return (
							<React.Fragment key={s}>
								<div className={`flex items-center gap-2 px-4 py-2 rounded-2xl transition-all duration-300 ${current ? "bg-[#FF6B1A] shadow-lg scale-105" : ""}`}>
									<span className={`w-6 h-6 rounded-full grid place-items-center text-[10px] font-bold shrink-0 ${current ? "bg-white text-[#FF6B1A]" : done ? "bg-emerald-500 text-white" : "bg-gray-200 text-[#333333]/50"}`}>
										{done ? "✓" : i + 1}
									</span>
									<span className={`text-xs whitespace-nowrap ${current ? "font-bold text-white" : done ? "font-semibold text-[#333333]/80" : "text-[#333333]/40"}`}>{STAGE_LABEL[s]}</span>
								</div>
								{i < STAGE_ORDER.length - 1 && <ChevronRight size={14} className="text-[#333333]/25" />}
							</React.Fragment>
						);
					})}
				</div>
			</div>

			{a.stuckReason && (
				<div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
					<AlertTriangle size={18} className="text-amber-600" />
					<div className="min-w-0">
						<p className="text-sm font-medium text-amber-900">Exception: {a.stuckReason}</p>
						<p className="text-xs text-amber-700">Blocking progress at “{STAGE_LABEL[a.stage]}”. Resolve to let the application continue.</p>
					</div>
					<Button size="sm" className="ml-auto" onClick={() => resolveException(a.id, "Re-triggered vendor callback and verified success")}>
						Retry & resolve
					</Button>
				</div>
			)}

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
				<div className="xl:col-span-2 space-y-8">
					{/* Tabs */}
					<div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-[#FF6B1A]/20 shadow-xl">
						<div className="flex gap-2 px-5 pt-5 border-b border-gray-100 overflow-x-auto hide-scrollbar">
							{([
								["summary", "Summary", User],
								["kyc", "KYC & identity", ShieldCheck],
								["bureau", "Bureau", Landmark],
								["bank", "Bank analysis", Wallet],
								["docs", "Documents", FileText],
								["timeline", "Timeline", Building2],
							] as const).map(([key, label, Icon]) => (
								<button
									key={key}
									onClick={() => setTab(key)}
									className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-2xl whitespace-nowrap transition-all duration-300 cursor-pointer ${
										tab === key ? "text-white bg-[#FF6B1A] shadow-lg" : "text-[#333333]/50 hover:text-[#333333] hover:bg-[#FF6B1A]/5"
									}`}
								>
									<Icon size={14} /> {label}
								</button>
							))}
						</div>

						<div className="p-6">
							{tab === "summary" && (
								<div className="space-y-8">
									<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
										<Field label="Monthly income" value={inr(a.applicant.monthlyIncome)} />
										<Field label="Employment" value={a.applicant.employment} sub={a.applicant.employer} />
										<Field label="Age / gender" value={`${a.applicant.age} · ${a.applicant.gender === "M" ? "Male" : "Female"}`} />
										<Field label="Location" value={a.applicant.city} sub={a.applicant.state} />
										<Field label="PAN" value={a.applicant.pan} />
										<Field label="Mobile" value={a.applicant.phone} sub="Verified via OTP" />
										<Field label="Requested" value={`${inr(a.requestedAmount)} / ${a.requestedTenureDays}d`} />
										<Field label="Lender" value={a.lender} />
									</div>

									<div>
										<p className="text-sm font-bold text-[#333333] mb-3">Policy rule engine</p>
										<div className="rounded-xl border border-[#FF6B1A]/20 divide-y divide-gray-100">
											{a.policyRules.map((r) => (
												<div key={r.code} className="flex items-center gap-3 px-3 py-2">
													<StatusDot status={r.status} />
													<span className="text-[11px] text-[#333333]/40 w-8">{r.code}</span>
													<span className="text-xs text-[#333333]/80 flex-1">{r.label}</span>
													{r.hard && <Pill tone={r.status === "fail" ? "red" : "slate"}>hard</Pill>}
													<span className="text-xs tabular-nums text-[#333333] w-28 text-right">{r.observed}</span>
													<span className="text-[11px] text-[#333333]/40 w-24 text-right">vs {r.threshold}</span>
												</div>
											))}
										</div>
									</div>

									{a.fraudFlags.length > 0 && (
										<div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
											<p className="text-xs font-semibold text-red-800 mb-1.5">Fraud & device signals</p>
											{a.fraudFlags.map((f) => (
												<p key={f} className="text-xs text-red-700">
													• {f}
												</p>
											))}
										</div>
									)}
								</div>
							)}

							{tab === "kyc" && (
								<div className="rounded-xl border border-[#FF6B1A]/20 divide-y divide-gray-100">
									{a.kycChecks.map((c) => (
										<div key={c.id} className="flex items-center gap-3 px-3 py-2.5">
											<StatusDot status={c.status} />
											<div className="flex-1">
												<p className="text-xs font-medium text-[#333333]">{c.label}</p>
												<p className="text-[11px] text-[#333333]/50">{c.detail}</p>
											</div>
											<Pill tone={c.status === "pass" ? "green" : c.status === "fail" ? "red" : c.status === "warn" ? "amber" : "slate"}>{c.status}</Pill>
										</div>
									))}
								</div>
							)}

							{tab === "bureau" && (
								<div className="space-y-4">
									<div className="flex items-center gap-5 p-5 rounded-2xl bg-gray-50 border border-[#FF6B1A]/20">
										<div className="text-center">
											<p className="text-4xl font-bold text-[#333333] tabular-nums">{a.bureau.thin ? "—" : a.bureau.score}</p>
											<p className="text-[11px] text-[#333333]/50">{a.bureau.vendor} score</p>
										</div>
										<div className="flex-1">
											<Progress value={a.bureau.thin ? 0 : ((a.bureau.score - 300) / 600) * 100} tone={a.bureau.score >= 700 ? "green" : a.bureau.score >= 650 ? "amber" : "red"} />
											<p className="text-[11px] text-[#333333]/50 mt-1.5">
												{a.bureau.thin ? "Thin file — no score. Decision must rest on bank and income signals." : a.bureau.score >= 700 ? "Comfortably above the 650 cut-off." : a.bureau.score >= 650 ? "Just above cut-off — price for risk." : "Below the 650 policy cut-off."}
											</p>
										</div>
									</div>
									<div className="grid grid-cols-2 md:grid-cols-3 gap-4">
										<Field label="Active loans" value={String(a.bureau.activeLoans)} />
										<Field label="Total exposure" value={inr(a.bureau.totalExposure)} />
										<Field label="Enquiries (3m)" value={String(a.bureau.enquiries3m)} sub={a.bureau.enquiries3m > 4 ? "Credit hungry" : "Normal"} />
										<Field label="DPD 30+ (12m)" value={`${a.bureau.dpd30Plus12m} instance(s)`} />
										<Field label="Write-off / settled" value={a.bureau.writtenOff ? "Reported" : "None"} />
										<Field label="Oldest tradeline" value={`${a.bureau.oldestTradelineMonths} months`} />
									</div>
								</div>
							)}

							{tab === "bank" && (
								<div className="space-y-4">
									<p className="text-xs text-[#333333]/50">
										{a.bank.monthsAnalysed} months of {a.bank.accountType.toLowerCase()} account statements from {a.bank.bank}, pulled via Account Aggregator.
									</p>
									<div className="grid grid-cols-2 md:grid-cols-3 gap-4">
										<Field label="Avg monthly credit" value={inr(a.bank.avgMonthlyCredit)} />
										<Field label="Avg monthly debit" value={inr(a.bank.avgMonthlyDebit)} />
										<Field label="Avg balance" value={inr(a.bank.avgBalance)} />
										<Field label="Salary credits found" value={`${a.bank.salaryCreditsDetected} of ${a.bank.monthsAnalysed}`} sub={a.bank.salaryCreditsDetected < 3 ? "Below policy" : "Regular"} />
										<Field label="Existing EMI outflow" value={inr(a.bank.existingEmiOutflow)} />
										<Field label="Bounced cheques / ECS" value={String(a.bank.bouncedCheques)} sub={a.bank.bouncedCheques > 0 ? "Negative signal" : "Clean"} />
									</div>
									<div>
										<p className="text-xs text-[#333333]/70 mb-1.5">Inflow stability</p>
										<Progress value={a.bank.inflowStability} tone={a.bank.inflowStability > 70 ? "green" : a.bank.inflowStability > 50 ? "amber" : "red"} />
									</div>
									{a.bank.gamblingTxnFlags > 0 && (
										<p className="text-xs text-red-700 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
											{a.bank.gamblingTxnFlags} gaming / betting transactions detected in the statement window.
										</p>
									)}
								</div>
							)}

							{tab === "docs" && (
								<div className="rounded-xl border border-[#FF6B1A]/20 divide-y divide-gray-100">
									{a.documents.map((d) => (
										<div key={d.name} className="flex items-center gap-3 px-3 py-2.5">
											<FileText size={15} className="text-[#333333]/40" />
											<div className="flex-1">
												<p className="text-xs font-medium text-[#333333]">{d.name}</p>
												<p className="text-[11px] text-[#333333]/50">
													{d.type} · uploaded {dt(d.uploadedAt)}
												</p>
											</div>
											<Pill tone={d.status === "verified" ? "green" : d.status === "rejected" ? "red" : "amber"}>{d.status}</Pill>
											<button className="text-xs text-[#FF6B1A] hover:underline">View</button>
										</div>
									))}
								</div>
							)}

							{tab === "timeline" && (
								<ol className="relative border-l border-[#FF6B1A]/20 ml-2 space-y-4">
									{a.timeline.map((e, i) => (
										<li key={i} className="ml-5">
											<span className="absolute -left-[8px] w-4 h-4 rounded-full bg-[#FF6B1A] border-2 border-white shadow" />
											<p className="text-xs font-medium text-[#333333]">{e.action}</p>
											<p className="text-[11px] text-[#333333]/50">
												{dt(e.at)} · {e.actor} · {STAGE_LABEL[e.stage]}
											</p>
											{e.note && <p className="text-[11px] text-[#333333]/70 mt-0.5">{e.note}</p>}
										</li>
									))}
								</ol>
							)}
						</div>
					</div>
				</div>

				{/* Decision rail */}
				<div className="space-y-8">
					<Card icon={Gauge} title="Risk assessment" subtitle="Internal scorecard">
						<div className="flex items-center gap-4">
							<div className="relative w-20 h-20 shrink-0">
								<svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
									<circle cx="18" cy="18" r="15.9" fill="none" stroke="#F1F5F9" strokeWidth="3.4" />
									<circle
										cx="18"
										cy="18"
										r="15.9"
										fill="none"
										stroke={a.riskScore >= 78 ? "#10B981" : a.riskScore >= 62 ? "#0EA5E9" : a.riskScore >= 46 ? "#F59E0B" : "#EF4444"}
										strokeWidth="3.4"
										strokeDasharray={`${a.riskScore} 100`}
										strokeLinecap="round"
									/>
								</svg>
								<span className="absolute inset-0 grid place-items-center text-lg font-bold text-[#333333]">{a.riskScore}</span>
							</div>
							<div className="text-sm space-y-1">
								<p className="text-[#333333]/80">
									Band <span className="font-semibold">{a.riskBand}</span> · PD <span className="font-semibold">{a.pdPct}%</span>
								</p>
								<p className="text-[#333333]/50 text-xs">FOIR {a.foirPct}% · {a.bureau.thin ? "thin file" : `bureau ${a.bureau.score}`}</p>
								{hardFails.length > 0 ? (
									<p className="text-xs text-red-600 font-medium">{hardFails.length} hard policy breach(es)</p>
								) : (
									<p className="text-xs text-emerald-600 font-medium">All hard rules pass</p>
								)}
							</div>
						</div>
					</Card>

					{open && role !== "management" ? (
						<Card icon={ShieldCheck} title="Decision" subtitle={`Acting as ${CURRENT_USERS[role]}`}>
							<div className="space-y-3">
								<div className="grid grid-cols-3 gap-2">
									<Num label="Amount" value={amt} step={1000} onChange={setAmount} prefix="₹" />
									<Num label="Tenure (d)" value={ten} step={15} onChange={setTenure} />
									<Num label="APR %" value={rate} step={0.5} onChange={setRoi} />
								</div>
								<div className="rounded-lg bg-gray-50 border border-[#FF6B1A]/20 p-3 text-xs space-y-1">
									<Row label="Instalment (est.)" value={inr(emi)} />
									<Row label="Processing fee" value={`${a.processingFeePct}% · ${inr((amt * a.processingFeePct) / 100)}`} />
									<Row label="FOIR at these terms" value={`${newFoir}%`} tone={newFoir > 50 ? "red" : "ok"} />
									<Row label="Haircut vs requested" value={`${Math.round((1 - amt / a.requestedAmount) * 100)}%`} />
								</div>

								<select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-4 py-2.5 text-xs rounded-xl border border-[#FF6B1A]/20 bg-white cursor-pointer">
									{REJECT_REASONS.map((r) => (
										<option key={r} value={r}>
											Reject reason: {r}
										</option>
									))}
								</select>
								<textarea
									value={note}
									onChange={(e) => setNote(e.target.value)}
									rows={2}
									placeholder="Underwriting note (stored on the audit trail)…"
									className="w-full px-4 py-2.5 text-xs rounded-xl border border-[#FF6B1A]/20 focus:outline-none focus:border-[#FF6B1A] transition-colors"
								/>
								<div className="grid grid-cols-3 gap-2">
									<Button size="sm" variant="success" onClick={() => submit("approve")}>
										Approve
									</Button>
									<Button size="sm" variant="danger" onClick={() => submit("reject")}>
										Reject
									</Button>
									<Button size="sm" variant="outline" onClick={() => submit("refer")}>
										Refer
									</Button>
								</div>
								{hardFails.length > 0 && (
									<p className="text-[11px] text-red-600">
										Approving overrides {hardFails.length} hard rule: {hardFails.map((h) => h.code).join(", ")}. The override is recorded against your name.
									</p>
								)}
								{a.stage === "sanction" && (
									<Button size="sm" variant="primary" className="w-full" onClick={() => advance(a.id, "disbursal", `${a.id} queued for disbursal`)}>
										Push to disbursal queue
									</Button>
								)}
								{a.stage === "disbursal" && (
									<Button size="sm" variant="primary" className="w-full" onClick={() => advance(a.id, "disbursed", `${a.id} disbursed — ${inr(a.offeredAmount)}`)}>
										Mark disbursed
									</Button>
								)}
							</div>
						</Card>
					) : (
						<Card icon={ShieldCheck} title="Decision" subtitle={role === "management" ? "Management view is read-only" : "Application is closed"}>
							<div className="space-y-2 text-xs">
								<Row label="Outcome" value={a.decision ? a.decision.toUpperCase() : "—"} />
								<Row label="Decided by" value={a.decidedBy || "—"} />
								<Row label="Decided at" value={dt(a.decidedAt)} />
								<Row label="Sanctioned" value={a.decision === "approve" ? `${inr(a.offeredAmount)} / ${a.offeredTenureDays}d @ ${a.interestRatePa}%` : "—"} />
								{a.rejectionReason && <Row label="Reason" value={a.rejectionReason} tone="red" />}
								{a.utr && <Row label="UTR" value={a.utr} />}
								{a.decisionNote && <p className="text-[11px] text-[#333333]/50 pt-2 border-t border-gray-100">{a.decisionNote}</p>}
							</div>
						</Card>
					)}

					<Card icon={FileText} title="At a glance">
						<div className="space-y-2 text-xs">
							<Row label="Turnaround so far" value={`${a.tatHours.toFixed(1)} h`} />
							<Row label="SLA due" value={dt(a.slaDueAt)} tone={breached ? "red" : "ok"} />
							<Row label="Priority" value={a.priority} />
							<Row label="App version" value={`v${a.appVersion}`} />
							<Row label="Documents" value={`${a.documents.filter((d) => d.status === "verified").length}/${a.documents.length} verified`} />
						</div>
					</Card>
				</div>
			</div>
		</div>
	);
}

function Field({ label, value, sub }: { label: string; value: string; sub?: string }) {
	return (
		<div>
			<p className="text-xs text-[#333333]/50 font-medium">{label}</p>
			<p className="text-sm font-bold text-[#333333] mt-1 break-words">{value}</p>
			{sub && <p className="text-[11px] text-[#333333]/40">{sub}</p>}
		</div>
	);
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "red" | "ok" }) {
	return (
		<div className="flex items-start justify-between gap-3">
			<span className="text-[#333333]/50">{label}</span>
			<span className={`font-medium text-right ${tone === "red" ? "text-red-600" : "text-[#333333]"}`}>{value}</span>
		</div>
	);
}

function Num({ label, value, step, onChange, prefix }: { label: string; value: number; step: number; onChange: (n: number) => void; prefix?: string }) {
	return (
		<label className="block">
			<span className="text-[11px] text-[#333333]/50">{label}</span>
			<div className="flex items-center mt-1 rounded-xl border border-[#FF6B1A]/20 overflow-hidden bg-white">
				{prefix && <span className="pl-2 text-xs text-[#333333]/40">{prefix}</span>}
				<input
					type="number"
					step={step}
					value={value}
					onChange={(e) => onChange(Number(e.target.value))}
					className="w-full px-2 py-2 text-xs focus:outline-none tabular-nums font-semibold"
				/>
			</div>
		</label>
	);
}
