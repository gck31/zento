---
trigger: always_on
description: Core product, UX, panda mascot, profile color, offline-first, and modularity rules for Zento only
---

# Zento Workspace Rules (Workspace-Scoped Only)

- **Scope:** Apply these rules exclusively to the `zento` workspace. Never modify global/user rules.
- **Offline-First & Sync:** Dexie (IndexedDB) is the local source of truth. Every create, edit, complete, snooze, and profile switch must work offline and update `id`, `updated_at`, `is_deleted`, and `_dirty`.
- **Navigation & Gestures:** Maintain the 5-tab bar with a raised center Home. Bottom bar owns global module switching; in-screen canvases own their gestures. Every directional flow must be reversible and respect Android back (`<= 3` hops for core actions).
- **Profiles & Palettes:**
  - **Personal:** Forest Calm Green / Sky Peaceful Blue applied across stages, accents, or mascot accessories/outfits.
  - **Work:** Sophisticated Premium Purple / Cold Majestic Black applied across stages, accents, or mascot accessories/outfits.
- **Mascot & Delight:** Expressive creature/pet panda reacting to engagement, snooze streaks, missed deadlines, and completions/wrap-ups, with Light + Dark theme parity, `tabular-nums`, `>= 40px` tap targets, and `prefers-reduced-motion` support.
- **Code Hygiene:** Keep UI components modular (target `<= 300–350` lines) with hooks, types, and helpers separated cleanly.
