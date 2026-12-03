# Agent Playbook: Visual Storytelling and Camera Decisions

This is the reusable **planning layer** for agents authoring one v2 storyboard. It teaches how to turn a brief into visible, timed actions and motivated camera work; it is not a story template to copy. Reuse the decisions, not the characters, props, locations, lines, or reveal from any sample.

## What “one-shot” means here

One-shot authoring means the agent produces **one complete v2 JSON spec** and submits it once to `Engine.loadStoryboard(spec)` (or the export script). It does not mean one uninterrupted camera take, and the engine does not translate plain language by itself. The agent interprets the brief, plans the visual narrative, writes the spec, then uses the audit and rendered frames to verify the result. See `ONE_SHOT_SCHEMA.md` for the API and `STORYBOARD_V2.md` for field details.

## 1. Turn the brief into a story contract

Before writing JSON, record these in plain language:

1. **Promise:** What should the viewer understand or feel by the end?
2. **Protagonist and verb:** Who acts, and what do they physically do? Prefer visible verbs (approaches, reaches, opens, hides, notices, reacts) over internal summaries (wonders, realizes, is surprised).
3. **Turn:** What new fact changes the meaning of the scene, and what visual cue makes that fact legible?
4. **Withholding:** What must stay unseen or unknown until its cue? Name when it may first appear.
5. **No-go list:** Effects, shots, tones, or content the user rejected. Treat these as hard constraints, not optional style notes.

Keep this contract story-specific. Do not force a generic hook, extra cast, stock effect, camera move, or reaction into a brief that does not call for it.

## 2. Draw geography before shots

List each set, its purpose, its entry/exit, connecting doors, the actor's starting side, and the direction of travel. Give each important prop a stable set-local position. Then ask:

- Can a viewer tell where the actor is relative to the door, room, and other people?
- Does the screen direction stay consistent across adjacent shots?
- Is the next camera position physically possible without crossing an unopened wall or door?
- Is a doorway an actual portal in the set graph, or merely decoration? If it is used for passage, model it as a real door.

Use set-local coordinates consistently. A camera may move from one set to another through a modeled `through_door`, a motivated `fade`, or an intentional `cut`; do not fake a room change by following a character through walls. The current audit permits at most one cut and otherwise treats jumps as violations, so check the compiled plan.

## 3. Build beats from cause and effect

For each beat, write a compact row before writing camera JSON:

| Question | Planning note |
|---|---|
| What changes in this beat? | One principal action or discovery |
| What is visible now? | Named actors/props and their positions |
| What should the audience notice? | The visual subject, not a vague mood |
| What word or sound anchors it? | Exact word timing if audio is available |
| What is the next visual state? | A motivated action, reveal, transition, or reaction |

A reusable **threshold-reveal grammar** (adapt it only when it fits):

1. Establish the destination and approach while preserving screen direction.
2. Show the contact action in context: hand, usable prop/handle, and actor should share a readable frame.
3. Let the action complete before moving the camera into the next space; use the real portal, a fade, or an intentional cut.
4. If discovery is delayed, preview only what the protagonist could plausibly see through the opening; keep hidden people out of earlier frames.
5. Return to the protagonist at the threshold so the audience can read their choice or reaction.
6. On the reveal cue, show the group/target clearly.
7. Give the protagonist's reaction its own readable beat, then give the group/ensemble reaction a distinct payoff that restores geography and includes the important participants when composition allows.

This is a reasoning pattern, not a required seven-shot recipe. Combine or remove steps based on the brief, audio duration, and available screen time. For a threshold surprise specifically, preserve the causal order the brief asks for—approach, handle contact, opening/crossing, concealed preview, protagonist at the threshold, reveal, protagonist reaction, and group payoff—without copying the sample's story details.

## 4. Give every camera shot a job

For every shot, fill in this sentence before selecting numbers: **“This shot lets the viewer see ___, while hiding/deferring ___.”** If two adjacent shots have the same answer, they probably need a changed subject, scale, angle, or purpose.

