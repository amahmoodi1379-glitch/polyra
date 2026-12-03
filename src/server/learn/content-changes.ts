/**
 * When this server last changed content through the panel (src/server/content/library/log.ts calls `contentChanged`
 * with every change it logs). The learner content kept in memory (`learnerContent` in ./content.ts) reads itself again
 * soon after, without waiting for its slower check for writes made by other processes. On `globalThis`, since the
 * panel's actions and the learner's pages each get their own copy of this module.
 */
const shared = globalThis as unknown as { polyraContentChangedAt?: number };

export function contentChanged() {
  shared.polyraContentChangedAt = Date.now();
}

export const lastLocalChange = () => shared.polyraContentChangedAt ?? 0;
