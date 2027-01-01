"use client";

import { Card, Empty, PageHeader, Pill, StageBadge, Td, Th } from "@/components/ui";
import { dt } from "@/lib/format";
import { useStore } from "@/lib/store";
import { STAGE_LABEL } from "@/lib/types";
import { ScrollText, ShieldAlert } from "lucide-react";
import Link from "next/link";
import React, { useMemo, useState } from "react";

export default function AuditPage() {
	const { apps } = useStore();
	const [q, setQ] = useState("");
	const [actorFilter, setActorFilter] = useState("");

	const events = useMemo(() => {
		const all = apps.flatMap((a) =>
			a.timeline.map((e) => ({ ...e, appId: a.id, name: a.applicant.name, currentStage: a.stage })),
		);
		return all.sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime());
	}, [apps]);

	const actors = useMemo(() => [...new Set(events.map((e) => e.actor))].sort(), [events]);

	const shown = useMemo(() => {
		const t = q.trim().toLowerCase();
		return events
			.filter((e) => (actorFilter ? e.actor === actorFilter : true))
			.filter((e) => (t ? e.appId.toLowerCase().includes(t) || e.name.toLowerCase().includes(t) || e.action.toLowerCase().includes(t) : true))
			.slice(0, 300);
	}, [events, q, actorFilter]);

	const overrides = useMemo(
		() => apps.filter((a) => a.decision === "approve" && a.policyRules.some((r) => r.hard && r.status === "fail")),
		[apps],
	);

	return (
		<div className="space-y-8">
			<PageHeader
				title="Audit Trail"
				subtitle="Every state change, system and human, with the actor attached."
			/>

			{overrides.length > 0 && (
				<Card icon={ShieldAlert} title="Policy overrides" subtitle={`${overrides.length} approvals that breached at least one hard rule`} bodyClassName="p-0">
					<div className="divide-y divide-gray-100 max-h-60 overflow-y-auto thin-scroll">
						{overrides.slice(0, 20).map((a) => (
							<Link key={a.id} href={`/applications/${a.id}`} className="flex flex-wrap items-center gap-2 px-4 py-2.5 hover:bg-[#FF6B1A]/5">
								<span className="text-xs font-medium text-[#333333]">{a.applicant.name}</span>
								<span className="text-[11px] text-[#333333]/40">{a.id}</span>
								<Pill tone="red">{a.policyRules.filter((r) => r.hard && r.status === "fail").map((r) => r.code).join(", ")}</Pill>
								<span className="ml-auto text-[11px] text-[#333333]/50">{a.decidedBy} · {dt(a.decidedAt)}</span>
							</Link>
						))}
					</div>
				</Card>
			)}

			<Card
				icon={ScrollText} title="Event log"
				subtitle={`${shown.length} most recent of ${events.length.toLocaleString("en-IN")} events`}
				right={
					<div className="flex gap-2">
						<input
							value={q}
							onChange={(e) => setQ(e.target.value)}
							placeholder="Search ID, name, action…"
							className="px-4 py-2 text-xs rounded-xl border border-[#FF6B1A]/20 bg-white w-48"
						/>
						<select value={actorFilter} onChange={(e) => setActorFilter(e.target.value)} className="px-3 py-2 text-xs rounded-xl border border-[#FF6B1A]/20 bg-white max-w-44">
							<option value="">All actors</option>
							{actors.map((a) => (
								<option key={a} value={a}>
									{a}
								</option>
							))}
						</select>
					</div>
				}
				bodyClassName="p-0"
			>
				<div className="max-h-[620px] overflow-y-auto thin-scroll">
					<table className="w-full text-sm min-w-[760px]">
						<thead className="bg-gray-50 sticky top-0">
							<tr>
								<Th>When</Th>
								<Th>Application</Th>
								<Th>Stage</Th>
								<Th>Action</Th>
								<Th>Actor</Th>
							</tr>
						</thead>
						<tbody>
							{shown.map((e, i) => (
								<tr key={i} className="border-t border-gray-100 hover:bg-[#FF6B1A]/5">
									<Td className="text-xs text-[#333333]/50 whitespace-nowrap">{dt(e.at)}</Td>
									<Td>
										<Link href={`/applications/${e.appId}`} className="text-xs text-[#333333] hover:text-[#FF6B1A]">
											{e.name}
										</Link>
										<p className="text-[11px] text-[#333333]/40">{e.appId}</p>
									</Td>
									<Td>
										<StageBadge stage={e.stage} />
									</Td>
									<Td>
										<p className="text-xs text-[#333333]">{e.action}</p>
										{e.note && <p className="text-[11px] text-[#333333]/50">{e.note}</p>}
									</Td>
									<Td className="text-xs text-[#333333]/70">
										<span className="inline-flex items-center gap-1.5">
											<ScrollText size={11} className="text-[#333333]/25" />
											{e.actor}
										</span>
									</Td>
								</tr>
							))}
						</tbody>
					</table>
					{shown.length === 0 && <Empty text="No events match." />}
				</div>
			</Card>
		</div>
	);
}
