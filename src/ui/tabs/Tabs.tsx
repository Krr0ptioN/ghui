import { TextAttributes } from "@opentui/core"
import { createContext, useContext, useState, type ReactNode } from "react"
import { colors, rowHoverBackground } from "@/libs/theme/index.js"

export type BuiltinTabsVariant = "line" | "workspace" | "pills"
export type TabsVariant = string
export type TabsOrientation = "horizontal" | "vertical"

export interface TabsTriggerState {
	readonly value: string
	readonly selected: boolean
	readonly hovered: boolean
	readonly disabled: boolean
	readonly style: TabsStyle
}

export interface TabsStyle {
	readonly activeColor: () => string
	readonly inactiveColor: () => string
	readonly activeBackground?: () => string
	readonly hoverBackground?: () => string
	readonly disabledColor?: () => string
	readonly activeCountColor?: () => string
	readonly activeAttributes?: number
}

const variantStyles: Record<BuiltinTabsVariant, TabsStyle> = {
	line: { activeColor: () => colors.primary, inactiveColor: () => colors.muted, activeAttributes: TextAttributes.BOLD },
	workspace: {
		activeColor: () => colors.primary,
		inactiveColor: () => colors.muted,
		hoverBackground: rowHoverBackground,
		activeAttributes: TextAttributes.BOLD,
	},
	pills: {
		activeColor: () => colors.selectedText,
		inactiveColor: () => colors.muted,
		activeBackground: () => colors.selectedBg,
		hoverBackground: rowHoverBackground,
		activeAttributes: TextAttributes.BOLD,
	},
}

interface TabsContextValue {
	readonly value: string | undefined
	readonly onValueChange: (value: string) => void
	readonly orientation: TabsOrientation
	readonly variant: TabsVariant
	readonly styles: Readonly<Record<string, Partial<TabsStyle> | undefined>>
}

const TabsContext = createContext<TabsContextValue | null>(null)

const useTabs = (part: string) => {
	const tabs = useContext(TabsContext)
	if (!tabs) throw new Error(`Tabs.${part} must be rendered inside Tabs.Root`)
	return tabs
}

/** Controls a tab group. Pass `value` and `onValueChange` for controlled state, or `defaultValue` for local state. */
const Root = ({
	value,
	defaultValue,
	onValueChange,
	orientation = "horizontal",
	variant = "line",
	styles = {},
	children,
}: {
	value?: string
	defaultValue?: string
	onValueChange?: (value: string) => void
	orientation?: TabsOrientation
	variant?: TabsVariant
	styles?: Readonly<Record<string, Partial<TabsStyle> | undefined>>
	children: ReactNode
}) => {
	const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
	const selectedValue = value === undefined ? uncontrolledValue : value
	const handleValueChange = (nextValue: string) => {
		if (value === undefined) setUncontrolledValue(nextValue)
		onValueChange?.(nextValue)
	}
	return <TabsContext.Provider value={{ value: selectedValue, onValueChange: handleValueChange, orientation, variant, styles }}>{children}</TabsContext.Provider>
}

const List = ({ children, width, height = 1 }: { children: ReactNode; width?: number; height?: number }) => {
	const { orientation } = useTabs("List")
	return (
		<box {...(width === undefined ? {} : { width })} height={height} flexDirection={orientation === "horizontal" ? "row" : "column"}>
			{children}
		</box>
	)
}

const Trigger = ({
	value,
	children,
	render,
	width,
	height = 1,
	disabled = false,
	style = {},
}: {
	value: string
	children?: ReactNode
	render?: (state: TabsTriggerState) => ReactNode
	width?: number
	height?: number
	disabled?: boolean
	style?: Partial<TabsStyle>
}) => {
	const tabs = useTabs("Trigger")
	const [hovered, setHovered] = useState(false)
	const selected = tabs.value === value
	const baseStyle = variantStyles[tabs.variant as BuiltinTabsVariant] ?? variantStyles.line!
	const rootStyle = tabs.styles[tabs.variant]
	const effectiveStyle: TabsStyle = {
		...baseStyle,
		...rootStyle,
		...style,
		activeColor: style.activeColor ?? rootStyle?.activeColor ?? baseStyle.activeColor,
		inactiveColor: style.inactiveColor ?? rootStyle?.inactiveColor ?? baseStyle.inactiveColor,
	}
	const state: TabsTriggerState = { value, selected, hovered, disabled, style: effectiveStyle }
	const background = selected ? effectiveStyle.activeBackground?.() : !disabled && hovered ? effectiveStyle.hoverBackground?.() : undefined
	const content = render ? (
		render(state)
	) : (
		<text wrapMode="none" truncate>
			<span
				fg={disabled ? (effectiveStyle.disabledColor?.() ?? colors.separator) : selected ? effectiveStyle.activeColor() : effectiveStyle.inactiveColor()}
				{...(selected && !disabled ? { attributes: effectiveStyle.activeAttributes ?? 0 } : {})}
			>
				{children}
			</span>
		</text>
	)
	return (
		<box
			{...(width === undefined ? {} : { width })}
			height={height}
			{...(background ? { backgroundColor: background } : {})}
			onMouseDown={() => {
				if (!disabled) tabs.onValueChange(value)
			}}
			onMouseOver={() => setHovered(true)}
			onMouseOut={() => setHovered(false)}
		>
			{content}
		</box>
	)
}

const Separator = ({ children, width }: { children?: ReactNode; width?: number }) => {
	const { orientation } = useTabs("Separator")
	const content = children ?? (orientation === "horizontal" ? "│" : "─")
	return (
		<box {...(width === undefined ? (orientation === "horizontal" ? { width: 1 } : {}) : { width })} height={1}>
			<text wrapMode="none" truncate fg={colors.separator}>
				{content}
			</text>
		</box>
	)
}

const Spacer = ({ width }: { width?: number } = {}) => {
	const { orientation } = useTabs("Spacer")
	return <box {...(width === undefined ? { flexGrow: 1 } : { width })} {...(orientation === "horizontal" ? { height: 1 } : {})} />
}

const Content = ({ value, children, width, height }: { value: string; children: ReactNode; width?: number; height?: number }) => {
	const tabs = useTabs("Content")
	if (tabs.value !== value) return null
	return (
		<box {...(width === undefined ? {} : { width })} {...(height === undefined ? { flexGrow: 1 } : { height })}>
			{children}
		</box>
	)
}

export const Tabs = Object.assign(Root, { Root, List, Trigger, Separator, Spacer, Content })
