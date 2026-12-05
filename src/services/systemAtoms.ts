import type { PullRequestItem, SubmitPullRequestReviewInput } from "@/domain.js"
import { BrowserOpener } from "@/services/BrowserOpener.js"
import { Clipboard } from "@/services/Clipboard.js"
import { EditorOpener } from "@/services/EditorOpener.js"
import { GitHubService } from "@/libs/github/index.js"
import { githubRuntime } from "@/services/runtime.js"

export const submitPullRequestReviewAtom = githubRuntime.fn<SubmitPullRequestReviewInput>()((input) => GitHubService.use((github) => github.submitPullRequestReview(input)))
export const copyToClipboardAtom = githubRuntime.fn<string>()((text) => Clipboard.use((clipboard) => clipboard.copy(text)))
export const openInBrowserAtom = githubRuntime.fn<PullRequestItem>()((pullRequest) => BrowserOpener.use((browser) => browser.openPullRequest(pullRequest)))
export const openUrlAtom = githubRuntime.fn<string>()((url) => BrowserOpener.use((browser) => browser.openUrl(url)))
export const openInEditorAtom = githubRuntime.fn<PullRequestItem>()((pullRequest) => EditorOpener.use((editor) => editor.openPullRequest(pullRequest)))
