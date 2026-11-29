# Nu-Tab — TODO

> Repo: `github.com/Chimthuwu/Nu-Tab` (live: https://nu-tab.pages.dev). Local clone: `Z:/GITHUB/_EXPERIMENTS/nutab-repo`.
> Improvement brief source: ChatVault handoff of the DeepSeek "NuTab improvement ideas" chat (2026-11-29, `Z:/HERMES/.hermes/pastes/paste_1_205156.txt`).

## OPEN TASKS (checklist index — sesh-ready; `[!]` = needs decision/credential)

### Ambient new-tab rebuild (2026-11-29 directive)
- [ ] Audit current `index.html` vs the local variant `Z:/GITHUB/_EXPERIMENTS/NU-TAB/nu-tab.html` (they differ — decide which is the base / whether to merge) [S]
- [ ] Rebuild the new tab as a zero-dependency ambient page: loads instantly, works offline, honours the "3-second glance" principle [M]
- [ ] Add world-clock module: New Zealand (Pacific/Auckland), Toronto (America/Toronto), Zimbabwe (Africa/Harare), UK (Europe/London), Japan (Asia/Tokyo), Poland (Europe/Warsaw) — locale-aware times via `Intl.DateTimeFormat` with `timeZone` [M]
- [ ] Clocks: show weekday abbreviation always + day-offset badge when nonzero (e.g. "+1 · Wed", "Tomorrow") so "Tokyo is already Wednesday" is glanceable [S]
- [ ] Add weather widget as a decision forecast (next 3 days / "rain starting at 4pm"), NOT icon+temperature; cache responses for offline/cold start [M]
- [ ] Keep one fast-path search bar; no other interaction-required widgets [S]
- [ ] Exclusions (hard constraint): no RSS/news feeds, social embeds, motivational quotes, top-sites grid, todo list, or dashboard widgets [S]
- [ ] Accessibility pass: visible focus rings, semantic HTML, `prefers-color-scheme`, reduced-motion respected, high-contrast palette option [M]
- [ ] Choose integration approach: paste drop-in modules into existing index/styles/app vs full rewrite of the bento dashboard — decide after the audit task above [!]

## Inbox (agent-proposed)
_(empty — sesh discovery adds here)_

## Decisions made (review me)
- 2026-11-29 — Task set taken from the ChatVault handoff; assistant proposals there are treated as approved direction because Stooge pasted them as the update list. Clock list is the user's own: NZ, Toronto, Zimbabwe, UK, Japan, + Poland (Europe/Warsaw added in that chat).

## Done log
_(empty)_
