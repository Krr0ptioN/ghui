import { isCommandTimeoutError } from "@/libs/command-runner/index.js"
import { isGitHubRateLimitError } from "@/libs/github/githubRateLimit.js"

export const shouldRetryGitHubRequest = (error: unknown): boolean => !isGitHubRateLimitError(error) && !isCommandTimeoutError(error)
