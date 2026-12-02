import type { ReactNode } from "react"

export interface {{Name}}Props {
	children?: ReactNode
}

const Root = ({ children }: {{Name}}Props) => <box>{children}</box>

const Header = ({ children }: {{Name}}Props) => <box>{children}</box>

const Content = ({ children }: {{Name}}Props) => <box>{children}</box>

export const {{Name}} = Object.assign(Root, { Root, Header, Content })
