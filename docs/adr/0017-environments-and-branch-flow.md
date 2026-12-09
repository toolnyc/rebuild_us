# ADR-0017: Environments and branch flow

- Status: Accepted design; account rollout remains gated.
- Date: 2026-12-09
- Decision owner: Pete

## Context

The splash remains live while V2 is developed against published staging data.
The old shared production defaults and hardcoded Studio app could deploy staging
schemas into production. Independent Git/hook production promotion cannot order
web checks, matching Studio deployment, and web promotion safely.

## Decisions

| ID | Decision |
| --- | --- |
| E1 | main is production; Actions checks/builds a production candidate, deploys matching Studio, then promotes; independent production Git deployments disabled |
| E2 | long-lived staging uses Vercel Preview at rebuild-us-staging.vercel.app |
| E3 | staging becomes public only after validated noindex; feature Previews retain authentication; noindex is not privacy |
| E4 | short-lived typed feature worktrees normally branch from staging; no long-lived dev |
| E5 | exactly production and staging datasets; all local/Preview/hotfix use staging; production reads explicit |
| E6 | separate single-workspace hosted Studios, selected by validated dataset→host/app/share-origin map; no switcher |
| E7 | staging starts at published cleanup efb84238f0c6100eb49003da075b72f98dcf8693 after reverification |
| E8 | checks-only workflow lands on splash main before V2, followed by minimal tooling/pipeline bootstrap without V2 app code |
| E9 | feature→staging squash; release/hotfix→main and back-sync→staging merge commits; back-sync every main change |
| E10 | both protected branches require fresh up-to-date PRs and Actions status checks |
| E11 | production Sanity publish dispatches into the same serialized Actions pipeline; old deploy hook retired after verification |
| E12 | emergency paused web rollback followed by a checked revert PR for lasting code/Studio restoration; content restore separately approved |
| E13 | V2 main PRs and all production deployments require the full published-content marker gate with redacted diagnostics; staging may contain markers |
| E14 | immutable Actions revisions and exact locked tooling; retain Node 24, pnpm 10, and TypeScript 6 |

Staging Git deployment is intentionally retained; staging web and Studio are
not transactionally coordinated. Use additive compatible schemas.

## Consequences

Production source/content fences, a stable published ID/revision manifest,
exact final-artifact tests, and unique hosted Studio build-info prevent stale
or wrongly targeted promotion. Every production trigger shares one concurrency
group and deploys matching Studio. Pending events can coalesce; no FIFO guarantee.
Coordination is not atomic. Studio can advance while an older web remains live;
report partial state and inspect promotion timeouts rather than claiming rollback.

GitHub Environments isolate deployment credentials from PR checks; separate
Studio credentials isolate rotation, not necessarily dataset/host permissions.
Conversational approval remains necessary because Pete/agents share an identity.
Strict branch rules require staged checks bootstrap before activation.

## Rejected

- Long-lived dev, a third dataset, or a multi-workspace dataset switcher.
- Production local/Preview defaults, including hotfix exceptions.
- Independent production hooks or Git promotion.
- Squash-only history that loses release/back-sync ancestry.
- Arbitrary historical-ref/tag deployment for Studio rollback.
- Disabling the Git integration, which would also remove staging/features.
- Making all Previews public or treating noindex as privacy.
- Seeding/importing/mutating production as environment setup.

See [implementation spec](../environments-spec.md), [operating guide](../environments.md),
and [separate cutover runbook](../v2-cutover.md) for approval and acceptance gates.
