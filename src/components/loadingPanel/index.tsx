import { PanelSection } from "@decky/ui"

const LoadingPanel = ({ title }: { title: string }) => (
	<PanelSection title={title} spinner />
)

export default LoadingPanel
