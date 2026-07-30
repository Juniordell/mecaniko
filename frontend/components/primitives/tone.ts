/**
 * Canonical semantic-tone vocabulary — the ONE spelling for state color
 * across every primitive (StatusDot, FormAlert, Toast, and the Phase-1
 * Tag/Callout/Menu set). The 2026-07-30 audit found six parallel
 * vocabularies for the same five meanings (warn/amber/wait/accent,
 * error/danger/late/red…); primitives type their tone props against
 * this union — subsets via `Extract<Tone, …>` — so the compiler keeps
 * the vocabulary from forking again.
 */
export type Tone = 'neutral' | 'info' | 'success' | 'warn' | 'danger'
