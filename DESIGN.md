# Kasio UI — design system

> Implemented with shadcn/ui (base-nova registry: Button, Input, Label, Badge, Table, Select, Dialog, DropdownMenu, Popover, Calendar) on Tailwind CSS v4
> (`src/app/globals.css` `@theme` tokens) and GSAP for the two
> authored entrance moments (page header, login panel). Component classes live in `@layer components`.

## World

An operations ledger for rental buildings: a dark navigation rail (the spine) against a paper-light
workspace, quiet card sections on a full-width canvas, semantic colour for state, and tabular numerals
wherever a date or money value appears.
The interface is quiet on purpose — the data, the ids and the state are the content.

Mode: Operate. Optimise for scanning, completing a form once, and trusting the result.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#f3f5f2` | app ground |
| `--surface` | `#ffffff` | inputs, lift |
| `--surface-alt` | `#f8faf6` | row hover, code chips |
| `--ink` | `#131916` | primary text |
| `--ink-soft` | `#35423b` | labels, secondary strong |
| `--muted` | `#596660` | supporting copy (6.6:1 on surface) |
| `--faint` | `#87938c` | tertiary meta |
| `--border` | `#d7ddd6` | section rules, table rules |
| `--border-strong` | `#b6bfb7` | input and button outlines |
| `--accent` | `#1d5c49` | primary action, links, focus |
| `--info` | `#2458a6` | reserved, submitted, in-progress states |
| `--success` | `#176b4d` | paid, active, resolved states |
| `--accent-hover` | `#174a3b` | pressed/hover primary |
| `--accent-soft` | `#e3efe8` | success badge |
| `--danger` | `#a3362f` | errors, destructive link |
| `--warn` | `#7a5310` | missing owner state |
| `--rail` | `#0f1713` | navigation rail, login panel |

## Type

- Family: `Be Vietnam Pro` (self-hosted through `next/font/google`), system UI fallback. One family;
  hierarchy comes from weight (400 body, 500 controls, 600 labels, 700 page titles) and size
  (26–28px page titles, 16.5px section titles, 12px labels, 13.5px body/table).
- Numerals: `font-variant-numeric: tabular-nums` on dates and ids.
- Ids and API addresses: `ui-monospace` stack, 12–13px, inside a bordered chip.
- Labels are uppercase 11px with 0.08em tracking; body measure stays under 70ch.

## Structure

- `AppShell`: 248px sticky rail (brand, role, nav, user, logout) + content that fills the remaining width.
- `PageHeader`: title, one-line description, right-aligned primary action.
- `Section`: rounded surface card, title + description, optional actions, then table or form.
- `Field`: 12px label, 40px control, hint below; error replaces hint in danger colour.
- `Button`: 40px, 8px radius; primary filled accent, ghost outlined, danger text-only.
- `Badge`: pill with a semantic dot, 11.5px; neutral / ok / warn / off / info / danger.
- Tables: uppercase 11px header, 12px cell padding, hover row tint, right-aligned action column.
- Empty / loading / error / no-access states are first-class components.

## Motion

GSAP owns the two authored moments: the login panel timeline (wordmark, claim, form) and the page
reveal in `AppShell` — page children rise 12px and fade in with a 0.06s stagger on every route
change (0.45s, `expo.out`). Buttons depress 1px on `:active`. Row hover is a plain CSS transition.
`gsap.matchMedia()` disables all of it under `prefers-reduced-motion`.

## Surfaces

- Login: split screen, dark brand panel with the one-line thesis, form on paper.
- Admin: "Nhà trọ" (list with owner names and tenant status, create action in the page header), "Mẫu hợp đồng" (system lease templates: create, publish, archive), "Phân quyền" (platform admin permission overrides).
- Owner: "Tổng quan" (tenant metadata, properties, recent leases, staff count), "Cơ sở" (property list; each opens its rooms), "Hợp đồng" (list + filter, create with room/template/renter/terms, detail with renew/terminate/cancel), "Mẫu hợp đồng" (tenant templates), "Nhân sự" (role assignment + per-account permission overrides) — all tenant-scoped by the API.
- Renter: "Hợp đồng của tôi" (leases where the account is the representative), invoices with month/year filters and payment-proof upload, tickets with a two-way message thread, and the public `/leases/confirm` link page.
- Owner/Manager: invoices with month/year/room filters, fee breakdown dialog and payment-proof review; ticket chat; room condition photos. The confirmation page is outside `AppShell` because it must work from an email link; it states that web confirmation is not a legal digital signature.
- Room and lease state badges: room (Trống, Đã giữ chỗ, Đang thuê, Sắp trả, Bảo trì), lease (Nháp, Chờ người thuê xác nhận, Đang hiệu lực, Sắp hết hạn, Đã chấm dứt, Đã hủy), template (Nháp, Đang áp dụng, Ngưng áp dụng). Tone follows the same ok/warn/off scale as everywhere else.

## Rules

- Never show a control the current permissions cannot use; routes enforce both permission and tenant.
- Room status choices are limited to the transitions the API accepts for the current status, so the form cannot produce a guaranteed 409.
- Copy names the fact, not a mood: "Đã gắn chủ trọ", "Thời điểm tạo", not invented status.
- No fabricated counts, owners, or testimonials; every figure comes from the API or the user's input.
- The invitation token never appears in the UI: the API emails the link, and the UI only reports that the contract awaits renter confirmation.
