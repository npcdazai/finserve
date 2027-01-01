"use client";

import { BandBadge, Button, Empty, PageHeader, Pill, StageBadge, Td, Th } from "@/components/ui";
import { ago, inr } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Application, Stage } from "@/lib/types";
import { STAGE_LABEL, STAGE_ORDER } from "@/lib/types";
import { AlertTriangle, ArrowUpDown, Download, Filter, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useMemo, useState } from "react";

type SortKey = "created" | "amount" | "score" | "sla";

export interface Filters {
	stages: Stage[];
	bands: string[];
	owner: string;
	priority: string;
	slaOnly: boolean;
	exceptionsOnly: boolean;
	text: string;
}

export const EMPTY_FILTERS: Filters = {
	stages: [],
	bands: [],
	owner: "",
	priority: "",
	slaOnly: false,
	exceptionsOnly: false,
	text: "",
};

export default function ApplicationTable({
	source,
	lockedStages,
	allowBulk = false,
	title,
	subtitle,
}: {
	source: Application[];
	lockedStages?: Stage[];
	allowBulk?: boolean;
	title: string;
	subtitle: string;
}) {
	const { now, bulkDecide } = useStore();
	const router = useRouter();
	const [f, setF] = useState<Filters>(EMPTY_FILTERS);
	const [sort, setSort] = useState<SortKey>("sla");
	const [page, setPage] = useState(0);
	const [sel, setSel] = useState<string[]>([]);
	const perPage = 25;

	const owners = useMemo(() => [...new Set(source.map((a) => a.assignedTo))].sort(), [source]);

	const rows = useMemo(() => {
		const t = f.text.trim().toLowerCase();
		const out = source.filter((a) => {
			if (f.stages.length && !f.stages.includes(a.stage)) return false;
			if (f.bands.length && !f.bands.includes(a.riskBand)) return false;
			if (f.owner && a.assignedTo !== f.owner) return false;
			if (f.priority && a.priority !== f.priority) return false;
			if (f.slaOnly && !(new Date(a.slaDueAt) < now && !["disbursed", "rejected", "withdrawn"].includes(a.stage))) return false;
			if (f.exceptionsOnly && !a.stuckReason) return false;
			if (t && !(a.id.toLowerCase().includes(t) || a.applicant.name.toLowerCase().includes(t) || a.applicant.city.toLowerCase().includes(t) || a.applicant.pan.toLowerCase().includes(t))) return false;
			return true;
		});
		out.sort((a, b) => {
			if (sort === "amount") return b.requestedAmount - a.requestedAmount;
			if (sort === "score") return a.riskScore - b.riskScore;
			if (sort === "created") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
			return new Date(a.slaDueAt).getTime() - new Date(b.slaDueAt).getTime();
		});
		return out;
	}, [source, f, sort, now]);

	const pageRows = rows.slice(page * perPage, page * perPage + perPage);
	const pages = Math.ceil(rows.length / perPage);
	const stageOptions = lockedStages ?? ([...STAGE_ORDER, "rejected", "withdrawn"] as Stage[]);

	const toggle = <K extends "stages" | "bands">(key: K, v: string) =>
		setF((p) => ({
			...p,
			[key]: (p[key] as string[]).includes(v) ? (p[key] as string[]).filter((x) => x !== v) : [...(p[key] as string[]), v],
		}) as Filters);

	const exportCsv = () => {
		const head = ["ID", "Name", "City", "Stage", "Band", "Score", "Requested", "Offered", "Owner", "SLA due"];
		const body = rows.map((a) => [a.id, a.applicant.name, a.applicant.city, STAGE_LABEL[a.stage], a.riskBand, a.riskScore, a.requestedAmount, a.offeredAmount, a.assignedTo, a.slaDueAt]);
		const csv = [head, ...body].map((r) => r.join(",")).join("\n");
		const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
		const a = document.createElement("a");
		a.href = url;
		a.download = "applications.csv";
		a.click();
		URL.revokeObjectURL(url);
	};

	const active = f.stages.length + f.bands.length + (f.owner ? 1 : 0) + (f.priority ? 1 : 0) + (f.slaOnly ? 1 : 0) + (f.exceptionsOnly ? 1 : 0);

	return (
		<div className="space-y-8">
			<PageHeader
				title={title}
				subtitle={subtitle}
				right={
					<Button variant="outline" size="sm" onClick={exportCsv}>
						<span className="flex items-center gap-2">
							<Download size={14} /> Export CSV
						</span>
					</Button>
				}
			/>

			{/* Filter bar */}
			<div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-[#FF6B1A]/20 shadow-xl p-5 space-y-4">
				<div className="flex flex-wrap items-center gap-2">
					<span className="flex items-center gap-1.5 text-xs font-medium text-[#333333]/50">
						<Filter size={13} /> Filters {active > 0 && <span className="bg-[#FF6B1A]/10 text-[#FF6B1A] px-1.5 rounded">{active}</span>}
					</span>
					<input
						value={f.text}
						onChange={(e) => {
							setF({ ...f, text: e.target.value });
							setPage(0);
						}}
						placeholder="Name, ID, PAN, city…"
						className="px-3 py-1.5 text-xs rounded-xl border border-[#FF6B1A]/20 focus:outline-none focus:border-[#FF6B1A] w-52"
					/>
					<select
						value={f.owner}
						onChange={(e) => setF({ ...f, owner: e.target.value })}
						className="px-2 py-1.5 text-xs rounded-xl border border-[#FF6B1A]/20"
					>
						<option value="">All owners</option>
						{owners.map((o) => (
							<option key={o} value={o}>
								{o}
							</option>
						))}
					</select>
					<select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} className="px-2 py-1.5 text-xs rounded-xl border border-[#FF6B1A]/20">
						<option value="">Any priority</option>
						<option value="high">High</option>
						<option value="medium">Medium</option>
						<option value="low">Low</option>
					</select>
					<select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="px-2 py-1.5 text-xs rounded-xl border border-[#FF6B1A]/20">
						<option value="sla">Sort: SLA urgency</option>
						<option value="created">Sort: Newest</option>
						<option value="amount">Sort: Largest ticket</option>
						<option value="score">Sort: Riskiest first</option>
					</select>
					<label className="flex items-center gap-1.5 text-xs text-[#333333]/70 cursor-pointer">
						<input type="checkbox" checked={f.slaOnly} onChange={(e) => setF({ ...f, slaOnly: e.target.checked })} /> SLA breached
					</label>
					<label className="flex items-center gap-1.5 text-xs text-[#333333]/70 cursor-pointer">
						<input type="checkbox" checked={f.exceptionsOnly} onChange={(e) => setF({ ...f, exceptionsOnly: e.target.checked })} /> Exceptions
					</label>
					{active > 0 && (
						<button onClick={() => setF(EMPTY_FILTERS)} className="text-xs text-[#333333]/50 hover:text-red-600 flex items-center gap-1">
							<X size={12} /> Clear
						</button>
					)}
				</div>

				<div className="flex flex-wrap items-center gap-1.5">
					{stageOptions.map((s) => (
						<button
							key={s}
							onClick={() => {
								toggle("stages", s);
								setPage(0);
							}}
							className={`px-2 py-1 rounded-md text-[11px] border transition-colors ${
								f.stages.includes(s) ? "bg-[#FF6B1A] text-white border-[#FF6B1A]" : "bg-white text-[#333333]/70 border-[#FF6B1A]/20 hover:border-[#FF6B1A]/40"
							}`}
						>
							{STAGE_LABEL[s]}
						</button>
					))}
					<span className="w-px h-4 bg-[#333333]/15 mx-1" />
					{(["A", "B", "C", "D"] as const).map((b) => (
						<button
							key={b}
							onClick={() => toggle("bands", b)}
							className={`px-2 py-1 rounded-md text-[11px] border ${
								f.bands.includes(b) ? "bg-[#333333] text-white border-[#333333]" : "bg-white text-[#333333]/70 border-[#FF6B1A]/20"
							}`}
						>
							Band {b}
						</button>
					))}
				</div>
			</div>

			{allowBulk && sel.length > 0 && (
				<div className="bg-[#333333] text-white rounded-3xl px-6 py-4 flex flex-wrap items-center gap-3 shadow-xl animate-scale-in">
					<span className="text-sm">{sel.length} selected</span>
					<div className="ml-auto flex gap-2">
						<Button size="sm" variant="success" onClick={() => { bulkDecide(sel, "approve", "Bulk approved — within policy, band A/B"); setSel([]); }}>
							Approve all
						</Button>
						<Button size="sm" variant="danger" onClick={() => { bulkDecide(sel, "reject", "Bulk rejected — outside policy"); setSel([]); }}>
							Reject all
						</Button>
						<Button size="sm" variant="outline" onClick={() => { bulkDecide(sel, "refer", "Referred for second review"); setSel([]); }}>
							Refer all
						</Button>
						<Button size="sm" variant="ghost" className="text-[#333333]/25" onClick={() => setSel([])}>
							Cancel
						</Button>
					</div>
				</div>
			)}

			<div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-[#FF6B1A]/20 shadow-xl overflow-hidden">
				<div className="overflow-x-auto thin-scroll">
					<table className="w-full text-sm min-w-[1050px]">
						<thead className="bg-gray-50">
							<tr>
								{allowBulk && (
									<Th className="w-10">
										<input
											type="checkbox"
											checked={pageRows.length > 0 && pageRows.every((r) => sel.includes(r.id))}
											onChange={(e) => setSel(e.target.checked ? [...new Set([...sel, ...pageRows.map((r) => r.id)])] : sel.filter((s) => !pageRows.some((r) => r.id === s)))}
										/>
									</Th>
								)}
								<Th>Applicant</Th>
								<Th>Stage</Th>
								<Th>
									<span className="inline-flex items-center gap-1">
										Risk <ArrowUpDown size={11} />
									</span>
								</Th>
								<Th className="!text-right">Requested</Th>
								<Th className="!text-right">FOIR</Th>
								<Th>Owner</Th>
								<Th>SLA</Th>
								<Th />
							</tr>
						</thead>
						<tbody>
							{pageRows.map((a) => {
								const breached = new Date(a.slaDueAt) < now && !["disbursed", "rejected", "withdrawn"].includes(a.stage);
								return (
									<tr
										key={a.id}
										onClick={() => router.push(`/applications/${a.id}`)}
										className="border-t border-gray-100 hover:bg-[#FF6B1A]/5 cursor-pointer transition-colors duration-200"
									>
										{allowBulk && (
											<Td onClick={(e) => e.stopPropagation()}>
												<input
													type="checkbox"
													checked={sel.includes(a.id)}
													onChange={(e) => setSel(e.target.checked ? [...sel, a.id] : sel.filter((s) => s !== a.id))}
												/>
											</Td>
										)}
										<Td>
											<div className="flex items-center gap-2">
												<div>
													<p className="font-medium text-[#333333] leading-tight">{a.applicant.name}</p>
													<p className="text-[11px] text-[#333333]/50 leading-tight">
														{a.id} · {a.applicant.city} · {a.applicant.employment}
													</p>
												</div>
												{a.fraudFlags.length > 0 && <AlertTriangle size={14} className="text-red-500 shrink-0" />}
											</div>
										</Td>
										<Td>
											<StageBadge stage={a.stage} />
											{a.stuckReason && <p className="text-[10px] text-amber-700 mt-1 max-w-[180px] truncate">{a.stuckReason}</p>}
										</Td>
										<Td>
											<div className="flex items-center gap-2">
												<BandBadge band={a.riskBand} />
												<div className="text-[11px] leading-tight">
													<p className="text-[#333333]/80 tabular-nums">{a.riskScore}/100</p>
													<p className="text-[#333333]/40 tabular-nums">{a.bureau.thin ? "Thin file" : `CB ${a.bureau.score}`}</p>
												</div>
											</div>
										</Td>
										<Td className="text-right tabular-nums">
											<p className="text-[#333333]">{inr(a.requestedAmount)}</p>
											<p className="text-[11px] text-[#333333]/40">{a.requestedTenureDays}d · {a.interestRatePa}%</p>
										</Td>
										<Td className="text-right tabular-nums">
											<span className={a.foirPct > 50 ? "text-red-600 font-medium" : "text-[#333333]/80"}>{a.foirPct}%</span>
										</Td>
										<Td className="text-xs text-[#333333]/70">{a.assignedTo}</Td>
										<Td>
											{["disbursed", "rejected", "withdrawn"].includes(a.stage) ? (
												<Pill>closed</Pill>
											) : breached ? (
												<Pill tone="red">breached {ago(a.slaDueAt, now)}</Pill>
											) : (
												<Pill tone="green">on track</Pill>
											)}
										</Td>
										<Td className="text-right">
											<Link href={`/applications/${a.id}`} onClick={(e) => e.stopPropagation()} className="text-xs text-[#FF6B1A] font-medium hover:underline">
												Open
											</Link>
										</Td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
				{rows.length === 0 && <Empty text="No applications match these filters." />}
				{pages > 1 && (
					<div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 text-xs text-[#333333]/50">
						<span>
							Showing {page * perPage + 1}–{Math.min((page + 1) * perPage, rows.length)} of {rows.length.toLocaleString("en-IN")}
						</span>
						<div className="flex gap-2">
							<Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
								Previous
							</Button>
							<Button size="sm" variant="outline" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>
								Next
							</Button>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