| Camera choice | Use it to… | Check for… |
|---|---|---|
| Wide / establishing | Orient the viewer; show route, room, or group geometry | Faces and important action remain legible in portrait framing |
| Full / medium | Show a physical action and its consequence | Hands/props are not cropped or occluded |
| Detail / close | Isolate a meaningful face, hand, prop, or clue | The close-up is motivated and has headroom/caption room |
| Rear / 3/4 rear | Place the viewer with a character who is approaching or entering | It is intentional; the current audit may ban sustained back views, so check the plan and do not silently change the requested staging |
| Profile / low / high | Express a specific relation, scale, vulnerability, or power shift | Make it intentional; the current audit may ban sustained flat profiles, so check the plan and report conflicts |
| Track | Preserve movement and screen direction | The camera does not pass through walls or arrive late |
| Orbit / crane | Reveal changing spatial relationships | The move has a visible start and finish, not empty motion |
| Whip / snap | Transfer attention to a cue or land a reveal | The destination is in the next frame and the move matches the cue |
| `through_door` | Carry the lens through a modeled portal | The door is open enough and the path reads as crossing |
| `fade` / `cut` | Deliberately bridge a time/set change or make an abrupt transition | Use only when motivated; do not replace room geography with unexplained jumps |
| `hold` | Let a face, action, or reveal register | Keep it short enough for the line and reaction |

Camera values are relational: `azimuth` is measured against the subject's facing; `size` controls subject scale; `fov` controls perspective; `blend` and `ease` shape the handoff. See the camera table in `STORYBOARD_V2.md`. Choose the subject first, then compose around the frame and subtitle zones; do not tune numbers without checking the rendered image.

## 5. Make words and images agree

- Use `wordTimings` from the actual audio when available. Do not redistribute words evenly if the spoken delivery is known.
- At a decisive noun/verb, show the corresponding person, object, or action—not a generic reaction unrelated to the word.
- For a reveal, establish the visual payoff shortly before its hero word (the compiler targets a 0.3–0.6 s lead); keep the payoff visible on the word.
- Give the reaction its own cue. A group shout, a protagonist's startled face, and a final ensemble view are different visual jobs; do not collapse them into one unreadable wide shot.
- Choreograph contact: a reach action meets the handle/prop; the handle moves; the door/object follows; the actor crosses only after the opening allows it.
- Use effects only when the brief or a physical cause motivates them. Never add a stock splash, droplet, confetti, or emotion effect just because the renderer supports it.

## 6. Stage people deliberately

- Name who is foreground, background, hidden, and revealed in each beat.
- Use actor visibility windows when a character must not appear before a cue; spatial occlusion alone is not a reliable hiding strategy.
- Background life is useful only when it supports the scene. Silence, emptiness, or unseen characters can be intentional story information.
- Keep important actors inside the safe frame for group shots; allow incidental cast to fall outside a solo close-up rather than pulling the camera away from the intended face.
- Keep cast actions continuous across beats. Use `arriveAt`/`actionAfter` for “walk, then reach/open/react,” and expressions timed to the event.

## 7. One-spec authoring workflow

1. **Plan:** write the story contract, geography, beat rows, and shot jobs above.
2. **Encode once:** create one `version: 2` spec with `idea`, connected `sets`, `cast`, timed `beats`, camera lists, actions, door events, and word timings. Keep the story original; do not paste a worked example and rename its people.
3. **Compile and audit:**
   ```bash
   npm run check
   node scripts/audit_storyboard.mjs storyboards/<name>.json --plan
   ```
   Resolve technical violations without changing the user's story intent. If a hard audit gate conflicts with an intentional choice, preserve the brief and report the engine limitation rather than inserting arbitrary story content. A high score is a constraint check, not proof of good staging or storytelling.
4. **Render the critical frames:** inspect the opening, each camera handoff, contact/action, door before and after swing, transition, first hidden preview, return to protagonist, reveal word, reaction, and final wide. Include frames immediately before/after timed events; a contact sheet can hide a one-frame failure.
5. **Review pixels against the story contract:** ask “Could a viewer infer the same geography and action without narration?” and “Did the image change on the word/cue?” If not, revise the spec even if the audit passes.
6. **Deliver one coherent spec:** report what it does, test results, and any visual compromise honestly. Do not claim the framework inferred prose automatically; the agent authored the JSON.

## Final review checklist

- [ ] The first seconds orient the viewer and show purposeful motion.
- [ ] Actor, prop, door, and destination relationships read in the frame.
- [ ] Every camera move has a subject, a motivation, and a legible landing.
- [ ] Hidden information stays hidden until the requested cue.
- [ ] Action, caption/audio word, reveal, and reaction are synchronized.
- [ ] The ending pays off the premise and restores useful geography.
- [ ] No rejected effect, tone, or framing has crept in.
- [ ] The audit passes **and** the actual frames have been inspected.
