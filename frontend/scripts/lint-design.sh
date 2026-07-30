#!/usr/bin/env bash
#
# Design-system lint. Blocks regressions on the audit's locked tokens.
# Runs in CI; also runnable locally:
#
#   cd frontend && bash scripts/lint-design.sh
#
# When you legitimately need to bypass a rule, open a PR explaining why
# and either extend the scale OR move the file to the allow-list below.

set -e
cd "$(dirname "$0")/.."

DIRS="app components hooks lib"
EXIT=0
SCAN_FILES=($(git ls-files -- $DIRS | grep -E '\.(tsx|ts)$'))

# Files that are allowed to break the rules. Keep tight.
# - landing/* has its own scoped palette in landing.css (var(--gunmetal) etc.)
#   and is intentionally separate from the app design system.
ALLOW='__tests__|node_modules|\.next|components/landing/'

scan_pattern() {
  local pattern="$1"
  perl -e '
    my $pattern = shift;
    for my $file (@ARGV) {
      open my $fh, "<", $file or next;
      my $line = 0;
      while (my $text = <$fh>) {
        $line++;
        print "$file:$line:$text" if $text =~ /$pattern/;
      }
    }
  ' "$pattern" "${SCAN_FILES[@]}"
}

check() {
  local pattern="$1"
  local label="$2"
  local hits
  hits=$(scan_pattern "$pattern" \
    | grep -vE "$ALLOW" || true)
  if [ -n "$hits" ]; then
    echo ""
    echo "✗ $label"
    echo "$hits" | head -10
    local count
    count=$(echo "$hits" | wc -l | tr -d ' ')
    if [ "$count" -gt 10 ]; then echo "  … and $((count - 10)) more"; fi
    EXIT=1
  else
    echo "✓ $label"
  fi
}

# Files still carrying pre-rewrite patterns (design rewrite 2026-05-16).
# This is NOT a permanent allow-list: each rewrite phase deletes the
# entries for the screens it migrates, so the new rules below tighten
# automatically. When this list is empty, drop check_pending.
# Phase 2 (2026-05-16/17) migrated & removed: app/(app)/os/page.tsx,
# app/(app)/os/[id]/page.tsx, app/(app)/clientes/page.tsx,
# app/(app)/clientes/[id]/page.tsx, components/aprovacao/AprovacaoView.tsx.
# Phase 3 (2026-05-17) migrated & removed: app/(app)/pedidos/page.tsx.
# Phase 4 (2026-05-17) migrated & removed: app/(app)/dashboard/page.tsx
# (MetricCard/StatusDot — token sparkline colors, no raw hex),
# app/(app)/configuracoes/page.tsx (INPUT/LABEL fork → .input/
# .field__label, rounded-xl → token).
PENDING_FILES='app/(app)/os/novo/page.tsx
components/auth/AuthPanel.tsx
components/layout/CommandSearch.tsx
components/layout/NotificationBell.tsx
components/os/PixModal.tsx
components/os/CotacaoPanel.tsx'

# Like check(), but also filters PENDING_FILES (fixed-string match on the
# `path:line:` prefix grep emits — paths contain (app)/[id], so -F not -E).
check_pending() {
  local pattern="$1"
  local label="$2"
  local hits
  hits=$(scan_pattern "$pattern" \
    | grep -vE "$ALLOW" \
    | grep -vF -f <(printf '%s\n' "$PENDING_FILES") || true)
  if [ -n "$hits" ]; then
    echo ""
    echo "✗ $label"
    echo "$hits" | head -10
    local count
    count=$(echo "$hits" | wc -l | tr -d ' ')
    if [ "$count" -gt 10 ]; then echo "  … and $((count - 10)) more"; fi
    EXIT=1
  else
    echo "✓ $label (pending allow-list active)"
  fi
}

echo "Design-system lint"
echo "=================="

# Typography escape hatches
check 'text-\[[0-9]+(\.[0-9]+)?px\]' 'text-[Npx] arbitrary (use text-meta/micro/caption/body/section/lead/h3/h2/h1)'

# Height escape hatches.
# - `min-h-[Npx]` is allowed (textarea constraints)
# - `max-h-[Npx]` is allowed (modal/drawer caps)
# - bare `h-[Npx]` IS forbidden — control heights only.
check '(^|[^a-z-])h-\[[0-9]+px\]' 'h-[Npx] arbitrary (use h-control-sm/control/control-lg/control-touch)'

# Width arbitraries.
# - `min-w-[Npx]` and `max-w-[Npx]` are allowed (layout constraints)
# - bare `w-[Npx]` IS forbidden — control widths only.
check '(^|[^a-z-])w-\[[0-9]+px\]' 'w-[Npx] arbitrary (use w-control-* or w-N tailwind defaults)'

# Legacy color aliases (Sprint 1 deleted these from tailwind.config but
# the words might re-enter via copy-paste from old code)
# NOTE: `text-body` is the typography token (13px), not the legacy color
# alias — that's why it's not in the regex. Same for `text-section`/`text-lead`.
check '\b(gunmetal|text-mute|text-faint|bg-offwhite|text-yellow-deep|bg-yellow-deep|hover:text-mute|hover:text-faint)\b' 'legacy color aliases (use ink-12/ink-7/ink-6/ink-9/surface-2/accent/accent-bright)'

