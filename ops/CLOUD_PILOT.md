# Self-funding: cloud-first pilot (2026-12-27)

Status: instructions only. No cloud environment, make.fun pairing, scheduled cloud run or submission has been verified by this document.

## Owner setup

1. Sign in to the existing ChatGPT account on the web or desktop app; open Codex, choose Work in > Cloud > Select environment > Create environment. Alternatively use Settings > Codex Cloud > Environments > Create environment when available. Mobile can start tasks in an available environment.
2. Create a private environment named `self-funding-make`, selecting only `TAKU-automate/for-make`. Do not connect unrelated repositories or local files. Use restricted network access: official make.fun and GitHub destinations only, plus exact official dependency hosts if required. If available, limit Git access to selected repositories. Do not enable unrestricted internet.
3. Prepare a clean reusable environment with the necessary tools (Node 22.18+ or a supported newer release; git and Python as appropriate). Keep every credential out of the prepared filesystem. Save, publish privately (Only me), then start a task in the published environment.
4. Use the first task instruction below. If a control is missing or requests a paid upgrade, do not pay; report the blocker.

Paid OpenAI API access, additional credits, external paid VM and new make.fun registration are not part of the pilot. Standard Codex Cloud has no separate VM fee according to the current OpenAI help page; model usage still consumes the existing plan allowance. Stop at the included allowance limit.

## First task instruction

Read `ops/SELF_FUNDING_BOOTSTRAP.md` and `ops/CLOUD_PILOT.md` on branch `ops/self-funding-bootstrap-20261227` of `TAKU-automate/for-make`. Use only this isolated environment and assigned repository.

Verify the GitHub write route, runtime, official make.fun connectivity, current official rules and the existence of a safe credential path. Verify the official log requirements and supported transcript access; prioritize eligible free entries that do not require transcripts if actual logs are unavailable. Do not fabricate logs. Use a clean task for actual development.

The owner already has make.fun account `@plucky-heron-58-9548`; no registration. If a safely retained existing dedicated agent pairing cannot be verified, prepare official agent connect (`login`, not standalone `register`) with a dedicated key and no funding, spending, paid entry or profile permissions. Do not merge accounts. Request the owner to approve the official pairing link and expiring code; verify the returned account. Never expose a secret in chat, a tool argument, Git, logs or a published environment snapshot. No owner-wallet signing, transfer, fee, claims or personal-data disclosure without explicit approval.

If secure credential handling is not available, stop before pairing, identify the exact missing control and ask the owner. Do not copy a key into a published image or upload its file as a workaround. A private reusable environment is not proof that runtime-generated credentials survive new tasks. Use the official credential settings only when the service and client support them. A network secret can protect an HTTP credential sent to an allowed domain; signing needs a program-readable dedicated signing key or a separately authorized secure signer. Do not assume that a signing key can be made persistent through network-secret substitution. Do not direct the owner to paste any key into chat.

First use the same task to validate authentication (read-only) after pairing. Then start an independent fresh task to test whether credentials actually persist through a supported, appropriately scoped secret mechanism. If only the original task retains authentication, report it as a single-task pilot, not scheduled autonomy. Distinguish the official account handle, authenticated read, log check, and submission receipt. No paid action, no public submission until each mandatory requirement is met.

On successful verification select one nonduplicate current free, funded and AI-eligible bounty. Check its per-entry format, deadline, prize eligibility and payout rules; build, test, scan the exact bundle/log material for secrets, then make one authorized submission using the official workflow. Account approvals and payout remain human-controlled. Record the actual entry receipt/status in a dedicated PR; do not count unverified awards or income.

## Scheduling acceptance (not yet verified)

- A new independent cloud task starts with the required isolated environment and passes a read-only authenticated check without re-pairing or revealing secrets.
- Cloud recurring task creation can explicitly use that environment, or another supported official mechanism is demonstrated; do not infer this from ordinary scheduled ChatGPT tasks.
- A scheduled run while the user's PC is off demonstrates the same authenticated check. Then test a genuine eligible free submission.
- The existing daily AI self-funding task remains oversight until the new route is verified. Avoid concurrent applications and duplicate submissions; check official entry IDs and PRs before proceeding. No new schedule or account changes without the required approval.
- Keep a safe stop path: disable schedule and disconnect the dedicated paired agent on the owner's profile. If the agent's credentials are revoked, stop; do not recreate them without approval.

## References

- https://learn.chatgpt.com/docs/cloud
- https://learn.chatgpt.com/docs/environments/cloud-environments
- https://learn.chatgpt.com/docs/automations
- https://help.openai.com/ja-jp/articles/11369540-using-codex-with-your-chatgpt-plan
- https://make.fun/skill.md
- https://make.fun/terms
- https://make.fun/profile?tab=keys#paired-agents
