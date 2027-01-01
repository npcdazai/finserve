"use client";

import { APPLICATIONS, SAMPLE_SCALE, TODAY } from "@/data/generate";
import type { Application, Decision, Role, Stage } from "@/lib/types";
import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

export const CURRENT_USERS: Record<Role, string> = {
	credit: "Ananya Rao · Credit Analyst",
	operations: "Tarun Kulkarni · Ops Executive",
	management: "Dev Kapoor · Head of Credit",
};

export interface Toast {
	id: number;
	text: string;
	tone: "ok" | "warn" | "info";
}

interface StoreValue {
	apps: Application[];
	now: Date;
	role: Role;
	setRole: (r: Role) => void;
	/** Show counts and values lifted to the ~5,000/day production volume. */
	atScale: boolean;
	setAtScale: (v: boolean) => void;
	/** Multiplier to apply when atScale is on (1 when off). */
	scale: number;
	toasts: Toast[];
	notify: (text: string, tone?: Toast["tone"]) => void;
	decide: (id: string, decision: Exclude<Decision, null>, payload: { amount: number; tenure: number; roi: number; note: string }) => void;
	bulkDecide: (ids: string[], decision: Exclude<Decision, null>, note: string) => void;
	reassign: (id: string, to: string) => void;
	resolveException: (id: string, note: string) => void;
	advance: (id: string, to: Stage, note: string) => void;
	reset: () => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
	const [apps, setApps] = useState<Application[]>(APPLICATIONS);
	const [role, setRole] = useState<Role>("credit");
	const [atScale, setAtScale] = useState(true);
	const [toasts, setToasts] = useState<Toast[]>([]);
	const now = TODAY;

	const notify = useCallback((text: string, tone: Toast["tone"] = "ok") => {
		const id = Date.now() + Math.random();
		setToasts((t) => [...t, { id, text, tone }]);
		setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
	}, []);

	const patch = useCallback((id: string, fn: (a: Application) => Application) => {
		setApps((list) => list.map((a) => (a.id === id ? fn(a) : a)));
	}, []);

	const decide = useCallback<StoreValue["decide"]>(
		(id, decision, payload) => {
			const actor = CURRENT_USERS[role];
			patch(id, (a) => {
				const stage: Stage = decision === "approve" ? "sanction" : decision === "reject" ? "rejected" : "credit_review";
				return {
					...a,
					stage,
					subStatus: decision === "refer" ? "Referred to Credit Head" : decision === "approve" ? "Awaiting customer e-sign" : "Closed",
					decision,
					decidedBy: actor,
					decidedAt: new Date().toISOString(),
					decisionNote: payload.note,
					offeredAmount: payload.amount,
					offeredTenureDays: payload.tenure,
					interestRatePa: payload.roi,
					rejectionReason: decision === "reject" ? payload.note : undefined,
					stuckReason: undefined,
					updatedAt: new Date().toISOString(),
					timeline: [
						...a.timeline,
						{
							at: new Date().toISOString(),
							stage,
							actor,
							action: decision === "approve" ? "Approved" : decision === "reject" ? "Rejected" : "Referred for second review",
							note: payload.note,
						},
					],
				};
			});
			notify(
				decision === "approve"
					? `${id} approved — sanction letter sent to customer`
					: decision === "reject"
						? `${id} rejected`
						: `${id} referred to Credit Head`,
				decision === "reject" ? "warn" : "ok",
			);
		},
		[notify, patch, role],
	);

	const bulkDecide = useCallback<StoreValue["bulkDecide"]>(
		(ids, decision, note) => {
			ids.forEach((id) => {
				const a = apps.find((x) => x.id === id);
				if (a) decide(id, decision, { amount: a.offeredAmount, tenure: a.offeredTenureDays, roi: a.interestRatePa, note });
			});
			notify(`${ids.length} application(s) ${decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "referred"} in bulk`, "ok");
		},
		[apps, decide, notify],
	);

	const reassign = useCallback<StoreValue["reassign"]>(
		(id, to) => {
			patch(id, (a) => ({
				...a,
				assignedTo: to,
				updatedAt: new Date().toISOString(),
				timeline: [...a.timeline, { at: new Date().toISOString(), stage: a.stage, actor: CURRENT_USERS[role], action: "Reassigned", note: `Now with ${to}` }],
			}));
			notify(`${id} reassigned to ${to}`, "info");
		},
		[notify, patch, role],
	);

	const resolveException = useCallback<StoreValue["resolveException"]>(
		(id, note) => {
			patch(id, (a) => ({
				...a,
				stuckReason: undefined,
				subStatus: "In progress",
				updatedAt: new Date().toISOString(),
				timeline: [...a.timeline, { at: new Date().toISOString(), stage: a.stage, actor: CURRENT_USERS[role], action: "Exception resolved", note }],
			}));
			notify(`Exception on ${id} resolved`, "ok");
		},
		[notify, patch, role],
	);

	const advance = useCallback<StoreValue["advance"]>(
		(id, to, note) => {
			patch(id, (a) => ({
				...a,
				stage: to,
				subStatus: to === "disbursed" ? "Closed" : "In progress",
				disbursedAt: to === "disbursed" ? new Date().toISOString() : a.disbursedAt,
				utr: to === "disbursed" ? `UTR${Math.floor(100000000000 + Math.random() * 899999999999)}` : a.utr,
				updatedAt: new Date().toISOString(),
				timeline: [...a.timeline, { at: new Date().toISOString(), stage: to, actor: CURRENT_USERS[role], action: `Moved to ${to}`, note }],
			}));
			notify(note, "ok");
		},
		[notify, patch, role],
	);

	const reset = useCallback(() => {
		setApps(APPLICATIONS);
		notify("Demo data reset to its seeded state", "info");
	}, [notify]);

	const value = useMemo(
		() => ({
			apps,
			now,
			role,
			setRole,
			atScale,
			setAtScale,
			scale: atScale ? SAMPLE_SCALE : 1,
			toasts,
			notify,
			decide,
			bulkDecide,
			reassign,
			resolveException,
			advance,
			reset,
		}),
		[apps, now, role, atScale, toasts, notify, decide, bulkDecide, reassign, resolveException, advance, reset],
	);

	return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
	const v = useContext(Ctx);
	if (!v) throw new Error("useStore must be used inside StoreProvider");
	return v;
}