# Tailwind defaults that have warm-palette equivalents
check 'text-(red-500|amber-[0-9]+|gray-[0-9]+|blue-[0-9]00|green-[0-9]00)' 'tailwind default colors (use red/accent-deep/ink-N/blue-deep/green-deep tokens)'
check 'bg-(red-50|amber-50|gray-[0-9]+)' 'tailwind default backgrounds (use red-soft/accent-soft/ink-N)'
check 'border-(red-200|amber-200|amber-300|gray-[0-9]+)' 'tailwind default borders (use red-deep/N + accent/N + line tokens)'

# Out-of-scale border radii
check 'rounded-(2xl|3xl)' 'rounded-2xl/3xl (use rounded-mk-md/mk-lg)'
check 'rounded-\[[0-9]+px\]' 'rounded-[Npx] arbitrary (use rounded-mk-sm/mk-md/mk-lg/mk-pill)'

# Hex literals in className escapes
check 'text-\[#[0-9A-Fa-f]{6}\]|bg-\[#[0-9A-Fa-f]{6}\]|border-\[#[0-9A-Fa-f]{6}\]' 'hex literal in className (use a token)'

# --- Phase 1 rewrite rules (allow-listed on not-yet-migrated screens) ---
# A page must compose primitives, not fork a private design system.
check_pending 'rounded-xl([^a-z0-9-]|$)' 'rounded-xl in app (use rounded-mk-md/mk-lg or DataTable/Modal/SettingsCard)'
check_pending 'const +(INPUT|LABEL|inputCls|INPUT_CLS|inputClass)\b' 'page-local input/label fork (use FormField + .input/.select/.textarea)'
check_pending "\b(dot|color) *: *['\"]#[0-9A-Fa-f]{6}" 'raw status hex in JS (use StatusDot/MetricCard tones + tokens)'

# Arbitrary focus ring widths — the design system uses 2/3px consistently
# via tokens. Tailwind's ring-2 / ring-1 work for that.
check 'focus:ring-\[[0-9]+px\]' 'focus:ring-[Npx] arbitrary (use ring-2 / ring-1 / drop)'

# Native confirm/prompt/alert — use the ConfirmProvider / Toast primitives.
# Matches the native API by its signature: first arg is a string literal
# ("...", '...', or `...`). The useConfirm() hook takes an OBJECT
# (`confirm({ message })`), so this regex skips it cleanly.
check '\b(confirm|prompt|alert)\(['\''`"]' 'native confirm/prompt/alert (use useConfirm() from primitives/Confirm or toast.error)'

# Silent error swallows — comment-flagged catches that hide failures.
# Forces toast.error or inline message instead.
check 'catch \{ /\* silent \*/ \}|catch \{ // silent \}' 'silent error catch (toast.error or set inline state)'

# Lying UI hints — black hover with warm app
check 'hover:bg-black\b' 'hover:bg-black (warm app uses hover:bg-ink-12)'

# No-op hovers — a hover: utility that re-applies the exact class already
# on the element (bg-ink-12 ... hover:bg-ink-12). 15 shipped dead hover
# states were fixed 2026-07-30; this keeps them from coming back.
check '(bg|text|border)-([a-z0-9-]+)(?![a-z0-9-])[^\x22\x27]*hover:\1-\2(?![A-Za-z0-9-])' 'no-op hover (hover class equals its own base class)'

# Token parity: tailwind.config.ts mirrors globals.css :root. The 2026-05-16
# audit found ink-6/ink-7 drift across the two (and the README). globals.css
# is the source of truth; this guards the mirror from re-drifting.
# Portable (no gawk-only match(,,arr)); uppercases only the hex, not names.
norm_globals() {
  grep -oE -- '--[A-Za-z0-9_-]+:[[:space:]]*#[0-9A-Fa-f]{6}' app/globals.css \
    | sed -E 's/^--//; s/:[[:space:]]*/ /' \
    | awk '{print $1, toupper($2)}' | sort -u
}
norm_tailwind() {
  grep -oE "'?[A-Za-z0-9_-]+'?:[[:space:]]*'#[0-9A-Fa-f]{6}'" tailwind.config.ts \
    | tr -d "'" \
    | sed -E 's/:[[:space:]]*/ /' \
    | awk '{print $1, toupper($2)}' | sort -u
}
token_drift=$(join <(norm_globals) <(norm_tailwind) \
  | awk '$2 != $3 { print "  " $1 ": globals " $2 " != tailwind " $3 }')
if [ -n "$token_drift" ]; then
  echo ""
  echo "✗ token parity (tailwind.config.ts must mirror globals.css :root)"
  echo "$token_drift"
  EXIT=1
else
  echo "✓ token parity (tailwind ↔ globals.css)"
fi

# Re-fork detection: the dead StatusBadge under /os/ should never come back
if [ -f components/os/StatusBadge.tsx ]; then
  echo ""
  echo "✗ components/os/StatusBadge.tsx exists — use the canonical StatusBadge from components/primitives/Design.tsx"
  EXIT=1
else
  echo "✓ no fork of StatusBadge"
fi

echo ""
if [ $EXIT -eq 0 ]; then
  echo "Design lint OK"
else
  echo "Design lint failed — see hits above"
fi
exit $EXIT
