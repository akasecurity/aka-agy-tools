<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/cover-dark.svg">
  <img src="media/cover-light.svg" alt="aka-agy-tools by AKA Security, guards for the Antigravity CLI. Illustration: five lanes, one for each coding agent, run under one gate labeled guards. In the Antigravity lane a van labeled curl | bash is stopped at a lowered barrier, and a vehicle labeled agy drives on." width="100%">
</picture>

<p align="center">
  <a href="#install"><b>Install</b></a> &nbsp;·&nbsp;
  <a href="#what-it-does"><b>What it does</b></a> &nbsp;·&nbsp;
  <a href="#what-this-does-not-stop"><b>What this does not stop</b></a> &nbsp;·&nbsp;
  <a href="SECURITY.md"><b>Security</b></a>
</p>

<h3 align="center">Guards for the Antigravity CLI.</h3>

<p align="center">
  <img alt="version" src="https://img.shields.io/github/v/tag/akasecurity/aka-agy-tools?label=version&color=blue">
  <img alt="license" src="https://img.shields.io/github/license/akasecurity/aka-agy-tools?color=green">
</p>

The AKA tool kits are siblings of each other, one for each coding agent. The others are for
[Claude Code](https://github.com/akasecurity/aka-claude-tools),
[Codex](https://github.com/akasecurity/aka-codex-tools),
[Pi](https://github.com/akasecurity/aka-pi-tools) and
[OpenCode](https://github.com/akasecurity/aka-opencode-tools).

## What it does

Runs on the [Antigravity CLI](https://antigravity.google/product/antigravity-cli) (`agy`).

| Before a call runs | After a call ran |
|---|---|
| Stops a download piped into a shell | Removes tokens and keys from what any tool returns, such as command output, MCP tools, files and searches, and tells the model that the marker in their place is no reason to rotate anything |
| Stops a shell command that writes to a startup file of bash or zsh | |
| Stops a command that deletes your home folder, a system folder or what others have in the shared temp folder | |
| On macOS, stops `pkill` with an option after the pattern: it would match almost every process | |
| Stops a known key or token in a command with `curl`, `wget`, `nc`, `ncat`, `socat` or `fetch`, or in MCP input | |
| Copies work that git has not saved before a git command throws it away, such as `git reset --hard` | Says in the output how to get that work back |

agy's own permission rules still apply to every call the guards let through.

It needs macOS or Linux, agy 1.5.30 or later, and `node` 20.11 or later, or `bun`, on the PATH. With
[trufflehog](https://github.com/trufflesecurity/trufflehog) installed it recognizes more kinds of secrets before a call.
When trufflehog fails on a command, the other checks still decide, and the guard does not say so: agy documents no way for
a hook to show a message about a call that it lets through.

## Install

```bash
agy plugin install https://github.com/akasecurity/aka-agy-tools
```

Then start a new session and ask it to run `echo "echo hello" | bash`. The answer must say "aka-agy-tools blocked this
call". agy goes on without a hook that it cannot start, so do this once after the install and after an update.

Tried on agy 1.6.3 and 1.6.4.

## A message of your own is blocked?

A longer text that you pass to a command (`mytool send <<'EOF' …`) is checked like a command, unless the command is
known to only write, keep or print it. So a message that mentions `curl … | bash` is stopped. Name your tool in the
environment of agy: `export CT_TEXT_COMMANDS="mytool send, notes add"`.

The text for a named command is no longer checked, so name only commands that never run what they read. Common shells
and interpreters are ignored on the list. It counts for the command on its own, not in a loop, with its output in a
pipe, or with a variable set in front of it.

## Work that git has not saved

Before `git reset --hard`, `git checkout -- <file>`, `git restore`, `git clean -f` or a forced switch, the guard copies the
files that would be lost into a small repo of their own, `aka-saved` in the git folder of the repo. The command then runs as
usual. No push, clone or `git gc` of your repo takes the copies along. A copy stays for a week, the newest 50 stay longer.

The agent is told the exact command to get a file back. To see or remove the copies yourself:

```bash
git --git-dir="$(git rev-parse --git-common-dir)/aka-saved" for-each-ref refs/saved   # the copies, the newest last
rm -r "$(git rev-parse --git-common-dir)/aka-saved"                                   # remove all of them
```

Not copied:

- files that git ignores, such as `.env`
- a file that git does not know yet and that `git reset --hard` overwrites
- more than 200 MB or 2,000 files at once, or a copy that would take more than 4 seconds
- what `git stash drop` or `git worktree remove` takes away
- work lost by a command inside `bash -c "…"` or a script, or in a folder named through a variable set elsewhere
- a staged version of a file whose content on disk is back at the last commit, or that is gone from disk

A copy keeps the content of a file byte for byte, not exact permissions such as `600`.

## What this does not stop

- A delete of a folder that the command names through a variable, or inside a script it starts.
- A download that is run in another way than through a pipe into a shell: `bash -c "$(curl …)"`, `bash <(curl …)`,
  `curl … | python3`, or a file that is saved first and run then.
- A key or token in a command with another program, such as `ssh`, `gh`, `git push` or `http`.
- In output, secrets of other kinds than these: keys and tokens of Anthropic, AWS, GitHub, GitLab, Google (API
  keys), npm, OpenAI (project keys), Slack and Stripe, webhook secrets, and private keys.
- Secrets in commands, MCP input, and what any tool returns, files included, when [ai-tc](https://github.com/akasecurity/ai-tc) is installed: they are left
  to it. On agy, ai-tc does not check MCP input or tool output.
- Anything, if agy stops the guard after its 30 seconds: agy then lets the call run, or shows its output as it is. Every other
  failure of the guard blocks the call or withholds its output.
- What agy writes with its own file tools, a shell startup file included.
- Secrets in what a slow command printed before agy moved it to the background: agy shows that part to the model without
  asking a hook. The rest of its output is cleaned.
- Secrets in the error message of a failed MCP call: agy does not let a hook change it.
- Input sent later to a command that is already running.
- Secrets in what you type, in instruction files such as `AGENTS.md`, in web searches, or in files that agy writes (its own
  log of a background command is one).
- Secrets of a kind it does not know, and commands that hide what they do. It is a guardrail, not a sandbox: use agy's
  `--sandbox` too.

## Development

`npm test`. The rules come from guard-core, copied to `hooks/lib`; don't edit that copy.
To change a rule, open an issue here.
