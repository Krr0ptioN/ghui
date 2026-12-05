import * as Atom from "effect/unstable/reactivity/Atom"
import { initialModal, type Modal } from "@/ui/modals/types.js"

export const activeModalAtom = Atom.make<Modal>(initialModal)
