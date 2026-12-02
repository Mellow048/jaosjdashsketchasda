# Zelva Storytelling, Anticipatory Framing & Background Life Guide

This guide documents the exact storytelling mechanics observed in top-performing animated Shorts (Zelva / Zack D. Films) so every agent using the **Procedural 2.5D Sketch Engine** achieves maximum retention and narration-to-visual lock.

---

## 1. THE GOLDEN RULE: ANTICIPATORY VISUAL FRAMING ("0.5s Lead")

Never wait until *after* the narrator finishes a key word to show it. Show the visual payoff **0.3s–0.6s BEFORE** the narrator lands on the word:

- **Example (Zelva Principal Video)**:
  - *"The man walking in is the **principal**."* -> Cut to the doorway and frame the principal **before** the word *"principal"* is spoken.
  - *"The rifle points right at his **head**."* -> Cut to the rifle barrel aimed at his temple **as** *"points"* begins, so *"head"* lands with full impact.
  - *"He walks straight toward a gunman, **while everyone else runs the other way**."* -> Show him striding forward first, then cut to background students sprinting past him in the opposite direction **on** *"while everyone..."*.

### How to Implement in This Engine:
1. **Hook Anticipation (0.0s–4.0s)**: Never hold a single static shot. Cut every **1.3s–2.0s**:
   - Cut 1 (`0.0–1.35s`): Tight emotional close-up on the speaker (`sad` tears / `shock` / urgency).
   - Cut 2 (`1.35–2.65s`): Two-shot / reaction cut as she points toward the target.
   - Cut 3 (`2.65–4.0s`): Low-angle push **under** the sewing machine revealing the hidden newspaper-wrapped object **before** Scene 2 begins.
2. **Word-Level Sync**: Trigger camera snaps, prop lifts, and `:O` shock expressions **0.35s ahead** of the highlight word (`painting.`, `signature.`, `Picasso`, `$25,000,000!`).

---

## 2. LIVING BACKGROUND CHARACTERS (No Dead Empty Worlds)

A single character in an empty room feels like a test render. Populate scenes with purposeful background actors using `secondaryChar` and `bgChar`:
- **Exterior Street**: Add a background pedestrian walking past along the sidewalk (`walk` cycle) while the main deal happens in the foreground.
- **Interior Lab / Museum / Classroom**: Add a background colleague/curator reviewing an easel or notes so the space feels real and lived-in.
- **Emotional Anchors**: Background characters should react or move naturally (never frozen T-poses).

---

## 3. 1-WORD KINETIC BOUNCE CAPTIONS

- Display **1 word at a time** in bold uppercase with a crisp dark outline.
- Trigger a snappy **spring bounce** (`scale(0.76) -> scale(1.14) -> scale(1.0)`) on every single word change so the eye stays locked to the narration rhythm.
- Highlight reveal words (`painting.`, `signature.`, `Picasso`, `$25,000,000!`) in gold (`#ffd54f`) at a slightly larger scale.
