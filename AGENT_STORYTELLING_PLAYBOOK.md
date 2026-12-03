# Agent Playbook: Visual Storytelling and Camera Decisions

This is the reusable planning layer for agents authoring one v2 storyboard. It teaches transferable staging and camera decisions; it is not a story template. Reuse the reasoning, never copy a sample's characters, props, places, lines, sequence, or reveal unless the user asks for them.

## What “one-shot” means

One-shot authoring means the agent produces one complete v2 JSON spec and submits it once to `Engine.loadStoryboard(spec)` or the export script. It does not mean one uninterrupted take, and the engine does not convert prose into a storyboard by itself. The agent interprets the brief, plans the visual narrative, writes the spec, and checks the rendered result. See `ONE_SHOT_SCHEMA.md` and `STORYBOARD_V2.md` for the API.

## 1. Turn the brief into a story contract

Before writing JSON, record:

1. **Promise:** What should the viewer understand or feel by the end?
2. **Protagonist and visible verbs:** Who acts, and what do they physically do? Prefer “reaches,” “opens,” “finds,” “turns,” “grasps,” or “backs away” over internal summaries such as “realizes” or “is surprised.”
3. **Turn:** What new fact changes the scene's meaning, and what visible cue proves it?
4. **Withholding:** What must stay unseen or unknown, and exactly when may it first appear?
5. **No-go list:** Effects, shots, tones, or content the user rejected. Treat these as hard constraints.

Keep the contract specific to the brief. Do not force a stock hook, extra cast, effect, camera move, or reaction into a story that does not call for it. For accidents, medical risk, mistakes, or other consequential reveals, also follow [`REALISM_AND_CAUSALITY.md`](REALISM_AND_CAUSALITY.md): preserve physical evidence, track who knows what, and earn each reaction in sequence.

## 2. Draw geography before shots

List each set's purpose, entry/exit, connecting doors, the actor's starting side, and direction of travel. Give important props stable set-local positions. Ask:

- Can a viewer tell where the actor is relative to the door, room, and other people?
- Does screen direction remain coherent across adjacent framings?
- Is each camera position physically possible without crossing an unopened wall or door?
- Is a doorway an actual portal in the set graph, or only decoration? If it is used for passage, model it as a real door.
- Does the visible set identify the place the narration names? Give specialized locations (hospital, classroom, vault, kitchen) their own spatial layout and a few visible, appropriate landmarks; a generic corridor or an on-screen label alone does not establish the setting. Do not reuse a previous hallway by default.

Use set-local coordinates consistently. Move between sets using a modeled `through_door`, a motivated `fade`, or an intentional `cut`; do not fake a room change by following a character through walls. The current audit permits at most one cut and otherwise treats jumps as violations.

## 3. Make a visual-coverage map

Do this before choosing camera moves. Split narration into **claims and actions**, not just beats. For every phrase that carries information, write down what image would let a viewer infer it without the words.

| Narration unit | What must be visibly true? | Best evidence to show | Who/what/where should be framed? | What follows? |
|---|---|---|---|---|
| place, time, or scale | A recognizable spatial relationship | Establishing geometry, a landmark, or scale comparison | Set, prop, group, or character in context | A route or action begins |
| physical event | The cause and its visible consequence | Body motion, prop contact, environment/state change, or interaction | The actual event—not only the protagonist's face | Aftermath or response |
| object or clue | The object exists and matters | Readable insert, hand-to-object contact, or a change in state | Prop, hand, and relevant character | Discovery or reaction |
| discovery/reveal | The new fact is legible and was withheld | First unobstructed view on the cue | Target/group, then the discoverer | Reaction and payoff |
| emotion or outcome | Why the emotion is happening | The event that causes it, then a readable reaction | Relevant participants and relationship | New choice or final geography |

**A camera move is not camera coverage.** A track, orbit, push, and low angle that all keep the same person centered may be four camera motions but still one repeated image and one information source. Change the *visual evidence* when the narration changes. A wave overlay can suggest water, but it does not by itself show a vessel capsizing; a close-up of a face cannot prove a door opened, a hand made contact, or a rescue occurred.

Use as many coverage roles as the story needs, not as a quota: orientation/wide, protagonist action, hand/prop detail, point-of-view, another participant, environmental event, aftermath, reaction, and final geography. If the renderer cannot depict an important event, do not imply it with an unrelated effect. Stage the clearest supported evidence, revise the narration if the user allows it, or report the engine limitation.

