# DESIGN SYSTEM — DIGITAL MARKETING WITH AGENTIC AI

## 1. Visual Direction
Clean, calm, modern educational SaaS aesthetic inspired by structured learning workspaces:
- High-contrast readable typography (`Inter` + `JetBrains Mono`)
- Subtle `1px` borders (`#E2E8F0`) and soft elevation over heavy shadows or gradients
- Intentional semantic color coding for mastery, warnings, and validation errors

---

## 2. Design Tokens (`src/index.css` & `src/lib/tokens.ts`)

### Colors
| Token | Hex | Usage |
|---|---|---|
| `primary` | `#2563EB` | Primary CTAs, active tabs, progress bars/rings |
| `primary-hover` | `#1D4ED8` | Primary hover states |
| `secondary` | `#0F172A` | Dark headings, secondary buttons, tooltips |
| `background` | `#F8FAFC` | App canvas background |
| `surface` | `#FFFFFF` | Cards, sidebar, header, modals, tables |
| `surface-muted` | `#F1F5F9` | Tab lists, subtle containers, table headers |
| `border` | `#E2E8F0` | Dividers, card/input borders |
| `text-primary` | `#0F172A` | Primary body & headings |
| `text-secondary` | `#475569` | Descriptions & labels |
| `text-muted` | `#64748B` | Captions & helper text |
| `success` | `#16A34A` | Mastered badges, pass alerts |
| `warning` | `#D97706` | In-progress states, CRO/cost warnings |
| `error` | `#DC2626` | Validation errors, destructive actions |
| `info` | `#0284C7` | Informational banners |

### Typography, Spacing, Radius & Shadows
- **Font Families:** `Inter, system-ui, sans-serif` (UI), `JetBrains Mono, monospace` (UTMs, JSON, API snippets).
- **Font Scale:** `12px` (`xs`), `14px` (`sm`), `16px` (`base`), `18px` (`lg`), `20px` (`xl`), `24px` (`2xl`), `30px` (`3xl`).
- **Spacing Scale:** `4px` base unit (`4, 8, 12, 16, 24, 32, 48, 64`).
- **Border Radius:** `sm (6px)`, `md (8px)`, `lg (12px)`, `xl (16px)`.
- **Shadows:** `shadow-2xs` (inputs), `shadow-xs` (cards/buttons), `shadow-md` (dropdowns/toasts), `shadow-lg` (modals).

---

## 3. Reusable Component Inventory (`src/components/ui/`)
All 22 components follow shadcn/ui conventions with `cva` + `cn()`:
- **Inputs & Actions:** `Button`, `Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`
- **Overlays & Menus:** `Dialog`, `Modal`, `ConfirmationDialog`, `Tooltip`, `Dropdown`
- **Navigation & Data:** `Tabs`, `ProgressBar`, `ProgressRing`, `Badge`, `Card`, `Table`
- **Feedback & States:** `Alert`, `ToastProvider` (`useToast`), `Skeleton`, `EmptyState`, `ErrorState`

---

## 4. Layout & Responsive Behavior (`src/layouts/`)
- **`AppLayout`:** Combines persistent desktop `Sidebar` (`lg:w-64`), sticky `Header` with `Breadcrumbs`, slide-over `MobileNav` (`< lg`), and `overflow-x-hidden` main content area.
- **`PageContainer` & `ContentSection`:** Responsive padding (`p-4 sm:p-6 lg:p-8`) and `max-w-6xl` container.
- **Breakpoints:** Mobile (`375px`+), Tablet (`768px`+), Desktop (`1024px`+ / `1280px`+). Tables wrap in `overflow-x-auto` to prevent horizontal page overflow.

---

## 5. Development Showcase
- Route: `/dev/design-system` (mounted only when `import.meta.env.DEV === true` in `src/app/App.tsx`).
- Component file: `src/features/design-system/DesignSystemShowcasePage.tsx`.
