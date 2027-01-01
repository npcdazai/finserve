"use client";

import type { Stage } from "@/lib/types";
import { STAGE_LABEL } from "@/lib/types";
import type { LucideIcon } from "lucide-react";
import React from "react";

/**
 * Visual language mirrors the Quick Money admin portal:
 * charcoal #333333 + #FF6B1A accent, rounded-3xl glass panels,
 * orange icon tiles in section headers, staggered fade-in-up entrances.
 */

export function PageHeader({ title, subtitle, right }: { title: string; subtitle: string; right?: React.ReactNode }) {
	return (
		<div className="relative">
			<div className="absolute -top-4 -left-4 w-24 h-24 bg-[#FF6B1A]/20 rounded-full blur-2xl animate-pulse" />
			<div className="absolute -top-2 -right-8 w-32 h-32 bg-[#FF6B1A]/20 rounded-full blur-2xl animate-pulse animation-delay-1000" />
			<div className="relative flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1 className="text-4xl font-bold text-[#333333] mb-2">{title}</h1>
					<p className="text-[#333333]/60 text-lg">{subtitle}</p>
				</div>
				{right}
			</div>
		</div>
	);
}

export function Card({
	title,
	subtitle,
	icon: Icon,
	right,
	children,
	className = "",
	bodyClassName = "",
}: {
	title?: string;
	subtitle?: string;
	icon?: LucideIcon;
	right?: React.ReactNode;
	children: React.ReactNode;
	className?: string;
	bodyClassName?: string;
}) {
	return (
		<section
			className={`bg-white/70 backdrop-blur-xl rounded-3xl shadow-xl border border-[#FF6B1A]/20 hover:shadow-2xl transition-all duration-500 ${className}`}
		>
			{(title || right) && (
				<header className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
					<div className="flex items-center space-x-3 min-w-0">
						{Icon && (
							<div className="w-10 h-10 bg-[#FF6B1A] rounded-2xl flex items-center justify-center shrink-0">
								<Icon className="w-5 h-5 text-white" />
							</div>
						)}
						<div className="min-w-0">
							{title && <h2 className="text-xl font-bold text-[#333333] truncate">{title}</h2>}
							{subtitle && <p className="text-sm text-[#333333]/60 mt-0.5">{subtitle}</p>}
						</div>
					</div>
					{right}
				</header>
			)}
			<div className={`px-6 pb-6 ${bodyClassName}`}>{children}</div>
		</section>
	);
}

/** Dark metric tile that flips to solid orange on hover — the admin portal's MetricCard. */
export function Kpi({
	label,
	value,
	sub,
	icon: Icon,
	delta,
}: {
	label: string;
	value: string;
	sub?: string;
	icon: LucideIcon;
	tone?: string;
	delta?: { value: number; good: boolean };
}) {
	return (
		<div className="bg-[#333333] backdrop-blur-xl rounded-3xl shadow-lg border border-[#FF6B1A]/20 p-6 hover:bg-[#FF6B1A] hover:shadow-xl transition-all duration-500 group">
			<div className="flex items-center justify-between mb-4">
				<div className="w-12 h-12 bg-[#FF6B1A] group-hover:bg-white rounded-2xl flex items-center justify-center transition-colors duration-500">
					<Icon className="w-6 h-6 text-white group-hover:text-[#FF6B1A] transition-colors duration-500" />
				</div>
				{delta && (
					<div className="flex items-center px-3 py-1 rounded-full bg-white/10 group-hover:bg-white/25 transition-colors duration-500">
						<span className={`text-sm font-medium ${delta.good ? "text-emerald-300" : "text-red-300"} group-hover:text-[#333333]`}>
							{delta.value >= 0 ? "▲" : "▼"} {Math.abs(delta.value).toFixed(1)}%
						</span>
					</div>
				)}
			</div>
			<h3 className="text-white/80 group-hover:text-[#333333] font-medium text-sm mb-1 transition-colors duration-500">{label}</h3>
			<p className="text-2xl font-bold text-white group-hover:text-[#333333] transition-colors duration-500 tabular-nums">{value}</p>
			{sub && <p className="text-xs text-white/50 group-hover:text-[#333333]/70 mt-1 transition-colors duration-500">{sub}</p>}
		</div>
	);
}

const STAGE_TONE: Record<Stage, string> = {
	lead: "bg-[#333333]/10 text-[#333333] border-[#333333]/20",
	kyc: "bg-sky-500/10 text-sky-700 border-sky-500/20",
	bureau: "bg-indigo-500/10 text-indigo-700 border-indigo-500/20",
	bank_analysis: "bg-violet-500/10 text-violet-700 border-violet-500/20",
	credit_review: "bg-amber-500/10 text-amber-700 border-amber-500/20",
	sanction: "bg-[#FF6B1A]/10 text-[#FF6B1A] border-[#FF6B1A]/20",
	disbursal: "bg-cyan-500/10 text-cyan-700 border-cyan-500/20",
	disbursed: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
	rejected: "bg-red-500/10 text-red-700 border-red-500/20",
	withdrawn: "bg-[#333333]/10 text-[#333333]/60 border-[#333333]/20",
};

export function StageBadge({ stage }: { stage: Stage }) {
	return (
		<span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${STAGE_TONE[stage]}`}>
			{STAGE_LABEL[stage]}
		</span>
	);
}

export function BandBadge({ band }: { band: "A" | "B" | "C" | "D" }) {
	const tone = {
		A: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
		B: "bg-sky-500/10 text-sky-700 border-sky-500/20",
		C: "bg-amber-500/10 text-amber-700 border-amber-500/20",
		D: "bg-red-500/10 text-red-700 border-red-500/20",
	}[band];
	return <span className={`inline-flex w-9 h-9 items-center justify-center rounded-2xl text-sm font-bold border ${tone}`}>{band}</span>;
}

export function Pill({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "green" | "red" | "amber" | "blue" }) {
	const tones = {
		slate: "bg-[#333333]/10 text-[#333333] border-[#333333]/20",
		green: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
		red: "bg-red-500/10 text-red-700 border-red-500/20",
		amber: "bg-amber-500/10 text-amber-700 border-amber-500/20",
		blue: "bg-sky-500/10 text-sky-700 border-sky-500/20",
	};
	return <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${tones[tone]}`}>{children}</span>;
}

export function StatusDot({ status }: { status: "pass" | "fail" | "warn" | "pending" }) {
	const c = { pass: "bg-emerald-500", fail: "bg-red-500", warn: "bg-amber-500", pending: "bg-[#333333]/25" }[status];
	return <span className={`inline-block w-2.5 h-2.5 rounded-full ${c}`} />;
}

export function Empty({ text }: { text: string }) {
	return <div className="py-16 text-center text-sm text-[#333333]/40">{text}</div>;
}

export function Button({
	children,
	onClick,
	variant = "primary",
	size = "md",
	disabled,
	type = "button",
	className = "",
}: {
	children: React.ReactNode;
	onClick?: () => void;
	variant?: "primary" | "ghost" | "danger" | "outline" | "success";
	size?: "sm" | "md";
	disabled?: boolean;
	type?: "button" | "submit";
	className?: string;
}) {
	const variants = {
		primary:
			"bg-gradient-to-r from-[#FF6B1A] to-[#E55A00] text-white shadow-lg hover:from-[#E55A00] hover:to-[#CC5000] hover:scale-105 disabled:from-[#FF6B1A]/30 disabled:to-[#FF6B1A]/30 disabled:hover:scale-100",
		success: "bg-emerald-600 text-white shadow-lg hover:bg-emerald-700 hover:scale-105 disabled:bg-emerald-600/30",
		danger: "bg-red-600 text-white shadow-lg hover:bg-red-700 hover:scale-105 disabled:bg-red-600/30",
		outline: "bg-[#FF6B1A]/10 text-[#FF6B1A] border border-[#FF6B1A]/20 hover:bg-[#FF6B1A] hover:text-white hover:shadow-lg",
		ghost: "text-[#333333]/70 hover:bg-[#333333]/5 hover:text-[#333333]",
	};
	const sizes = { sm: "px-4 py-2 text-xs", md: "px-6 py-3 text-sm" };
	return (
		<button
			type={type}
			disabled={disabled}
			onClick={onClick}
			className={`rounded-xl font-semibold transition-all duration-300 cursor-pointer disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
		>
			{children}
		</button>
	);
}

export function Progress({ value, tone = "brand" }: { value: number; tone?: "brand" | "green" | "red" | "amber" }) {
	const c = { brand: "bg-[#FF6B1A]", green: "bg-emerald-500", red: "bg-red-500", amber: "bg-amber-500" }[tone];
	return (
		<div className="w-full h-2 bg-[#333333]/10 rounded-full overflow-hidden">
			<div className={`h-full rounded-full transition-all duration-500 ${c}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
		</div>
	);
}

/** Shared table chrome — matches the admin portal's user-management table. */
export function Th({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
	return <th className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${className}`}>{children}</th>;
}

export function Td({
	children,
	className = "",
	onClick,
}: {
	children: React.ReactNode;
	className?: string;
	onClick?: React.MouseEventHandler<HTMLTableCellElement>;
}) {
	return (
		<td className={`px-6 py-4 ${className}`} onClick={onClick}>
			{children}
		</td>
	);
}