A useful test: mute the audio and hide the captions. Can a viewer still identify the main event, the object's role, the reveal, and the consequence? If not, the coverage map is incomplete.

### Stage relationships for the screen, not only in world coordinates

A 3D plan can be physically valid and still tell the wrong story in a 9:16 image. A character farther along world `z` is not automatically legible as “ahead”; a front-on lens can collapse the depth, and perspective can make the pursuer look dominant or even reverse the apparent order. Before rendering, state each relationship at the cue: **who is leading, who is following, which way the action travels, and how both will be separated in the frame**.

For a chase, interception, handoff, or pursuit:

- Keep both participants visible together for the part where their relationship matters. Prefer a shared wide/master or a motivated pullback over alternating isolated close-ups.
- Give their paths stable, distinct screen lanes when useful; keep the world-space lead consistent all the way to the waypoint. Do not send the pursuer through the destination while the pursued character is still at the start.
- Choose an angle that preserves depth order and screen direction. A three-quarter/side view or a clear vanishing-point view can make progress readable; avoid a front-on composition that stacks both actors into one silhouette.
- At the exact narration cues, project both actors through the planned camera and check their screen-space positions, scale, and separation. In this engine, sample with `M.cameraPose(t)` and `StoryCompiler.project(...)`; confirm both remain inside the safe frame and are not hidden by each other or by the set.

The frame-by-frame audit catches several geometric failures, but it does not understand that a “chase” requires the guard to trail the suspect. A score of 100 cannot validate this relationship. Inspect the rendered frames at the action words and ask who appears to lead **on screen**, not only who has the smaller world-space `z` value.

## 4. Build beats from cause and effect

For each beat, write a compact row before writing camera JSON:

| Question | Planning note |
|---|---|
| What changes in this beat? | One principal action or discovery |
| What is the visible proof? | A specific actor, prop, interaction, or environment change |
| What is visible now? | Named actors/props and positions; who is hidden |
| What should the audience notice? | The visual subject, not a vague mood |
| What word or sound anchors it? | Exact audio timing when available |
| What is the next visual state? | Motivated action, reveal, transition, or reaction |

For consequential events, expand the row into: **cause → physical result → visible evidence → who interprets it → who learns it → reaction/decision**. Keep a state ledger for critical props (holder, location, and condition) and a knowledge ledger for each character. Never jump from an accident straight to group emotion without showing the consequence and the information that motivates the response. The review sequence and examples are in [`REALISM_AND_CAUSALITY.md`](REALISM_AND_CAUSALITY.md).

A reusable **threshold-reveal grammar** (adapt only when it fits):

1. Establish the destination and approach while preserving screen direction.
2. Show contact in context: hand, usable handle/prop, and actor share a readable composition.
3. Let the action complete before the lens enters the next space; use the real portal, a motivated fade, or an intentional cut.
4. If discovery is delayed, preview only what the protagonist could plausibly see; keep hidden people out of earlier frames.
5. Return to the protagonist at the threshold when their choice or anticipation matters.
6. Show the reveal clearly on its cue.
7. Give the protagonist's reaction a readable beat, then a distinct group/outcome payoff that restores geography.

This is a causal pattern, not a mandatory shot list. For a threshold surprise, preserve the requested order—approach, handle contact, opening/crossing, concealed preview, return, reveal, protagonist reaction, group payoff—without copying another story's details.

## 5. Give every shot a job

Before selecting numbers, complete: **“This shot lets the viewer see ___, while hiding/deferring ___.”** Also name its coverage role from the map. If adjacent shots have the same subject, evidence, and purpose, a different azimuth alone probably does not solve the storytelling problem.

| Camera choice | Use it to… | Check for… |
|---|---|---|
| Wide / establishing | Orient the viewer; show route, room, scale, or group geometry | Important action remains legible in portrait framing |
| Full / medium | Show a physical action and its consequence | Hands/props are not cropped or occluded |
| Detail / close | Isolate a meaningful face, hand, prop, or clue | The close-up is motivated and leaves caption room |
| Rear / 3/4 rear | Place the viewer with a character approaching or entering | Intentional direction; current audit may ban sustained back views |
| Profile / low / high | Express relation, scale, vulnerability, or power | Specific story purpose; current audit may ban sustained flat profiles |
| Track | Preserve movement and screen direction | It follows the action without passing through walls or arriving late |
| Orbit / crane | Reveal changing spatial relationships | The move changes what the viewer understands, not only the camera coordinates |
| Whip / snap | Transfer attention to a cue or land a reveal | The destination is visible immediately and the move matches the cue |
| `through_door` | Carry the lens through a modeled portal | Door is open enough and crossing reads clearly |
| `fade` / `cut` | Bridge a motivated time/set change or create an intentional abrupt transition | Do not replace required geography with an unexplained jump |
| `hold` | Let contact, a face, discovery, or reaction register | Holds long enough for the action/line, but does not stall |

