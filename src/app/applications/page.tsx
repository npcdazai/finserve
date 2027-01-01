"use client";

import ApplicationTable from "@/components/ApplicationTable";
import { useStore } from "@/lib/store";
import React from "react";

export default function ApplicationsPage() {
	const { apps } = useStore();
	return (
		<ApplicationTable
			source={apps}
			title="All applications"
			subtitle="Every application in the last 30 days, across all stages and outcomes."
		/>
	);
}
