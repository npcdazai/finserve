"use client";

import ApplicationTable from "@/components/ApplicationTable";
import { useStore } from "@/lib/store";
import React, { useMemo } from "react";

export default function QueuePage() {
	const { apps } = useStore();
	const queue = useMemo(() => apps.filter((a) => ["credit_review", "bank_analysis", "bureau"].includes(a.stage)), [apps]);
	return (
		<ApplicationTable
			source={queue}
			lockedStages={["bureau", "bank_analysis", "credit_review"]}
			allowBulk
			title="Credit queue"
			subtitle="Applications waiting on an underwriting decision. Select rows for a bulk action, or open one for the full file."
		/>
	);
}
