# UI workflow — current design

## Screen journey and state

```mermaid
flowchart TD
    A[A101 Registration] -->|Valid input; no write| B[A102 Confirmation]
    B -->|Edit / Back| A
    B -->|Acknowledged explicit submit; valid receipt| C[A103 Completion]
    B -->|Unconfirmed result| B
    C -->|View details| D[A102 read-only details]
    D -->|Back| C
```

All three views share /[tenant]/[product]/application and one mounted form/workflow. A101 input state stays available across edit/review; A102 uses a frozen validated snapshot. Details refer to the submitted snapshot in this session, not a persistent retrieval API.

## Visual system

Neutral background, white rounded cards, static translucent surfaces, simple application header, progress strip and compact policy card. Default registration and review use responsive two-column layouts (landscape/tablet) and stack on narrow viewports. Delta demonstrates single-column; Delta-12 Life uses tabs and sticky registration actions. Tenant branding supplies accent color. No bottom-right completion preview, extra application sidebar or live blur/animation.

| View | Content | Behavior |
| --- | --- | --- |
| [A101](screens/A101.md) | Party sections, payment, optional product design, coverage | Common accordion panels, validation, clear, Next |
| [A102](screens/A102.md) | Read-only values and policy summary | Edit, back, mandatory acknowledgement, explicit Submit |
| [A103](screens/A103.md) | Success message, receipt and policy card | View submitted details |
 
The Life product adds 13 design/premium/payout fields and scoped presentation; see [Life specification](products/life.md). The current reference is a demo; actual insurer quote actions are disabled.

## Implementation map

| File/directory | Responsibility |
| --- | --- |
| workspace/shell/src/index.tsx | Application header and providers |
| workspace/workflows/application | Form and typed navigation |
| workspace/screens/A101-information-registration/client/ | Registration, composition and actions |
| workspace/screens/A102-confirmation/client/ | Confirmation, composition, acknowledgement and mutation |
| workspace/screens/A103-completion/client/screen.tsx | Receipt-guarded completion |
| workspace/screen-templates/src | Frames, progress, layouts, sections and actions |
| workspace/screens/metadata | Screen identity/descriptor assembly and shared configuration data |
| workspace/screens/<screen>/configuration | Scoped presentation and template choice |

See [template contract](screen-templates.md), [screen actions](screen-actions.md), [A101 execution trace](a101-execution-walkthrough.md).

## Acceptance and limits

Keep all required inputs accessible after layout changes; invalid fields reveal the relevant panels, edit targets the matching section/tab. Disable conflicting actions during submission; no automatic write retry. A failed response does not prove no creation. Demo UI has no real quote, policy, durable draft or receipt retrieval. Browser and physical iPad verification, approved insurer rules, accessibility and transaction safety are required before release. Mockups are references, not verified screenshots.
