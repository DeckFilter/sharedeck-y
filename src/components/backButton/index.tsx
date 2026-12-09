import { ButtonItem, PanelSection, PanelSectionRow } from "@decky/ui"

type BackButtonProps = {
	onClick: () => void
}

const BackButton = ({ onClick }: BackButtonProps) => (
	<PanelSection>
		<PanelSectionRow>
			<ButtonItem layout="below" onClick={onClick}>
				Back
			</ButtonItem>
		</PanelSectionRow>
	</PanelSection>
)

export default BackButton