`subject` can be an actor, face, point, prop, or set. Choose the target from the coverage map; do not default every shot to the protagonist. Camera values are relational: `azimuth` is measured against the subject's facing; `size` controls scale; `fov` controls perspective; `blend` and `ease` shape handoffs. Check actual frames rather than tuning numbers by intuition alone.

The audit's `SUBJECT_MONOTONY` warning flags a multi-beat/multi-set storyboard when one actor is the camera subject for at least 62% of shot time. It is a review prompt, not a shot quota: justify it if the story truly stays with one person, and otherwise diversify the evidence/targets—do not add meaningless cuts just to lower the percentage.

## 6. Make words and images agree

- For real narration, use `wordTimings` from that exact audio. Evenly distributing words across a beat is only an estimate, not synchronization.
- If no audio file or exact word timings exist, label the timing as provisional. Do not claim the narration and visuals are synchronized; caption strings alone are not a voice track.
- At a decisive noun/verb, show the corresponding person, object, or action—not a generic reaction unrelated to the line.
- For a reveal, establish the payoff shortly before its hero word (the compiler targets a 0.3–0.6 second lead) and keep it visible on the word.
- Preserve withholding: use actor visibility windows and camera sight lines. A character that appears early cannot be “revealed” later just because the camera returns to them.
- Separate physical contact, the resulting action, and the reaction when the story depends on them. A reach should meet the handle/prop; the handle moves; the door/object follows; the actor crosses only when the opening permits it.
- Time a closing door against the **last actor and camera crossing**. A `closeAt` several seconds later may animate in the background after the characters have left, reading as a distant, unrelated action. Keep the swing shortly after the final crossing and check the rendered frame; the audit now warns when a manual close is more than 1.25 seconds late.
- Effects are support, not evidence. Use them only when requested or physically/story motivated; never use a 2D overlay as a substitute for a described 3D action or environmental change.

## 7. Stage people deliberately

- Name who is foreground, background, hidden, and revealed in each beat.
- Keep important actors inside the safe frame for group shots; allow incidental cast to fall outside a solo close-up rather than pulling away from the intended face.
- Background life helps only when it supports the scene. Silence, emptiness, or unseen characters can be intentional information.
- Keep cast actions continuous across beats. Use `arriveAt`/`actionAfter` for “walk, then reach/open/react,” and time expressions to the event.

## 8. One-spec authoring workflow

1. **Plan:** write the story contract, geography, visual-coverage map, beat rows, and shot jobs.
2. **Encode once:** create one `version: 2` spec with `idea`, connected `sets`, `cast`, timed `beats`, camera lists, actions, door events, and exact word timings when available. Keep the story original; do not paste a worked example and rename its people.
3. **Compile and audit:**
   ```bash
   npm run check
   node scripts/audit_storyboard.mjs storyboards/<name>.json --plan
   ```
   Resolve technical bans without changing user intent. Read warnings such as `SUBJECT_MONOTONY`; a high score is a constraint check, not proof of good staging or storytelling.
4. **Render critical intervals:** inspect before/on/after every key word, contact, door swing, environment change, transition, first hidden preview, return, reveal, reaction, and final wide. Look at the actual frames, not only the camera plan/contact sheet.
5. **Review against the map:** mute audio and hide captions. Can a viewer infer the same geography, physical event, and cause/effect? Then play with the real audio. Do pictures change on the words/cues? If not, revise even if the audit passes.
6. **Deliver honestly:** report what it does, tested results, audio/timing status, and any visual compromise. Do not claim automatic prose conversion or audio sync that was not actually implemented and checked.

## Final review checklist

- [ ] Every important narration claim has visible evidence on screen.
- [ ] The camera shows places, objects, interactions, and consequences when those—not only the protagonist—carry the information.
- [ ] Reframing the same actor is not being mistaken for new visual coverage.
- [ ] Hidden information stays hidden until its requested cue.
- [ ] Action, audio/caption timing, reveal, and reaction agree.
- [ ] The ending pays off the premise and restores useful geography.
- [ ] No rejected effect, tone, or framing has crept in.
- [ ] The audit passes and the actual rendered frames have been inspected.
