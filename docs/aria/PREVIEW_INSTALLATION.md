# Aria restricted preview installation

Current private client: `0934ba27`, retaining Head release `f3fd0a60` and
protected hosted API `5b9e13c1`. This update adds the optional pinned local Arabic
wake decoder and preserves English local wake. Physical Arabic pronunciation and
phone acceptance remain pending; no cloud inference is enabled. All voice writes
still return `VOICE_DISABLED`. Production and the original NFC/N8N handlers are
unchanged. Current Vercel preview authentication is enabled and must be preserved.
The native tenant-introduction/onboarding successor is prepared separately; it is
not an activated hosted voice session. An inert finance-only split of unused historical voice capacity can cover the proposed $10.46 test without increasing the ceiling, subject to exact owner approval. No ledger or allowance is booked. Arabic initialization cancellation and published membership answer freshness are corrected in this private client.

This branch is prepared against production commit
`f269438ae5008ca3536cf9f2be774388804b9675`. It is not a production activation.

The root layout mounts Aria only when both trusted Vercel variables match:

- `VERCEL_ENV=preview`
- `VERCEL_GIT_COMMIT_REF=codex/aria-restricted-preview`

The production render keeps the existing children and has no Aria mount. The
preview uses the existing licensed transparent client release `671958bf`, pinned
local Head and English wake assets, and source-derived semantic hints. Normal
browser permissions and calibration remain mandatory. Mounting captures neither
microphone nor camera data. Contact editing remains disabled pending a separate
legitimate owner/tenant binding; Aria's underlying capabilities remain intact.

All Aria `/api/voice/*` methods reject startup with `VOICE_DISABLED`. No browser
secret, Azure credential, paid runtime, native allowance, source approval or
visitor authority is embedded in this branch. The source catalogue explicitly
grants no action authority. Missing or offscreen links cannot acquire permission
through source hints; they must belong to the current native DOM registry.
Aria-only Git attributes preserve exact runtime bytes across Windows/Linux;
integrity-pinned assets must never undergo automatic newline conversion.

The existing registration `/api/lead`, `/api/chat`, JoinForm, N8N workflow,
business data, redirects, metadata and dependency lockfile are unchanged. No
production submission or external message is part of preview verification.
The unchanged registration API reports a frontend response without independently
proving N8N receipt. Aria must not describe that as verified receiver success.

## Private preview handoff

Use the existing `al-naslan-fitness` Vercel project and connected repository.
Keep `main` as production. Confirm preview authentication before pushing this
branch: the inspected project currently has Vercel Authentication disabled.
Do not weaken an existing protection, create a bypass secret, make a new project,
assign a production domain or promote this branch. If available protection also
affects production deployment URLs, obtain the owner's exact scope approval.

After a protected preview is ready, register its actual observed origin as a
separate native preview site. Never reuse the API-origin or production-origin
tenant configuration on an unrelated preview hostname. Publish only its own
reviewed source map, configuration and NFC knowledge after native approval.
The secure Azure credential, genuine acceptance and final customer authorization
remain required before any paid visitor runtime. Existing $10.46 acceptance
coverage is separate from public operating limits.

## Rollback

Keep the current production deployment and `main` at the baseline commit.
Closing or abandoning this preview branch does not change production. The
baseline source archive and local checkpoint retain the pre-Aria website.
Any eventual production installation is a separately approved change with a
single Aria-only revert. Never replace the original business APIs or N8N.

## Verification

Run the existing Next build and type check. Verify the actual local preview in
isolated Chrome on desktop/mobile sizes: licensed model, no cartoon transition,
contact clearance, actual Membership heading, Head setup/close without capture,
and `403 VOICE_DISABLED` for Aria startup methods. These are unpaid integration
checks, not genuine microphone, mobile-device or bilingual-model acceptance.

The original pinned Next 14.2.5 dependency emitted its existing vendor security
warning during installation. It was preserved rather than silently upgraded.
