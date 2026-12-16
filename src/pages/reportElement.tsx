import { ButtonItem, Field, PanelSection, PanelSectionRow } from "@decky/ui"
import { Fragment, useState } from "react"
import type { ReactNode } from "react"
import { FaChevronDown, FaChevronUp } from "react-icons/fa"

import type { ShareDeckTable, TableItem } from "../context"
import { orderReportTables, reportSections } from "../reportDetails"
import type { ReportDetails } from "../reportDetails"
import { openReportWebsite } from "../reportLinks"

const wrappedText = { display: "block", overflowWrap: "anywhere", whiteSpace: "pre-wrap" } as const

type TextBlock = { text: string; url?: string }

function withoutReportImages(text: string) {
	return text.replace(/(?:\[)?!\[[^\]\r\n]*\]\([^\r\n)]*\)(?:\]\([^\r\n)]*\))?/g, "").trim()
}

function reportTextBlocks(text: string) {
	const blocks: TextBlock[] = []
	let lines: string[] = []

	function addText() {
		if (lines.length > 0) blocks.push({ text: lines.join("\n") })
		lines = []
	}

	for (const sourceLine of text.split(/\r?\n/)) {
		const line = sourceLine.trim()
		const link = line.match(/^\[([^\]]*)\]\((https?:\/\/\S+)\)$/i)
		if (link) {
			addText()
			const [, caption, url] = link
			blocks.push({ text: caption.trim() || "Open link", url })
		} else if (!line) {
			addText()
		} else {
			if (/^#{1,6}\s/.test(line)) addText()
			lines.push(line)
		}
	}
	addText()
	return blocks
}

function TextLines({ text }: { text: string }) {
	return text.split("\n").map((line, index) => {
		const heading = line.match(/^#{1,6}\s+(.+)/)
		const content = (heading?.[1] ?? line)
			.replace(/^[-*+]\s+/, "• ")
			.replace(/\[([^\]]+)\]\((https?:\/\/\S+)\)/gi, "$1 ($2)")
			.replace(/`([^`]+)`/g, "$1")
		const parts = content.split(/\*\*([^*]+)\*\*/)
		if (parts.length === 1) parts[0] = content.replace(/^\*{1,3}(?=\p{L})/u, "")

		return (
			<Fragment key={index}>
				{index > 0 && "\n"}
				{heading ? <strong>{parts.join("")}</strong> : parts.map((part, partIndex) => (
					partIndex % 2 ? <strong key={partIndex}>{part}</strong> : part
				))}
			</Fragment>
		)
	})
}

export function ReportText({ text, label, verbatim = false }: {
	text?: string | null
	label?: string
	verbatim?: boolean
}) {
	if (!text?.trim()) return null
	const blocks: TextBlock[] = verbatim ? [{ text }] : reportTextBlocks(text)

	return blocks.map(({ text, url }, index) => (
		<PanelSectionRow key={index}>
			{url ? (
				<ButtonItem layout="below" label={index === 0 ? label : undefined} onClick={() => openReportWebsite(url)}>
					{text}
				</ButtonItem>
			) : (
				<Field focusable label={index === 0 ? label : undefined} childrenLayout="below">
					<span style={wrappedText}>{verbatim ? text : <TextLines text={text} />}</span>
				</Field>
			)}
		</PanelSectionRow>
	))
}

function ReportField({ row }: { row: TableItem }) {
	const value = String(row.value)
	const command = row.label.toLowerCase() === "launch options"
	if (row.fullWidth || command || !row.label || value.includes("\n")) {
		return <ReportText label={row.label || undefined} text={value} verbatim={command} />
	}

	return (
		<PanelSectionRow>
			<Field focusable label={row.label} inlineWrap="shift-children-below">
				<span style={{ ...wrappedText, textAlign: "right" }}>{value}</span>
			</Field>
		</PanelSectionRow>
	)
}

export function Table({ tableObject, children }: { tableObject: ShareDeckTable; children?: ReactNode }) {
	const [expanded, setExpanded] = useState(!tableObject.unchanged)
	const { title, rows, unchanged } = tableObject
	const Chevron = expanded ? FaChevronUp : FaChevronDown

	return (
		<PanelSection title={title}>
			{unchanged && (rows.length === 0 ? <ReportText text="No changes needed" /> : (
				<PanelSectionRow>
					<ButtonItem layout="below" onClick={() => setExpanded(open => !open)}>
						No changes needed{" "}<Chevron aria-hidden="true" />
					</ButtonItem>
				</PanelSectionRow>
			))}
			{expanded && rows.map((row, index) => <ReportField key={index} row={row} />)}
			{children}
		</PanelSection>
	)
}

export function ReportElement({ report }: { report: ReportDetails }) {
	const tables = orderReportTables(report.tables.map(table => ({
		...table,
		rows: table.rows.flatMap(row => {
			if (typeof row.value !== "string" || row.label.toLowerCase() === "launch options") return [row]
			const value = withoutReportImages(row.value)
			return value ? [{ ...row, value }] : []
		}),
	})))
	const additional = tables.filter(table => table.title === reportSections.additional).flatMap(table => table.rows)
	const note = report.note && withoutReportImages(report.note)
	const reporter = report.user?.personaname

	return (
		<>
			{tables.filter(table => table.title !== reportSections.additional)
				.map((table, index) => <Table key={`${table.title}-${index}`} tableObject={table} />)}
			{(additional.length > 0 || note || reporter) && (
				<Table tableObject={{ title: reportSections.additional, rows: additional }}>
					<ReportText text={note} />
					{reporter && <ReportText text={`Reported by: ${reporter}`} />}
				</Table>
			)}
		</>
	)
}
