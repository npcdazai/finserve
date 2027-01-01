export const inr = (n: number) =>
	`₹${Math.round(n).toLocaleString("en-IN")}`;

export const inrCompact = (n: number) => {
	if (Math.abs(n) >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
	if (Math.abs(n) >= 100000) return `₹${(n / 100000).toFixed(1)} L`;
	if (Math.abs(n) >= 1000) return `₹${(n / 1000).toFixed(0)}k`;
	return `₹${Math.round(n)}`;
};

export const pct = (n: number, digits = 1) => `${n.toFixed(digits)}%`;

export const dt = (s?: string) =>
	s ? new Date(s).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }) : "—";

export const dateOnly = (s: string) =>
	new Date(s).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

export const ago = (s: string, now: Date) => {
	const h = (now.getTime() - new Date(s).getTime()) / 3600_000;
	if (h < 1) return `${Math.max(1, Math.round(h * 60))}m ago`;
	if (h < 48) return `${Math.round(h)}h ago`;
	return `${Math.round(h / 24)}d ago`;
};

export const hoursBetween = (a: string, b: Date) =>
	(b.getTime() - new Date(a).getTime()) / 3600_000;
