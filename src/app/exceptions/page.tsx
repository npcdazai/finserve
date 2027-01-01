"use client";

import { HBar } from "@/components/charts";
import { BandBadge, Button, Card, Empty, Kpi, PageHeader, Pill, StageBadge } from "@/components/ui";
import { groupCount } from "@/lib/analytics";
import { ago, inr } from "@/lib/format";
import { useStore } from "@/lib/store";
import { AlertTriangle, Clock, RefreshCcw, UserCheck, Wrench } from "lucide-react";
import Link from "next/link";
import React, { useMemo, useState } from "react";

const PLAYBOOK: Record<string, string> = {
	"Penny-drop bank verification failed": "Ask the customer to re-enter account details, then re-run penny drop.",
	"e-NACH mandate registration failed": "Switch the mandate to debit-card flow and resend the link.",
	"DigiLocker Aadhaar fetch timed out": "Retry the DigiLocker pull; fall back to offline Aadhaar XML after two failures.",
	"e-Sign OTP not completed by customer": "Trigger a reminder notification; call after 4 hours.",
	"Bureau vendor timeout — retry pending": "Retry the bureau call; route to the secondary vendor if it fails again.",
	"Selfie / liveness mismatch": "Request a fresh selfie capture in good lighting; escalate to manual KYC review.",
	"Customer did not upload bank statement": "Send the Account Aggregator consent link again.",
	"Lender API rejected disbursal payload": "Check the lender limit allocation and resubmit the payout.",
};

export default function ExceptionsPage() {
	const { apps, now, resolveException, reassign } = useStore();
	const [group, setGroup] = useState<string>("");

	const stuck = useMemo(() => apps.filter((a) => !!a.stuckReason), [apps]);
	const mix = useMemo(() => groupCount(stuck, (a) => a.stuckReason as string), [stuck]);
	const shown = useMemo(
		() => (group ? stuck.filter((a) => a.stuckReason === group) : stuck).sort((a, b) => new Date(a.slaDueAt).getTime() - new Date(b.slaDueAt).getTime()),
		[stuck, group],
	);
	const breached = stuck.filter((a) => new Date(a.slaDueAt) < now);
	const valueAtRisk = stuck.reduce((s, a) => s + a.requestedAmount, 0);

	return (
		<div className="space-y-8">
			<PageHeader
				title="Exception Console"
				subtitle="Applications a machine could not finish. Each one is a customer waiting and a conversion at risk."
			/>

			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
				<Kpi icon={AlertTriangle} tone="red" label="Open exceptions" value={String(stuck.length)} sub={`${((stuck.length / apps.length) * 100).toFixed(1)}% of all applications`} />
				<Kpi icon={Clock} tone="amber" label="Past SLA" value={String(breached.length)} sub="Escalate first" />
				<Kpi icon={Wrench} tone="blue" label="Distinct failure types" value={String(mix.length)} sub="Each has a playbook" />
				<Kpi icon={UserCheck} tone="brand" label="Value at risk" value={inr(valueAtRisk)} sub="Requested amounts held up" />
			</div>

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
				<Card icon={Wrench} title="Failures by type" subtitle="Click a bar's row below to filter the work list">
					{mix.length ? <HBar data={mix} color="#F59E0B" height={300} /> : <Empty text="No open exceptions." />}
				</Card>

				<Card
					className="xl:col-span-2"
					icon={AlertTriangle} title="Work list"
					subtitle={group ? `Filtered: ${group}` : "All open exceptions, most urgent first"}
					right={
						<select value={group} onChange={(e) => setGroup(e.target.value)} className="px-3 py-2 text-xs rounded-xl border border-[#FF6B1A]/20 bg-white">
							<option value="">All failure types</option>
							{mix.map((m) => (
								<option key={m.name} value={m.name}>
									{m.name} ({m.value})
								</option>
							))}
						</select>
					}
					bodyClassName="p-0"
				>
					<div className="max-h-[560px] overflow-y-auto thin-scroll divide-y divide-gray-100">
						{shown.slice(0, 60).map((a) => (
							<div key={a.id} className="p-4 hover:bg-[#FF6B1A]/5">
								<div className="flex flex-wrap items-center gap-2">
									<BandBadge band={a.riskBand} />
									<Link href={`/applications/${a.id}`} className="text-sm font-medium text-[#333333] hover:text-[#FF6B1A]">
										{a.applicant.name}
									</Link>
									<span className="text-[11px] text-[#333333]/40">{a.id}</span>
									<StageBadge stage={a.stage} />
									{new Date(a.slaDueAt) < now ? <Pill tone="red">breached {ago(a.slaDueAt, now)}</Pill> : <Pill tone="green">on track</Pill>}
									<span className="ml-auto text-xs tabular-nums text-[#333333]/70">{inr(a.requestedAmount)}</span>
								</div>
								<p className="text-xs text-amber-800 mt-2 font-medium">{a.stuckReason}</p>
								<p className="text-[11px] text-[#333333]/50 mt-0.5">Playbook: {PLAYBOOK[a.stuckReason as string] ?? "Review manually."}</p>
								<div className="flex items-center gap-2 mt-2.5">
									<Button size="sm" onClick={() => resolveException(a.id, PLAYBOOK[a.stuckReason as string] ?? "Resolved manually")}>
										<span className="flex items-center gap-1.5">
											<RefreshCcw size={12} /> Run playbook
										</span>
									</Button>
									<Button size="sm" variant="outline" onClick={() => reassign(a.id, "Ops — Escalation desk")}>
										Escalate
									</Button>
									<Link href={`/applications/${a.id}`} className="text-xs text-[#FF6B1A] font-medium hover:underline ml-auto">
										Open file →
									</Link>
								</div>
							</div>
						))}
						{shown.length === 0 && <Empty text="Nothing stuck right now." />}
					</div>
				</Card>
			</div>
		</div>
	);
}
