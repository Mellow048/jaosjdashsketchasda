/**
 * MODULE 1: REFERENCE-GRADE REUSABLE HUMAN RIG (FIXED NECK/HEAD ANATOMY + TRUE FRONT PERSPECTIVE WALK)
 * - Neck is drawn UNDERNEATH the shirt collar & jacket lapels (ZERO rectangular box sticking out!)
 * - Sculpted masculine jawline (squared chin, gonial angles, sideburns connecting seamlessly into beard)
 * - Perspective-Aware Walk Cycle: When facing camera ('front'), strides forward toward the camera
 *   instead of scissoring sideways!
 * - Seamless 2-Segment Limbs + Anatomical 5-Finger Hands + Smooth Pose Cross-Fading.
 */
(function (global) {
  'use strict';

  const { createRNG, drawGraphiteBezier, drawGraphiteHatching, lerp, smoothstep } = global.SketchMath;

  const VIEW_LABELS = {
    'front': 'FRONT',
    'front-right': '3/4 FRONT-R',
    'front-left': '3/4 FRONT-L',
    'back-right': '3/4 BACK-R',
    'back-left': '3/4 BACK-L',
    'back': 'BACK'
  };

  const HumanArchetypes = {
    ref_guy: {
      name: 'Guy (Ref)',
      beard: true,
      stripedShirt: true,
      jacketGraphite: 0xe7e6de,
      jacketColor: 0x0f7a53,
      shirtGraphite: 0xf4f4f0,
      shirtColor: 0xf8f6f0,
      pantGraphite: 0xdad9d1,
      pantColor: 0x262e3d,
      hairGraphite: 0x5c5750,   // Rich dark graphite hair (not washed-out pale grey!)
      hairColor: 0x5a3b26,
      skinGraphite: 0xf4f4f0,
      skinColor: 0xf0c4a6,
      bootGraphite: 0xcac8c0,
      bootColor: 0x3b2c25
    },
    detective: {
      name: 'Detective',
      beard: false,
      stripedShirt: false,
      jacketGraphite: 0xebebe3,
      jacketColor: 0x6c8ba6,
      shirtGraphite: 0xf4f4f0,
      shirtColor: 0xf6f2e6,
      pantGraphite: 0xdfded6,
      pantColor: 0x454d5c,
      hairGraphite: 0x4e4b47,
      hairColor: 0x3d2e24,
      skinGraphite: 0xf4f4f0,
      skinColor: 0xefc6aa,
      bootGraphite: 0xcac8c0,
      bootColor: 0x4f3829
    },
    artist: {
      name: 'Artist',
      beard: true,
      stripedShirt: false,
      jacketGraphite: 0xeae8df,
      jacketColor: 0xc97b55,
      shirtGraphite: 0xf4f4f0,
      shirtColor: 0xf5ecd7,
      pantGraphite: 0xdcdbd3,
      pantColor: 0x3e4c59,
      hairGraphite: 0x45423e,
      hairColor: 0x2e2724,
      skinGraphite: 0xf4f4f0,
      skinColor: 0xe6b595,
      bootGraphite: 0xcac8c0,
      bootColor: 0x52392b
    },
    aunt: {
      name: 'Aunt (Elderly)',
      gender: 'female',
      hairStyle: 'silver_bob',
      beard: false,
      stripedShirt: false,
      jacketGraphite: 0xe6eaf0,
      jacketColor: 0x8eb8e5,   // Soft sky-blue blouse (ref_01.jpg)
      shirtGraphite: 0xf4f4f0,
      shirtColor: 0xf4f4f0,
      pantGraphite: 0xdfe2e6,
      pantColor: 0x4f9d5c,
      hairGraphite: 0xd2d6dc,
      hairColor: 0xd9dee5,     // Silver wavy bob
      skinGraphite: 0xf4f4f0,
      skinColor: 0xf0c7ad,
      bootGraphite: 0xcac8c0,
      bootColor: 0x524b47
    },
    aunt_young: {
      name: 'Aunt (Young)',
      gender: 'female',
      hairStyle: 'shoulder_brown',
      skirt: true,
      beard: false,
      stripedShirt: false,
      jacketGraphite: 0xebd8de,
      jacketColor: 0xd67c94,   // Dusty rose-pink blouse (ref_07.jpg)
      shirtGraphite: 0xf4f4f0,
      shirtColor: 0xd67c94,
      pantGraphite: 0xddd8e8,
      pantColor: 0xbcb3cf,     // Soft lavender A-line midi skirt (ref_07.jpg)
      hairGraphite: 0x785c48,
      hairColor: 0x7a5438,     // Warm shoulder-length brown hair
      skinGraphite: 0xf4f4f0,
      skinColor: 0xf0c5a8,
      bootGraphite: 0xcac8c0,
      bootColor: 0x6b4636
    },
    uncle: {
      name: 'Uncle (WWII)',
      gender: 'male',
      bald: true,
      beard: false,
      stripedShirt: false,
      jacketGraphite: 0xdcdbd4,
      jacketColor: 0x73747a,   // Classic 1940s grey suit jacket (ref_05.jpg)
      shirtGraphite: 0xf4f4f0,
      shirtColor: 0xf6f4ee,
      pantGraphite: 0xd2d1ca,
      pantColor: 0x52545a,
      hairGraphite: 0xf4f4f0,
      hairColor: 0xefc5a8,
      skinGraphite: 0xf4f4f0,
      skinColor: 0xefc5a8,
      bootGraphite: 0xcac8c0,
      bootColor: 0x353230
    },
    vendor: {
      name: 'London Vendor',
      gender: 'male',
      flatCap: true,
      beard: false,
      stripedShirt: false,
      jacketGraphite: 0xdad8d0,
      jacketColor: 0x85847e,   // Grey tweed London vendor jacket (ref_05.jpg)
      shirtGraphite: 0xf4f4f0,
      shirtColor: 0xf2efe6,
      pantGraphite: 0xd2d0c8,
      pantColor: 0x5d5c56,
      hairGraphite: 0x606064,
      hairColor: 0x55565a,     // Charcoal flat cap
      skinGraphite: 0xf4f4f0,
      skinColor: 0xe8bc9e,
      bootGraphite: 0xcac8c0,
      bootColor: 0x3a3532
    },
    expert: {
      name: 'Art Expert (Female)',
      gender: 'female',
      hairStyle: 'ponytail',
      apron: true,
      beard: false,
      stripedShirt: false,
      jacketGraphite: 0xcfd6da,
      jacketColor: 0x39585e,   // Dark teal turtleneck sleeves (ref_11.jpg)
      shirtGraphite: 0x454952,
      shirtColor: 0x22262e,    // Dark charcoal restoration apron
      pantGraphite: 0xd2d4da,
      pantColor: 0x2c323b,
      hairGraphite: 0x624839,
      hairColor: 0x66402c,     // Tied-back brown hair
      skinGraphite: 0xf4f4f0,
      skinColor: 0xf2cab0,
      bootGraphite: 0xcac8c0,
      bootColor: 0x322b28
    },
    principal: {
      name: 'Principal (Broad)',
      gender: 'male', build: 'broad_hero', beard: false, stripedShirt: false,
      jacketGraphite: 0xcfdbe8, jacketColor: 0x6a9ad4,
      shirtGraphite: 0xe6e8ee, shirtColor: 0x7aa9e0,
      pantGraphite: 0xd4d6dc, pantColor: 0x8a8f98,
      hairGraphite: 0x826c58, hairColor: 0x7c6248,
      skinGraphite: 0xf4f4f0, skinColor: 0xebb198,
      bootGraphite: 0xcac8c0, bootColor: 0x2d2a28
    },
    student_boy: {
      name: 'Student (Boy)',
      gender: 'male', build: 'child', beard: false, stripedShirt: true,
      jacketGraphite: 0xe8d8c8, jacketColor: 0xe07a42,
      shirtGraphite: 0xf4f4f0, shirtColor: 0xf6e6c4,
      pantGraphite: 0xd0d4dc, pantColor: 0x3e5470,
      hairGraphite: 0x5c4a3c, hairColor: 0x4e3928,
      skinGraphite: 0xf4f4f0, skinColor: 0xf2c9ae,
      bootGraphite: 0xcac8c0, bootColor: 0x3c4048
    },
    student_girl: {
      name: 'Student (Girl)',
      gender: 'female', build: 'child', hairStyle: 'ponytail', skirt: true, beard: false, stripedShirt: false,
      jacketGraphite: 0xdcd4e8, jacketColor: 0x7d6bb8,
      shirtGraphite: 0xf4f4f0, shirtColor: 0xf4f4f0,
      pantGraphite: 0xd8d2e6, pantColor: 0x534a78,
      hairGraphite: 0x323038, hairColor: 0x26242c,
      skinGraphite: 0xf4f4f0, skinColor: 0xf0c7b0,
      bootGraphite: 0xcac8c0, bootColor: 0x3a3236
    },
    police_chief: {
      name: 'Officer (Stocky)',
      gender: 'male', build: 'stocky', flatCap: true, beard: false, stripedShirt: false,
      jacketGraphite: 0xc8ccd6, jacketColor: 0x24344d,
      shirtGraphite: 0xc8ccd6, shirtColor: 0x24344d,
      pantGraphite: 0xc0c4ce, pantColor: 0x1c2638,
      hairGraphite: 0x283650, hairColor: 0x1f2d47,
      skinGraphite: 0xf4f4f0, skinColor: 0xeeb098,
      bootGraphite: 0xbcbcc4, bootColor: 0x18181e
    },
    girlfriend: {
      name: 'Young Woman',
      gender: 'female', hairStyle: 'shoulder_brown', skirt: false, beard: false, stripedShirt: false,
      jacketGraphite: 0xebe6c8, jacketColor: 0xe0d268,
      shirtGraphite: 0xf4f4f0, shirtColor: 0xf4f4f0,
      pantGraphite: 0xd2d8e4, pantColor: 0x526b8c,
      hairGraphite: 0x9c563a, hairColor: 0xc45e38,
      skinGraphite: 0xf4f4f0, skinColor: 0xf4ccb2,
      bootGraphite: 0xcac8c0, bootColor: 0x4e3c32
    },
    shooter: {
      name: 'Alley Shooter',
      gender: 'male', flatCap: true, beard: false, stripedShirt: false,
      jacketGraphite: 0x9ea0a8, jacketColor: 0x2e3038,
      shirtGraphite: 0xc8c8cc, shirtColor: 0x3b3e47,
      pantGraphite: 0x8a8c94, pantColor: 0x1e2028,
      hairGraphite: 0x3a3b42, hairColor: 0x22232a,
      skinGraphite: 0xf0efea, skinColor: 0xe4b89c,
      bootGraphite: 0x767880, bootColor: 0x18181d
    }
  };

  function makePose(overrides) {
    const base = {
      hipX: 256, hipY: 565,
      torsoLean: 0,
      lHipX: 226, rHipX: 286,
      lKneeX: 222, lKneeY: 748, lFootX: 218, lFootY: 952,
      rKneeX: 290, rKneeY: 748, rFootX: 294, rFootY: 952,
      shLX: 182, shLY: 274, shRX: 330, shRY: 274,
      elLX: 152, elLY: 398, haLX: 148, haLY: 512,
      elRX: 360, elRY: 398, haRX: 364, haRY: 510,
      headOffX: 0, headOffY: 0,
      gripMode: 0,
      handProp: null
    };
    return Object.assign(base, overrides || {});
  }

  const HumanAnimations = {
    idle(t) {
      const b = Math.sin(t * 2.4) * 5;
      const sway = Math.sin(t * 1.2) * 4;
      return makePose({
        hipX: 256 + sway * 0.5, hipY: 564 + b * 0.4,
        shLX: 182 + sway, shLY: 274 + b, shRX: 330 + sway, shRY: 274 + b,
        elLX: 154 + sway, elLY: 398 + b * 0.8, haLX: 158 + sway, haLY: 510 + b * 0.6,
        elRX: 358 + sway, elRY: 398 + b * 0.8, haRX: 354 + sway, haRY: 508 + b * 0.6
      });
    },

    /**
     * Perspective-Aware Walk Cycle!
     * - When `isFrontWalk === true` (walking TOWARD camera): legs step forward/down in perspective
     *   under the hips with natural hip sway & vertical knee lift (NO awkward sideways scissoring!).
     * - When `isFrontWalk === false` (3/4 walk across frame): clean 3/4 diagonal stride!
     */
    walk(t, facing = 1, isFrontWalk = false) {
      const w = t * 6.4;
      const s = Math.sin(w);
      const c = Math.cos(w);
      const bob = -Math.cos(w * 2) * 10;
      const hipY = 562 + bob;

      if (isFrontWalk) {
        // TRUE FRONT PERSPECTIVE WALK (walking toward camera like Zelva's opening hallway!)
        const hipSway = s * 8;
        const lStep = Math.max(0, s);   // Left leg stepping forward toward camera
        const rStep = Math.max(0, -s);  // Right leg stepping forward toward camera

        const lFootX = 222 + hipSway * 0.4;
        const lFootY = 954 - lStep * 36 + rStep * 10;
        const lKneeX = 220 + hipSway * 0.5;
        const lKneeY = lerp(hipY, lFootY, 0.50) - lStep * 24;

        const rFootX = 290 + hipSway * 0.4;
        const rFootY = 954 - rStep * 36 + lStep * 10;
        const rKneeX = 292 + hipSway * 0.5;
        const rKneeY = lerp(hipY, rFootY, 0.50) - rStep * 24;

        const shY = 272 + bob * 0.85;
        // Arms swing forward/back (foreshortened vertical elbow lift, NOT sideways!)
        return makePose({
          hipX: 256 + hipSway, hipY, torsoLean: 0,
          lHipX: 226 + hipSway, rHipX: 286 + hipSway,
          lKneeX, lKneeY, lFootX, lFootY,
          rKneeX, rKneeY, rFootX, rFootY,
          shLX: 180 + hipSway * 0.7, shLY: shY + s * 4,
          shRX: 332 + hipSway * 0.7, shRY: shY - s * 4,
          elLX: 156 + hipSway * 0.5, elLY: shY + 122 - rStep * 22,
          haLX: 162 + hipSway * 0.4, haLY: shY + 230 - rStep * 48,
          elRX: 356 + hipSway * 0.5, elRY: shY + 122 - lStep * 22,
          haRX: 350 + hipSway * 0.4, haRY: shY + 230 - lStep * 48
        });
      }

      // 3/4 Diagonal Stride Walk
      const lean = 0.08 * facing;
      const shShift = lean * 110;
      const lLift = Math.max(0, c);
      const lFootX = 242 + s * 54;
      const lFootY = 952 - lLift * 32;
      const lKneeX = lerp(226, lFootX, 0.52) + 16 * facing + lLift * 20 * facing;
      const lKneeY = lerp(hipY, lFootY, 0.49) - lLift * 20;

      const rLift = Math.max(0, -c);
      const rFootX = 270 - s * 54;
      const rFootY = 952 - rLift * 32;
      const rKneeX = lerp(286, rFootX, 0.52) + 16 * facing + rLift * 20 * facing;
      const rKneeY = lerp(hipY, rFootY, 0.49) - rLift * 20;

      const shLX = 184 + shShift;
      const shRX = 328 + shShift;
      const shY = 272 + bob * 0.8;

      const elLX = shLX - 14 - s * 28;
      const elLY = shY + 118;
      const haLX = elLX - 4 - s * 40 + Math.max(0, -s) * 12 * facing;
      const haLY = elLY + 106 - Math.max(0, -s) * 22;

      const elRX = shRX + 14 + s * 28;
      const elRY = shY + 118;
      const haRX = elRX + 4 + s * 40 + Math.max(0, s) * 12 * facing;
      const haRY = elRY + 106 - Math.max(0, s) * 22;

      return makePose({
        hipX: 256, hipY, torsoLean: lean,
        lHipX: 228, rHipX: 284,
        lKneeX, lKneeY, lFootX, lFootY,
        rKneeX, rKneeY, rFootX, rFootY,
        shLX, shLY: shY, shRX, shRY: shY,
        elLX, elLY, haLX, haLY,
        elRX, elRY, haRX, haRY
      });
    },

    // Walking while gripping the painting firmly with BOTH hands (Scene 4 doorway exit!)
    walk_hold(t, facing = 1, isFrontWalk = false) {
      const base = HumanAnimations.walk(t, facing, isFrontWalk);
      const bob = Math.sin(t * 12.8) * 5;
      base.shLY -= 4; base.shRY -= 4;
      base.elLX = base.shLX - 26; base.elLY = base.shLY + 92 + bob * 0.4;
      base.haLX = base.hipX - 72; base.haLY = base.shLY + 42 + bob * 0.3;
      base.elRX = base.shRX + 26; base.elRY = base.shRY + 92 + bob * 0.4;
      base.haRX = base.hipX + 72; base.haLY = base.shLY + 42 + bob * 0.3;
      base.haRY = base.shRY + 42 + bob * 0.3;
      base.gripMode = 1;
      return base;
    },

    // Raising both arms up to hang a painting on the wall (Childhood flashback ref_07.jpg!)
    hang_painting(t) {
      const sway = Math.sin(t * 2.2) * 3;
      return makePose({
        hipX: 256, hipY: 564,
        shLX: 198, shLY: 274, shRX: 314, shRY: 274,
        elLX: 162, elLY: 205 + sway, haLX: 184, haLY: 122 + sway,
        elRX: 350, elRY: 205 - sway, haRX: 328, haRY: 122 - sway,
        headOffY: -6,
        gripMode: 1
      });
    },

    // Art Expert leaning forward actively sweeping a magnifying glass HELD IN HER HAND (ZERO floating props!)
    inspect_magnifier(t) {
      const sw = Math.sin(t * 2.8);
      const bob = Math.cos(t * 2.8) * 6;
      return makePose({
        hipX: 256, hipY: 572, torsoLean: -0.14,
        shLX: 194, shLY: 292 + bob * 0.3, shRX: 318, shRY: 292 + bob * 0.3,
        elLX: 148, elLY: 392, haLX: 158 + sw * 28, haLY: 454 + bob,
        elRX: 356, elRY: 406, haRX: 336, haRY: 486,
        headOffX: -12 + sw * 8, headOffY: 20,
        gripMode: 1,
        handProp: 'magnifier'
      });
    },

    // London Street Vendor holding out 3 gold coins IN HIS OPEN PALM while gesturing & nodding!
    trade_coins(t) {
      const nod = Math.sin(t * 3.4) * 7;
      const offer = Math.sin(t * 2.4) * 10;
      return makePose({
        hipX: 256, hipY: 564, torsoLean: 0.05,
        shLX: 184, shLY: 276, shRX: 328, shRY: 276,
        elLX: 162, elLY: 386, haLX: 214 + offer, haLY: 416 - offer * 0.3,
        elRX: 348, elRY: 382, haRX: 302 + offer * 0.5, haRY: 422,
        headOffX: 6, headOffY: nod,
        gripMode: 0,
        handProp: 'coins'
      });
    },

    // Uncle actively holding up & admiring the painting by its OUTER FRAME EDGES (hands wide, zero phasing!)
    admire_painting(t) {
      const sway = Math.sin(t * 2.2) * 8;
      const lift = Math.sin(t * 1.8) * 10;
      return makePose({
        hipX: 256 + sway * 0.4, hipY: 564, torsoLean: 0.04,
        shLX: 182 + sway * 0.5, shLY: 274, shRX: 330 + sway * 0.5, shRY: 274,
        elLX: 132 + sway, elLY: 368 + lift * 0.5, haLX: 146 + sway, haLY: 302 + lift,
        elRX: 380 + sway, elRY: 368 + lift * 0.5, haRX: 366 + sway, haRY: 302 + lift,
        headOffX: sway * 0.6, headOffY: -4 + lift * 0.25,
        gripMode: 1
      });
    },

    hands_up(t) {
      const b = Math.sin(t * 2.4) * 5;
      return makePose({
        hipX: 256, hipY: 564 + b * 0.3,
        shLX: 182, shLY: 274 + b, shRX: 330, shRY: 274 + b,
        elLX: 146, elLY: 354 + b, haLX: 160, haLY: 258 + b * 0.6,
        elRX: 366, elRY: 354 + b, haRX: 352, haRY: 258 + b * 0.6
      });
    },
    sit_chair(t) {
      const g = Math.sin(t * 3.0) * 12;
      return makePose({
        hipX: 256, hipY: 635, torsoLean: 0.06,
        lHipX: 226, rHipX: 286,
        lKneeX: 212, lKneeY: 740, lFootX: 214, lFootY: 942,
        rKneeX: 300, rKneeY: 740, rFootX: 298, rFootY: 942,
        shLX: 184, shLY: 344, shRX: 328, shRY: 344,
        elLX: 156, elLY: 460, haLX: 196, haLY: 515 + g,
        elRX: 356, elRY: 460, haRX: 316, haRY: 515 - g, headOffY: 6
      });
    },
    kneel_hostage(t) {
      const sh = Math.sin(t * 6.0) * 3;
      return makePose({
        hipX: 256 + sh, hipY: 745, torsoLean: 0.08,
        lHipX: 230, rHipX: 282,
        lKneeX: 216, lKneeY: 928, lFootX: 186, lFootY: 950,
        rKneeX: 296, rKneeY: 928, rFootX: 326, rFootY: 950,
        shLX: 192 + sh, shLY: 468, shRX: 320 + sh, shRY: 468,
        elLX: 174, elLY: 562, haLX: 226, haLY: 512,
        elRX: 338, elRY: 562, haRX: 286, haRY: 512, headOffY: 16
      });
    },
    swim(t) {
      const s = Math.sin(t * 5.2), c = Math.cos(t * 5.2);
      return makePose({
        hipX: 256, hipY: 560 + s * 10, torsoLean: 0.22,
        lKneeX: 222, lKneeY: 740 + s * 28, lFootX: 214, lFootY: 920 + c * 32,
        rKneeX: 290, rKneeY: 740 - s * 28, rFootX: 298, rFootY: 920 - c * 32,
        shLX: 182, shLY: 290, shRX: 330, shRY: 290,
        elLX: 132, elLY: 250 + s * 45, haLX: 150, haLY: 170 + c * 40,
        elRX: 380, elRY: 250 - s * 45, haRX: 362, haRY: 170 - c * 40, headOffY: -10
      });
    },
    pull_rope(t) {
      const heave = Math.sin(t * 4.6) * 24;
      return makePose({
        hipX: 256 - heave * 0.3, hipY: 582, torsoLean: -0.18,
        lHipX: 226, rHipX: 286,
        lKneeX: 212, lKneeY: 752, lFootX: 196, lFootY: 952,
        rKneeX: 306, rKneeY: 758, rFootX: 332, rFootY: 952,
        shLX: 176 - heave * 0.5, shLY: 292, shRX: 322 - heave * 0.5, shRY: 292,
        elLX: 196 - heave * 0.4, elLY: 406, haLX: 286 - heave * 0.6, haLY: 410,
        elRX: 336 - heave * 0.4, elRY: 406, haRX: 342 - heave * 0.6, haRY: 404, gripMode: 1
      });
    },
    cheer(t) {
      const w = Math.sin(t * 7.5) * 18;
      return makePose({
        hipX: 256, hipY: 560 - Math.abs(w) * 0.35,
        shLX: 184, shLY: 272, shRX: 328, shRY: 272,
        elLX: 152, elLY: 186 + w * 0.5, haLX: 168 + w * 0.6, haLY: 96 + w,
        elRX: 360, elRY: 186 - w * 0.5, haRX: 344 - w * 0.6, haRY: 96 - w
      });
    },
    hold_prop(t) {
      const b = Math.sin(t * 2.5) * 4;
      return makePose({
        hipX: 256, hipY: 564 + b * 0.3,
        shLX: 182, shLY: 274 + b, shRX: 330, shRY: 274 + b,
        elLX: 156, elLY: 382 + b, haLX: 218, haLY: 374 + b,
        elRX: 356, elRY: 382 + b, haRX: 294, haRY: 374 + b, gripMode: 1
      });
    },
    hold_watch(t) {
      const sway = Math.sin(t * 2.8) * 6;
      const lift = Math.sin(t * 3.2) * 5;
      return makePose({
        hipX: 256, hipY: 566, torsoLean: -0.05,
        shLX: 182, shLY: 276, shRX: 330, shRY: 276,
        elLX: 146, elLY: 386, haLX: 210 + sway, haLY: 358 + lift,
        elRX: 368, elRY: 392, haRX: 312, haRY: 428,
        headOffX: 4, headOffY: 6,
        gripMode: 1,
        handProp: 'pocket_watch'
      });
    },
    stagger_chest(t) {
      const jolt = Math.sin(t * 7.5) * 4;
      return makePose({
        hipX: 256 + jolt * 0.3, hipY: 586, torsoLean: -0.06,
        lKneeX: 214, lKneeY: 756, lFootX: 196, lFootY: 952,
        rKneeX: 298, rKneeY: 756, rFootX: 320, rFootY: 952,
        shLX: 184, shLY: 290, shRX: 328, shRY: 290,
        elLX: 156, elLY: 388, haLX: 244, haLY: 356 + jolt * 0.4,
        elRX: 374, elRY: 374, haRX: 392, haRY: 318 - jolt * 0.5,
        headOffX: 0, headOffY: 2,
        gripMode: 1
      });
    },
    tuck_watch(t, facing = 1, isFrontWalk = false, bp = 0.5) {
      const u = Math.max(0, Math.min(1, bp));
      if (u < 0.35) {
        const s = smoothstep(0, 0.35, u);
        return makePose({
          hipX: 256, hipY: 566, torsoLean: 0.02,
          shLX: 182, shLY: 274, shRX: 330, shRY: 274,
          elLX: 146, elLY: 386, haLX: lerp(196, 218, s), haLY: lerp(388, 358, s),
          elRX: 358, elRY: 396, haRX: 328, haRY: 465,
          gripMode: 1,
          handProp: 'pocket_watch'
        });
      } else if (u < 0.85) {
        const s = smoothstep(0.35, 0.85, u);
        return makePose({
          hipX: 256, hipY: 566, torsoLean: 0.03,
          shLX: 182, shLY: 274, shRX: 330, shRY: 274,
          elLX: lerp(146, 178, s), elLY: lerp(386, 405, s),
          haLX: lerp(218, 288, s), haLY: lerp(358, 368, s),
          elRX: 358, elRY: 396, haRX: 328, haRY: 465,
          gripMode: 1,
          handProp: u < 0.72 ? 'pocket_watch' : null
        });
      }
      const s = smoothstep(0.85, 1.0, u);
      return makePose({
        hipX: 256, hipY: 566, torsoLean: 0.02,
        shLX: 182, shLY: 274, shRX: 330, shRY: 274,
        elLX: lerp(178, 158, s), elLY: lerp(405, 398, s),
        haLX: lerp(288, 170, s), haLY: lerp(368, 495, s),
        elRX: 358, elRY: 396, haRX: 344, haRY: 495,
        gripMode: 0
      });
    },
    pull_watch(t, facing = 1, isFrontWalk = false, bp = 0.5) {
      const u = Math.max(0, Math.min(1, bp));
      if (u < 0.36) {
        const s = smoothstep(0, 0.36, u);
        return makePose({
          hipX: 256, hipY: 720, torsoLean: 0.08,
          lHipX: 228, rHipX: 284,
          lKneeX: 222, lKneeY: 880, lFootX: 204, lFootY: 952,
          rKneeX: 300, rKneeY: 850, rFootX: 312, rFootY: 952,
          shLX: 186, shLY: 438, shRX: 326, shRY: 438,
          elLX: lerp(156, 178, s), elLY: lerp(540, 562, s),
          haLX: lerp(236, 288, s), haLY: lerp(522, 526, s),
          elRX: 362, elRY: 552, haRX: 332, haRY: 610,
          headOffX: 0, headOffY: 12,
          gripMode: 1,
          handProp: null
        });
      }
      const s = smoothstep(0.36, 0.88, u);
      return makePose({
        hipX: 256, hipY: lerp(720, 680, s), torsoLean: 0.04,
        lHipX: 228, rHipX: 284,
        lKneeX: 222, lKneeY: lerp(880, 840, s), lFootX: 204, lFootY: 952,
        rKneeX: 300, rKneeY: lerp(850, 820, s), rFootX: 312, rFootY: 952,
        shLX: 186, shLY: lerp(438, 398, s), shRX: 326, shRY: lerp(438, 398, s),
        elLX: lerp(178, 146, s), elLY: lerp(562, 502, s),
        haLX: lerp(288, 206, s), haLY: lerp(526, 468, s),
        elRX: 362, elRY: lerp(552, 514, s), haRX: 332, haRY: lerp(610, 570, s),
        headOffX: 0, headOffY: lerp(12, 4, s),
        gripMode: 1,
        handProp: 'pocket_watch_smoking'
      });
    },
    kneel_impact(t, facing = 1, isFrontWalk = false, bp = 0.5) {
      const u = Math.max(0, Math.min(1, bp));
      const drop = smoothstep(0.28, 0.72, u);
      const jolt = Math.sin(u * Math.PI * 3) * (1 - drop) * 6;
      return makePose({
        hipX: 256 - drop * 6, hipY: lerp(566, 720, drop), torsoLean: 0.06,
        lHipX: 228, rHipX: 284,
        lKneeX: 220, lKneeY: lerp(748, 880, drop), lFootX: 204, lFootY: 952,
        rKneeX: 298, rKneeY: lerp(748, 850, drop), rFootX: 312, rFootY: 952,
        shLX: 184 + jolt, shLY: lerp(276, 438, drop), shRX: 328 + jolt, shRY: lerp(276, 438, drop),
        elLX: 158, elLY: lerp(388, 540, drop), haLX: 268, haLY: lerp(368, 522, drop),
        elRX: 368, elRY: lerp(394, 552, drop), haRX: 338, haRY: lerp(460, 610, drop),
        headOffX: 0, headOffY: lerp(0, 12, drop),
        gripMode: 1
      });
    },
    aim_pistol(t, facing = 1, isFrontWalk = false, bp = 0.5) {
      const kick = (bp > 0.42 && bp < 0.62) ? Math.sin(((bp - 0.42) / 0.2) * Math.PI) * 14 : 0;
      return makePose({
        hipX: 250, hipY: 576, torsoLean: 0.10,
        lKneeX: 206, lKneeY: 752, lFootX: 186, lFootY: 952,
        rKneeX: 304, rKneeY: 752, rFootX: 326, rFootY: 952,
        shLX: 186, shLY: 284, shRX: 326, shRY: 284,
        elLX: 268 - kick * 0.4, elLY: 328 - kick * 0.5,
        haLX: 386 - kick, haLY: 316 - kick * 0.8,
        elRX: 356, elRY: 352, haRX: 372 - kick, haRY: 328 - kick * 0.8,
        headOffX: 6, headOffY: 4,
        gripMode: 1,
        handProp: 'pistol'
      });
    },
    run(t, facing = 1, isFrontWalk = false) {
      const w = t * 11.2;
      const s = Math.sin(w);
      const c = Math.cos(w);
      const hipY = 548 - Math.abs(s) * 24;
      const stride = isFrontWalk ? 18 : 92;
      const lLift = Math.max(0, c);
      const rLift = Math.max(0, -c);

      const lFootX = (isFrontWalk ? 224 : 242) + s * stride;
      const lFootY = 935 - lLift * 84;
      const lKneeX = lerp(228, lFootX, 0.56) + (isFrontWalk ? 0 : 32 * facing);
      const lKneeY = lerp(hipY, lFootY, 0.45) - lLift * 46;

      const rFootX = (isFrontWalk ? 288 : 270) - s * stride;
      const rFootY = 935 - rLift * 84;
      const rKneeX = lerp(284, rFootX, 0.56) + (isFrontWalk ? 0 : 32 * facing);
      const rKneeY = lerp(hipY, rFootY, 0.45) - rLift * 46;

      const lean = isFrontWalk ? 0.04 : 0.22 * facing;
      const shShift = lean * 120;
      const shLX = 188 + shShift, shRX = 324 + shShift;
      const shY = 278 + (hipY - 560) * 0.9;

      return makePose({
        hipX: 256, hipY, torsoLean: lean,
        lHipX: 230, rHipX: 282,
        lKneeX, lKneeY, lFootX, lFootY,
        rKneeX, rKneeY, rFootX, rFootY,
        shLX, shLY: shY, shRX, shRY: shY,
        elLX: shLX - 18 - s * (isFrontWalk ? 12 : 50), elLY: shY + 104,
        haLX: shLX + (isFrontWalk ? -8 : 24 * facing - s * 60), haLY: shY + 142 - Math.max(0, -s) * 48,
        elRX: shRX + 14 + s * (isFrontWalk ? 12 : 50), elRY: shY + 104,
        haRX: shRX + (isFrontWalk ? 8 : 24 * facing + s * 60), haRY: shY + 142 - Math.max(0, s) * 48
      });
    },

    jump(t) {
      const p = (t * 0.95) % 1.0;
      let yOff = 0, kneeBend = 0, armRaise = 0;
      if (p < 0.22) {
        const k = smoothstep(0, 0.22, p);
        yOff = k * 72; kneeBend = k * 65; armRaise = -k * 35;
      } else if (p < 0.78) {
        const a = (p - 0.22) / 0.56;
        const arc = Math.sin(a * Math.PI);
        yOff = -arc * 165; kneeBend = arc * 48; armRaise = arc * 150;
      } else {
        const l = (p - 0.78) / 0.22;
        const sq = Math.sin(l * Math.PI);
        yOff = sq * 54; kneeBend = sq * 52; armRaise = -sq * 20;
      }
      const hipY = 562 + yOff;
      const footY = Math.min(952, 952 + yOff + (yOff < 0 ? kneeBend * 0.55 : 0));
      const shY = 274 + yOff;
      return makePose({
        hipX: 256, hipY, torsoLean: 0.05,
        lKneeX: 214 + kneeBend * 0.4, lKneeY: lerp(hipY, footY, 0.48) - kneeBend * 0.35, lFootX: 214, lFootY: footY,
        rKneeX: 298 + kneeBend * 0.4, rKneeY: lerp(hipY, footY, 0.48) - kneeBend * 0.35, rFootX: 298, rFootY: footY,
        shLX: 184, shLY: shY, shRX: 328, shRY: shY,
        elLX: 144, elLY: shY + 95 - armRaise * 0.55, haLX: 132, haLY: shY + 195 - armRaise * 1.15,
        elRX: 368, elRY: shY + 95 - armRaise * 0.55, haRX: 380, haRY: shY + 195 - armRaise * 1.15
      });
    },

    crouch_reach(t) {
      const pull = Math.sin(t * 3.6) * 14;
      return makePose({
        hipX: 214, hipY: 748, torsoLean: 0.48,
        lHipX: 196, rHipX: 242,
        lKneeX: 282, lKneeY: 762, lFootX: 268, lFootY: 952,
        rKneeX: 238, rKneeY: 896, rFootX: 158, rFootY: 944,
        shLX: 256, shLY: 492, shRX: 334, shRY: 506,
        elLX: 246, elLY: 616, haLX: 284, haLY: 742,
        elRX: 386 + pull * 0.4, elRY: 648, haRX: 448 + pull, haRY: 792,
        headOffX: 16, headOffY: 22,
        gripMode: 1
      });
    },

    reach_door(t) {
      const settle = Math.sin(t * 3.0) * 3;
      const reach = 1 - Math.exp(-Math.max(0, t) * 4.5);
      return makePose({
        hipX: 256, hipY: 566, torsoLean: 0.07,
        shLX: 184, shLY: 278, shRX: 330, shRY: 278,
        elLX: 156, elLY: 414, haLX: 190, haLY: 462,
        elRX: 394 + settle, elRY: 332 - reach * 34, haRX: 462 + settle, haRY: 302 - reach * 42,
        headOffX: 2, headOffY: -3 + settle * 0.25,
        gripMode: 0
      });
    },

    hold_painting(t) {
      const b = Math.sin(t * 2.5) * 4;
      return makePose({
        hipX: 256, hipY: 562 + b * 0.3, torsoLean: -0.02,
        lKneeX: 216, lKneeY: 748, lFootX: 204, lFootY: 952,
        rKneeX: 298, rKneeY: 748, rFootX: 308, rFootY: 952,
        shLX: 180, shLY: 274 + b * 0.4, shRX: 332, shRY: 274 + b * 0.4,
        elLX: 108, elLY: 382 + b, haLX: 112, haLY: 338 + b,
        elRX: 404, elRY: 382 + b, haRX: 400, haRY: 338 + b,
        gripMode: 1
      });
    },

    point_desk(t) {
      const p = Math.sin(t * 2.8) * 6;
      return makePose({
        hipX: 256, hipY: 580, torsoLean: 0.14,
        shLX: 192, shLY: 294, shRX: 336, shRY: 292,
        elLX: 162, elLY: 416, haLX: 170, haLY: 510,
        elRX: 396, elRY: 312 + p, haRX: 462, haRY: 298 + p,
        gripMode: 0
      });
    },

    // A single readable interception gesture: lean in and sweep the right arm across the body.
    // The hand remains extended long enough for a small held prop to visibly leave its holder.
    swat_prop(t) {
      const followThrough = Math.sin(t * 2.2) * 3;
      return makePose({
        hipX: 250, hipY: 574, torsoLean: 0.19,
        shLX: 188, shLY: 292, shRX: 334, shRY: 290,
        elLX: 166, elLY: 388, haLX: 204, haLY: 468,
        elRX: 386, elRY: 338 + followThrough, haRX: 474, haRY: 304 + followThrough,
        headOffX: 8, headOffY: 8,
        gripMode: 0
      });
    },

    inspect_table(t) {
      const sweep = Math.sin(t * 2.4) * 24;
      return makePose({
        hipX: 256, hipY: 576, torsoLean: 0.22,
        shLX: 192, shLY: 306, shRX: 336, shRY: 306,
        elLX: 158, elLY: 418, haLX: 196, haLY: 486,
        elRX: 376, elRY: 406, haRX: 334 + sweep, haRY: 468,
        headOffX: 8, headOffY: 16,
        gripMode: 1
      });
    }
  };

  function blendPoses(pA, pB, weight) {
    const w = Math.max(0, Math.min(1, weight));
    if (w <= 0.001) return pA;
    if (w >= 0.999) return pB;
    const out = {};
    for (const k in pA) {
      const a = pA[k], b = pB[k];
      // Joint angles are numbers and interpolate. Flags (gripMode) and names (handProp) are not:
      // lerping them yields NaN / "magnifierNaN", so the hand prop would vanish for the whole
      // blend and then pop in. They hand over at the midpoint instead.
      if (k === 'gripMode' || typeof a !== 'number' || typeof b !== 'number') out[k] = w < 0.5 ? a : b;
      else out[k] = lerp(a, b, w);
    }
    return out;
  }

  class Character25D {
    constructor(options = {}) {
      this.canvasW = options.canvasW || 512;
      this.canvasH = options.canvasH || 1024;
      this.forwardVector = (options.forwardVector || new THREE.Vector3(0.45, 0, -1.0)).clone().normalize();
      this.archetypeId = options.archetype || 'ref_guy';
      this.mouthState = 'closed';
      this.eyeState = 'neutral';
      this.expression = 'neutral';
      this.activeView = 'front';
      this.action = 'walk';
      this.prevAction = 'walk';
      this.blendWeight = 1.0;
      this.actionTime = 0;
      this.prevActionTime = 0;
      this.lastPose = null;
      this.colorProgress = 0;
      this.lastRenderedKey = '';

      this.liveCanvas = document.createElement('canvas');
      this.liveCanvas.width = this.canvasW;
      this.liveCanvas.height = this.canvasH;
      this.liveCtx = this.liveCanvas.getContext('2d');

      this.texture = new THREE.CanvasTexture(this.liveCanvas);
      this.texture.minFilter = THREE.LinearFilter;
      this.texture.magFilter = THREE.LinearFilter;

      const worldHeight = options.height || 5.85;
      const worldWidth = worldHeight * (this.canvasW / this.canvasH);
      this.worldHeight = worldHeight;
      this.worldWidth = worldWidth;

      const geo = new THREE.PlaneGeometry(worldWidth, worldHeight);
      const mat = new THREE.MeshBasicMaterial({
        map: this.texture,
        transparent: true,
        alphaTest: 0.45,
        depthWrite: true,
        side: THREE.DoubleSide
      });

      this.mesh = new THREE.Mesh(geo, mat);
      this.baseY = options.y !== undefined ? options.y : worldHeight * 0.5;
      this.mesh.position.set(
        options.x !== undefined ? options.x : -2.4,
        this.baseY,
        options.z !== undefined ? options.z : 2.35
      );

      this._renderArticulatedFrame(0);
    }

    setArchetype(id) {
      if (HumanArchetypes[id]) {
        this.archetypeId = id;
        const b = HumanArchetypes[id].build;
        const s = b === 'child' ? 0.76 : (b === 'broad_hero' ? 1.08 : (b === 'stocky' ? 0.96 : 1.0));
        this.mesh.scale.set(s, s, 1);
        this.lastRenderedKey = '';
      }
    }

    setPlacement(x, yGround, z, forwardVec) {
      this.baseY = yGround + this.worldHeight * 0.5 * (this.mesh.scale.y || 1);
      this.mesh.position.set(x, this.baseY, z);
      if (forwardVec) this.forwardVector.copy(forwardVec).normalize();
    }

    _lerpHex(c1, c2, t) {
      const r1 = (c1 >> 16) & 255, g1 = (c1 >> 8) & 255, b1 = c1 & 255;
      const r2 = (c2 >> 16) & 255, g2 = (c2 >> 8) & 255, b2 = c2 & 255;
      return `rgb(${Math.round(lerp(r1, r2, t))},${Math.round(lerp(g1, g2, t))},${Math.round(lerp(b1, b2, t))})`;
    }

    _drawSeamlessLimbChain(ctx, ax, ay, bx, by, cx, cy, wUpper, wMid, wLower, fillColor, rng) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.strokeStyle = 'rgba(26, 26, 31, 0.85)';
      ctx.lineWidth = wUpper * 2 + 5;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.lineWidth = wMid * 2 + 5;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(cx, cy); ctx.stroke();

      ctx.strokeStyle = fillColor;
      ctx.lineWidth = wUpper * 2;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.lineWidth = wLower * 2 + 4;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(cx, cy); ctx.stroke();

      ctx.fillStyle = fillColor;
      ctx.beginPath(); ctx.arc(bx, by, wMid, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      drawGraphiteHatching(ctx, (ax + bx) * 0.5, (ay + by) * 0.5, wUpper * 0.9, wUpper * 0.55, Math.atan2(by - ay, bx - ax) + 0.4, 6, { rng, alpha: 0.16, width: 1.0 });
      drawGraphiteHatching(ctx, (bx + cx) * 0.5, (by + cy) * 0.5, wLower * 0.9, wLower * 0.55, Math.atan2(cy - by, cx - bx) + 0.4, 6, { rng, alpha: 0.16, width: 1.0 });
      drawGraphiteBezier(ctx, bx - wMid * 0.5, by - 2, bx, by + 4, bx + wMid * 0.4, by + 2, bx + wMid * 0.6, by - 3, { passes: 2, width: 1.4, alpha: 0.48, steps: 4, rng });
    }

    _drawAnatomicalHand(ctx, wx, wy, forearmAngle, sideSign, gripAmount, skinFill, rng) {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(forearmAngle - Math.PI * 0.5);

      const isGripping = gripAmount > 0.5;
      const thumbDir = sideSign;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = skinFill;
      ctx.strokeStyle = 'rgba(26, 26, 31, 0.88)';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.lineTo(14, 18); ctx.lineTo(-14, 18);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.beginPath();
      if (isGripping) {
        ctx.moveTo(thumbDir * 10, 4); ctx.quadraticCurveTo(thumbDir * 22, 8, thumbDir * 18, 22); ctx.lineTo(thumbDir * 11, 20);
      } else {
        ctx.moveTo(thumbDir * 10, 4); ctx.quadraticCurveTo(thumbDir * 24, 12, thumbDir * 21, 24); ctx.lineTo(thumbDir * 13, 22);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();

      const fingerOffsets = [-10, -3.5, 3.5, 10];
      const fingerLens = isGripping ? [14, 15, 14, 11] : [20, 23, 21, 16];
      for (let f = 0; f < 4; f++) {
        const fx = fingerOffsets[f], fl = fingerLens[f];
        ctx.beginPath();
        ctx.moveTo(fx - 2.6, 17); ctx.lineTo(fx - 2.2, 17 + fl);
        ctx.arc(fx, 17 + fl, 2.3, Math.PI, 0, true);
        ctx.lineTo(fx + 2.6, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    _drawHandProp(ctx, hx, hy, propType, time, rng) {
      if (!propType) return;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      if (propType === 'magnifier') {
        // Hand-held Brass/Dark Magnifying Glass gripped directly in the Art Expert's hand!
        ctx.translate(hx, hy);
        ctx.rotate(-0.55 + Math.sin(time * 2.8) * 0.12);
        ctx.fillStyle = '#3b404c';
        ctx.strokeStyle = '#18181f';
        ctx.lineWidth = 2.6;
        // Handle gripped in palm
        ctx.beginPath(); ctx.roundRect(-7, -8, 14, 54, 5); ctx.fill(); ctx.stroke();
        // Lens glass + rim extending out from fingers
        ctx.fillStyle = 'rgba(205, 238, 248, 0.58)';
        ctx.beginPath(); ctx.arc(0, -48, 34, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2d323e'; ctx.lineWidth = 7; ctx.stroke();
        // Specular glass glint
        ctx.strokeStyle = 'rgba(255,255,255,0.88)'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, -48, 23, -2.4, -1.4); ctx.stroke();
      } else if (propType === 'coins') {
        // 3 Gleaming Gold Coins resting directly in the Street Vendor's open palm!
        const coinPos = [[-8, 6], [6, 2], [-1, -4]];
        coinPos.forEach(([cx, cy], idx) => {
          ctx.fillStyle = idx === 2 ? '#ffd54f' : '#e6b43c';
          ctx.strokeStyle = '#6e4e12';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.ellipse(hx + cx, hy + cy, 11, 7.5, -0.15, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        });
      } else if (propType === 'pocket_watch' || propType === 'pocket_watch_smoking') {
        // Shattered Brass/Gold Pocket Watch gripped in palm with dangling chain
        ctx.translate(hx, hy - 14);
        ctx.strokeStyle = '#785618';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 26);
        ctx.quadraticCurveTo(18, 52, 6, 78);
        ctx.stroke();
        ctx.strokeStyle = '#b68928';
        ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(0, -30, 8, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ecc85c';
        ctx.strokeStyle = '#18181f';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f7f3e6';
        ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3b3d45';
        ctx.beginPath(); ctx.arc(4, -3, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#18181f';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(4, -3); ctx.lineTo(-11, -13);
        ctx.moveTo(4, -3); ctx.lineTo(-13, 8);
        ctx.moveTo(4, -3); ctx.lineTo(15, 10);
        ctx.stroke();
        if (propType === 'pocket_watch_smoking') {
          // Wedged brass/lead bullet tip + curling ink smoke wisps
          ctx.fillStyle = '#a87d32';
          ctx.beginPath(); ctx.ellipse(7, -6, 6.5, 4.5, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(40,42,48,0.68)';
          ctx.lineWidth = 2.2;
          for (let s = 0; s < 2; s++) {
            const ox = s * 10 - 4;
            const wv = Math.sin(time * 5 + s) * 8;
            ctx.beginPath();
            ctx.moveTo(4 + ox, -16);
            ctx.quadraticCurveTo(ox + wv, -38, ox - wv * 0.7, -62);
            ctx.stroke();
          }
        }
      } else if (propType === 'pistol') {
        // Dark steel revolver gripped in shooter's hand
        ctx.translate(hx, hy);
        ctx.fillStyle = '#2d3038';
        ctx.strokeStyle = '#141418';
        ctx.lineWidth = 2.6;
        // Grip
        ctx.beginPath(); ctx.roundRect(-8, -4, 16, 26, 4); ctx.fill(); ctx.stroke();
        // Barrel & receiver
        ctx.beginPath(); ctx.roundRect(-6, -20, 56, 15, 3); ctx.fill(); ctx.stroke();
        // Cylinder bulge
        ctx.fillStyle = '#484c58';
        ctx.beginPath(); ctx.roundRect(6, -18, 18, 13, 3); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    _drawBoot(ctx, fx, fy, dirX, fillColor, rng) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.moveTo(fx - 18, fy - 12); ctx.lineTo(fx + dirX * 40, fy + 8);
      ctx.lineTo(fx + dirX * 36, fy + 26); ctx.lineTo(fx - 22, fy + 24);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      drawGraphiteBezier(ctx, fx - 18, fy - 12, fx + dirX * 14, fy - 4, fx + dirX * 36, fy + 2, fx + dirX * 38, fy + 16, { passes: 3, width: 2.2, alpha: 0.78, jitter: 1.5, steps: 6, rng });
      drawGraphiteBezier(ctx, fx + dirX * 38, fy + 16, fx + dirX * 18, fy + 28, fx - 8, fy + 28, fx - 22, fy + 22, { passes: 3, width: 2.2, alpha: 0.78, jitter: 1.5, steps: 6, rng });
      drawGraphiteBezier(ctx, fx - 22, fy + 22, fx - 22, fy + 8, fx - 20, fy - 4, fx - 18, fy - 12, { passes: 3, width: 2.0, alpha: 0.74, jitter: 1.4, steps: 5, rng });
    }

    /**
     * FIXED NECK: Drawn BEFORE the jacket collar so it tucks cleanly inside the shirt (ZERO floating box!)
     */
    _drawNeckUnderCollar(ctx, hx, hy, shMidX, shMidY, skinFill, rng) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = skinFill;
      ctx.beginPath();
      ctx.moveTo(hx - 20, hy + 40);
      ctx.lineTo(hx + 20, hy + 40);
      ctx.lineTo(shMidX + 26, shMidY + 14);
      ctx.lineTo(shMidX - 26, shMidY + 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawGraphiteBezier(ctx, hx - 20, hy + 46, hx - 21, hy + 68, shMidX - 24, shMidY - 8, shMidX - 24, shMidY + 4, { passes: 3, width: 2.0, alpha: 0.76, steps: 5, rng });
      drawGraphiteBezier(ctx, hx + 20, hy + 46, hx + 21, hy + 68, shMidX + 24, shMidY - 8, shMidX + 24, shMidY + 4, { passes: 3, width: 2.0, alpha: 0.76, steps: 5, rng });
      drawGraphiteHatching(ctx, hx, hy + 62, 18, 10, -0.45, 9, { rng, alpha: 0.24, width: 1.0 });
    }

    /**
     * SCULPTED ANATOMICAL MALE HEAD (Squared Jaw, Connected Sideburns, Full Textured Hair, Natural Beard!)
     */
    _drawHead(ctx, hx, hy, cView, arch, colors, rng) {
      const isFemale = arch.gender === 'female';
      const isBack = (cView === 'back' || cView === 'back-right');

      // Back layer of long female hair (drapes behind shoulders/neck!)
      if (isFemale && (arch.hairStyle === 'shoulder_brown' || arch.hairStyle === 'silver_bob' || arch.hairStyle === 'ponytail')) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = colors.hair;
        if (arch.hairStyle === 'shoulder_brown') {
          ctx.beginPath();
          ctx.moveTo(hx - 46, hy - 18);
          ctx.bezierCurveTo(hx - 54, hy + 28, hx - 58, hy + 72, hx - 40, hy + 96);
          ctx.lineTo(hx + 40, hy + 96);
          ctx.bezierCurveTo(hx + 58, hy + 72, hx + 54, hy + 28, hx + 46, hy - 18);
          ctx.closePath(); ctx.fill();
          drawGraphiteBezier(ctx, hx - 46, hy - 14, hx - 54, hy + 30, hx - 54, hy + 72, hx - 38, hy + 94, { passes: 3, width: 2.0, alpha: 0.78, steps: 6, rng });
          drawGraphiteBezier(ctx, hx + 46, hy - 14, hx + 54, hy + 30, hx + 54, hy + 72, hx + 38, hy + 94, { passes: 3, width: 2.0, alpha: 0.78, steps: 6, rng });
        } else if (arch.hairStyle === 'silver_bob') {
          ctx.beginPath();
          ctx.moveTo(hx - 46, hy - 20);
          ctx.bezierCurveTo(hx - 56, hy + 10, hx - 52, hy + 46, hx - 34, hy + 56);
          ctx.lineTo(hx + 34, hy + 56);
          ctx.bezierCurveTo(hx + 52, hy + 46, hx + 56, hy + 10, hx + 46, hy - 20);
          ctx.closePath(); ctx.fill();
          drawGraphiteBezier(ctx, hx - 45, hy - 16, hx - 55, hy + 12, hx - 50, hy + 44, hx - 33, hy + 55, { passes: 3, width: 1.9, alpha: 0.74, steps: 5, rng });
          drawGraphiteBezier(ctx, hx + 45, hy - 16, hx + 55, hy + 12, hx + 50, hy + 44, hx + 33, hy + 55, { passes: 3, width: 1.9, alpha: 0.74, steps: 5, rng });
        } else if (arch.hairStyle === 'ponytail') {
          const px = cView === 'front-right' ? hx - 44 : hx - 36;
          ctx.beginPath();
          ctx.ellipse(px, hy + 14, 18, 34, 0.25, 0, Math.PI * 2);
          ctx.fill();
          drawGraphiteBezier(ctx, px - 14, hy - 10, px - 22, hy + 18, px - 12, hy + 42, px + 6, hy + 46, { passes: 3, width: 1.8, alpha: 0.74, steps: 5, rng });
        }
        ctx.restore();
      }

      // Ears
      if (!isBack && cView === 'front') {
        ctx.save(); ctx.fillStyle = colors.skin;
        const ew = isFemale ? 6 : 8, eh = isFemale ? 12 : 15;
        ctx.beginPath(); ctx.ellipse(hx - (isFemale ? 38 : 43), hy + 4, ew, eh, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(hx + (isFemale ? 38 : 43), hy + 4, ew, eh, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (!isBack && cView === 'front-right') {
        ctx.save(); ctx.fillStyle = colors.skin;
        ctx.beginPath(); ctx.ellipse(hx - (isFemale ? 37 : 42), hy + 4, isFemale ? 7 : 9, isFemale ? 13 : 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        drawGraphiteBezier(ctx, hx - 36, hy - 9, hx - 48, hy - 2, hx - 46, hy + 16, hx - 35, hy + 17, { passes: 2, width: 1.5, alpha: 0.68, steps: 5, rng });
      }

      // Head Silhouette: Soft tapered oval for Female vs Sculpted squared jaw for Male!
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = isBack ? (arch.bald ? colors.skin : colors.hair) : colors.skin;
      ctx.beginPath();
      if (isFemale) {
        ctx.moveTo(hx - 37, hy - 16);
        ctx.bezierCurveTo(hx - 40, hy - 50, hx - 18, hy - 62, hx, hy - 62);
        ctx.bezierCurveTo(hx + 18, hy - 62, hx + 40, hy - 50, hx + 37, hy - 16);
        ctx.bezierCurveTo(hx + 36, hy + 18, hx + 24, hy + 46, hx, hy + 52);
        ctx.bezierCurveTo(hx - 24, hy + 46, hx - 36, hy + 18, hx - 37, hy - 16);
      } else {
        ctx.moveTo(hx - 42, hy - 18);
        ctx.bezierCurveTo(hx - 46, hy - 54, hx - 22, hy - 66, hx, hy - 66);
        ctx.bezierCurveTo(hx + 22, hy - 66, hx + 46, hy - 54, hx + 42, hy - 18);
        ctx.lineTo(hx + 40, hy + 16);
        ctx.quadraticCurveTo(hx + 36, hy + 44, hx + 16, hy + 54);
        ctx.quadraticCurveTo(hx, hy + 58, hx - 16, hy + 54);
        ctx.quadraticCurveTo(hx - 36, hy + 44, hx - 40, hy + 16);
      }
      ctx.closePath();
      ctx.fill();

      // Hair Crown / Flat Cap / Bald Dome
      if (!isBack && !arch.bald) {
        ctx.fillStyle = colors.hair;
        ctx.beginPath();
        if (arch.flatCap) {
          // 1940s British flat cap (London Street Vendor ref_05.jpg!)
          ctx.moveTo(hx - 48, hy - 18);
          ctx.bezierCurveTo(hx - 50, hy - 58, hx - 10, hy - 70, hx + 28, hy - 60);
          ctx.bezierCurveTo(hx + 54, hy - 50, hx + 58, hy - 26, hx + 52, hy - 16);
          ctx.quadraticCurveTo(hx + 10, hy - 24, hx - 48, hy - 18);
        } else if (isFemale) {
          // Soft parted feminine hair crown sweeping around forehead
          ctx.moveTo(hx - 44, hy + 10);
          ctx.bezierCurveTo(hx - 48, hy - 48, hx - 18, hy - 70, hx + 6, hy - 68);
          ctx.bezierCurveTo(hx + 38, hy - 66, hx + 48, hy - 38, hx + 44, hy + 10);
          ctx.quadraticCurveTo(hx + 34, hy - 22, hx + 6, hy - 34);
          ctx.quadraticCurveTo(hx - 24, hy - 26, hx - 36, hy + 4);
        } else {
          // Male sculpted hair crown + connected sideburns
          ctx.moveTo(hx - 44, hy + 4);
          ctx.lineTo(hx - 47, hy - 22);
          ctx.bezierCurveTo(hx - 50, hy - 64, hx - 18, hy - 74, hx + 10, hy - 72);
          ctx.bezierCurveTo(hx + 42, hy - 70, hx + 50, hy - 44, hx + 45, hy - 16);
          ctx.lineTo(hx + 42, hy + 2);
          ctx.lineTo(hx + 36, hy - 18);
          ctx.quadraticCurveTo(hx + 20, hy - 36, hx - 10, hy - 34);
          ctx.quadraticCurveTo(hx - 32, hy - 32, hx - 37, hy - 16);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Jawline & Outer Head Contours
      if (isFemale) {
        drawGraphiteBezier(ctx, hx - 37, hy - 10, hx - 36, hy + 18, hx - 24, hy + 44, hx, hy + 52, { passes: 3, width: 1.9, alpha: 0.78, jitter: 1.1, steps: 6, rng });
        drawGraphiteBezier(ctx, hx, hy + 52, hx + 24, hy + 44, hx + 36, hy + 18, hx + 37, hy - 10, { passes: 3, width: 1.9, alpha: 0.78, jitter: 1.1, steps: 6, rng });
      } else {
        drawGraphiteBezier(ctx, hx - 41, hy - 10, hx - 42, hy + 18, hx - 34, hy + 44, hx - 15, hy + 54, { passes: 3, width: 2.1, alpha: 0.80, jitter: 1.3, steps: 6, rng });
        drawGraphiteBezier(ctx, hx - 15, hy + 54, hx - 5, hy + 58, hx + 5, hy + 58, hx + 15, hy + 54, { passes: 3, width: 2.1, alpha: 0.80, jitter: 1.2, steps: 4, rng });
        drawGraphiteBezier(ctx, hx + 15, hy + 54, hx + 34, hy + 44, hx + 42, hy + 18, hx + 41, hy - 10, { passes: 3, width: 2.1, alpha: 0.80, jitter: 1.3, steps: 6, rng });
      }

      if (!arch.bald) {
        drawGraphiteBezier(ctx, hx - 46, hy - 16, hx - 48, hy - 64, hx - 12, hy - 72, hx + 14, hy - 70, { passes: 3, width: 2.1, alpha: 0.80, jitter: 1.3, steps: 6, rng });
        drawGraphiteBezier(ctx, hx + 14, hy - 70, hx + 44, hy - 66, hx + 50, hy - 40, hx + 44, hy - 14, { passes: 3, width: 2.1, alpha: 0.80, jitter: 1.3, steps: 6, rng });
        for (let i = 0; i < 14; i++) {
          const ox = (rng() - 0.5) * 40, oy = (rng() - 0.5) * 14;
          drawGraphiteBezier(ctx, hx - 34 + ox * 0.4, hy - 32 + oy, hx - 10 + ox, hy - 60 + oy, hx + 16 + ox, hy - 58 + oy, hx + 36 + ox * 0.4, hy - 32 + oy, { passes: 2, width: 1.2, alpha: 0.48, jitter: 1.2, steps: 5, rng, color: colors.hairInk });
        }
      } else {
        drawGraphiteBezier(ctx, hx - 42, hy - 18, hx - 46, hy - 54, hx - 14, hy - 66, hx + 14, hy - 66, { passes: 3, width: 2.0, alpha: 0.78, steps: 6, rng });
        drawGraphiteBezier(ctx, hx + 14, hy - 66, hx + 46, hy - 54, hx + 44, hy - 26, hx + 42, hy - 18, { passes: 3, width: 2.0, alpha: 0.78, steps: 6, rng });
      }

      // Clean back-of-head rendering (subtle textured strands + visible ears, NEVER a flat black blob!)
      if (isBack) {
        drawGraphiteHatching(ctx, hx, hy - 6, 36, 40, 0.14, 18, { rng, alpha: 0.22, width: 1.1, color: colors.hairInk });
        return;
      }

      const shiftX = cView === 'front-right' ? 10 : 0;

      // Groomed Beard Wash (Male only!)
      if (arch.beard && !isFemale) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = this.colorProgress > 0.35 ? 'rgba(90, 59, 38, 0.24)' : 'rgba(42, 42, 48, 0.16)';
        ctx.beginPath();
        ctx.moveTo(hx - 37, hy + 16);
        ctx.quadraticCurveTo(hx - 32, hy + 48, hx, hy + 56);
        ctx.quadraticCurveTo(hx + 32, hy + 48, hx + 37, hy + 16);
        ctx.quadraticCurveTo(hx + 22, hy + 34, hx, hy + 34);
        ctx.quadraticCurveTo(hx - 22, hy + 34, hx - 37, hy + 16);
        ctx.fill();
        ctx.restore();
        drawGraphiteBezier(ctx, hx - 14 + shiftX, hy + 33, hx - 4 + shiftX, hy + 30, hx + 4 + shiftX, hy + 30, hx + 14 + shiftX, hy + 33, { passes: 2, width: 2.2, alpha: 0.48, jitter: 1.0, steps: 5, rng, color: colors.hairInk });
      }

      // === REUSABLE EXPRESSION TEMPLATES + ANIME/SKETCH VFX ===
      const expr = this.expression || 'neutral';
      const tAnim = this.actionTime || 0;

      // Red face blush for angry_vein & angry_steam!
      if (expr === 'angry_vein' || expr === 'angry_steam') {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = expr === 'angry_steam' ? 'rgba(225, 62, 52, 0.42)' : 'rgba(220, 72, 62, 0.26)';
        ctx.beginPath(); ctx.ellipse(hx, hy - 2, isFemale ? 35 : 40, 48, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Expressive Brows
      const browLift = (expr === 'shock' || this.eyeState === 'wide') ? -7 : (expr === 'excited' ? -4 : (expr === 'sad' ? 2 : (this.eyeState === 'squint' ? 3 : 0)));
      const browW = isFemale ? 1.5 : 2.3;
      const browArch = isFemale ? -16 : -13;
      if (expr === 'angry_vein' || expr === 'angry_steam') {
        // Sharp furrowed V-brows!
        drawGraphiteBezier(ctx, hx - 26 + shiftX, hy - 14, hx - 16 + shiftX, hy - 10, hx - 9 + shiftX, hy - 6, hx - 3 + shiftX, hy - 3, { passes: 3, width: browW + 0.7, alpha: 0.88, steps: 4, rng, color: colors.hairInk });
        drawGraphiteBezier(ctx, hx + 6 + shiftX, hy - 3, hx + 13 + shiftX, hy - 6, hx + 20 + shiftX, hy - 10, hx + 29 + shiftX, hy - 14, { passes: 3, width: browW + 0.7, alpha: 0.88, steps: 4, rng, color: colors.hairInk });
      } else if (expr === 'sad') {
        // Drooping worried inner-raised brows
        drawGraphiteBezier(ctx, hx - 26 + shiftX, hy - 6, hx - 17 + shiftX, hy - 11, hx - 10 + shiftX, hy - 15, hx - 4 + shiftX, hy - 16, { passes: 3, width: browW, alpha: 0.82, steps: 4, rng, color: colors.hairInk });
        drawGraphiteBezier(ctx, hx + 7 + shiftX, hy - 16, hx + 14 + shiftX, hy - 15, hx + 21 + shiftX, hy - 11, hx + 28 + shiftX, hy - 6, { passes: 3, width: browW, alpha: 0.82, steps: 4, rng, color: colors.hairInk });
      } else {
        drawGraphiteBezier(ctx, hx - 25 + shiftX, hy - 10 + browLift, hx - 17 + shiftX, hy + browArch + browLift, hx - 10 + shiftX, hy + browArch + 1 + browLift, hx - 4 + shiftX, hy - 10 + browLift, { passes: 3, width: browW, alpha: 0.80, jitter: 0.9, steps: 5, rng, color: colors.hairInk });
        drawGraphiteBezier(ctx, hx + 7 + shiftX, hy - 10 + browLift, hx + 15 + shiftX, hy + browArch + 1 + browLift, hx + 22 + shiftX, hy + browArch + browLift, hx + 28 + shiftX, hy - 10 + browLift, { passes: 3, width: browW, alpha: 0.80, jitter: 0.9, steps: 5, rng, color: colors.hairInk });
      }

      // Expressive Eyes
      if (expr === 'happy') {
        // Warm joyful curved smiling eyes (^ ^)
        drawGraphiteBezier(ctx, hx - 24 + shiftX, hy + 4, hx - 18 + shiftX, hy - 6, hx - 10 + shiftX, hy - 6, hx - 5 + shiftX, hy + 4, { passes: 3, width: 2.2, alpha: 0.86, steps: 5, rng });
        drawGraphiteBezier(ctx, hx + 8 + shiftX, hy + 4, hx + 14 + shiftX, hy - 6, hx + 22 + shiftX, hy - 6, hx + 27 + shiftX, hy + 4, { passes: 3, width: 2.2, alpha: 0.86, steps: 5, rng });
      } else if (expr === 'shock') {
        // Wide white-ringed shock eyes with tiny pinprick pupils!
        ctx.save();
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#18181e'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(hx - 15 + shiftX, hy + 2, 9.5, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(hx + 17 + shiftX, hy + 2, 9.0, 10.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#18181e';
        ctx.beginPath(); ctx.arc(hx - 15 + shiftX, hy + 2, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(hx + 17 + shiftX, hy + 2, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (this.eyeState === 'blink') {
        drawGraphiteBezier(ctx, hx - 24 + shiftX, hy + 2, hx - 15 + shiftX, hy + 6, hx - 10 + shiftX, hy + 6, hx - 5 + shiftX, hy + 2, { passes: 3, width: 1.8, alpha: 0.80, steps: 5, rng });
        drawGraphiteBezier(ctx, hx + 8 + shiftX, hy + 2, hx + 15 + shiftX, hy + 6, hx + 22 + shiftX, hy + 6, hx + 27 + shiftX, hy + 2, { passes: 3, width: 1.8, alpha: 0.80, steps: 5, rng });
      } else {
        const openH = this.eyeState === 'wide' ? 7.5 : (expr === 'excited' ? 6.8 : (isFemale ? 5.6 : 4.6));
        drawGraphiteBezier(ctx, hx - 24 + shiftX, hy + 2, hx - 16 + shiftX, hy + 2 - openH, hx - 10 + shiftX, hy + 2 - openH, hx - 5 + shiftX, hy + 2, { passes: 3, width: isFemale ? 2.1 : 1.9, alpha: 0.84, steps: 5, rng });
        drawGraphiteBezier(ctx, hx + 8 + shiftX, hy + 2, hx + 15 + shiftX, hy + 2 - openH, hx + 22 + shiftX, hy + 2 - openH, hx + 27 + shiftX, hy + 2, { passes: 3, width: isFemale ? 2.1 : 1.9, alpha: 0.84, steps: 5, rng });
        if (isFemale) {
          drawGraphiteBezier(ctx, hx - 24 + shiftX, hy + 2, hx - 27 + shiftX, hy - 1, hx - 28 + shiftX, hy - 2, hx - 29 + shiftX, hy - 3, { passes: 2, width: 1.4, alpha: 0.78, steps: 3, rng });
          drawGraphiteBezier(ctx, hx + 27 + shiftX, hy + 2, hx + 30 + shiftX, hy - 1, hx + 31 + shiftX, hy - 2, hx + 32 + shiftX, hy - 3, { passes: 2, width: 1.4, alpha: 0.78, steps: 3, rng });
        }
        ctx.fillStyle = '#18181e';
        ctx.beginPath(); ctx.arc(hx - 14.5 + shiftX, hy + 2, isFemale ? 3.2 : 2.9, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(hx + 17.5 + shiftX, hy + 2, isFemale ? 3.0 : 2.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(hx - 13.4 + shiftX, hy + 0.7, 1.0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(hx + 18.6 + shiftX, hy + 0.7, 0.95, 0, Math.PI * 2); ctx.fill();
      }

      // Nose
      if (isFemale) {
        drawGraphiteBezier(ctx, hx + shiftX, hy + 2, hx + shiftX + 1.5, hy + 13, hx + shiftX + 3, hy + 18, hx + shiftX + 1.5, hy + 21, { passes: 2, width: 1.2, alpha: 0.56, steps: 4, rng });
        drawGraphiteBezier(ctx, hx - 4 + shiftX, hy + 22, hx + shiftX, hy + 25, hx + 5 + shiftX, hy + 25, hx + 7 + shiftX, hy + 21, { passes: 2, width: 1.3, alpha: 0.62, steps: 4, rng });
      } else {
        drawGraphiteBezier(ctx, hx + shiftX, hy - 3, hx + shiftX + 2, hy + 12, hx + shiftX + 4, hy + 19, hx + shiftX + 2, hy + 24, { passes: 3, width: 1.5, alpha: 0.68, steps: 5, rng });
        drawGraphiteBezier(ctx, hx - 6 + shiftX, hy + 24, hx + shiftX, hy + 29, hx + 8 + shiftX, hy + 29, hx + 11 + shiftX, hy + 23, { passes: 3, width: 1.7, alpha: 0.72, steps: 5, rng });
      }

      // Expressive Mouth
      const mx = hx + shiftX * 0.9;
      const my = hy + (isFemale ? 35 : 39);
      if (expr === 'shock') {
        // Iconic ":O" shocked jaw-drop mouth!
        ctx.save();
        ctx.fillStyle = '#2a181c'; ctx.strokeStyle = '#18181e'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(mx, my + 2, 11.5, 14.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c45e66';
        ctx.beginPath(); ctx.ellipse(mx, my + 10, 6.5, 4.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (expr === 'happy') {
        ctx.save();
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#18181e'; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(mx - 15, my - 2);
        ctx.quadraticCurveTo(mx, my + 15, mx + 15, my - 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (expr === 'excited') {
        ctx.save();
        ctx.fillStyle = '#2a181c'; ctx.strokeStyle = '#18181e'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(mx, my + 2, 13, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(mx - 9, my - 3); ctx.quadraticCurveTo(mx, my - 6, mx + 9, my - 3); ctx.lineTo(mx + 7, my + 2); ctx.lineTo(mx - 7, my + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#dc7480';
        ctx.beginPath(); ctx.ellipse(mx, my + 7, 4.5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (expr === 'sad') {
        drawGraphiteBezier(ctx, mx - 12, my + 5, mx - 4, my - 4, mx + 4, my - 4, mx + 12, my + 5, { passes: 3, width: 1.9, alpha: 0.82, steps: 5, rng });
      } else if (expr === 'angry_vein' || expr === 'angry_steam') {
        ctx.save();
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#18181e'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(mx - 14, my - 4, 28, 12, 4); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(mx - 14, my + 2); ctx.lineTo(mx + 14, my + 2); ctx.stroke();
        ctx.restore();
      } else {
        if (isFemale && this.colorProgress > 0.25) {
          ctx.save(); ctx.fillStyle = 'rgba(196, 102, 108, 0.55)';
          ctx.beginPath(); ctx.ellipse(mx, my + 1, 10, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        if (this.mouthState === 'closed') {
          drawGraphiteBezier(ctx, mx - 11, my, mx - 4, my + 2, mx + 4, my + 2, mx + 11, my - 1, { passes: 3, width: 1.7, alpha: 0.78, steps: 5, rng });
        } else if (this.mouthState === 'talk') {
          drawGraphiteBezier(ctx, mx - 12, my - 1, mx, my - 4, mx, my - 4, mx + 12, my - 1, { passes: 3, width: 1.7, alpha: 0.78, steps: 5, rng });
          drawGraphiteBezier(ctx, mx - 10, my, mx, my + 7, mx, my + 7, mx + 10, my, { passes: 3, width: 1.6, alpha: 0.74, steps: 5, rng });
        } else if (this.mouthState === 'open') {
          drawGraphiteBezier(ctx, mx - 13, my - 2, mx, my - 5, mx, my - 5, mx + 13, my - 2, { passes: 3, width: 1.8, alpha: 0.80, steps: 5, rng });
          drawGraphiteBezier(ctx, mx - 12, my - 1, mx, my + 12, mx, my + 12, mx + 12, my - 1, { passes: 3, width: 1.8, alpha: 0.80, steps: 5, rng });
        } else {
          drawGraphiteBezier(ctx, mx - 6, my - 3, mx + 7, my - 3, mx + 7, my + 8, mx - 6, my + 8, { passes: 3, width: 1.7, alpha: 0.78, steps: 5, rng });
        }
      }

      // === SIGNATURE ANIME/SKETCH EXPRESSION VFX OVERLAYS ===
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      if (expr === 'sad') {
        // Animated falling blue teardrops rolling down cheeks!
        const drop1 = (tAnim * 38) % 34;
        const drop2 = ((tAnim * 38) + 17) % 34;
        ctx.fillStyle = 'rgba(78, 168, 232, 0.88)';
        ctx.strokeStyle = 'rgba(30, 88, 142, 0.8)'; ctx.lineWidth = 1.4;
        [[hx - 17 + shiftX, hy + 10 + drop1], [hx + 18 + shiftX, hy + 10 + drop2]].forEach(([tx, ty]) => {
          ctx.beginPath();
          ctx.moveTo(tx, ty - 7);
          ctx.quadraticCurveTo(tx + 5, ty + 2, tx, ty + 6);
          ctx.quadraticCurveTo(tx - 5, ty + 2, tx, ty - 7);
          ctx.fill(); ctx.stroke();
        });
      } else if (expr === 'shock') {
        // Radial comic shock lines bursting around head + sweat drop!
        ctx.strokeStyle = 'rgba(28, 28, 36, 0.85)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI * 0.92 + (i / 6) * Math.PI * 0.84;
          const r0 = 62 + Math.sin(tAnim * 18 + i) * 3;
          const r1 = r0 + 22;
          ctx.beginPath();
          ctx.moveTo(hx + Math.cos(a) * r0, hy - 12 + Math.sin(a) * r0);
          ctx.lineTo(hx + Math.cos(a) * r1, hy - 12 + Math.sin(a) * r1);
          ctx.stroke();
        }
      } else if (expr === 'angry_vein') {
        // Classic pulsing anime red "#" cross-vein popmark on temple!
        const vx = hx + 28, vy = hy - 34;
        const sc = 1.0 + Math.sin(tAnim * 14) * 0.14;
        ctx.translate(vx, vy); ctx.scale(sc, sc);
        ctx.strokeStyle = '#d92626'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.moveTo(sx * 11, sy * 3);
          ctx.quadraticCurveTo(sx * 3, sy * 3, sx * 3, sy * 11);
          ctx.stroke();
        });
      } else if (expr === 'angry_steam') {
        // Twin animated white steam puffs shooting out from BOTH ears!
        const puff = (tAnim * 2.6) % 1.0;
        ctx.fillStyle = `rgba(248, 248, 252, ${(0.92 - puff * 0.65).toFixed(2)})`;
        ctx.strokeStyle = `rgba(110, 110, 125, ${(0.75 - puff * 0.55).toFixed(2)})`;
        ctx.lineWidth = 2.0;
        [-1, 1].forEach(dir => {
          const sx = hx + dir * (48 + puff * 34);
          const sy = hy - 2 - puff * 16;
          const r = 10 + puff * 12;
          ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(sx + dir * 10, sy - 6, r * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
      } else if (expr === 'happy') {
        // Minimal floating pastel flowers & tiny sparkles around head!
        const flt = Math.sin(tAnim * 3.5) * 5;
        [[hx - 58, hy - 36 + flt, '#f48fb1'], [hx + 60, hy - 28 - flt, '#ffd54f']].forEach(([fx, fy, col]) => {
          ctx.fillStyle = col;
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 + tAnim * 0.8;
            ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4.2, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#fff59d';
          ctx.beginPath(); ctx.arc(fx, fy, 3.2, 0, Math.PI * 2); ctx.fill();
        });
      } else if (expr === 'excited') {
        // A lively, distinct sparkle burst; deterministic for the current action time.
        const pulse = 0.8 + 0.2 * Math.sin(tAnim * 8);
        ctx.strokeStyle = '#f2b632'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        [[hx - 58, hy - 36], [hx + 60, hy - 30], [hx + 48, hy + 40]].forEach(([sx, sy], i) => {
          const r = (7 + (i % 2) * 2) * pulse;
          ctx.beginPath(); ctx.moveTo(sx - r, sy); ctx.lineTo(sx + r, sy); ctx.moveTo(sx, sy - r); ctx.lineTo(sx, sy + r); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(sx - r * 0.65, sy - r * 0.65); ctx.lineTo(sx + r * 0.65, sy + r * 0.65); ctx.moveTo(sx - r * 0.65, sy + r * 0.65); ctx.lineTo(sx + r * 0.65, sy - r * 0.65); ctx.stroke();
        });
      }
      ctx.restore();
    }

    _renderArticulatedFrame(boilFrame) {
      const ctx = this.liveCtx;
      const W = this.canvasW;
      const H = this.canvasH;
      ctx.clearRect(0, 0, W, H);

      const arch = HumanArchetypes[this.archetypeId] || HumanArchetypes.ref_guy;
      const mirrored = (this.activeView === 'front-left' || this.activeView === 'back-left');
      const cView = this.activeView === 'front-left' ? 'front-right' : (this.activeView === 'back-left' ? 'back-right' : this.activeView);
      const isFrontWalk = (cView === 'front' || cView === 'back');
      const facing = (cView === 'front-right' || cView === 'back-right') ? 1 : 0.45;

      const cp = Math.max(0, Math.min(1, this.colorProgress));
      const colors = {
        skin: this._lerpHex(arch.skinGraphite, arch.skinColor, cp),
        hair: this._lerpHex(arch.hairGraphite, arch.hairColor, cp),
        hairInk: cp > 0.4 ? '52, 34, 22' : '24, 24, 29',
        jacket: this._lerpHex(arch.jacketGraphite, arch.jacketColor, cp),
        shirt: this._lerpHex(arch.shirtGraphite, arch.shirtColor, cp),
        pant: this._lerpHex(arch.pantGraphite, arch.pantColor, cp),
        boot: this._lerpHex(arch.bootGraphite, arch.bootColor, cp)
      };

      const rng = createRNG(5501 + (boilFrame % 3) * 199);
      const fnA = HumanAnimations[this.prevAction] || HumanAnimations.idle;
      const fnB = HumanAnimations[this.action] || HumanAnimations.idle;
      const bp = this.beatProgress !== undefined ? this.beatProgress : 0.5;
      // each side of a blend runs on its own clock: an idle pose keeps breathing while a walk
      // cycle is driven by distance travelled (no foot sliding, no frozen mannequin)
      const p = blendPoses(fnA(this.prevActionTime, facing, isFrontWalk, bp), fnB(this.actionTime, facing, isFrontWalk, bp), this.blendWeight);
      this.lastPose = p;

      const shMidX = (p.shLX + p.shRX) * 0.5;
      const shMidY = (p.shLY + p.shRY) * 0.5;
      const headX = shMidX + Math.sin(p.torsoLean) * 82 + (p.headOffX || 0);
      const headY = shMidY - 114 + Math.abs(p.torsoLean) * 32 + (p.headOffY || 0);

      ctx.save();
      if (mirrored) {
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
      }

      const footDir = isFrontWalk ? 0.35 : 1.0;

      // 1. Far Arm
      this._drawSeamlessLimbChain(ctx, p.shRX, p.shRY, p.elRX, p.elRY, p.haRX, p.haRY, 22, 18, 14, colors.jacket, rng);
      this._drawAnatomicalHand(ctx, p.haRX, p.haRY, Math.atan2(p.haRY - p.elRY, p.haRX - p.elRX), -1, p.gripMode, colors.skin, rng);

      const isFemale = arch.gender === 'female';
      const shIn = isFemale ? 16 : (arch.build === 'broad_hero' ? -22 : (arch.build === 'stocky' ? -14 : (arch.build === 'child' ? 14 : 0)));

      // 2. Seamless Legs & Boots (or Skirt + Lower Legs for female skirt archetypes!)
      const legFill = arch.skirt ? colors.skin : colors.pant;
      this._drawSeamlessLimbChain(ctx, p.rHipX, p.hipY, p.rKneeX, p.rKneeY, p.rFootX, p.rFootY, isFemale ? 22 : 27, isFemale ? 18 : 22, 14, legFill, rng);
      this._drawBoot(ctx, p.rFootX, p.rFootY, footDir, colors.boot, rng);

      this._drawSeamlessLimbChain(ctx, p.lHipX, p.hipY, p.lKneeX, p.lKneeY, p.lFootX, p.lFootY, isFemale ? 22 : 28, isFemale ? 18 : 22, 14, legFill, rng);
      this._drawBoot(ctx, p.lFootX, p.lFootY, footDir, colors.boot, rng);

      // Optional A-Line Midi Skirt (Younger Aunt ref_07.jpg!)
      if (arch.skirt) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = colors.pant;
        ctx.beginPath();
        ctx.moveTo(p.hipX - 54, p.hipY - 8);
        ctx.lineTo(p.hipX + 54, p.hipY - 8);
        ctx.lineTo(p.hipX + 94, p.hipY + 215);
        ctx.lineTo(p.hipX - 94, p.hipY + 215);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        drawGraphiteBezier(ctx, p.hipX - 54, p.hipY - 8, p.hipX - 72, p.hipY + 100, p.hipX - 88, p.hipY + 170, p.hipX - 94, p.hipY + 215, { passes: 3, width: 2.1, alpha: 0.78, steps: 6, rng });
        drawGraphiteBezier(ctx, p.hipX + 54, p.hipY - 8, p.hipX + 72, p.hipY + 100, p.hipX + 88, p.hipY + 170, p.hipX + 94, p.hipY + 215, { passes: 3, width: 2.1, alpha: 0.78, steps: 6, rng });
        drawGraphiteBezier(ctx, p.hipX - 94, p.hipY + 215, p.hipX, p.hipY + 228, p.hipX, p.hipY + 228, p.hipX + 94, p.hipY + 215, { passes: 3, width: 2.1, alpha: 0.78, steps: 6, rng });
      }

      // 3. NECK DRAWN FIRST (tucks cleanly UNDER the shirt & jacket collar — ZERO floating box!)
      this._drawNeckUnderCollar(ctx, headX, headY, shMidX, shMidY, colors.skin, rng);

      // 4. Torso: Fitted Feminine Blouse/Apron OR Open Collared Male Jacket
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = colors.jacket;
      ctx.beginPath();
      if (isFemale) {
        const wL = p.hipX - 54, wR = p.hipX + 54;
        ctx.moveTo(p.shLX + shIn - 12, p.shLY - 8);
        ctx.lineTo(p.shRX - shIn + 12, p.shRY - 8);
        ctx.quadraticCurveTo(p.hipX + 46, (shMidY + p.hipY) * 0.54, wR, p.hipY + 12);
        ctx.lineTo(wL, p.hipY + 12);
        ctx.quadraticCurveTo(p.hipX - 46, (shMidY + p.hipY) * 0.54, p.shLX + shIn - 12, p.shLY - 8);
      } else {
        ctx.moveTo(p.shLX - 20, p.shLY - 10);
        ctx.lineTo(p.shRX + 20, p.shRY - 10);
        ctx.lineTo(p.hipX + 76, p.hipY + 24);
        ctx.lineTo(p.hipX - 74, p.hipY + 24);
      }
      ctx.closePath();
      ctx.fill();

      if (arch.apron && (cView === 'front' || cView === 'front-right')) {
        // Dark Restoration Lab Apron over teal turtleneck (ref_11.jpg!)
        ctx.fillStyle = colors.shirt;
        ctx.beginPath();
        ctx.moveTo(shMidX - 34, shMidY + 38);
        ctx.lineTo(shMidX + 34, shMidY + 38);
        ctx.lineTo(p.hipX + 54, p.hipY + 36);
        ctx.lineTo(p.hipX - 54, p.hipY + 36);
        ctx.closePath();
        ctx.fill();
      } else if (!isFemale && (cView === 'front' || cView === 'front-right')) {
        const shirtShift = cView === 'front-right' ? 12 : 0;
        ctx.fillStyle = colors.shirt;
        ctx.beginPath();
        ctx.moveTo(shMidX - 26 + shirtShift, shMidY - 12);
        ctx.lineTo(shMidX + 26 + shirtShift, shMidY - 12);
        ctx.lineTo(p.hipX + 34 + shirtShift, p.hipY + 26);
        ctx.lineTo(p.hipX - 32 + shirtShift, p.hipY + 26);
        ctx.closePath();
        ctx.fill();

        if (arch.stripedShirt) {
          ctx.strokeStyle = 'rgba(42, 46, 56, 0.24)';
          ctx.lineWidth = 1.6;
          for (let sx = -18; sx <= 20; sx += 10) {
            ctx.beginPath();
            ctx.moveTo(shMidX + sx + shirtShift, shMidY - 6);
            ctx.lineTo(p.hipX + sx * 1.05 + shirtShift, p.hipY + 22);
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      const tL = isFemale ? p.hipX - 54 : p.hipX - 74;
      const tR = isFemale ? p.hipX + 54 : p.hipX + 76;
      drawGraphiteBezier(ctx, p.shLX + shIn - 16, p.shLY - 10, shMidX, shMidY - 18, shMidX, shMidY - 18, p.shRX - shIn + 16, p.shRY - 10, { passes: 4, width: 2.2, alpha: 0.78, jitter: 1.6, steps: 6, rng });
      drawGraphiteBezier(ctx, p.shLX + shIn - 12, p.shLY + 22, (p.shLX + tL) * 0.5, (p.shLY + p.hipY) * 0.5, (p.shLX + tL) * 0.5, (p.shLY + p.hipY) * 0.5, tL, p.hipY + 18, { passes: 3, width: 2.1, alpha: 0.78, jitter: 1.6, steps: 7, rng });
      drawGraphiteBezier(ctx, p.shRX - shIn + 12, p.shRY + 22, (p.shRX + tR) * 0.5, (p.shRY + p.hipY) * 0.5, (p.shRX + tR) * 0.5, (p.shRY + p.hipY) * 0.5, tR, p.hipY + 18, { passes: 3, width: 2.1, alpha: 0.78, jitter: 1.6, steps: 7, rng });
      drawGraphiteBezier(ctx, tL, p.hipY + 18, p.hipX, p.hipY + 28, p.hipX, p.hipY + 28, tR, p.hipY + 18, { passes: 3, width: 2.1, alpha: 0.78, jitter: 1.6, steps: 6, rng });
      if (!isFemale && (cView === 'front' || cView === 'front-right')) {
        const sShift = cView === 'front-right' ? 12 : 0;
        drawGraphiteBezier(ctx, shMidX - 26 + sShift, shMidY - 10, shMidX - 28 + sShift, (shMidY + p.hipY) * 0.5, p.hipX - 32 + sShift, p.hipY - 20, p.hipX - 32 + sShift, p.hipY + 24, { passes: 3, width: 2.1, alpha: 0.76, steps: 6, rng });
        drawGraphiteBezier(ctx, shMidX + 26 + sShift, shMidY - 10, shMidX + 28 + sShift, (shMidY + p.hipY) * 0.5, p.hipX + 34 + sShift, p.hipY - 20, p.hipX + 34 + sShift, p.hipY + 24, { passes: 3, width: 2.1, alpha: 0.76, steps: 6, rng });
        drawGraphiteBezier(ctx, shMidX - 26 + sShift, shMidY - 12, shMidX - 46 + sShift, shMidY + 8, shMidX - 40 + sShift, shMidY + 24, shMidX - 26 + sShift, shMidY + 18, { passes: 3, width: 1.9, alpha: 0.74, steps: 5, rng });
        drawGraphiteBezier(ctx, shMidX + 26 + sShift, shMidY - 12, shMidX + 46 + sShift, shMidY + 8, shMidX + 40 + sShift, shMidY + 24, shMidX + 26 + sShift, shMidY + 18, { passes: 3, width: 1.9, alpha: 0.74, steps: 5, rng });
      }
      drawGraphiteHatching(ctx, p.hipX - 42, (shMidY + p.hipY) * 0.5, 16, 80, -0.22, 14, { rng, alpha: 0.16, width: 1.1 });
      if (this.coatWatch) {
        const px = shMidX + 34, py = shMidY + 86;
        ctx.save();
        ctx.strokeStyle = '#c89b2c'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 14, py + 24, px + 4, py + 44); ctx.stroke();
        ctx.fillStyle = '#e6be52'; ctx.beginPath(); ctx.arc(px + 4, py + 44, 4.5, 0, Math.PI * 2); ctx.fill();
        if (this.coatHole) {
          ctx.fillStyle = '#22242c'; ctx.beginPath(); ctx.arc(px - 2, py + 4, 6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(40,40,48,0.6)'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(px - 2, py); ctx.quadraticCurveTo(px - 10, py - 24, px + 6, py - 46); ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Sculpted Head (sits cleanly over the tucked neck!)
      this._drawHead(ctx, headX, headY, cView, arch, colors, rng);

      // 6. Near Arm
      this._drawSeamlessLimbChain(ctx, p.shLX, p.shLY, p.elLX, p.elLY, p.haLX, p.haLY, 23, 19, 14, colors.jacket, rng);
      this._drawAnatomicalHand(ctx, p.haLX, p.haLY, Math.atan2(p.haLY - p.elLY, p.haLX - p.elLX), 1, p.gripMode, colors.skin, rng);
      if (p.handProp) this._drawHandProp(ctx, p.haLX, p.haLY, p.handProp, this.actionTime, rng);

      ctx.restore();
      this.texture.needsUpdate = true;
    }

    setMouthState(state) { if (this.mouthState !== state) { this.mouthState = state; this.lastRenderedKey = ''; } }
    setEyeState(state) { if (this.eyeState !== state) { this.eyeState = state; this.lastRenderedKey = ''; } }
    setExpression(expr) { if (this.expression !== expr) { this.expression = expr; this.lastRenderedKey = ''; } }
    getViewLabel() { return VIEW_LABELS[this.activeView] || this.activeView.toUpperCase(); }

    update(camera, boilFrame, options = {}) {
      this.mesh.lookAt(camera.position.x, this.mesh.position.y, camera.position.z);

      const camDir = new THREE.Vector3().subVectors(camera.position, this.mesh.position);
      camDir.y = 0;
      if (camDir.lengthSq() > 1e-6) camDir.normalize();

      let angle = Math.atan2(camDir.x, camDir.z) - Math.atan2(this.forwardVector.x, this.forwardVector.z);
      while (angle > Math.PI) angle -= 2 * Math.PI;
      while (angle < -Math.PI) angle += 2 * Math.PI;

      const deg = (angle * 180) / Math.PI;
      let nextView = 'front';
      if (deg >= -28 && deg <= 28) nextView = 'front';
      else if (deg > 28 && deg <= 128) nextView = 'front-left';
      else if (deg < -28 && deg >= -128) nextView = 'front-right';
      else if (deg > 128 && deg <= 158) nextView = 'back-left';
      else if (deg < -128 && deg >= -158) nextView = 'back-right';
      else nextView = 'back';

      this.activeView = nextView;
      if (options.prevAction) this.prevAction = options.prevAction;
      if (options.action) this.action = options.action;
      if (options.blendWeight !== undefined) this.blendWeight = options.blendWeight;
      if (options.time !== undefined) this.actionTime = options.time;
      if (options.prevTime !== undefined) this.prevActionTime = options.prevTime;
      if (options.beatProgress !== undefined) this.beatProgress = options.beatProgress;
      this.coatWatch = Boolean(options.coatWatch);
      this.coatHole = Boolean(options.coatHole);
      if (options.colorProgress !== undefined) this.colorProgress = options.colorProgress;
      if (options.mouthState) this.mouthState = options.mouthState;
      if (options.eyeState) this.eyeState = options.eyeState;
      if (options.expression) this.expression = options.expression;

      // Keep the graphite boil keyed at 12 FPS, but redraw moving poses at the storyboard FPS;
      // otherwise walk/reach/actionTime animation silently freezes on every other 24-FPS frame.
      const animationFps = Math.max(1, Number(options.fps) || 24);
      const animatedExpression = ['happy', 'sad', 'excited', 'angry_steam'].includes(this.expression);
      const poseTimeKey = (this.action !== 'idle' || this.prevAction !== 'idle' || animatedExpression)
        ? Math.round(this.actionTime * animationFps)
        : 0;
      const bpKey = (this.action === 'tuck_watch' || this.action === 'pull_watch' || this.action === 'kneel_impact' || this.action === 'aim_pistol')
        ? Math.round((this.beatProgress || 0) * animationFps)
        : 0;
      const renderKey = `${this.archetypeId}|${this.activeView}|${this.prevAction}>${this.action}:${Math.round(this.blendWeight * 10)}:${bpKey}|${boilFrame}:${poseTimeKey}|${this.mouthState}|${this.eyeState}|${this.expression}|${this.coatWatch ? 1 : 0}${this.coatHole ? 1 : 0}|${Math.round(this.colorProgress * 20)}`;
      if (renderKey !== this.lastRenderedKey) {
        this._renderArticulatedFrame(boilFrame);
        this.lastRenderedKey = renderKey;
      }
      this.mesh.updateMatrixWorld(true);

      return this.getViewLabel();
    }

    /**
     * World position of a hand in the last rendered pose — used to grip props in a real hand.
     * `side` is 'L' (the prop hand) or 'R'. The result sits slightly in front of the billboard.
     */
    getHandWorld(side, target) {
      const p = this.lastPose;
      const out = target || new THREE.Vector3();
      if (!p) return this.mesh.getWorldPosition(out);
      const W = this.canvasW, H = this.canvasH;
      const px = side === 'R' ? p.haRX : p.haLX, py = side === 'R' ? p.haRY : p.haLY;
      const mirrored = (this.activeView === 'front-left' || this.activeView === 'back-left');
      out.set(((mirrored ? W - px : px) / W - 0.5) * this.worldWidth, (0.5 - py / H) * this.worldHeight, 0.12);
      return this.mesh.localToWorld(out);
    }
  }

  global.HumanArchetypes = HumanArchetypes;
  global.HumanAnimations = HumanAnimations;
  global.Character25D = Character25D;
})(window);
