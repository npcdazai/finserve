"use client";

import { VBar } from "@/components/charts";
import { BandBadge, Button, Card, PageHeader, Pill, Progress } from "@/components/ui";
import { CURRENT_POLICY, simulate, type PolicyKnobs } from "@/lib/analytics";
import { inrCompact, pct } from "@/lib/format";
import { useStore } from "@/lib/store";
import { RotateCcw, Scale, ShieldAlert, Sliders, Target, TrendingDown, TrendingUp } from "lucide-react";
import React, { useMemo, useState } from "react";

/**
 * Policy simulator.
 *
 * Credit policy changes are usually argued from intuition because nobody can see the
 * consequence until a month of originations has gone through. The dataset carries the
 * raw decision inputs, so a threshold change can be replayed over the whole book and
 * the trade-off — volume against expected loss — shown before anyone signs off.
 */
export default function PolicyPage() {
	const { apps, scale, atScale } = useStore();
	const [p, setP] = useState<PolicyKnobs>(CURRENT_POLICY);

	const base = useMemo(() => simulate(apps, CURRENT_POLICY), [apps]);
	const sim = useMemo(() => simulate(apps, p), [apps, p]);

	const dirty = JSON.stringify(p) !== JSON.stringify(CURRENT_POLICY);
	const n = (v: number) => Math.round(v * scale).toLocaleString("en-IN");
	const v = (x: number) => inrCompact(x * scale);

	const set = <K extends keyof PolicyKnobs>(k: K, val: PolicyKnobs[K]) => setP((prev) => ({ ...prev, [k]: val }));

	return (
		<div className="space-y-8">
			<PageHeader
				title="Policy Simulator"
				subtitle="Move a cut-off and see what it does to volume and to loss, before it goes live."
				right={
					dirty ? (
						<Button variant="outline" onClick={() => setP(CURRENT_POLICY)}>
							<span className="flex items-center gap-2">
								<RotateCcw size={14} /> Reset to live policy
							</span>
						</Button>
					) : (
						<Pill tone="green">Matches live policy</Pill>
					)
				}
			/>

			{/* Impact strip */}
			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
				<Delta
					label="Applications eligible"
					now={n(sim.eligible)}
					deltaPct={pctChange(base.eligible, sim.eligible)}
					goodWhenUp
					sub={`${pct(sim.eligibleRate)} of applications`}
				/>
				<Delta label="Book originated" now={v(sim.bookValue)} deltaPct={pctChange(base.bookValue, sim.bookValue)} goodWhenUp sub="At current offers" />
				<Delta label="Expected loss" now={v(sim.expectedLoss)} deltaPct={pctChange(base.expectedLoss, sim.expectedLoss)} goodWhenUp={false} sub={`${pct(sim.lossRatePct)} of book`} />
				<Delta label="Straight-through" now={n(sim.autoApproved)} deltaPct={pctChange(base.autoApproved, sim.autoApproved)} goodWhenUp sub={`${n(sim.manualReview)} need a human`} />
			</div>

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
				{/* Knobs */}
				<Card icon={Sliders} title="Rule thresholds" subtitle="Every change re-runs the whole sample instantly">
					<div className="space-y-6">
						<Knob
							label="Minimum bureau score"
							value={p.minBureauScore}
							min={550}
							max={780}
							step={5}
							onChange={(x) => set("minBureauScore", x)}
							live={CURRENT_POLICY.minBureauScore}
						/>
						<Knob
							label="FOIR ceiling"
							value={p.maxFoirPct}
							min={25}
							max={80}
							step={1}
							suffix="%"
							onChange={(x) => set("maxFoirPct", x)}
							live={CURRENT_POLICY.maxFoirPct}
						/>
						<Knob
							label="Minimum monthly income"
							value={p.minMonthlyIncome}
							min={10000}
							max={60000}
							step={1000}
							prefix="₹"
							onChange={(x) => set("minMonthlyIncome", x)}
							live={CURRENT_POLICY.minMonthlyIncome}
						/>
						<Knob
							label="Max bureau enquiries (3m)"
							value={p.maxEnquiries3m}
							min={0}
							max={10}
							step={1}
							onChange={(x) => set("maxEnquiries3m", x)}
							live={CURRENT_POLICY.maxEnquiries3m}
						/>
						<Knob
							label="Max DPD 30+ in 12m"
							value={p.maxDpd30Plus}
							min={0}
							max={5}
							step={1}
							onChange={(x) => set("maxDpd30Plus", x)}
							live={CURRENT_POLICY.maxDpd30Plus}
						/>

						<div className="space-y-3 pt-2 border-t border-gray-100">
							<Toggle label="Accept thin-file applicants" checked={p.allowThinFile} onChange={(x) => set("allowThinFile", x)} />
							<Toggle label="Accept prior write-off / settled" checked={p.allowWrittenOff} onChange={(x) => set("allowWrittenOff", x)} />
						</div>

						<div className="pt-2 border-t border-gray-100">
							<p className="text-xs text-[#333333]/50 font-medium mb-3">Auto-approve without a human (bands)</p>
							<div className="flex gap-2">
								{(["A", "B", "C", "D"] as const).map((b) => (
									<button
										key={b}
										onClick={() =>
											set("autoApproveBands", p.autoApproveBands.includes(b) ? p.autoApproveBands.filter((x) => x !== b) : [...p.autoApproveBands, b])
										}
										className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all duration-300 cursor-pointer ${
											p.autoApproveBands.includes(b)
												? "bg-[#FF6B1A] text-white border-[#FF6B1A] shadow-lg"
												: "bg-white text-[#333333]/50 border-[#FF6B1A]/20 hover:border-[#FF6B1A]/40"
										}`}
									>
										{b}
									</button>
								))}
							</div>
						</div>
					</div>
				</Card>

				{/* Trade-off */}
				<Card
					className="xl:col-span-2"
					icon={Scale}
					title="The trade-off"
					subtitle={atScale ? "Modelled at production volume (~5,000/day)" : "Sample counts"}
				>
					<div className="space-y-6">
						<div className="grid grid-cols-1 md:grid-cols-3 gap-5">
							<Compare label="Eligible rate" base={pct(base.eligibleRate)} now={pct(sim.eligibleRate)} />
							<Compare label="Avg PD of accepted" base={pct(base.avgPd)} now={pct(sim.avgPd)} invert />
							<Compare label="Loss rate on book" base={pct(base.lossRatePct)} now={pct(sim.lossRatePct)} invert />
						</div>

						<div>
							<p className="text-sm font-bold text-[#333333] mb-3">Accepted population by risk band</p>
							<VBar data={sim.bandMix.map((b) => ({ name: `Band ${b.band}`, value: Math.round(b.count * scale) }))} height={220} />
						</div>

						<div>
							<p className="text-sm font-bold text-[#333333] mb-3">Where the accepted book sits</p>
							<div className="space-y-3">
								{sim.bandMix.map((b) => {
									const baseCount = base.bandMix.find((x) => x.band === b.band)?.count ?? 0;
									const ch = pctChange(baseCount, b.count);
									return (
										<div key={b.band} className="flex items-center gap-4">
											<BandBadge band={b.band as "A" | "B" | "C" | "D"} />
											<div className="flex-1">
												<div className="flex justify-between text-xs mb-1.5">
													<span className="text-[#333333]/70 font-medium">{n(b.count)} applications</span>
													<span className={`font-bold ${ch === 0 ? "text-[#333333]/40" : ch > 0 ? "text-emerald-600" : "text-red-600"}`}>
														{ch === 0 ? "no change" : `${ch > 0 ? "+" : ""}${ch.toFixed(0)}%`}
													</span>
												</div>
												<Progress
													value={sim.eligible ? (b.count / sim.eligible) * 100 : 0}
													tone={b.band === "D" ? "red" : b.band === "C" ? "amber" : "green"}
												/>
											</div>
										</div>
									);
								})}
							</div>
						</div>

						<div className="rounded-2xl bg-gray-50 border border-[#FF6B1A]/20 p-5">
							<p className="text-sm font-bold text-[#333333] mb-2">What this change means</p>
							<p className="text-sm text-[#333333]/70 leading-relaxed">{narrate(base, sim, n, v)}</p>
						</div>
					</div>
				</Card>
			</div>
		</div>
	);
}

function pctChange(from: number, to: number) {
	if (!from) return to ? 100 : 0;
	return ((to - from) / from) * 100;
}

function narrate(
	base: ReturnType<typeof simulate>,
	sim: ReturnType<typeof simulate>,
	n: (v: number) => string,
	v: (v: number) => string,
) {
	const dv = sim.eligible - base.eligible;
	const dl = sim.expectedLoss - base.expectedLoss;
	if (dv === 0 && Math.abs(dl) < 1) return "Identical to the live policy — nothing has moved yet. Drag a threshold to see the effect.";
	const volume = dv >= 0 ? `accepts ${n(dv)} more applications` : `turns away ${n(-dv)} applications`;
	const loss = dl >= 0 ? `adds ${v(dl)} of expected loss` : `removes ${v(-dl)} of expected loss`;
	const verdict =
		dv > 0 && dl < 0
			? "More volume and less loss — take it."
			: dv < 0 && dl < 0
				? `Safer, but it costs ${v(base.bookValue - sim.bookValue)} of originations. Worth it only if the loss saving beats the lost margin.`
				: dv > 0 && dl > 0
					? `Growth bought with risk. The loss rate moves from ${base.lossRatePct.toFixed(2)}% to ${sim.lossRatePct.toFixed(2)}% of book.`
					: "Less volume and more loss — this is the wrong direction.";
	return `Against the live policy this ${volume} and ${loss}. ${verdict}`;
}

function Knob({
	label,
	value,
	min,
	max,
	step,
	onChange,
	live,
	prefix,
	suffix,
}: {
	label: string;
	value: number;
	min: number;
	max: number;
	step: number;
	onChange: (v: number) => void;
	live: number;
	prefix?: string;
	suffix?: string;
}) {
	const changed = value !== live;
	return (
		<div>
			<div className="flex items-center justify-between mb-2">
				<span className="text-xs text-[#333333]/70 font-medium">{label}</span>
				<span className={`text-sm font-bold tabular-nums ${changed ? "text-[#FF6B1A]" : "text-[#333333]"}`}>
					{prefix}
					{value.toLocaleString("en-IN")}
					{suffix}
					{changed && <span className="text-xs text-[#333333]/40 font-medium ml-2">was {prefix}{live.toLocaleString("en-IN")}{suffix}</span>}
				</span>
			</div>
			<input
				type="range"
				min={min}
				max={max}
				step={step}
				value={value}
				onChange={(e) => onChange(Number(e.target.value))}
				className="w-full accent-[#FF6B1A] cursor-pointer"
			/>
		</div>
	);
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
	return (
		<label className="flex items-center justify-between cursor-pointer">
			<span className="text-xs text-[#333333]/70 font-medium">{label}</span>
			<button
				onClick={() => onChange(!checked)}
				className={`w-11 h-6 rounded-full transition-colors duration-300 relative ${checked ? "bg-[#FF6B1A]" : "bg-[#333333]/20"}`}
				type="button"
			>
				<span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all duration-300 ${checked ? "left-[22px]" : "left-0.5"}`} />
			</button>
		</label>
	);
}

function Compare({ label, base, now, invert }: { label: string; base: string; now: string; invert?: boolean }) {
	const changed = base !== now;
	const worse = invert ? parseFloat(now) > parseFloat(base) : parseFloat(now) < parseFloat(base);
	return (
		<div className="rounded-2xl border border-[#FF6B1A]/20 p-4 bg-white">
			<p className="text-xs text-[#333333]/50 font-medium">{label}</p>
			<p className={`text-2xl font-bold mt-1 ${!changed ? "text-[#333333]" : worse ? "text-red-600" : "text-emerald-600"}`}>{now}</p>
			<p className="text-xs text-[#333333]/40 mt-0.5">live policy: {base}</p>
		</div>
	);
}

function Delta({
	label,
	now,
	deltaPct,
	goodWhenUp,
	sub,
}: {
	label: string;
	now: string;
	deltaPct: number;
	goodWhenUp: boolean;
	sub: string;
}) {
	const flat = Math.abs(deltaPct) < 0.05;
	const good = goodWhenUp ? deltaPct > 0 : deltaPct < 0;
	const Icon = flat ? Target : deltaPct > 0 ? TrendingUp : TrendingDown;
	return (
		<div className="bg-[#333333] rounded-3xl shadow-lg border border-[#FF6B1A]/20 p-6">
			<div className="flex items-center justify-between mb-4">
				<div className="w-12 h-12 bg-[#FF6B1A] rounded-2xl flex items-center justify-center">
					{flat ? <ShieldAlert className="w-6 h-6 text-white" /> : <Icon className="w-6 h-6 text-white" />}
				</div>
				{!flat && (
					<span className={`text-sm font-bold px-3 py-1 rounded-full ${good ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"}`}>
						{deltaPct > 0 ? "+" : ""}
						{deltaPct.toFixed(1)}%
					</span>
				)}
			</div>
			<h3 className="text-white/80 font-medium text-sm mb-1">{label}</h3>
			<p className="text-2xl font-bold text-white tabular-nums">{now}</p>
			<p className="text-xs text-white/50 mt-1">{sub}</p>
		</div>
	);
}
