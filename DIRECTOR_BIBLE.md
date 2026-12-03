# Director's Bible — Story and Render Guardrails

This document supports the reusable authoring workflow in `AGENT_STORYTELLING_PLAYBOOK.md`. The user's brief is the story contract; house style and examples are optional. Reuse camera/storytelling techniques, never a sample's characters, props, locations, sequence, or reveal unless the user asked for them.

## 1. Story-first decisions

- Make actions and discoveries visible: choose an image that communicates the important verb, object, or relationship in the line.
- Make named settings recognizable in the frame, not only in labels or narration. Use a purpose-built layout and a few appropriate landmarks; do not recycle a generic hallway for a hospital or other specialized place by default.
- Give each shot one clear job tied to visible evidence for the line. Camera movement around the same actor is not automatically new coverage; show the relevant place, object, interaction, event, or consequence when that carries the information. Prefer a motivated hold when contact, anticipation, or emotion needs time; change framing when the image's information or attention should change.
- Choose camera angle, distance, and movement to support geography, agency, suspense, or emotion. Front/three-quarter views help read expressions; rear, profile, POV, high, or low views can be valid when they serve the brief and the renderer/audit permits them.
- Keep the action legible: frame hands and relevant props for contact, preserve screen direction across a move, and return to a readable face when reaction matters.
- For consequential events, show the cause and persistent physical result before interpretation; let characters learn facts only from visible/heard evidence, and match reactions to their knowledge and the stakes. See `REALISM_AND_CAUSALITY.md` for the review gate and a worked cup-interruption sequence.
- Let the brief determine cast, background life, pacing, color, effects, subtitles, and tone. Do not add a stock hook, extra actors, confetti, paint splash, emotion effect, or kinetic caption treatment by default.
- Keep sound and image aligned. If a recorded track exists, use its actual word timings; without audio or exact timings, call captions provisional and do not claim narration synchronization.

## 2. Production integrity

- Avoid clipping, interpenetration, unsupported contact, floating props, and walking through closed doors or walls. Model a used doorway as a portal and time the door opening before a crossing.
- Choreograph action as cause and effect: a reach meets the handle, the handle turns, the leaf opens, and the actor crosses only when the opening permits it. Use the engine's supported actions and dynamic-prop rules.
- Make animation deterministic through `Engine.seekToFrame(n)` so the same frame renders consistently in preview and export.
- Effects and color changes are optional. Use them only when requested or motivated by a visible story cause, and synchronize them to the intended cue.

## 3. Engine constraints are not creative rules

The v2 compiler currently has hard audit gates for matters including camera jumps, back/profile views held beyond its limits, actor/prop collisions, door crossings, long still spans, hook gaps, reveal timing, and empty room sets. See the audit table in `STORYBOARD_V2.md` and the actual report from `node scripts/audit_storyboard.mjs <file> --plan`.

Treat an audit ban as a renderer constraint, not proof that the story choice is bad. If a hard gate conflicts with the user's brief, do not silently change the story to earn a passing score: find a compliant staging that preserves intent, use a supported non-strict path only when appropriate, or report that the engine/audit needs a change. An audit pass checks measured constraints; it does not certify storytelling quality.

## 4. Final review

- [ ] The scene communicates the requested action, geography, and reveal without relying on narration alone.
- [ ] Every camera move has an intended subject, purpose, and readable landing.
- [ ] No important information appears before its cue or disappears before it can register.
- [ ] Actions, door states, props, and actor positions remain physically coherent, including after a fall, spill, collision, or handoff.
- [ ] Each character's knowledge and emotion follow from what they have actually seen or heard; no unexplained diagnosis, instant understanding, or mismatched celebration.
- [ ] Consequential evidence remains visible long enough to register, and the final focus lands on the next person or fact that matters.
- [ ] Framing and pacing follow the brief, not an inherited style recipe.
- [ ] The audit passes, and rendered frames have been inspected at important event boundaries.
