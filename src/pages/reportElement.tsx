import { Field, PanelSection, PanelSectionRow } from "@decky/ui"
import type { CommunityReport } from "../requests"
import type { Report, ShareDeckTable } from "../context"

export function ReportText({ text }: { text?: string | null }) {
	if (!text) return null
	const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
	return lines.map((line, index) => (
		<PanelSectionRow key={index}>
			<Field focusable childrenLayout="below">
				<span style={{ display: "block", overflowWrap: "anywhere" }}>{line}</span>
			</Field>
		</PanelSectionRow>
	))
}

export function Table({ tableObject }: { tableObject: ShareDeckTable }) {
	return (
		<PanelSection title={tableObject.title}>
			{tableObject.rows.map((row, index) => (
				<PanelSectionRow key={index}>
					<Field focusable label={row.label} inlineWrap="keep-inline">
						<span style={{ display: "block", overflowWrap: "anywhere", textAlign: "right" }}>
							{row.value}
						</span>
					</Field>
				</PanelSectionRow>
			))}
		</PanelSection>
	)
}

export function ReportElement({ report }: { report: Report | CommunityReport }) {
	return (
		<>
			<PanelSection>
				<ReportText text={report.header} />
				<ReportText text={report.note} />
			</PanelSection>
			{report.tables.map(table => <Table key={table.title} tableObject={table} />)}
			{report.user?.personaname && (
				<PanelSection>
					<ReportText text={`Reported by: ${report.user.personaname}`} />
				</PanelSection>
			)}
		</>
	)
}
