# One-Shot Declarative Storyboard API (`window.Engine.loadStoryboard`)

“One-shot” means an agent authors one complete v2 JSON spec and submits it once; it does not mean a single camera take, and the API is not a prose-to-storyboard model. For the reusable camera/storytelling method agents should follow, see `AGENT_STORYTELLING_PLAYBOOK.md`.

An agent can author a declarative storyboard without modifying engine JS—pass one JSON spec to `window.Engine.loadStoryboard(spec)` or run:

```bash
node playwright_export_example.mjs --aspect=9:16 --storyboard=example_zelva_storyboard.json --audio=narration.mp3
```

## Available Built-In Catalog
- **Scene Presets (`scenes.<id>.preset`)**: `hallway`, `classroom`, `beach`, `underwater`, `auditorium`, plus full custom scenes (`bedroom`, `atelier`, `street`, `childhood_wall`, `art_lab`, `observatory`).
- **Actor Pool (`beats[].actors[]`)**: Unlimited (20+ simultaneous actors).
- **Archetypes (`archetype`)**: `ref_guy`, `detective`, `artist`, `aunt`, `aunt_young`, `uncle`, `vendor`, `expert`, `principal` (`broad_hero`), `student_boy` (`child`), `student_girl` (`child`), `police_chief` (`stocky`), `girlfriend`.
- **Actions (`action`)**: `idle`, `walk`, `run`, `jump`, `crouch_reach`, `reach_door` (door-handle contact), `hold_painting`, `walk_hold`, `point_desk`, `hang_painting`, `inspect_magnifier`, `trade_coins`, `admire_painting`, `hands_up`, `sit_chair`, `kneel_hostage`, `swim`, `pull_rope`, `cheer`, `hold_prop`.
- **Expressions (`expr`)**: `neutral`, `happy` (flowers), `excited` (open smile + animated sparkles), `sad` (falling tears), `shock` (`:O` + shock lines), `angry_vein` (`#` vein), `angry_steam` (ear steam).
- **Environmental FX (`fx`)**: `none`, `ocean_waves`, `underwater`.

## A Single Spec Can Stage a Multi-Beat Surprise

A v2 JSON spec can define connected custom `sets` (for example, yard → foyer → waiting room),
explicit per-beat `camera` moves, timed `door.openAt` events, actor actions such as `reach_door`,
word timings, and a reveal subject. Door opening turns the handle lever first, then pauses at the latch before the leaf swings;
`fade` and `through_door` provide motivated set transitions. V2 also renders fade blackouts, timed `impactAt`/`impactScreen` FX, and per-beat `broll` overlays. `Engine.loadStoryboard(spec)` renders
and audits that one authored spec. It is a declarative renderer, not an automatic prose-to-storyboard
translator: an agent or caller still has to turn a prompt into the JSON.
