"use client";

import { CURRENT_USERS, useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import {
	AlertTriangle,
	Banknote,
	ChevronRight,
	ClipboardCheck,
	FileSearch,
	LayoutDashboard,
	LogOut,
	Menu,
	PieChart,
	RotateCcw,
	ScrollText,
	Search,
	Sliders,
	X,
	Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useMemo, useState } from "react";

const NAV = [
	{ href: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["credit", "operations", "management"] },
	{ href: "/review", label: "Rapid Review", icon: Zap, roles: ["credit"] },
	{ href: "/queue", label: "Credit Queue", icon: ClipboardCheck, roles: ["credit", "management"] },
	{ href: "/applications", label: "All Applications", icon: FileSearch, roles: ["credit", "operations", "management"] },
	{ href: "/exceptions", label: "Exceptions", icon: AlertTriangle, roles: ["operations", "management"] },
	{ href: "/disbursal", label: "Disbursal", icon: Banknote, roles: ["operations", "management"] },
	{ href: "/portfolio", label: "Portfolio & Risk", icon: PieChart, roles: ["management", "credit"] },
	{ href: "/policy", label: "Policy Simulator", icon: Sliders, roles: ["management", "credit"] },
	{ href: "/audit", label: "Audit Trail", icon: ScrollText, roles: ["credit", "operations", "management"] },
] as const;

const ROLE_LABEL: Record<Role, string> = {
	credit: "Credit",
	operations: "Ops",
	management: "Mgmt",
};

export default function AppShell({ children }: { children: React.ReactNode }) {
	const { role, setRole, toasts, apps, now, reset, notify } = useStore();
	const pathname = usePathname();
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [hovered, setHovered] = useState<string | null>(null);
	const [q, setQ] = useState("");

	const nav = NAV.filter((n) => (n.roles as readonly string[]).includes(role));

	const alerts = useMemo(() => {
		const breach = apps.filter((a) => !["disbursed", "rejected", "withdrawn"].includes(a.stage) && new Date(a.slaDueAt) < now).length;
		return { breach };
	}, [apps, now]);

	const results = useMemo(() => {
		const t = q.trim().toLowerCase();
		if (t.length < 2) return [];
		return apps
			.filter((a) => a.id.toLowerCase().includes(t) || a.applicant.name.toLowerCase().includes(t) || a.applicant.phone.includes(t) || a.applicant.pan.toLowerCase().includes(t))
			.slice(0, 6);
	}, [apps, q]);

	const counts: Record<string, number> = {
		"/queue": apps.filter((a) => a.stage === "credit_review").length,
		"/exceptions": apps.filter((a) => !!a.stuckReason).length,
		"/disbursal": apps.filter((a) => a.stage === "disbursal").length,
		"/review": apps.filter((a) => a.stage === "credit_review").length,
	};

	return (
		<div className="flex min-h-screen bg-gray-50 max-w-screen">
			{/* Sidebar — charcoal rail, Quick Money admin portal treatment */}
			<div
				className={`fixed left-0 top-0 h-full w-[18rem] xl:w-[22rem] bg-[#333333] backdrop-blur-xl border-r border-white/10 shadow-2xl z-50 flex flex-col transition-transform duration-300 ${
					open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
				}`}
			>
				<div className="absolute inset-0 bg-gradient-to-b from-[#333333]/90 via-[#333333] to-[#333333]" />

				<div className="relative z-10 flex flex-col h-full">
					{/* Brand */}
					<div className="flex-shrink-0 p-6 xl:p-8 border-b border-white/10">
						<div className="flex items-center space-x-4">
							<div className="w-14 h-14 rounded-2xl bg-[#FF6B1A] grid place-items-center text-white font-bold text-xl shadow-lg">FS</div>
							<div>
								<h1 className="text-2xl font-bold text-white leading-tight">Finserv</h1>
								<p className="text-[#FF6B1A] font-semibold text-sm">Loan Origination</p>
							</div>
							<button className="ml-auto lg:hidden text-white/60 hover:text-white" onClick={() => setOpen(false)} aria-label="Close menu">
								<X size={20} />
							</button>
						</div>
					</div>

					{/* Role switcher */}
					<div className="flex-shrink-0 px-6 py-5 border-b border-white/10">
						<p className="text-[10px] uppercase tracking-wider text-white/40 mb-3 font-semibold">Viewing as</p>
						<div className="grid grid-cols-3 gap-2">
							{(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
								<button
									key={r}
									onClick={() => {
										setRole(r);
										const allowed = NAV.filter((n) => (n.roles as readonly string[]).includes(r)).map((n) => n.href);
										if (!allowed.some((h) => pathname === h || (h !== "/" && pathname.startsWith(h)))) router.push("/");
									}}
									className={`py-2.5 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer ${
										role === r ? "bg-[#FF6B1A] text-white shadow-lg scale-105" : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
									}`}
								>
									{ROLE_LABEL[r]}
								</button>
							))}
						</div>
						<p className="text-xs text-white/50 mt-3 truncate">{CURRENT_USERS[role]}</p>
					</div>

					{/* Navigation */}
					<nav className="flex-1 overflow-y-auto p-5 xl:p-6 hide-scrollbar">
						<ul className="space-y-2.5">
							{nav.map((item, index) => {
								const Icon = item.icon;
								const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
								const isHovered = hovered === item.href;
								const c = counts[item.href];

								return (
									<li key={item.href} style={{ animationDelay: `${index * 50}ms` }} className="animate-fade-in-up">
										<Link
											href={item.href}
											onClick={() => setOpen(false)}
											onMouseEnter={() => setHovered(item.href)}
											onMouseLeave={() => setHovered(null)}
											className={`group relative w-full flex items-center space-x-4 px-4 py-3.5 rounded-2xl text-left transition-all duration-300 transform cursor-pointer ${
												isActive ? "bg-[#FF6B1A] text-white shadow-lg scale-105" : "text-white/80 hover:bg-white/5 hover:scale-105"
											}`}
										>
											{isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-white rounded-r-full" />}

											<div
												className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 shrink-0 ${
													isActive || isHovered ? "bg-white shadow-lg" : "bg-white/10 group-hover:bg-white/20"
												}`}
											>
												<Icon className={`w-5 h-5 transition-all duration-300 ${isActive || isHovered ? "text-[#333333]" : "text-white"}`} />
											</div>

											<div className="flex-1 min-w-0">
												<span className={`font-semibold transition-all duration-300 ${isActive ? "text-white" : "text-white/80 group-hover:text-white"}`}>
													{item.label}
												</span>
											</div>

											{!!c && (
												<span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${isActive ? "bg-white/25 text-white" : "bg-white/10 text-white/70"}`}>
													{c}
												</span>
											)}

											<ChevronRight
												className={`w-4 h-4 transition-all duration-300 shrink-0 ${
													isActive ? "text-white rotate-90" : "text-white/40 group-hover:text-white/60 group-hover:translate-x-1"
												}`}
											/>
										</Link>
									</li>
								);
							})}
						</ul>
					</nav>

					{/* Footer actions */}
					<div className="flex-shrink-0 p-5 xl:p-6 border-t border-white/10 space-y-2">
						<button
							onClick={reset}
							className="group w-full flex items-center space-x-4 px-4 py-3 rounded-2xl text-left transition-all duration-300 cursor-pointer text-white/80 hover:bg-white/5 hover:scale-105 hover:text-white"
						>
							<div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/10 group-hover:bg-white/20 transition-all duration-300">
								<RotateCcw className="w-5 h-5 text-white" />
							</div>
							<span className="flex-1 font-semibold text-sm">Reset Demo Data</span>
						</button>
						<button
							onClick={() => notify("Sign-out is out of scope for this prototype", "info")}
							className="group w-full flex items-center space-x-4 px-4 py-3 rounded-2xl text-left transition-all duration-300 cursor-pointer text-white/80 hover:bg-red-500/20 hover:scale-105 hover:text-white"
						>
							<div className="w-10 h-10 rounded-xl flex items-center justify-center bg-red-500/20 group-hover:bg-red-500/40 transition-all duration-300">
								<LogOut className="w-5 h-5 text-red-400 group-hover:text-white transition-all duration-300" />
							</div>
							<span className="flex-1 font-semibold text-sm">Logout</span>
							<ChevronRight className="w-4 h-4 text-white/40 group-hover:text-white/60 group-hover:translate-x-1 transition-all duration-300" />
						</button>
					</div>
				</div>
			</div>

			{open && <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden animate-fade-in" onClick={() => setOpen(false)} />}

			{/* Content */}
			<div className="flex-1 lg:pl-[18rem] xl:pl-[22rem] overflow-x-auto min-w-0">
				<header className="h-20 bg-white/70 backdrop-blur-xl border-b border-[#FF6B1A]/20 flex items-center gap-4 px-6 sticky top-0 z-30">
					<button className="lg:hidden text-[#333333]" onClick={() => setOpen(true)} aria-label="Open menu">
						<Menu size={22} />
					</button>

					<div className="relative flex-1 max-w-md">
						<Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#333333]/40" />
						<input
							value={q}
							onChange={(e) => setQ(e.target.value)}
							placeholder="Search application ID, name, PAN or phone…"
							className="w-full pl-11 pr-4 py-3 text-sm rounded-xl border border-[#FF6B1A]/20 bg-white focus:outline-none focus:border-[#FF6B1A] transition-colors"
						/>
						{results.length > 0 && (
							<div className="absolute top-full mt-2 w-full bg-white rounded-2xl border border-[#FF6B1A]/20 shadow-2xl overflow-hidden animate-scale-in">
								{results.map((r) => (
									<button
										key={r.id}
										onMouseDown={() => {
											router.push(`/applications/${r.id}`);
											setQ("");
										}}
										className="w-full text-left px-4 py-3 hover:bg-[#FF6B1A]/5 border-b border-gray-50 last:border-0 cursor-pointer"
									>
										<p className="text-sm font-semibold text-[#333333]">{r.applicant.name}</p>
										<p className="text-xs text-[#333333]/50">
											{r.id} · {r.applicant.pan} · {r.applicant.city}
										</p>
									</button>
								))}
							</div>
						)}
					</div>

					<div className="ml-auto flex items-center gap-4">
						{alerts.breach > 0 && (
							<Link
								href="/queue"
								className="hidden sm:flex items-center gap-2 text-xs font-bold text-red-600 bg-red-500/10 border border-red-500/20 px-4 py-2 rounded-full hover:bg-red-500 hover:text-white transition-all duration-300"
							>
								<AlertTriangle size={14} /> {alerts.breach} SLA breaches
							</Link>
						)}
						<div className="text-right hidden sm:block">
							<p className="text-sm font-bold text-[#333333] leading-tight">{CURRENT_USERS[role].split(" · ")[0]}</p>
							<p className="text-xs text-[#333333]/50 leading-tight">{CURRENT_USERS[role].split(" · ")[1]}</p>
						</div>
						<div className="w-11 h-11 rounded-2xl bg-[#FF6B1A]/10 border border-[#FF6B1A]/20 text-[#FF6B1A] grid place-items-center text-sm font-bold">
							{CURRENT_USERS[role].slice(0, 2).toUpperCase()}
						</div>
					</div>
				</header>

				<main className="p-6 xl:p-8 space-y-8">{children}</main>
			</div>

			{/* Toasts */}
			<div className="fixed bottom-6 right-6 z-[60] space-y-3">
				{toasts.map((t) => (
					<div
						key={t.id}
						className={`animate-scale-in px-6 py-4 rounded-2xl shadow-2xl text-sm font-semibold text-white max-w-sm ${
							t.tone === "ok" ? "bg-emerald-600" : t.tone === "warn" ? "bg-red-600" : "bg-[#333333]"
						}`}
					>
						{t.text}
					</div>
				))}
			</div>
		</div>
	);
}
