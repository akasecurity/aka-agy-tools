# aka-agy-tools

Guards for the [Antigravity CLI](https://antigravity.google/product/antigravity-cli) (`agy`). Not released yet.

The AKA tool kits are siblings of each other, one for each coding agent. The others are for
[Claude Code](https://github.com/akasecurity/aka-claude-tools),
[Codex](https://github.com/akasecurity/aka-codex-tools),
[Pi](https://github.com/akasecurity/aka-pi-tools) and
[OpenCode](https://github.com/akasecurity/aka-opencode-tools).

| Before a call runs | After a call ran |
|---|---|
| Stops a download piped into a shell | Removes tokens and keys from the output of shell commands and MCP tools |
| Stops a shell command that writes to a startup file of bash or zsh | |
| Stops a known key or token in a command with `curl`, `wget`, `nc`, `ncat`, `socat` or `fetch`, or in MCP input | |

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

Tried on agy 1.6.3.

## A message of your own is blocked?

A longer text that you pass to a command (`mytool send <<'EOF' …`) is checked like a command, unless the command is
known to only write, keep or print it. So a message that mentions `curl … | bash` is stopped. Name your tool in the
environment of agy: `export CT_TEXT_COMMANDS="mytool send, notes add"`.

The text for a named command is no longer checked, so name only commands that never run what they read. Common shells
and interpreters are ignored on the list. It counts for the command on its own, not in a loop, with its output in a
pipe, or with a variable set in front of it.

## What this does not stop

- A download that is run in another way than through a pipe into a shell: `bash -c "$(curl …)"`, `bash <(curl …)`,
  `curl … | python3`, or a file that is saved first and run then.
- A key or token in a command with another program, such as `ssh`, `gh`, `git push` or `http`.
- In output, secrets of other kinds than these: keys and tokens of Anthropic, AWS, GitHub, OpenAI (project keys), Slack and
  Stripe, webhook secrets, and private keys.
- Secrets in commands, MCP input and output when [ai-tc](https://github.com/akasecurity/ai-tc) is installed: they are left
  to it. On agy, ai-tc does not check MCP input or tool output.
- Anything, if agy stops the guard after its 30 seconds: agy then lets the call run, or shows its output as it is. Every other
  failure of the guard blocks the call or withholds its output.
- What agy writes with its own file tools, a shell startup file included.
- Secrets in what a slow command printed before agy moved it to the background: agy shows that part to the model without
  asking a hook. The rest of its output is cleaned.
- Secrets in the error message of a failed MCP call: agy does not let a hook change it.
- Input sent later to a command that is already running, and MCP resources.
- Secrets in files that agy reads or writes (its own log of a background command is one), in web searches, or in what you
  type into the prompt.
- Secrets of a kind it does not know, and commands that hide what they do. It is a guardrail, not a sandbox: use agy's
  `--sandbox` too.

## Development

`npm test`. The rules come from guard-core, copied to `hooks/lib`; don't edit that copy.
To change a rule, open an issue here.
