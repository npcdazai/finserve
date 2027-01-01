"use client";

import { Donut, HBar, TrendChart, ValueLine, VBar } from "@/components/charts";
import { BandBadge, Card, Empty, Kpi, PageHeader, Pill, Progress, StageBadge } from "@/components/ui";
import { DATASET_NOTE } from "@/data/generate";
import { bandPerformance, byDay, funnel, groupCount, kpis, stageAging } from "@/lib/analytics";
import { ago, inrCompact, pct } from "@/lib/format";
import { useStore } from "@/lib/store";
import { STAGE_LABEL } from "@/lib/types";
import {
	AlertTriangle,
	Banknote,
	CheckCircle2,
	Clock,
	FileText,
	Gauge,
	Layers,
	Percent,
	Timer,
	TrendingUp,
	XCircle,
	Zap,
} from "lucide-react";
import Link from "next/link";
import React, { useMemo } from "react";

export default function Overview() {
	const { apps, now, role, atScale, setAtScale, scale } = useStore();

	const k = useMemo(() => kpis(apps, now), [apps, now]);
	const trend = useMemo(() => byDay(apps, 30, now), [apps, now]);
	const fun = useMemo(() => funnel(apps), [apps]);
	const bands = useMemo(() => bandPerformance(apps), [apps]);
	const aging = useMemo(() => stageAging(apps, now), [apps, now]);

	const n = (v: number) => Math.round(v * scale).toLocaleString("en-IN");
	const v = (x: number) => inrCompact(x * scale);

	const today = trend[trend.length - 1];
	const yesterday = trend[trend.length - 2];
	const dayDelta = yesterday?.received ? ((today.received - yesterday.received) / yesterday.received) * 100 : 0;

	const rejectionMix = useMemo(
		() => groupCount(apps.filter((a) => a.stage === "rejected"), (a) => a.rejectionReason || "Other").slice(0, 8),
		[apps],
	);
	const channelMix = useMemo(() => groupCount(apps, (a) => a.channel), [apps]);
	const exceptionMix = useMemo(
		() => groupCount(apps.filter((a) => a.stuckReason), (a) => a.stuckReason as string),
		[apps],
	);

	const myQueue = useMemo(() => apps.filter((a) => a.stage === "credit_review"), [apps]);
	const breaching = useMemo(
		() =>
			apps
				.filter((a) => !["disbursed", "rejected", "withdrawn"].includes(a.stage) && new Date(a.slaDueAt) < now)
				.sort((a, b) => new Date(a.slaDueAt).getTime() - new Date(b.slaDueAt).getTime())
				.slice(0, 8),
		[apps, now],
	);

	const maxFunnel = fun[0]?.count || 1;

	return (
		<div className="space-y-8">
			<PageHeader
				title={role === "management" ? "Platform Overview" : role === "credit" ? "Credit Desk" : "Operations Control Room"}
				subtitle={
					role === "management"
						? "Here's what's happening across the loan book today."
						: role === "credit"
							? "Everything waiting on an underwriting decision, newest risk first."
							: "What is stuck, what is late, and what is ready to pay out."
				}
				right={
					<div className="flex flex-col items-end gap-2">
						{role === "management" && (
						<button
							onClick={() => setAtScale(!atScale)}
							className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border transition-all duration-300 cursor-pointer ${
								atScale
									? "bg-[#FF6B1A] text-white border-[#FF6B1A] shadow-lg"
									: "bg-[#FF6B1A]/10 text-[#FF6B1A] border-[#FF6B1A]/20 hover:bg-[#FF6B1A]/20"
							}`}
						>
							<Layers size={13} />
							{atScale ? "Production scale (~5,000/day)" : "Sample counts"}
						</button>
						)}
						<p className="text-xs text-[#333333]/40 max-w-xs text-right">{DATASET_NOTE}</p>
					</div>
				}
			/>

			<p className="text-xs text-[#333333]/40 -mb-4">
				{role === "management"
					? atScale
						? "Figures modelled at production volume (~5,000 applications/day)."
						: "Figures shown as raw sample counts."
					: "Live working set — actual records on the desk right now, never modelled."}
			</p>

			{/* KPI strip — tailored per stakeholder */}
			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
				{role === "management" && (
					<>
						<Kpi icon={FileText} label="Applications received" value={n(k.total)} sub={`${n(today.received)} today`} delta={{ value: dayDelta, good: dayDelta >= 0 }} />
						<Kpi icon={CheckCircle2} tone="green" label="Approval rate" value={pct(k.approvalRate)} sub={`${n(k.disbursed)} disbursed`} />
						<Kpi icon={Banknote} tone="brand" label="Disbursed value" value={v(k.disbursedValue)} sub={`Avg ticket ${inrCompact(k.avgTicket)}`} />
						<Kpi icon={Timer} tone="blue" label="Avg TAT to disbursal" value={`${k.avgTatHours.toFixed(1)} h`} sub="Target ≤ 24 h" />
						<Kpi icon={Percent} tone="amber" label="Avg yield (approved)" value={`${k.avgApprovedRoi.toFixed(1)}%`} sub="Weighted APR p.a." />
						<Kpi icon={Zap} tone="slate" label="Straight-through" value={pct(k.straightThroughPct)} sub="Decided without manual touch" />
					</>
				)}
				{role === "credit" && (
					<>
						<Kpi icon={Gauge} label="Awaiting my decision" value={String(myQueue.length)} sub="Credit review queue" />
						<Kpi icon={AlertTriangle} tone="red" label="SLA breached" value={String(k.slaBreaches)} sub="Across all open stages" />
						<Kpi icon={CheckCircle2} tone="green" label="Approval rate" value={pct(k.approvalRate)} sub="Last 30 days" />
						<Kpi icon={XCircle} tone="red" label="Rejected" value={k.rejected.toLocaleString("en-IN")} sub="Policy + manual" />
						<Kpi icon={TrendingUp} tone="amber" label="Band C/D share" value={pct((bands[2].applications + bands[3].applications) / k.total * 100)} sub="Of all applications" />
						<Kpi icon={Timer} tone="blue" label="Avg decision TAT" value={`${k.avgTatHours.toFixed(1)} h`} sub="Application to disbursal" />
					</>
				)}
				{role === "operations" && (
					<>
						<Kpi icon={AlertTriangle} tone="red" label="Open exceptions" value={String(k.exceptions)} sub="Need manual intervention" />
						<Kpi icon={Clock} tone="amber" label="SLA breached" value={String(k.slaBreaches)} sub="Open past due time" />
						<Kpi icon={FileText} label="In pipeline" value={k.inPipeline.toLocaleString("en-IN")} sub="Not yet terminal" />
						<Kpi icon={Banknote} tone="brand" label="Awaiting disbursal" value={String(apps.filter((a) => a.stage === "disbursal").length)} sub="Ready for payout batch" />
						<Kpi icon={CheckCircle2} tone="green" label="Disbursed today" value={String(today.disbursed)} sub={inrCompact(today.value)} />
						<Kpi icon={Timer} tone="blue" label="Avg TAT" value={`${k.avgTatHours.toFixed(1)} h`} sub="Application to disbursal" />
					</>
				)}
			</div>

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
				<Card className="xl:col-span-2" icon={TrendingUp} title="Application flow" subtitle={atScale ? "Received vs disbursed vs rejected, by day (production scale)" : "Received vs disbursed vs rejected, by day (sample)"}>
					<TrendChart data={atScale ? trend.map((d) => ({ ...d, received: Math.round(d.received * scale), disbursed: Math.round(d.disbursed * scale), rejected: Math.round(d.rejected * scale) })) : trend} />
				</Card>

				<Card icon={Gauge} title="Origination funnel" subtitle="Applications reaching each stage">
					<div className="space-y-2.5">
						{fun.map((f, i) => {
							const prev = i === 0 ? f.count : fun[i - 1].count;
							const drop = prev ? ((prev - f.count) / prev) * 100 : 0;
							return (
								<div key={f.stage}>
									<div className="flex items-center justify-between text-xs mb-1">
										<span className="text-[#333333]/80 font-medium">{STAGE_LABEL[f.stage]}</span>
										<span className="tabular-nums text-[#333333]/50">
											{n(f.count)}
											{i > 0 && drop > 0 && <span className="text-red-500 ml-2">−{drop.toFixed(0)}%</span>}
										</span>
									</div>
									<Progress value={(f.count / maxFunnel) * 100} tone={i === fun.length - 1 ? "green" : "brand"} />
								</div>
							);
						})}
					</div>
				</Card>
			</div>

			{role === "management" && (
				<>
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
						<Card icon={Banknote} title="Disbursed value" subtitle="Daily, last 30 days">
							<ValueLine data={trend.map((d) => ({ date: d.date, value: d.value }))} />
						</Card>
						<Card icon={XCircle} title="Top rejection reasons" subtitle="Where applications die">
							<HBar data={rejectionMix} color="#EF4444" />
						</Card>
						<Card icon={Zap} title="Acquisition channel" subtitle="Share of applications">
							<Donut data={channelMix} />
						</Card>
					</div>

					<Card icon={Percent} title="Risk band performance" subtitle="Approval, pricing and exposure by internal band">
						<div className="overflow-x-auto thin-scroll">
							<table className="w-full text-sm">
								<thead>
									<tr className="text-left text-[11px] uppercase tracking-wide text-[#333333]/50 border-b border-[#FF6B1A]/20">
										<th className="py-2 pr-4">Band</th>
										<th className="py-2 pr-4">Applications</th>
										<th className="py-2 pr-4">Share</th>
										<th className="py-2 pr-4">Approval rate</th>
										<th className="py-2 pr-4">Avg PD</th>
										<th className="py-2 pr-4">Avg APR</th>
										<th className="py-2 pr-4">Disbursed value</th>
									</tr>
								</thead>
								<tbody>
									{bands.map((b) => (
										<tr key={b.band} className="border-b border-gray-50 last:border-0">
											<td className="py-2.5 pr-4">
												<BandBadge band={b.band} />
											</td>
											<td className="py-2.5 pr-4 tabular-nums">{n(b.applications)}</td>
											<td className="py-2.5 pr-4 w-40">
												<Progress value={(b.applications / k.total) * 100} />
											</td>
											<td className="py-2.5 pr-4 tabular-nums">{pct(b.approvalRate)}</td>
											<td className="py-2.5 pr-4 tabular-nums">{pct(b.avgPd)}</td>
											<td className="py-2.5 pr-4 tabular-nums">{b.avgRoi.toFixed(1)}%</td>
											<td className="py-2.5 pr-4 tabular-nums font-medium">{v(b.value)}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</Card>
				</>
			)}

			{role !== "management" && (
				<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
					<Card
						className="xl:col-span-2"
						icon={AlertTriangle} title="Breaching SLA now"
						subtitle="Oldest first — these cost conversion"
						right={
							<Link href="/queue" className="text-xs text-[#FF6B1A] font-medium hover:underline">
								Open queue →
							</Link>
						}
					>
						{breaching.length === 0 ? (
							<Empty text="Nothing is past its SLA. " />
						) : (
							<div className="divide-y divide-gray-50">
								{breaching.map((a) => (
									<Link key={a.id} href={`/applications/${a.id}`} className="flex items-center gap-3 py-2.5 hover:bg-[#FF6B1A]/5 -mx-2 px-2 rounded-lg">
										<BandBadge band={a.riskBand} />
										<div className="min-w-0 flex-1">
											<p className="text-sm text-[#333333] truncate">
												{a.applicant.name} <span className="text-[#333333]/40">· {a.id}</span>
											</p>
											<p className="text-[11px] text-[#333333]/50 truncate">
												{a.assignedTo} · {a.stuckReason || a.subStatus}
											</p>
										</div>
										<StageBadge stage={a.stage} />
										<Pill tone="red">due {ago(a.slaDueAt, now)}</Pill>
									</Link>
								))}
							</div>
						)}
					</Card>

					<Card icon={FileText} title={role === "operations" ? "Exception types" : "Queue by risk band"} subtitle={role === "operations" ? "What is blocking the pipeline" : "Composition of work waiting on credit"}>
						{role === "operations" ? (
							exceptionMix.length ? <HBar data={exceptionMix} color="#F59E0B" height={280} /> : <Empty text="No open exceptions." />
						) : (
							<VBar
								data={(["A", "B", "C", "D"] as const).map((b) => ({
									name: `Band ${b}`,
									value: myQueue.filter((a) => a.riskBand === b).length,
								}))}
								height={280}
							/>
						)}
					</Card>
				</div>
			)}

			<Card icon={Clock} title="Stage ageing & SLA health" subtitle="Where applications are sitting right now">
				<div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
					{aging.map((s) => (
						<div key={s.stage} className="rounded-xl border border-[#FF6B1A]/20 p-3">
							<p className="text-[11px] text-[#333333]/50 h-8">{STAGE_LABEL[s.stage]}</p>
							<p className="text-xl font-semibold text-[#333333] tabular-nums">{s.count}</p>
							<p className="text-[11px] text-[#333333]/50 mt-1">avg {s.avgHours.toFixed(1)} h in stage</p>
							{s.breaches > 0 ? (
								<p className="text-[11px] text-red-600 font-medium mt-1">{s.breaches} past SLA</p>
							) : (
								<p className="text-[11px] text-emerald-600 font-medium mt-1">within SLA</p>
							)}
						</div>
					))}
				</div>
			</Card>
		</div>
	);
}
