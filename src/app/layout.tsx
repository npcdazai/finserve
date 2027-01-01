import "./globals.css";
import AppShell from "@/components/AppShell";
import { StoreProvider } from "@/lib/store";
import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Finserv — Loan Origination System",
	description: "Credit, operations and management console for short-term personal loans",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en">
			<body>
				<StoreProvider>
					<AppShell>{children}</AppShell>
				</StoreProvider>
			</body>
		</html>
	);
}
