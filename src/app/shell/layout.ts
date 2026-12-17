// Pure layout math for the workspace shell.
//
// All numbers come from terminal width/height + explicit sizing rules.
// Splitting this out means surfaces can be rendered in a snapshot test
// with hand-picked layout numbers; App.tsx only consults `computeLayout`.

export interface LayoutInput {
	readonly terminalWidth: number
	readonly terminalHeight: number
	readonly showWorkspaceTabs: boolean
	readonly workspaceTabRows?: number
	readonly hideWorkspaceChrome?: boolean
	readonly showDiffFilePanel: boolean
	readonly diffFilePanelWidth: number
}

export interface WorkspaceLayout {
	readonly contentWidth: number
	readonly isWideLayout: boolean
	readonly splitGap: number
	readonly sectionPadding: number
	readonly leftPaneWidth: number
	readonly rightPaneWidth: number
	readonly leftContentWidth: number
	readonly rightContentWidth: number
	readonly dividerJunctionAt: number
	readonly wideBodyHeight: number
	readonly wideDetailLines: number
	readonly headerFooterWidth: number
	readonly fullscreenContentWidth: number
	readonly fullscreenBodyLines: number
	// Width of the docked diff-file panel (0 when hidden).
	readonly diffFilePanelEffectiveWidth: number
	// Outer width allocated to the diff pane itself. With the panel hidden
	// this is the whole content width; with it shown, panel + 1-col divider
	// are subtracted.
	readonly diffPaneWidth: number
}

const WIDE_BREAKPOINT = 100
const SPLIT_GAP = 1
const SECTION_PADDING = 1
const HORIZONTAL_CHROME_PADDING = 2
const MIN_CONTENT_WIDTH = 24
const MIN_LEFT_PANE_WIDTH = 44
const MIN_RIGHT_PANE_WIDTH = 28
const LEFT_PANE_WIDTH_RATIO = 0.56
const MIN_BODY_HEIGHT = 8
const WIDE_DETAIL_CHROME_ROWS = 10
const FULLSCREEN_DETAIL_CHROME_ROWS = 8
const DIFF_FILE_PANEL_DIVIDER_WIDTH = 1
const MIN_DIFF_PANE_OUTER_WIDTH = 60
const MIN_DIFF_FILE_PANEL_WIDTH = 28
const MAX_DIFF_FILE_PANEL_WIDTH = 60
const DIFF_FILE_PANEL_WIDTH_RATIO = 0.22

// Top header bar (1) + top divider (1) + pre-footer divider (1) + footer bar (1).
export const WORKSPACE_HEADER_ROWS = 2
export const WORKSPACE_FOOTER_ROWS = 2
export const WORKSPACE_BASE_CHROME_ROWS = WORKSPACE_HEADER_ROWS + WORKSPACE_FOOTER_ROWS
export const ROOT_WORKSPACE_TAB_ROWS = 2
export const NESTED_WORKSPACE_TAB_ROWS = 4

export const MIN_TERMINAL_WIDTH = 60
export const MIN_TERMINAL_HEIGHT = 16

export const isTerminalTooSmall = (terminalWidth: number, terminalHeight: number): boolean => terminalWidth < MIN_TERMINAL_WIDTH || terminalHeight < MIN_TERMINAL_HEIGHT

export const workspaceTabRowsFor = (showWorkspaceTabs: boolean, isNestedPage: boolean): number => {
	if (!showWorkspaceTabs) return 0
	return isNestedPage ? NESTED_WORKSPACE_TAB_ROWS : ROOT_WORKSPACE_TAB_ROWS
}

export const workspaceChromeRows = ({ hideWorkspaceChrome, workspaceTabRows }: { readonly hideWorkspaceChrome: boolean; readonly workspaceTabRows: number }): number =>
	hideWorkspaceChrome ? 0 : WORKSPACE_BASE_CHROME_ROWS + workspaceTabRows

