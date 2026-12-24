// PreToolUse and PostToolUse guard for the Antigravity CLI: a thin adapter around guard-core (lib/guard-core.js).
// It decides nothing itself; the matchers in hooks.json name the tools it is for. An error is thrown, and run.sh turns it into a block: agy runs the call when a hook fails.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";

const NAME = "aka-agy-tools";

// Every answer as well-formed text.
const wellFormed = (_, v) => (typeof v === "string" ? v.replace(/\p{Surrogate}/gu, "\ufffd") : v);

function before(core, policy, { name, args }) {
  let decision;
  if (name === "run_command") {
    if (typeof args?.CommandLine !== "string") throw new Error("the shell call has no command to check");
    // Commands of the user's own that only take a text, such as "mytool send, notes add".
    const textCommands = (process.env.CT_TEXT_COMMANDS ?? "").split(",");
    decision = core.evaluateBash(args.CommandLine, { scanSecrets: policy.scanSecrets(name), textCommands });
  } else {
    decision = core.evaluateMcpInput(name, args, { scanSecrets: policy.scanSecrets(name) });
  }
  if (decision.kind === "block") return { decision: "deny", reason: `${NAME} blocked this call: ${decision.reason}` };
  if (decision.kind !== "allow") throw new Error(`guard-core gave an unknown answer (${decision.kind})`);
  return {}; // agy's own permission rules go on as usual
}

// The text of a failed MCP call comes in `error`. It is not cleaned: agy 1.6.3 ignores what a hook answers to it.
function after(core, policy, { name }, result) {
  if (!policy.redactOutput(name) || result === undefined) return {};
  if (typeof result !== "string") throw new Error("the output is not text");
  const { text, count } = core.redactText(result);
  return count ? { overwriteResult: text } : {};
}

const event = JSON.parse(readFileSync(0, "utf8"));
const call = event?.toolCall;
if (typeof call?.name !== "string") throw new Error("the hook input names no tool");
const core = await import("./lib/guard-core.js");
const policy = core.coexistencePolicy(core.detectAitc("antigravity", { home: homedir() }));
const answer = process.argv[2] === "post" ? after(core, policy, call, event.result) : before(core, policy, call);
process.stdout.write(JSON.stringify(answer, wellFormed));
