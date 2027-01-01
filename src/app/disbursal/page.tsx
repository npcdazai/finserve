"use client";

import { Donut } from "@/components/charts";
import { BandBadge, Button, Card, Empty, Kpi, PageHeader, Pill, Td, Th } from "@/components/ui";
import { groupCount } from "@/lib/analytics";
import { dt, inr, inrCompact } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Banknote, CheckCircle2, Clock, Landmark } from "lucide-react";
import Link from "next/link";
import React, { useMemo, useState } from "react";

export default function DisbursalPage() {
	const { apps, now, advance, notify } = useStore();
	const [sel, setSel] = useState<string[]>([]);

	const ready = useMemo(() => apps.filter((a) => a.stage === "disbursal"), [apps]);
	const sanctioned = useMemo(() => apps.filter((a) => a.stage === "sanction"), [apps]);
	const todayKey = now.toISOString().slice(0, 10);
	const doneToday = useMemo(() => apps.filter((a) => a.disbursedAt?.slice(0, 10) === todayKey), [apps, todayKey]);

	const byLender = useMemo(() => groupCount(ready, (a) => a.lender), [ready]);
	const batchValue = ready.filter((a) => sel.includes(a.id)).reduce((s, a) => s + a.offeredAmount, 0);

	const runBatch = () => {
		const ids = sel.length ? sel : ready.map((a) => a.id);
		ids.forEach((id) => advance(id, "disbursed", `${id} disbursed`));
		notify(`Payout batch released — ${ids.length} loans, ${inrCompact(ready.filter((a) => ids.includes(a.id)).reduce((s, a) => s + a.offeredAmount, 0))}`, "ok");
		setSel([]);
	};

	return (
		<div className="space-y-8">
			<PageHeader
				title="Disbursal"
				subtitle="Sanctioned loans arrive here once the customer has e-signed and the mandate is live."
				right={
					<Button onClick={runBatch} disabled={ready.length === 0}>
						Release Payout Batch{sel.length ? ` (${sel.length} · ${inrCompact(batchValue)})` : ready.length ? ` (all ${ready.length})` : ""}
					</Button>
				}
			/>

			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
				<Kpi icon={Banknote} tone="brand" label="Awaiting payout" value={String(ready.length)} sub={inrCompact(ready.reduce((s, a) => s + a.offeredAmount, 0))} />
				<Kpi icon={Clock} tone="amber" label="Sanctioned, unsigned" value={String(sanctioned.length)} sub="Waiting on customer e-sign" />
				<Kpi icon={CheckCircle2} tone="green" label="Disbursed today" value={String(doneToday.length)} sub={inrCompact(doneToday.reduce((s, a) => s + a.offeredAmount, 0))} />
				<Kpi icon={Landmark} tone="blue" label="Lenders in batch" value={String(byLender.length)} sub="Co-lending split applies" />
			</div>

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
				<Card
					className="xl:col-span-2"
					icon={Banknote} title="Payout queue"
					subtitle="Select the loans to release, or send the whole batch"
					bodyClassName="p-0"
					right={
						<button onClick={() => setSel(sel.length === ready.length ? [] : ready.map((a) => a.id))} className="text-xs text-[#FF6B1A] font-medium">
							{sel.length === ready.length && ready.length ? "Clear selection" : "Select all"}
						</button>
					}
				>
					<div className="max-h-[520px] overflow-y-auto thin-scroll">
						<table className="w-full text-sm">
							<thead className="bg-gray-50 sticky top-0">
								<tr>
									<Th className="w-10" />
									<Th>Borrower</Th>
									<Th>Lender</Th>
									<Th className="!text-right">Amount</Th>
									<Th className="!text-right">Terms</Th>
									<Th>Sanctioned</Th>
								</tr>
							</thead>
							<tbody>
								{ready.map((a) => (
									<tr key={a.id} className="border-t border-gray-100 hover:bg-[#FF6B1A]/5 transition-colors duration-200">
										<Td>
											<input
												type="checkbox"
												checked={sel.includes(a.id)}
												onChange={(e) => setSel(e.target.checked ? [...sel, a.id] : sel.filter((s) => s !== a.id))}
											/>
										</Td>
										<Td>
											<div className="flex items-center gap-2">
												<BandBadge band={a.riskBand} />
												<div>
													<Link href={`/applications/${a.id}`} className="font-medium text-[#333333] hover:text-[#FF6B1A] leading-tight block">
														{a.applicant.name}
													</Link>
													<span className="text-[11px] text-[#333333]/50">
														{a.id} · {a.bank.bank}
													</span>
												</div>
											</div>
										</Td>
										<Td className="text-xs text-[#333333]/70">{a.lender}</Td>
										<Td className="text-right tabular-nums font-bold">{inr(a.offeredAmount)}</Td>
										<Td className="text-right text-xs text-[#333333]/50 tabular-nums">
											{a.offeredTenureDays}d @ {a.interestRatePa}%
										</Td>
										<Td className="text-xs text-[#333333]/50">{dt(a.decidedAt)}</Td>
									</tr>
								))}
							</tbody>
						</table>
						{ready.length === 0 && <Empty text="Payout queue is clear." />}
					</div>
				</Card>

				<div className="space-y-8">
					<Card icon={Landmark} title="Batch by lender" subtitle="Where the money comes from">
						{byLender.length ? <Donut data={byLender} /> : <Empty text="Nothing queued." />}
					</Card>
					<Card icon={CheckCircle2} title="Recently disbursed" subtitle="Last 8 payouts" bodyClassName="p-0">
						<div className="divide-y divide-gray-100 max-h-72 overflow-y-auto thin-scroll">
							{apps
								.filter((a) => a.stage === "disbursed")
								.sort((a, b) => new Date(b.disbursedAt || 0).getTime() - new Date(a.disbursedAt || 0).getTime())
								.slice(0, 8)
								.map((a) => (
									<Link key={a.id} href={`/applications/${a.id}`} className="flex items-center gap-2 px-4 py-2.5 hover:bg-[#FF6B1A]/5">
										<div className="min-w-0 flex-1">
											<p className="text-xs font-medium text-[#333333] truncate">{a.applicant.name}</p>
											<p className="text-[11px] text-[#333333]/50 truncate">{a.utr}</p>
										</div>
										<Pill tone="green">{inr(a.offeredAmount)}</Pill>
									</Link>
								))}
						</div>
					</Card>
				</div>
			</div>
		</div>
	);
}