// Panel width scales with the terminal so it gets a fair share on wide
// terminals (more room for long paths) without overwhelming the diff. The
// floor/ceiling keep the column readable; the 0.22 factor lands a 200-col
// terminal at ~44 cols, leaving the diff ~155 cols.
export const diffFilePanelWidthFor = (terminalWidth: number): number =>
	Math.min(MAX_DIFF_FILE_PANEL_WIDTH, Math.max(MIN_DIFF_FILE_PANEL_WIDTH, Math.floor(terminalWidth * DIFF_FILE_PANEL_WIDTH_RATIO)))

export const computeLayout = ({
	terminalWidth,
	terminalHeight,
	showWorkspaceTabs,
	workspaceTabRows = workspaceTabRowsFor(showWorkspaceTabs, false),
	hideWorkspaceChrome = false,
	showDiffFilePanel,
	diffFilePanelWidth,
}: LayoutInput): WorkspaceLayout => {
	const contentWidth = Math.max(1, terminalWidth)
	const isWideLayout = terminalWidth >= WIDE_BREAKPOINT
	const splitGap = SPLIT_GAP
	const sectionPadding = SECTION_PADDING
	const leftPaneWidth = isWideLayout ? Math.max(MIN_LEFT_PANE_WIDTH, Math.floor((contentWidth - splitGap) * LEFT_PANE_WIDTH_RATIO)) : contentWidth
	const rightPaneWidth = isWideLayout ? Math.max(MIN_RIGHT_PANE_WIDTH, contentWidth - leftPaneWidth - splitGap) : contentWidth
	const dividerJunctionAt = Math.max(1, leftPaneWidth)
	const leftContentWidth = isWideLayout ? Math.max(MIN_CONTENT_WIDTH, leftPaneWidth - HORIZONTAL_CHROME_PADDING) : Math.max(MIN_CONTENT_WIDTH, contentWidth - sectionPadding * 2)
	const rightContentWidth = Math.max(MIN_CONTENT_WIDTH, (isWideLayout ? rightPaneWidth : contentWidth) - sectionPadding * 2)
	const wideDetailLines = Math.max(MIN_BODY_HEIGHT, terminalHeight - WIDE_DETAIL_CHROME_ROWS)
	const chromeRows = workspaceChromeRows({ hideWorkspaceChrome, workspaceTabRows })
	const wideBodyHeight = Math.max(MIN_BODY_HEIGHT, terminalHeight - chromeRows)
	const headerFooterWidth = Math.max(MIN_CONTENT_WIDTH, contentWidth - HORIZONTAL_CHROME_PADDING)
	const fullscreenContentWidth = Math.max(MIN_CONTENT_WIDTH, contentWidth - HORIZONTAL_CHROME_PADDING)
	const fullscreenBodyLines = Math.max(MIN_BODY_HEIGHT, terminalHeight - FULLSCREEN_DETAIL_CHROME_ROWS)
	// The docked file panel eats into the diff's outer width. We clamp so the
	// diff retains at least MIN_DIFF_PANE_OUTER_WIDTH cols of *outer* width even
	// at edge cases — past that point the auto-visibility threshold is the real guard.
	const diffFilePanelDividerWidth = showDiffFilePanel ? DIFF_FILE_PANEL_DIVIDER_WIDTH : 0
	const diffFilePanelEffectiveWidth = showDiffFilePanel ? Math.min(diffFilePanelWidth, Math.max(0, contentWidth - diffFilePanelDividerWidth - MIN_DIFF_PANE_OUTER_WIDTH)) : 0
	const diffPaneWidth = Math.max(MIN_CONTENT_WIDTH, contentWidth - diffFilePanelEffectiveWidth - diffFilePanelDividerWidth)
	return {
		contentWidth,
		isWideLayout,
		splitGap,
		sectionPadding,
		leftPaneWidth,
		rightPaneWidth,
		leftContentWidth,
		rightContentWidth,
		dividerJunctionAt,
		wideBodyHeight,
		wideDetailLines,
		headerFooterWidth,
		fullscreenContentWidth,
		fullscreenBodyLines,
		diffFilePanelEffectiveWidth,
		diffPaneWidth,
	}
}
