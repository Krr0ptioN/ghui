import type { SyntaxLanguageDefinition } from "@/libs/syntax/types.js"

const HTML_HIGHLIGHTS_URL = "https://raw.githubusercontent.com/tree-sitter/tree-sitter-html/v0.23.2/queries/highlights.scm"

/**
 * Version-pinned Tree-sitter grammars for Web, Markup, and Scripting languages.
 *
 * Complements OpenTUI's built-in `javascript`, `javascriptreact`, `typescript`,
 * `typescriptreact`, `markdown`, and `markdown_inline` parsers without shadowing them.
 *
 * Injection notes:
 * - `html`, `astro`, `svelte`, and `vue` configure verified `injections.scm` queries
 *   (with `infoStringMap` aliases for `js`/`ts` where `<script lang="...">` captures them).
 * - `php` omits upstream `injections.scm` because it targets unregistered `phpdoc` and
 *   arbitrary heredoc labels; PHP code highlighting works standalone without runtime noise.
 * - `jsonc` uses the JSON5 grammar/query (a strict superset of JSONC supporting line/block
 *   comments and trailing commas).
 */
export const WEB_AND_SCRIPTING_SYNTAX_LANGUAGES: readonly SyntaxLanguageDefinition[] = [
	// Web & Markup
	{
		filetype: "html",
		aliases: ["htm"],
		extensions: ["html", "htm"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-html/releases/download/v0.23.2/tree-sitter-html.wasm",
			queries: {
				highlights: [HTML_HIGHLIGHTS_URL],
				injections: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-html/v0.23.2/queries/injections.scm"],
			},
		},
	},
	{
		filetype: "css",
		extensions: ["css"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-css/releases/download/v0.25.0/tree-sitter-css.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-css/v0.25.0/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "scss",
		extensions: ["scss"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-scss@0.26.4/tree-sitter-scss.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/helix-editor/helix/25.07.1/runtime/queries/scss/highlights.scm"],
			},
		},
	},
	{
		filetype: "json",
		extensions: ["json"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-json/releases/download/v0.24.8/tree-sitter-json.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-json/v0.24.8/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "jsonc",
		extensions: ["jsonc"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-json5@0.26.5/tree-sitter-json5.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/helix-editor/helix/25.07.1/runtime/queries/json5/highlights.scm"],
			},
		},
	},
	{
		filetype: "astro",
		extensions: ["astro"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-astro@0.26.5/tree-sitter-astro.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/virchau13/tree-sitter-astro/213f6e6973d9b456c6e50e86f19f66877e7ef0ee/queries/highlights.scm"],
				injections: ["https://raw.githubusercontent.com/virchau13/tree-sitter-astro/213f6e6973d9b456c6e50e86f19f66877e7ef0ee/queries/injections.scm"],
			},
		},
	},
	{
		filetype: "svelte",
		extensions: ["svelte"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-svelte@0.26.5/tree-sitter-svelte.wasm",
			queries: {
				highlights: [
					HTML_HIGHLIGHTS_URL,
					"https://raw.githubusercontent.com/tree-sitter-grammars/tree-sitter-svelte/ae5199db47757f785e43a14b332118a5474de1a2/queries/highlights.scm",
				],
				injections: ["https://raw.githubusercontent.com/tree-sitter-grammars/tree-sitter-svelte/ae5199db47757f785e43a14b332118a5474de1a2/queries/injections.scm"],
			},
			injectionMapping: {
				infoStringMap: {
					js: "javascript",
					ts: "typescript",
				},
			},
		},
	},
	{
		filetype: "vue",
		extensions: ["vue"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-vue@0.26.4/tree-sitter-vue.wasm",
			queries: {
				highlights: [HTML_HIGHLIGHTS_URL, "https://raw.githubusercontent.com/nvim-treesitter/nvim-treesitter/v0.10.0/queries/vue/highlights.scm"],
				injections: ["https://raw.githubusercontent.com/nvim-treesitter/nvim-treesitter/v0.10.0/queries/vue/injections.scm"],
			},
			injectionMapping: {
				infoStringMap: {
					js: "javascript",
					ts: "typescript",
				},
			},
		},
	},
	{
		filetype: "graphql",
		aliases: ["gql"],
		extensions: ["graphql", "gql"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-graphql@0.26.5/tree-sitter-graphql.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/helix-editor/helix/25.07.1/runtime/queries/graphql/highlights.scm"],
			},
		},
	},

	// Scripting & Dynamic
	{
		filetype: "python",
		aliases: ["py", "python3"],
		extensions: ["py", "pyi", "pyw"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-python/releases/download/v0.25.0/tree-sitter-python.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-python/v0.25.0/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "ruby",
		aliases: ["rb"],
		extensions: ["rb", "rake", "gemspec", "ru"],
		basenames: ["gemfile", "rakefile", "podfile", "fastfile", "brewfile", "vagrantfile", "appfile", "berksfile", "cheffile", "guardfile", "thorfile"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-ruby/releases/download/v0.23.1/tree-sitter-ruby.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-ruby/v0.23.1/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "php",
		extensions: ["php", "phtml"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-php/releases/download/v0.25.2/tree-sitter-php.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-php/v0.25.2/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "lua",
		extensions: ["lua"],
		parser: {
			wasm: "https://github.com/tree-sitter-grammars/tree-sitter-lua/releases/download/v0.5.0/tree-sitter-lua.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter-grammars/tree-sitter-lua/v0.5.0/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "perl",
		aliases: ["pl", "pm"],
		extensions: ["pl", "pm", "t"],
		parser: {
			wasm: "https://github.com/tree-sitter-perl/tree-sitter-perl/releases/download/v2.1.3/tree-sitter-perl.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter-perl/tree-sitter-perl/v2.1.3/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "r",
		aliases: ["rlang"],
		extensions: ["r"],
		parser: {
			wasm: "https://github.com/r-lib/tree-sitter-r/releases/download/v1.3.0/tree-sitter-r.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/r-lib/tree-sitter-r/v1.3.0/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "julia",
		aliases: ["jl"],
		extensions: ["jl"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-julia/releases/download/v0.25.0/tree-sitter-julia.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-julia/v0.25.0/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "bash",
		aliases: ["sh", "shell", "zsh", "ksh", "shellscript"],
		extensions: ["sh", "bash", "zsh", "ksh"],
		basenames: [".bashrc", ".bash_profile", ".bash_logout", ".bash_aliases", ".zshrc", ".zprofile", ".zshenv", ".zlogin", ".zlogout", ".profile", ".kshrc", ".shrc"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-bash/releases/download/v0.25.1/tree-sitter-bash.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-bash/v0.25.1/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "fish",
		extensions: ["fish"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-fish@0.26.4/tree-sitter-fish.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/ram02z/tree-sitter-fish/3.7.0/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "powershell",
		aliases: ["ps1", "pwsh", "psm1", "psd1"],
		extensions: ["ps1", "psm1", "psd1"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-powershell@0.26.7/tree-sitter-powershell.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/airbus-cert/tree-sitter-powershell/65ea6919e816a7ac142acec7ee72757f89db8439/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "vim",
		aliases: ["vimscript", "viml"],
		extensions: ["vim"],
		basenames: [".vimrc", "vimrc", "gvimrc", ".gvimrc"],
		parser: {
			wasm: "https://github.com/tree-sitter-grammars/tree-sitter-vim/releases/download/v0.8.1/tree-sitter-vim.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter-grammars/tree-sitter-vim/v0.8.1/queries/vim/highlights.scm"],
			},
		},
	},
	{
		filetype: "clojure",
		aliases: ["clj", "cljs", "cljc", "edn"],
		extensions: ["clj", "cljs", "cljc", "edn"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-clojure@0.26.5/tree-sitter-clojure.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/helix-editor/helix/25.07.1/runtime/queries/clojure/highlights.scm"],
			},
		},
	},
	{
		filetype: "groovy",
		aliases: ["gradle", "jenkinsfile"],
		extensions: ["groovy", "gradle"],
		basenames: ["jenkinsfile"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-groovy@0.26.7/tree-sitter-groovy.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/murtaza64/tree-sitter-groovy/2a6ddd558b6aa39c5b77d8db9fe9baf817486b2c/queries/highlights.scm"],
			},
		},
	},
]
