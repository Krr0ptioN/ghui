import { RegistryContext } from "@effect/atom-react"
import type { AtomRegistry } from "effect/unstable/reactivity/AtomRegistry"
import { useContext, type Context } from "react"

export const useAtomRegistry = (): AtomRegistry => useContext(RegistryContext as Context<AtomRegistry>)
