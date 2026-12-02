/**
 * MODULE 4: 5-SCENE DOCUMENTARY CAMERA DIRECTOR (Replicating 75ebd315.mp4 on Procedural Sketch Engine)
 * - Scene 1 (bedroom):     Intimate bedside two-shot (Aunt & Nephew) -> smooth pan to Sewing Machine!
 * - Scene 2 (atelier):     Walk Lead-Track -> Under-Desk Kneel Drop -> Lockstep Lift -> Paint-Drop Color Splash!
 * - Scene 3 (street):      WWII London Vendor Two-Shot -> Sweeping Street Parallax!
 * - Scene 4 (signature):   Macro Rack-In on "Picasso" signature -> Purple Doorway Exit!
 * - Scene 5 (art_lab):     Overhead Restoration Table & Flip Calendar (2011->2019) -> Magnifying Glass -> $25M Hero Reveal!
 */
(function (global) {
  'use strict';

  const { smoothstep, lerp } = global.SketchMath;

  class CinematicCameraRig {
    constructor(camera, options = {}) {
      this.camera = camera;
      this.shakeIntensity = options.shakeIntensity !== undefined ? options.shakeIntensity : 1.0;
    }

    update(sceneId, t, time, focusPoint, charPos, opts = {}) {
      const angleMode = opts.angleMode || 'story';
      const mood = opts.mood || 'neutral';
      const storyTime = opts.storyTime !== undefined ? opts.storyTime : time;

      const fearBoost = mood === 'fear' ? 1.8 : (mood === 'sadness' ? 0.65 : 1.0);
      const shakeFreq = mood === 'fear' ? 3.0 : 1.8;
      const shakeX = (Math.sin(time * shakeFreq) * 0.022 + Math.sin(time * shakeFreq * 1.8) * 0.009) * this.shakeIntensity * fearBoost;
      const shakeY = (Math.cos(time * shakeFreq * 0.85) * 0.020 + Math.sin(time * shakeFreq * 2.1) * 0.008) * this.shakeIntensity * fearBoost;

      let px = 0, py = 4.2, pz = 9.0;
      let tx = charPos.x, ty = 3.4, tz = charPos.z;
      let fov = 46;
      let roll = 0;
      let label = 'Story Director';
      const steady = t;

      if (angleMode === 'hero') {
        label = 'Low-Angle 3/4 Hero';
        px = charPos.x + lerp(1.6, 3.0, steady); py = lerp(2.6, 3.1, steady); pz = charPos.z + lerp(5.4, 4.6, steady);
        tx = charPos.x + 0.1; ty = 3.7; tz = charPos.z; fov = 42;
      } else if (angleMode === 'ots') {
        label = 'Over-the-Shoulder';
        px = charPos.x - 1.5 + lerp(0, 0.8, steady); py = 4.5; pz = charPos.z + 2.5 - lerp(0, 0.6, steady);
        tx = focusPoint.x; ty = focusPoint.y + 0.2; tz = focusPoint.z; fov = 44;
      } else if (angleMode === 'focus') {
        label = 'Subject Focus Macro';
        px = focusPoint.x + lerp(-0.35, 0.35, steady); py = focusPoint.y + 0.15; pz = focusPoint.z + lerp(3.6, 2.8, steady);
        tx = focusPoint.x; ty = focusPoint.y; tz = focusPoint.z; fov = lerp(40, 32, steady);
      } else if (angleMode === 'dutch') {
        label = 'Dutch Tension Angle';
        px = charPos.x + lerp(2.5, 1.4, steady); py = lerp(3.3, 3.7, steady); pz = charPos.z + lerp(5.8, 4.2, steady);
        tx = charPos.x; ty = 3.7; tz = charPos.z; fov = 40; roll = 0.11;
      } else if (angleMode === 'crane') {
        label = 'High Crane Establishing';
        px = lerp(-3.5, 4.0, steady); py = lerp(7.6, 6.0, steady); pz = lerp(9.4, 7.8, steady);
        tx = lerp(charPos.x, focusPoint.x, 0.5); ty = 3.0; tz = lerp(charPos.z, focusPoint.z, 0.5); fov = 50;
      } else {
        // FULL 34-SECOND HIGH-RETENTION 2-SECOND CUT CHOREOGRAPHY (ZERO STATIC STILL FRAMES!)
        if (sceneId === 'bedroom') {
          // HOOK (0.0s - 4.0s): Zelva-Style 3-Cut Anticipatory Hook!
          if (storyTime < 1.35) {
            // Cut 1 (0.0s - 1.35s): Tight Emotional Close-Up on Dying Aunt (tears + urgency!)
            const p = smoothstep(0.0, 1.35, storyTime);
            label = 'Hook Cut 1 · Dying Aunt Close-Up';
            px = lerp(-1.5, -1.9, p);
            py = lerp(4.1, 4.0, p);
            pz = lerp(-0.2, -0.8, p);
            tx = -3.15;
            ty = 3.85;
            tz = -3.7;
            fov = lerp(38, 34, p);
          } else if (storyTime < 2.65) {
            // Cut 2 (1.35s - 2.65s): Reaction Two-Shot ("she told her nephew") -> Aunt points across room!
            const p = smoothstep(1.35, 2.65, storyTime);
            label = 'Hook Cut 2 · Whisper to Nephew';
            px = lerp(-0.4, 0.6, p);
            py = lerp(4.5, 4.3, p);
            pz = lerp(3.4, 2.8, p);
            tx = lerp(-1.4, -0.9, p);
            ty = 3.9;
            tz = -2.4;
            fov = 44;
          } else {
            // Cut 3 (2.65s - 4.0s): Low-Angle Whip-Push UNDER Sewing Machine ("to look under her sewing machine")!
            const p = smoothstep(2.65, 4.0, storyTime);
            label = 'Hook Cut 3 · Look Under Sewing Machine!';
            px = lerp(2.2, 3.6, p);
            py = lerp(2.2, 1.35, p);
            pz = lerp(0.8, -0.35, p);
            tx = 4.45;
            ty = lerp(2.6, 1.15, p);
            tz = -3.45;
            fov = lerp(42, 36, p);
          }
        } else if (sceneId === 'atelier') {
          if (storyTime < 16.5) {
            const st = Math.max(0, storyTime - 4.0);
            if (st < 1.6) {
              label = 'Walk to Sewing Machine';
              const p = smoothstep(0, 1.6, st);
              px = charPos.x + lerp(2.2, 3.0, p); py = lerp(3.8, 3.1, p); pz = charPos.z + lerp(5.4, 4.5, p);
              tx = lerp(charPos.x + 1.2, 0.8, p); ty = lerp(3.4, 2.3, p); tz = lerp(charPos.z - 0.5, 1.2, p);
              fov = lerp(48, 44, p);
            } else if (st < 3.2) {
              label = 'Peel Newspaper → Floor Drop';
              const p = smoothstep(1.6, 3.2, st);
              px = lerp(charPos.x + 3.0, charPos.x + 2.4, p); py = lerp(3.1, 2.0, p); pz = charPos.z + 4.1;
              tx = focusPoint.x; ty = focusPoint.y + 0.25; tz = focusPoint.z;
              fov = lerp(44, 38, p);
            } else if (st < 4.5) {
              label = 'Lift → "It was a painting."';
              const p = smoothstep(3.2, 4.5, st);
              px = lerp(charPos.x + 2.4, focusPoint.x + 0.08, p);
              py = lerp(2.0, focusPoint.y + 0.1, p);
              pz = lerp(charPos.z + 4.1, focusPoint.z + 3.25, p);
              tx = focusPoint.x; ty = focusPoint.y + 0.05; tz = focusPoint.z;
              fov = lerp(38, 34, p);
            } else {
              label = 'Color Splash Reaction Cut';
              const p = smoothstep(4.8, 6.4, st);
              px = lerp(focusPoint.x + 0.08, charPos.x + 1.6, p);
              py = lerp(focusPoint.y + 0.1, 4.1, p);
              pz = lerp(focusPoint.z + 3.25, charPos.z + 5.6, p);
              tx = lerp(focusPoint.x, charPos.x, p); ty = 3.9; tz = charPos.z;
              fov = lerp(34, 45, p);
            }
          } else {
            const st = Math.max(0, storyTime - 19.2);
            if (st < 1.2) {
              label = 'Snap Macro ("Picasso")';
              const snap = smoothstep(0.0, 0.45, st);
              px = focusPoint.x - 0.36;
              py = focusPoint.y + 0.56;
              pz = focusPoint.z + lerp(3.0, 1.55, snap);
              tx = focusPoint.x - 0.40;
              ty = focusPoint.y + 0.60;
              tz = focusPoint.z;
              fov = lerp(42, 23, snap);
            } else if (st < 2.2) {
              label = 'Shock Reaction Cut (:O)';
              const p = smoothstep(1.2, 2.2, st);
              px = lerp(0.55, 0.35, p); py = 4.65; pz = lerp(5.7, 5.2, p);
              tx = 0.05; ty = 4.55; tz = 2.55;
              fov = 34;
            } else {
              label = 'Doorway Exit Track (Walk+Hold)';
              const p = smoothstep(2.2, 4.3, st);
              px = lerp(0.8, 2.2, p); py = 4.1; pz = lerp(7.6, 6.6, p);
              tx = lerp(charPos.x + 0.5, 4.4, p); ty = 3.7; tz = lerp(charPos.z, 1.4, p);
              fov = 46;
            }
          }
        } else if (sceneId === 'street') {
          // WWII LONDON (10.5s - 16.5s): 3 Punchy 2-Second Cuts (High-Retention!)
          const st = Math.max(0, storyTime - 10.5);
          if (st < 2.0) {
            // Cut 1: Sweeping Skyline Crane Down onto Uncle inspecting painting
            const p = smoothstep(0.0, 2.0, st);
            label = 'WWII Cut 1 · London Skyline Crane';
            px = lerp(-1.4, -4.4, p);
            py = lerp(7.4, 5.0, p);
            pz = lerp(5.6, 3.2, p);
            tx = -7.6; ty = 4.35; tz = -4.5;
            fov = 46;
          } else if (st < 4.0) {
            // Cut 2: Crisp Reverse OTS on Street Vendor offering gold coins in palm!
            const p = smoothstep(2.0, 4.0, st);
            label = 'WWII Cut 2 · Vendor Coin Deal';
            px = lerp(-5.0, -5.6, p);
            py = 4.4;
            pz = lerp(-0.6, -1.2, p);
            tx = -9.0; ty = 4.25; tz = -4.8;
            fov = 40;
          } else {
            // Cut 3: Dynamic Low-Angle Celebration Two-Shot (Uncle lifts painting!)
            const p = smoothstep(4.0, 6.0, st);
            label = 'WWII Cut 3 · Deal Struck Hero';
            px = lerp(-9.8, -8.4, p);
            py = lerp(3.4, 4.0, p);
            pz = lerp(1.6, 2.4, p);
            tx = -7.2; ty = 4.35; tz = -4.4;
            fov = 45;
          }
        } else if (sceneId === 'childhood_wall') {
          // CHILDHOOD MEMORY (16.5s - 19.2s): 2 Punchy Cuts (Low Hero Lift -> Warm Reaction Cut!)
          const st = Math.max(0, storyTime - 16.5);
          if (st < 1.35) {
            const p = smoothstep(0.0, 1.35, st);
            label = 'Memory Cut 1 · Hanging Painting';
            px = lerp(-1.8, -0.4, p);
            py = lerp(2.6, 3.8, p);
            pz = lerp(3.8, 3.0, p);
            tx = 1.1; ty = lerp(4.2, 5.2, p); tz = -3.8;
            fov = 44;
          } else {
            const p = smoothstep(1.35, 2.7, st);
            label = 'Memory Cut 2 · Happy Family Smile';
            px = lerp(2.2, 1.4, p);
            py = 4.1;
            pz = lerp(2.6, 3.4, p);
            tx = -0.6; ty = 4.15; tz = -2.2;
            fov = 43;
          }
        } else if (sceneId === 'art_lab') {
          // ART LAB (23.5s - 34.0s): 5 Punchy ~2-Second High-Retention Cuts!
          const st = Math.max(0, storyTime - 23.5);
          if (st < 2.0) {
            // Cut 1: Side-Angle Lab Two-Shot
            const p = smoothstep(0.0, 2.0, st);
            label = 'Lab Cut 1 · Restoration Table';
            px = lerp(-3.6, -2.2, p); py = 5.0; pz = lerp(4.6, 3.8, p);
            tx = 0.6; ty = 3.9; tz = -1.6;
            fov = 45;
          } else if (st < 4.0) {
            // Cut 2: Tight Over-Table Close-Up on Female Expert + Hand-Held Magnifier!
            const p = smoothstep(2.0, 4.0, st);
            label = 'Lab Cut 2 · Magnifier Inspection';
            px = lerp(-0.6, 0.2, p); py = 4.6; pz = lerp(2.6, 2.1, p);
            tx = 1.5; ty = 4.05; tz = -2.0;
            fov = 38;
          } else if (st < 6.0) {
            // Cut 3: Snappy Low-Angle Calendar Flip Cut (2011 -> 2019!)
            const p = smoothstep(4.0, 6.0, st);
            label = 'Lab Cut 3 · Calendar Flip (2011→2019)';
            px = lerp(3.5, 2.5, p); py = 4.1; pz = lerp(2.2, 1.7, p);
            tx = 1.5; ty = 3.9; tz = -0.5;
            fov = 36;
          } else if (st < 8.0) {
            // Cut 4: Crisp Double ":O" Shock Reaction Cut!
            const p = smoothstep(6.0, 8.0, st);
            label = 'Lab Cut 4 · Double Shock (:O)';
            px = lerp(-0.2, 0.4, p); py = 4.55; pz = lerp(4.8, 4.2, p);
            tx = 0.0; ty = 4.35; tz = -2.2;
            fov = 40;
          } else {
            // Cut 5: "$25,000,000" Golden Shader Hero Climax Orbit!
            const p = smoothstep(8.0, 10.5, st);
            label = 'Lab Cut 5 · $25,000,000 Climax!';
            px = lerp(-2.2, 2.0, p); py = lerp(4.2, 4.7, p); pz = lerp(5.8, 5.0, p);
            tx = 0.0; ty = 4.15; tz = -1.4;
            fov = 46;
          }
        } else {
          label = 'Int → Ext Tracking Shot';
          px = lerp(2.2, -2.4, steady); py = lerp(4.4, 3.8, steady); pz = lerp(6.8, 0.8, steady);
          tx = lerp(-0.4, -1.0, steady); ty = 3.6; tz = lerp(-2.2, -4.4, steady); fov = lerp(48, 42, steady);
        }
      }

      if (mood === 'fear' && roll === 0) roll = 0.065 + Math.sin(time * 2.4) * 0.012;

      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(px + shakeX, py + shakeY, pz);
      this.camera.lookAt(tx, ty, tz);
      if (roll !== 0) this.camera.rotation.z += roll;

      return label;
    }
  }

  global.CinematicCameraRig = CinematicCameraRig;
})(window);
