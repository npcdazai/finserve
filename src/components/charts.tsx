"use client";

import React from "react";
import {
	Area,
	AreaChart,
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	Legend,
	Line,
	LineChart,
	Pie,
	PieChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";

export const PALETTE = ["#FF6B1A", "#0EA5E9", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444", "#64748B", "#14B8A6"];

const axis = { fontSize: 11, fill: "#64748B" };
const tip = {
	contentStyle: { fontSize: 12, borderRadius: 8, border: "1px solid #E2E8F0", boxShadow: "0 4px 12px rgba(0,0,0,.08)" },
};

export function TrendChart({ data }: { data: { date: string; received: number; disbursed: number; rejected: number }[] }) {
	return (
		<ResponsiveContainer width="100%" height={260}>
			<AreaChart data={data} margin={{ top: 5, right: 5, left: -18, bottom: 0 }}>
				<defs>
					<linearGradient id="gRec" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stopColor="#FF6B1A" stopOpacity={0.35} />
						<stop offset="100%" stopColor="#FF6B1A" stopOpacity={0} />
					</linearGradient>
				</defs>
				<CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
				<XAxis dataKey="date" tick={axis} tickFormatter={(v: string) => v.slice(8) + "/" + v.slice(5, 7)} />
				<YAxis tick={axis} />
				<Tooltip {...tip} />
				<Legend wrapperStyle={{ fontSize: 11 }} />
				<Area type="monotone" dataKey="received" name="Received" stroke="#FF6B1A" fill="url(#gRec)" strokeWidth={2} />
				<Line type="monotone" dataKey="disbursed" name="Disbursed" stroke="#10B981" strokeWidth={2} dot={false} />
				<Line type="monotone" dataKey="rejected" name="Rejected" stroke="#EF4444" strokeWidth={2} dot={false} />
			</AreaChart>
		</ResponsiveContainer>
	);
}

export function HBar({ data, color = "#FF6B1A", height = 260 }: { data: { name: string; value: number }[]; color?: string; height?: number }) {
	return (
		<ResponsiveContainer width="100%" height={height}>
			<BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
				<CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
				<XAxis type="number" tick={axis} />
				<YAxis type="category" dataKey="name" tick={{ ...axis, fontSize: 10 }} width={170} />
				<Tooltip {...tip} cursor={{ fill: "#F8FAFC" }} />
				<Bar dataKey="value" fill={color} radius={[0, 4, 4, 0]} barSize={14} />
			</BarChart>
		</ResponsiveContainer>
	);
}

export function VBar({ data, height = 240 }: { data: { name: string; value: number }[]; height?: number }) {
	return (
		<ResponsiveContainer width="100%" height={height}>
			<BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
				<CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
				<XAxis dataKey="name" tick={{ ...axis, fontSize: 10 }} />
				<YAxis tick={axis} />
				<Tooltip {...tip} cursor={{ fill: "#F8FAFC" }} />
				<Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={28}>
					{data.map((_, i) => (
						<Cell key={i} fill={PALETTE[i % PALETTE.length]} />
					))}
				</Bar>
			</BarChart>
		</ResponsiveContainer>
	);
}

export function Donut({ data, height = 240 }: { data: { name: string; value: number }[]; height?: number }) {
	return (
		<ResponsiveContainer width="100%" height={height}>
			<PieChart>
				<Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={2}>
					{data.map((_, i) => (
						<Cell key={i} fill={PALETTE[i % PALETTE.length]} />
					))}
				</Pie>
				<Tooltip {...tip} />
				<Legend wrapperStyle={{ fontSize: 11 }} />
			</PieChart>
		</ResponsiveContainer>
	);
}

export function ValueLine({ data }: { data: { date: string; value: number }[] }) {
	return (
		<ResponsiveContainer width="100%" height={220}>
			<LineChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
				<CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
				<XAxis dataKey="date" tick={axis} tickFormatter={(v: string) => v.slice(8) + "/" + v.slice(5, 7)} />
				<YAxis tick={axis} tickFormatter={(v: number) => `${(v / 100000).toFixed(0)}L`} />
				<Tooltip {...tip} formatter={(v) => `₹${(Number(v) / 100000).toFixed(2)} L`} />
				<Line type="monotone" dataKey="value" name="Disbursed value" stroke="#FF6B1A" strokeWidth={2.5} dot={false} />
			</LineChart>
		</ResponsiveContainer>
	);
}
