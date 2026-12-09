import { Focusable } from "@decky/ui"
import type { ReactNode } from "react"
import BackButton from "../backButton"

type SubpageProps = {
	onBack: () => void
	children: ReactNode
}

const Subpage = ({ onBack, children }: SubpageProps) => (
	<Focusable
		autoFocus
		flow-children="column"
		onCancelButton={event => {
			event.stopPropagation()
			onBack()
		}}
	>
		<BackButton onClick={onBack} />
		{children}
	</Focusable>
)

export default Subpage
