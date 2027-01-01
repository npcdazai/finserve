"use client";

import { Donut, HBar, ValueLine, VBar } from "@/components/charts";
import { BandBadge, Card, Kpi, PageHeader, Progress } from "@/components/ui";
import { bandPerformance, byDay, groupCount, kpis } from "@/lib/analytics";
import { inrCompact, pct } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Banknote, Percent, ShieldAlert, Target, TrendingUp, Users } from "lucide-react";
import React, { useMemo, useState } from "react";

export default function PortfolioPage() {
	const { apps, now } = useStore();
	const [dim, setDim] = useState<"city" | "employment" | "product" | "channel" | "lender">("city");

	const k = useMemo(() => kpis(apps, now), [apps, now]);
	const bands = useMemo(() => bandPerformance(apps), [apps]);
	const trend = useMemo(() => byDay(apps, 30, now), [apps, now]);
	const disbursed = useMemo(() => apps.filter((a) => a.stage === "disbursed"), [apps]);

	const cut = useMemo(() => {
		const key = (a: (typeof apps)[number]) =>
			dim === "city" ? a.applicant.city : dim === "employment" ? a.applicant.employment : dim === "product" ? a.product : dim === "channel" ? a.channel : a.lender;
		const groups = [...new Set(apps.map(key))];
		return groups
			.map((g) => {
				const inG = apps.filter((a) => key(a) === g);
				const d = inG.filter((a) => a.stage === "disbursed");
				const r = inG.filter((a) => a.stage === "rejected");
				return {
					name: g,
					applications: inG.length,
					approval: d.length + r.length ? (d.length / (d.length + r.length)) * 100 : 0,
					value: d.reduce((s, a) => s + a.offeredAmount, 0),
					avgScore: inG.reduce((s, a) => s + a.riskScore, 0) / inG.length,
					avgPd: inG.reduce((s, a) => s + a.pdPct, 0) / inG.length,
				};
			})
			.sort((a, b) => b.applications - a.applications);
	}, [apps, dim]);

	const scoreHist = useMemo(() => {
		const buckets = [
			["0–30", 0, 30],
			["31–45", 31, 45],
			["46–60", 46, 60],
			["61–75", 61, 75],
			["76–85", 76, 85],
			["86–100", 86, 100],
		] as const;
		return buckets.map(([name, lo, hi]) => ({ name, value: apps.filter((a) => a.riskScore >= lo && a.riskScore <= hi).length }));
	}, [apps]);

	const ticketMix = useMemo(
		() =>
			[
				["≤ ₹25k", 0, 25000],
				["₹25k–50k", 25001, 50000],
				["₹50k–1L", 50001, 100000],
				["₹1L–2L", 100001, 200000],
				["> ₹2L", 200001, 1e9],
			].map(([name, lo, hi]) => ({ name: name as string, value: disbursed.filter((a) => a.offeredAmount >= (lo as number) && a.offeredAmount <= (hi as number)).length })),
		[disbursed],
	);

	const expectedLoss = disbursed.reduce((s, a) => s + (a.offeredAmount * a.pdPct) / 100, 0);
	const thinFileShare = (apps.filter((a) => a.bureau.thin).length / apps.length) * 100;

	return (
		<div className="space-y-8">
			<PageHeader
				title="Portfolio & Risk"
				subtitle="What the book we are writing actually looks like, and where the loss is likely to come from."
			/>

			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
				<Kpi icon={Banknote} tone="brand" label="Book originated" value={inrCompact(k.disbursedValue)} sub={`${k.disbursed} loans`} />
				<Kpi icon={ShieldAlert} tone="red" label="Expected loss" value={inrCompact(expectedLoss)} sub={`${pct((expectedLoss / Math.max(1, k.disbursedValue)) * 100)} of book`} />
				<Kpi icon={Percent} tone="amber" label="Avg APR" value={`${k.avgApprovedRoi.toFixed(1)}%`} sub="Risk-based pricing" />
				<Kpi icon={Target} tone="green" label="Approval rate" value={pct(k.approvalRate)} sub="Of decided applications" />
				<Kpi icon={Users} tone="blue" label="Thin-file share" value={pct(thinFileShare)} sub="No bureau score" />
				<Kpi icon={TrendingUp} tone="slate" label="Avg ticket" value={inrCompact(k.avgTicket)} sub="Disbursed" />
			</div>

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
				<Card className="xl:col-span-2" icon={Banknote} title="Origination value" subtitle="Daily disbursed value, last 30 days">
					<ValueLine data={trend.map((d) => ({ date: d.date, value: d.value }))} />
				</Card>
				<Card icon={ShieldAlert} title="Risk score distribution" subtitle="All applications">
					<VBar data={scoreHist} height={220} />
				</Card>
			</div>

			<Card
				icon={Target} title="Cut the book"
				subtitle="Approval rate and exposure by any dimension — the view management asks for in every review"
				right={
					<select value={dim} onChange={(e) => setDim(e.target.value as typeof dim)} className="px-2 py-1.5 text-xs rounded-xl border border-[#FF6B1A]/20">
						<option value="city">By city</option>
						<option value="employment">By employment type</option>
						<option value="product">By product</option>
						<option value="channel">By acquisition channel</option>
						<option value="lender">By lender</option>
					</select>
				}
			>
				<div className="overflow-x-auto thin-scroll max-h-[420px] overflow-y-auto">
					<table className="w-full text-sm min-w-[720px]">
						<thead className="bg-white sticky top-0">
							<tr className="text-left text-xs uppercase tracking-wider font-medium text-gray-500 border-b border-[#FF6B1A]/20">
								<th className="py-2 pr-4">{dim}</th>
								<th className="py-2 pr-4 text-right">Applications</th>
								<th className="py-2 pr-4">Volume share</th>
								<th className="py-2 pr-4 text-right">Approval</th>
								<th className="py-2 pr-4 text-right">Avg score</th>
								<th className="py-2 pr-4 text-right">Avg PD</th>
								<th className="py-2 pr-4 text-right">Disbursed value</th>
							</tr>
						</thead>
						<tbody>
							{cut.map((c) => (
								<tr key={c.name} className="border-b border-gray-50 last:border-0">
									<td className="py-2.5 pr-4 text-[#333333]">{c.name}</td>
									<td className="py-2.5 pr-4 text-right tabular-nums">{c.applications}</td>
									<td className="py-2.5 pr-4 w-36">
										<Progress value={(c.applications / cut[0].applications) * 100} />
									</td>
									<td className="py-2.5 pr-4 text-right tabular-nums">
										<span className={c.approval < 35 ? "text-red-600 font-medium" : c.approval > 55 ? "text-emerald-600 font-medium" : ""}>{pct(c.approval)}</span>
									</td>
									<td className="py-2.5 pr-4 text-right tabular-nums">{c.avgScore.toFixed(0)}</td>
									<td className="py-2.5 pr-4 text-right tabular-nums">{pct(c.avgPd)}</td>
									<td className="py-2.5 pr-4 text-right tabular-nums font-medium">{inrCompact(c.value)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</Card>

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
				<Card icon={TrendingUp} title="Ticket size mix" subtitle="Disbursed loans">
					<HBar data={ticketMix} />
				</Card>
				<Card icon={Users} title="Employment mix" subtitle="All applications">
					<Donut data={groupCount(apps, (a) => a.applicant.employment)} />
				</Card>
				<Card icon={Percent} title="Band concentration" subtitle="Exposure by internal risk band">
					<div className="space-y-3 pt-2">
						{bands.map((b) => (
							<div key={b.band} className="flex items-center gap-3">
								<BandBadge band={b.band} />
								<div className="flex-1">
									<div className="flex justify-between text-[11px] text-[#333333]/70 mb-1">
										<span>{b.applications} applications · PD {pct(b.avgPd)}</span>
										<span className="font-medium tabular-nums">{inrCompact(b.value)}</span>
									</div>
									<Progress value={(b.value / Math.max(1, bands[0].value + bands[1].value + bands[2].value + bands[3].value)) * 100} tone={b.band === "D" ? "red" : b.band === "C" ? "amber" : "green"} />
								</div>
							</div>
						))}
					</div>
				</Card>
			</div>
		</div>
	);
}
