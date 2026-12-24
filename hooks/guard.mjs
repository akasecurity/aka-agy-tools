// PreToolUse and PostToolUse guard for the Antigravity CLI: a thin adapter around guard-core (lib/guard-core.js).
// It decides nothing itself; the matchers in hooks.json name the tools it is for. An error is thrown, and run.sh turns it into a block: agy runs the call when a hook fails.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";

const NAME = "aka-agy-tools";

// Every answer as well-formed text.
const wellFormed = (_, v) => (typeof v === "string" ? v.replace(/\p{Surrogate}/gu, "\ufffd") : v);

function before(core, policy, { name, args }, cwd) {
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
  // Work that git has not saved is copied before the command throws it away. `after` tells the agent.
  try { if (name === "run_command") core.keepUnsavedWork(args.CommandLine, args.Cwd ?? cwd, { tellLater: true }); } catch {} // no copy is no reason to block
  return {}; // agy's own permission rules go on as usual
}

// The text of a failed MCP call comes in `error`. It is not cleaned: agy 1.6.3 ignores what a hook answers to it.
function after(core, policy, { name, args }, result, cwd) {
  if (result === undefined) return {};
  // No sentence for the rest of a slow command, whose start went to the model without a hook, or beside parts that are not
  // text, such as an image.
  const options = { note: name !== "manage_task" && typeof result === "string", input: args, maxChars: Infinity };
  const { value, count, truncatedScan } = policy.redactOutput(name) ? core.redactValue(result, undefined, options) : { value: result, count: 0 };
  if (truncatedScan) throw new Error("the output is nested too deeply to check");
  const text = typeof value === "string" ? value : JSON.stringify(value);
  const kept = name === "run_command" && typeof args?.CommandLine === "string" ? core.keptWork(args.CommandLine, args.Cwd ?? cwd) : [];
  if (!count && !kept.length) return {};
  return { overwriteResult: [text, ...kept.map((n) => `${NAME}: ${n.message}`)].join("\n") };
}

const event = JSON.parse(readFileSync(0, "utf8"));
const call = event?.toolCall;
if (typeof call?.name !== "string") throw new Error("the hook input names no tool");
const core = await import("./lib/guard-core.js");
const policy = core.coexistencePolicy(core.detectAitc("antigravity", { home: homedir() }));
const answer = process.argv[2] === "post" ? after(core, policy, call, event.result, event.cwd) : before(core, policy, call, event.cwd);
process.stdout.write(JSON.stringify(answer, wellFormed));
