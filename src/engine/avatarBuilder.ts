/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { AvatarConfig, AvatarHat, AvatarBackItem, AvatarAura, AvatarEmote } from '../types/game';
import { createFaceTexture } from './proceduralTextures';

export interface AvatarNode {
  group: THREE.Group;
  parts: {
    torso: THREE.Mesh;
    head: THREE.Mesh;
    headGroup: THREE.Group;
    leftArmGroup: THREE.Group;
    rightArmGroup: THREE.Group;
    leftArm: THREE.Mesh;
    rightArm: THREE.Mesh;
    leftLegGroup: THREE.Group;
    rightLegGroup: THREE.Group;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    hatGroup: THREE.Group;
    backItemGroup: THREE.Group;
    auraGroup: THREE.Group;
    heldToolGroup: THREE.Group;
  };
  animate: (delta: number, speed: number, isGrounded: boolean, emote: AvatarEmote, activeTool?: string) => void;
  updateConfig: (config: AvatarConfig) => void;
  setHeldTool: (tool: string) => void;
  cleanup: () => void;
}

/**
 * Creates smooth beveled box geometry with rounded edges for modern less-blocky characters and platforms
 */
export function createBeveledBoxGeometry(
  width: number, 
  height: number, 
  depth: number, 
  radius = 0.12, 
  bevelSegments = 3
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w * 0.9, h * 0.9);

  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);

  const extrudeSettings = {
    steps: 1,
    depth: Math.max(0.01, depth - r * 2),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: bevelSegments,
  };

  const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geom.center();
  return geom;
}

export function buildProceduralAvatar(config: AvatarConfig): AvatarNode {
  const group = new THREE.Group();
  group.name = `avatar_${config.name}`;

  // Root pivot sits on ground (y = 0)
  const SCALE = 0.45;
  const mainRig = new THREE.Group();
  mainRig.scale.set(SCALE, SCALE, SCALE);
  group.add(mainRig);

  // Materials (varied roughness/metalness for crisp game-character read)
  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.skinColor),
    roughness: 0.42,
    metalness: 0.02,
  });

  const torsoMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.torsoColor),
    roughness: 0.58,
    metalness: 0.08,
  });

  const leftArmMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.leftArmColor),
    roughness: 0.58,
    metalness: 0.08,
  });

  const rightArmMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.rightArmColor),
    roughness: 0.58,
    metalness: 0.08,
  });

  const leftLegMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.leftLegColor),
    roughness: 0.68,
    metalness: 0.04,
  });

  const rightLegMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.rightLegColor),
    roughness: 0.68,
    metalness: 0.04,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.08,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.5,
    metalness: 0.15,
  });

  const metalAccentMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.88,
    roughness: 0.18,
  });

  // 1. TORSO (Centered at y = 3.0) — stylish modern gamer streetwear hoodie (zero uniform/badge vibe!)
  const torsoGeom = createBeveledBoxGeometry(1.94, 1.94, 0.98, 0.18, 4);
  const torso = new THREE.Mesh(torsoGeom, torsoMat);
  torso.position.set(0, 3.0, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  mainRig.add(torso);

  const hoodieAccentMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.12,
  });

  // Soft crew/hoodie collar ribbing matching torso color
  const collarGeom = new THREE.TorusGeometry(0.4, 0.11, 10, 24);
  const collar = new THREE.Mesh(collarGeom, torsoMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.94, 0.02);
  torso.add(collar);

  // Relaxed folded hood draped behind upper shoulders
  const hoodGeom = createBeveledBoxGeometry(1.36, 0.42, 0.56, 0.16, 3);
  const hood = new THREE.Mesh(hoodGeom, torsoMat);
  hood.position.set(0, 0.84, -0.44);
  hood.rotation.x = -0.22;
  hood.castShadow = true;
  torso.add(hood);

  // Twin hoodie drawstring cords in front
  const cordGeom = new THREE.CylinderGeometry(0.032, 0.032, 0.54, 8);
  const agletGeom = new THREE.CylinderGeometry(0.04, 0.04, 0.08, 8);
  for (const side of [-1, 1]) {
    const cord = new THREE.Mesh(cordGeom, trimMat);
    cord.position.set(side * 0.14, 0.62, 0.51);
    cord.rotation.z = side * -0.06;
    torso.add(cord);

    const aglet = new THREE.Mesh(agletGeom, darkTrimMat);
    aglet.position.set(side * 0.155, 0.33, 0.51);
    torso.add(aglet);
  }

  // Sleek sporty chest accent bar (cyber streetwear stripe)
  const stripeGeom = createBeveledBoxGeometry(1.96, 0.2, 1.01, 0.05, 2);
  const chestStripe = new THREE.Mesh(stripeGeom, trimMat);
  chestStripe.position.set(0, 0.12, 0);
  torso.add(chestStripe);

  const thinAccentGeom = createBeveledBoxGeometry(1.98, 0.07, 1.02, 0.03, 2);
  const thinAccent = new THREE.Mesh(thinAccentGeom, hoodieAccentMat);
  thinAccent.position.set(0, -0.02, 0);
  torso.add(thinAccent);

  // Front hoodie kangaroo pocket
  const pocketGeom = createBeveledBoxGeometry(1.24, 0.5, 0.12, 0.1, 2);
  const pocket = new THREE.Mesh(pocketGeom, torsoMat);
  pocket.position.set(0, -0.42, 0.48);
  torso.add(pocket);

  // Clean athletic ribbed hoodie hem (no duty belt or brass buckle!)
  const hemGeom = createBeveledBoxGeometry(1.98, 0.2, 1.02, 0.07, 2);
  const hem = new THREE.Mesh(hemGeom, torsoMat);
  hem.position.set(0, -0.88, 0);
  torso.add(hem);

  // 2. HEAD (Centered at y = 4.62) — smooth sculpted character head + front curved face plate
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 4.62, 0);
  mainRig.add(headGroup);

  // Cylindrical neck joining torso and head cleanly
  const neckGeom = new THREE.CylinderGeometry(0.28, 0.32, 0.38, 16);
  const neck = new THREE.Mesh(neckGeom, skinMat);
  neck.position.set(0, -0.62, 0);
  neck.castShadow = true;
  headGroup.add(neck);

  // Smooth rounded LatheGeometry head (straight mid-band from y=-0.30..+0.32 for distortion-free face overlay)
  const headProfile = [
    new THREE.Vector2(0.0, -0.61),
    new THREE.Vector2(0.32, -0.59),
    new THREE.Vector2(0.51, -0.47),
    new THREE.Vector2(0.605, -0.31),
    new THREE.Vector2(0.615, -0.22),
    new THREE.Vector2(0.615, 0.0),
    new THREE.Vector2(0.615, 0.24),
    new THREE.Vector2(0.605, 0.33),
    new THREE.Vector2(0.51, 0.49),
    new THREE.Vector2(0.32, 0.6),
    new THREE.Vector2(0.0, 0.625),
  ];
  const headGeom = new THREE.LatheGeometry(headProfile, 32);
  const head = new THREE.Mesh(headGeom, skinMat);
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // Sculpted side ears
  const earGeom = new THREE.SphereGeometry(0.16, 12, 12);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeom, skinMat);
    ear.scale.set(0.55, 1.0, 0.82);
    ear.position.set(side * 0.61, -0.02, -0.02);
    ear.castShadow = true;
    headGroup.add(ear);
  }

  // Dedicated front curved face plate (+Z) with crisp SRGB CanvasTexture (zero UV scrambling!)
  const faceTex = createFaceTexture(config.face);
  const faceOverlayGeom = new THREE.CylinderGeometry(
    0.621,
    0.621,
    0.62,
    24,
    1,
    true,
    -0.76,
    1.52
  );
  const faceOverlayMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.28,
    metalness: 0.02,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const faceOverlay = new THREE.Mesh(faceOverlayGeom, faceOverlayMat);
  faceOverlay.position.set(0, 0.01, 0);
  faceOverlay.renderOrder = 2;
  headGroup.add(faceOverlay);

  // 3. ARMS (sleeved upper/forearm + wrist cuff + distinct skin-toned hands)
  const sleeveGeom = createBeveledBoxGeometry(0.78, 1.44, 0.78, 0.14, 3);
  const shoulderSphereGeom = new THREE.SphereGeometry(0.44, 16, 16);
  const cuffGeom = new THREE.CylinderGeometry(0.41, 0.41, 0.14, 16);
  const handGeom = createBeveledBoxGeometry(0.64, 0.44, 0.64, 0.16, 3);

  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(-1.38, 3.74, 0);
  mainRig.add(leftArmGroup);

  const leftShoulder = new THREE.Mesh(shoulderSphereGeom, leftArmMat);
  leftArmGroup.add(leftShoulder);

  const leftArm = new THREE.Mesh(sleeveGeom, leftArmMat);
  leftArm.position.set(0, -0.72, 0);
  leftArm.castShadow = true;
  leftArmGroup.add(leftArm);

  const leftCuff = new THREE.Mesh(cuffGeom, trimMat);
  leftCuff.position.set(0, -1.44, 0);
  leftArmGroup.add(leftCuff);

  const leftHand = new THREE.Mesh(handGeom, skinMat);
  leftHand.position.set(0, -1.7, 0);
  leftHand.castShadow = true;
  leftArmGroup.add(leftHand);

  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(1.38, 3.74, 0);
  mainRig.add(rightArmGroup);

  const rightShoulder = new THREE.Mesh(shoulderSphereGeom, rightArmMat);
  rightArmGroup.add(rightShoulder);

  const rightArm = new THREE.Mesh(sleeveGeom, rightArmMat);
  rightArm.position.set(0, -0.72, 0);
  rightArm.castShadow = true;
  rightArmGroup.add(rightArm);

  const rightCuff = new THREE.Mesh(cuffGeom, trimMat);
  rightCuff.position.set(0, -1.44, 0);
  rightArmGroup.add(rightCuff);

  const rightHand = new THREE.Mesh(handGeom, skinMat);
  rightHand.position.set(0, -1.7, 0);
  rightHand.castShadow = true;
  rightArmGroup.add(rightHand);

  // 4. HELD TOOL SOCKET (anchored inside right hand)
  const heldToolGroup = new THREE.Group();
  heldToolGroup.position.set(0, -1.7, 0.36);
  rightArmGroup.add(heldToolGroup);

  // 5. LEGS (pants + cuff + stylized 2-tone sneakers grounded at y = 0.0)
  const legGeom = createBeveledBoxGeometry(0.84, 1.62, 0.84, 0.14, 3);
  const hipSphereGeom = new THREE.SphereGeometry(0.43, 16, 16);
  const shoeUpperGeom = createBeveledBoxGeometry(0.88, 0.28, 1.14, 0.1, 3);
  const shoeSoleGeom = createBeveledBoxGeometry(0.92, 0.14, 1.2, 0.05, 2);

  const leftLegGroup = new THREE.Group();
  leftLegGroup.position.set(-0.5, 2.0, 0);
  mainRig.add(leftLegGroup);

  const leftHip = new THREE.Mesh(hipSphereGeom, leftLegMat);
  leftLegGroup.add(leftHip);

  const leftLeg = new THREE.Mesh(legGeom, leftLegMat);
  leftLeg.position.set(0, -0.81, 0);
  leftLeg.castShadow = true;
  leftLegGroup.add(leftLeg);

  const leftShoeUpper = new THREE.Mesh(shoeUpperGeom, darkTrimMat);
  leftShoeUpper.position.set(0, -1.74, 0.08);
  leftShoeUpper.castShadow = true;
  leftLegGroup.add(leftShoeUpper);

  const leftShoeSole = new THREE.Mesh(shoeSoleGeom, trimMat);
  leftShoeSole.position.set(0, -1.93, 0.08);
  leftLegGroup.add(leftShoeSole);

  const rightLegGroup = new THREE.Group();
  rightLegGroup.position.set(0.5, 2.0, 0);
  mainRig.add(rightLegGroup);

  const rightHip = new THREE.Mesh(hipSphereGeom, rightLegMat);
  rightLegGroup.add(rightHip);

  const rightLeg = new THREE.Mesh(legGeom, rightLegMat);
  rightLeg.position.set(0, -0.81, 0);
  rightLeg.castShadow = true;
  rightLegGroup.add(rightLeg);

  const rightShoeUpper = new THREE.Mesh(shoeUpperGeom, darkTrimMat);
  rightShoeUpper.position.set(0, -1.74, 0.08);
  rightShoeUpper.castShadow = true;
  rightLegGroup.add(rightShoeUpper);

  const rightShoeSole = new THREE.Mesh(shoeSoleGeom, trimMat);
  rightShoeSole.position.set(0, -1.93, 0.08);
  rightLegGroup.add(rightShoeSole);

  // 6. ACCESSORIES & HATS GROUP
  const hatGroup = new THREE.Group();
  headGroup.add(hatGroup);
  renderHat(hatGroup, config.hat);

  // 7. BACK ITEM GROUP
  const backItemGroup = new THREE.Group();
  backItemGroup.position.set(0, 0, -0.55);
  torso.add(backItemGroup);
  renderBackItem(backItemGroup, config.backItem);

  // 8. AURA GROUP
  const auraGroup = new THREE.Group();
  mainRig.add(auraGroup);
  renderAura(auraGroup, config.aura);

  // Contact shadow
  const contactShadowGeom = new THREE.PlaneGeometry(1.8, 1.8);
  const contactShadowCanvas = document.createElement('canvas');
  contactShadowCanvas.width = 64;
  contactShadowCanvas.height = 64;
  const csCtx = contactShadowCanvas.getContext('2d')!;
  const csGrad = csCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  csGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  csGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 64, 64);
  const csTex = new THREE.CanvasTexture(contactShadowCanvas);
  const csMat = new THREE.MeshBasicMaterial({
    map: csTex,
    transparent: true,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(contactShadowGeom, csMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  group.add(contactShadow);

  // Tool 3D Models
  const setHeldTool = (tool: string) => {
    disposeHierarchy(heldToolGroup);
    while (heldToolGroup.children.length > 0) {
      heldToolGroup.remove(heldToolGroup.children[0]);
    }
    if (tool === 'hands' || !tool) return;

    if (tool === 'laser_blaster') {
      const gunGroup = new THREE.Group();
      gunGroup.rotation.x = Math.PI / 2;

      const bodyGeom = new THREE.BoxGeometry(0.3, 1.2, 0.4);
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 });
      const body = new THREE.Mesh(bodyGeom, bodyMat);
      gunGroup.add(body);

      const barrelGeom = new THREE.CylinderGeometry(0.12, 0.12, 0.8, 8);
      const barrelMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.5,
      });
      const barrel = new THREE.Mesh(barrelGeom, barrelMat);
      barrel.position.set(0, 0.8, 0.1);
      gunGroup.add(barrel);

      const gripGeom = new THREE.BoxGeometry(0.24, 0.5, 0.3);
      const gripMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
      const grip = new THREE.Mesh(gripGeom, gripMat);
      grip.position.set(0, -0.4, -0.2);
      gunGroup.add(grip);

      heldToolGroup.add(gunGroup);
    } else if (tool === 'gravity_gun') {
      const gravGroup = new THREE.Group();
      gravGroup.rotation.x = Math.PI / 2;

      const baseGeom = new THREE.CylinderGeometry(0.25, 0.3, 1.1, 8);
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.2 });
      const base = new THREE.Mesh(baseGeom, baseMat);
      gravGroup.add(base);

      const coreGeom = new THREE.SphereGeometry(0.28, 12, 12);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 1.8,
      });
      const core = new THREE.Mesh(coreGeom, coreMat);
      core.position.set(0, 0.6, 0);
      gravGroup.add(core);

      heldToolGroup.add(gravGroup);
    } else if (tool === 'builder_wand') {
      const wandGroup = new THREE.Group();
      wandGroup.rotation.x = Math.PI / 2;

      const shaftGeom = new THREE.CylinderGeometry(0.08, 0.1, 1.4, 8);
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.15 });
      const shaft = new THREE.Mesh(shaftGeom, goldMat);
      wandGroup.add(shaft);

      const starGeom = new THREE.OctahedronGeometry(0.3);
      const starMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.8,
      });
      const star = new THREE.Mesh(starGeom, starMat);
      star.position.set(0, 0.8, 0);
      wandGroup.add(star);

      heldToolGroup.add(wandGroup);
    }
  };

  let animClock = 0;

  // Polished Smooth Animation Rigging
  const animate = (
    delta: number,
    speed: number,
    isGrounded: boolean,
    emote: AvatarEmote,
    activeTool: string = 'hands'
  ) => {
    animClock += delta * 7.5;

    // Reset default rotations
    leftArmGroup.rotation.set(0, 0, 0);
    rightArmGroup.rotation.set(0, 0, 0);
    leftLegGroup.rotation.set(0, 0, 0);
    rightLegGroup.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);
    torso.position.y = 3.0;
    torso.rotation.set(0, 0, 0);

    const hasWeapon = activeTool === 'laser_blaster' || activeTool === 'gravity_gun';
    const hasWand = activeTool === 'builder_wand';

    // In-Air / Jump Pose
    if (!isGrounded) {
      if (hasWeapon) {
        rightArmGroup.rotation.x = -Math.PI * 0.48;
        leftArmGroup.rotation.x = -Math.PI * 0.65;
        leftArmGroup.rotation.z = -0.2;
      } else {
        leftArmGroup.rotation.x = -Math.PI * 0.75;
        rightArmGroup.rotation.x = -Math.PI * 0.75;
        leftArmGroup.rotation.z = 0.25;
        rightArmGroup.rotation.z = -0.25;
      }
      leftLegGroup.rotation.x = 0.45;
      rightLegGroup.rotation.x = -0.3;
      torso.position.y = 3.15;
      return;
    }

    // Check if player is actively performing an emote
    const isEmoting = emote !== 'idle';
    // Character strictly stops walk animations when not moving!
    const isMoving = speed > 0.25;

    // Walking / Running Cycle (Only if moving and not dancing!)
    if (isMoving && (!isEmoting || emote === 'walk')) {
      const stepFreq = Math.min(18, speed * 1.8);
      const walkCycle = Math.sin(animClock * (stepFreq / 7.5));
      const hipRoll = Math.cos(animClock * (stepFreq / 7.5)) * 0.08;
      const verticalBob = Math.abs(Math.sin(animClock * (stepFreq / 7.5))) * 0.2;

      torso.position.y = 3.0 + verticalBob;
      torso.rotation.y = hipRoll;
      torso.rotation.z = -hipRoll * 0.5;

      // Legs swing naturally in opposition
      leftLegGroup.rotation.x = -walkCycle * 0.85;
      rightLegGroup.rotation.x = walkCycle * 0.85;

      // Arms swing
      if (hasWeapon) {
        rightArmGroup.rotation.x = -Math.PI * 0.48;
        rightArmGroup.rotation.y = -0.15;
        leftArmGroup.rotation.x = walkCycle * 0.65;
      } else if (hasWand) {
        rightArmGroup.rotation.x = -Math.PI * 0.6;
        leftArmGroup.rotation.x = walkCycle * 0.7;
      } else {
        leftArmGroup.rotation.x = walkCycle * 0.85;
        rightArmGroup.rotation.x = -walkCycle * 0.85;
        leftArmGroup.rotation.z = 0.1;
        rightArmGroup.rotation.z = -0.1;
      }

      headGroup.rotation.y = -hipRoll * 0.5;
      return;
    }

    // When NOT moving: Legs are strictly straight, no walk bob!
    leftLegGroup.rotation.set(0, 0, 0);
    rightLegGroup.rotation.set(0, 0, 0);

    // Emotes & Active Dancing
    switch (emote) {
      case 'dance_default': {
        const beat = animClock * 2.2;
        const hop = Math.abs(Math.sin(beat)) * 0.45;
        const sway = Math.sin(beat * 0.5) * 0.35;
        torso.position.y = 3.0 + hop;
        torso.rotation.y = sway;
        torso.rotation.z = -sway * 0.3;

        // Energetic pumping arms!
        leftArmGroup.rotation.x = -Math.PI * 0.6 + Math.sin(beat) * 0.7;
        rightArmGroup.rotation.x = -Math.PI * 0.6 - Math.sin(beat) * 0.7;
        leftArmGroup.rotation.z = 0.4 + Math.cos(beat) * 0.3;
        rightArmGroup.rotation.z = -0.4 - Math.cos(beat) * 0.3;

        leftLegGroup.rotation.x = Math.sin(beat) * 0.25;
        rightLegGroup.rotation.x = -Math.sin(beat) * 0.25;
        headGroup.rotation.y = sway * 0.5;
        break;
      }

      case 'dance_floss': {
        const flossBeat = animClock * 2.8;
        const flossPhase = Math.sin(flossBeat);
        const hipTilt = Math.sin(flossBeat) * 0.4;
        torso.rotation.z = hipTilt * 0.4;
        torso.rotation.y = -hipTilt * 0.3;
        torso.position.y = 3.0 + Math.abs(Math.sin(flossBeat * 2)) * 0.1;

        // Floss arms swinging left and right in unison!
        leftArmGroup.rotation.x = flossPhase * 0.7;
        rightArmGroup.rotation.x = flossPhase * 0.7;
        leftArmGroup.rotation.z = flossPhase * 0.65;
        rightArmGroup.rotation.z = flossPhase * 0.65;
        break;
      }

      case 'wave': {
        rightArmGroup.rotation.x = -Math.PI * 0.75;
        rightArmGroup.rotation.z = -0.3;
        rightArmGroup.rotation.y = Math.sin(animClock * 3.5) * 0.6;
        torso.rotation.y = -0.15;
        headGroup.rotation.y = 0.25;
        break;
      }

      case 'cheer': {
        const jumpHop = Math.abs(Math.sin(animClock * 2.2)) * 0.5;
        torso.position.y = 3.0 + jumpHop;
        leftArmGroup.rotation.x = -Math.PI * 0.85 + Math.sin(animClock * 2.5) * 0.3;
        rightArmGroup.rotation.x = -Math.PI * 0.85 - Math.sin(animClock * 2.5) * 0.3;
        leftArmGroup.rotation.z = 0.35;
        rightArmGroup.rotation.z = -0.35;
        break;
      }

      case 'backflip': {
        const flipTime = (animClock * 1.8) % (Math.PI * 2);
        torso.rotation.x = flipTime;
        torso.position.y = 3.0 + Math.sin(flipTime * 0.5) * 1.2;
        leftArmGroup.rotation.x = -Math.PI * 0.8;
        rightArmGroup.rotation.x = -Math.PI * 0.8;
        leftLegGroup.rotation.x = 0.4;
        rightLegGroup.rotation.x = 0.4;
        break;
      }

      case 'idle':
      default: {
        // Natural relaxed breathing & slight idle sway (NO limb walking!)
        const breath = Math.sin(animClock * 0.4) * 0.05;
        torso.position.y = 3.0 + breath;

        if (hasWeapon) {
          rightArmGroup.rotation.x = -Math.PI * 0.48;
          rightArmGroup.rotation.y = -0.1;
          leftArmGroup.rotation.z = 0.08 + breath * 0.5;
        } else if (hasWand) {
          rightArmGroup.rotation.x = -Math.PI * 0.6;
          leftArmGroup.rotation.z = 0.08 + breath * 0.5;
        } else {
          leftArmGroup.rotation.z = 0.08 + breath * 0.5;
          rightArmGroup.rotation.z = -0.08 - breath * 0.5;
        }

        headGroup.rotation.y = Math.sin(animClock * 0.25) * 0.08;
        break;
      }
    }
  };

  const updateConfig = (newConfig: AvatarConfig) => {
    skinMat.color.set(newConfig.skinColor);
    torsoMat.color.set(newConfig.torsoColor);
    leftArmMat.color.set(newConfig.leftArmColor);
    rightArmMat.color.set(newConfig.rightArmColor);
    leftLegMat.color.set(newConfig.leftLegColor);
    rightLegMat.color.set(newConfig.rightLegColor);

    const newFaceTex = createFaceTexture(newConfig.face);
    faceOverlayMat.map = newFaceTex;
    faceOverlayMat.needsUpdate = true;

    renderHat(hatGroup, newConfig.hat);
    renderBackItem(backItemGroup, newConfig.backItem);
    renderAura(auraGroup, newConfig.aura);
  };

  const cleanup = () => {
    torsoGeom.dispose();
    collarGeom.dispose();
    hoodGeom.dispose();
    cordGeom.dispose();
    agletGeom.dispose();
    stripeGeom.dispose();
    thinAccentGeom.dispose();
    pocketGeom.dispose();
    hemGeom.dispose();
    neckGeom.dispose();
    headGeom.dispose();
    earGeom.dispose();
    faceOverlayGeom.dispose();
    sleeveGeom.dispose();
    shoulderSphereGeom.dispose();
    cuffGeom.dispose();
    handGeom.dispose();
    legGeom.dispose();
    hipSphereGeom.dispose();
    shoeUpperGeom.dispose();
    shoeSoleGeom.dispose();
    contactShadowGeom.dispose();
    skinMat.dispose();
    torsoMat.dispose();
    hoodieAccentMat.dispose();
    leftArmMat.dispose();
    rightArmMat.dispose();
    leftLegMat.dispose();
    rightLegMat.dispose();
    trimMat.dispose();
    darkTrimMat.dispose();
    metalAccentMat.dispose();
    faceOverlayMat.dispose();
    csMat.dispose();
    csTex.dispose();
    disposeHierarchy(hatGroup);
    disposeHierarchy(backItemGroup);
    disposeHierarchy(auraGroup);
  };

  return {
    group,
    parts: {
      torso,
      head,
      headGroup,
      leftArmGroup,
      rightArmGroup,
      leftArm,
      rightArm,
      leftLegGroup,
      rightLegGroup,
      leftLeg,
      rightLeg,
      hatGroup,
      backItemGroup,
      auraGroup,
      heldToolGroup,
    },
    animate,
    updateConfig,
    setHeldTool,
    cleanup,
  };
}

function disposeHierarchy(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    }
  });
}

function renderHat(target: THREE.Group, hat: AvatarHat) {
  disposeHierarchy(target);
  while (target.children.length > 0) {
    target.remove(target.children[0]);
  }
  if (hat === 'none') return;

  switch (hat) {
    case 'dominus_hood': {
      const hoodGeom = new THREE.SphereGeometry(0.85, 16, 16);
      const hoodMat = new THREE.MeshStandardMaterial({
        color: 0x18181b,
        roughness: 0.8,
        metalness: 0.1,
      });
      const hood = new THREE.Mesh(hoodGeom, hoodMat);
      hood.scale.set(1.1, 1.2, 1.15);
      hood.position.set(0, 0.2, 0);
      target.add(hood);

      for (const side of [-1, 1]) {
        const hornGeom = new THREE.ConeGeometry(0.18, 0.9, 8);
        const hornMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          metalness: 0.9,
          roughness: 0.2,
        });
        const horn = new THREE.Mesh(hornGeom, hornMat);
        horn.position.set(side * 0.8, 0.6, -0.1);
        horn.rotation.z = side * -0.6;
        horn.rotation.x = -0.3;
        target.add(horn);
      }
      break;
    }

    case 'valkyrie_helm': {
      const helmGeom = new THREE.CylinderGeometry(0.7, 0.75, 0.6, 16);
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.95,
        roughness: 0.15,
      });
      const helm = new THREE.Mesh(helmGeom, goldMat);
      helm.position.set(0, 0.45, 0);
      target.add(helm);

      for (const side of [-1, 1]) {
        const wingGeom = new THREE.BoxGeometry(0.1, 0.8, 0.4);
        const wingMat = new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          roughness: 0.3,
        });
        const wing = new THREE.Mesh(wingGeom, wingMat);
        wing.position.set(side * 0.8, 0.8, -0.1);
        wing.rotation.z = side * -0.5;
        target.add(wing);
      }
      break;
    }

    case 'neon_tophat': {
      const brimGeom = new THREE.CylinderGeometry(1.0, 1.0, 0.1, 24);
      const blackMat = new THREE.MeshStandardMaterial({
        color: 0x09090b,
        roughness: 0.3,
        metalness: 0.3,
      });
      const brim = new THREE.Mesh(brimGeom, blackMat);
      brim.position.set(0, 0.65, 0);
      target.add(brim);

      const crownGeom = new THREE.CylinderGeometry(0.65, 0.7, 0.9, 24);
      const crown = new THREE.Mesh(crownGeom, blackMat);
      crown.position.set(0, 1.15, 0);
      target.add(crown);

      const ringGeom = new THREE.CylinderGeometry(0.68, 0.69, 0.18, 24);
      const neonMat = new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x0891b2,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      });
      const ring = new THREE.Mesh(ringGeom, neonMat);
      ring.position.set(0, 0.78, 0);
      target.add(ring);
      break;
    }

    case 'cat_ears': {
      for (const side of [-1, 1]) {
        const earGeom = new THREE.ConeGeometry(0.28, 0.5, 4);
        const earMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.6,
        });
        const ear = new THREE.Mesh(earGeom, earMat);
        ear.position.set(side * 0.5, 0.85, 0);
        ear.rotation.y = Math.PI / 4;
        ear.rotation.z = side * -0.3;
        target.add(ear);

        const innerGeom = new THREE.ConeGeometry(0.18, 0.38, 4);
        const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e });
        const inner = new THREE.Mesh(innerGeom, pinkMat);
        inner.position.set(side * 0.5, 0.82, 0.08);
        inner.rotation.y = Math.PI / 4;
        inner.rotation.z = side * -0.3;
        target.add(inner);
      }
      break;
    }

    case 'astro_helmet': {
      const helmetGeom = new THREE.SphereGeometry(0.9, 16, 16);
      const whiteMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        metalness: 0.3,
        roughness: 0.2,
      });
      const helmet = new THREE.Mesh(helmetGeom, whiteMat);
      helmet.position.set(0, 0.25, 0);
      target.add(helmet);

      const visorGeom = new THREE.SphereGeometry(0.7, 16, 16, 0, Math.PI, 0, Math.PI * 0.7);
      const visorMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.98,
        roughness: 0.05,
      });
      const visor = new THREE.Mesh(visorGeom, visorMat);
      visor.rotation.x = -Math.PI * 0.5;
      visor.position.set(0, 0.25, 0.3);
      target.add(visor);
      break;
    }

    case 'golden_crown': {
      const baseGeom = new THREE.CylinderGeometry(0.7, 0.65, 0.25, 16);
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.9,
        roughness: 0.15,
      });
      const base = new THREE.Mesh(baseGeom, goldMat);
      base.position.set(0, 0.75, 0);
      target.add(base);

      for (let i = 0; i < 5; i++) {
        const spikeGeom = new THREE.ConeGeometry(0.14, 0.45, 6);
        const spike = new THREE.Mesh(spikeGeom, goldMat);
        const angle = (i / 5) * Math.PI * 2;
        spike.position.set(Math.cos(angle) * 0.65, 1.05, Math.sin(angle) * 0.65);
        target.add(spike);

        if (i === 0 || i === 1) {
          const gemGeom = new THREE.SphereGeometry(0.08, 8, 8);
          const gemMat = new THREE.MeshStandardMaterial({
            color: i === 0 ? 0xef4444 : 0x10b981,
            metalness: 0.3,
            roughness: 0.1,
          });
          const gem = new THREE.Mesh(gemGeom, gemMat);
          gem.position.set(Math.cos(angle) * 0.72, 0.78, Math.sin(angle) * 0.72);
          target.add(gem);
        }
      }
      break;
    }

    case 'ninja_headband': {
      const bandGeom = new THREE.CylinderGeometry(0.68, 0.68, 0.2, 16);
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
      const band = new THREE.Mesh(bandGeom, redMat);
      band.position.set(0, 0.3, 0);
      target.add(band);

      const plateGeom = new THREE.BoxGeometry(0.45, 0.14, 0.05);
      const plateMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
      const plate = new THREE.Mesh(plateGeom, plateMat);
      plate.position.set(0, 0.3, 0.69);
      target.add(plate);
      break;
    }

    case 'ugc_golden_dominus_supreme': {
      const hoodGeom = new THREE.SphereGeometry(0.9, 16, 16);
      const goldHoodMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.95,
        roughness: 0.15,
      });
      const hood = new THREE.Mesh(hoodGeom, goldHoodMat);
      hood.scale.set(1.15, 1.25, 1.2);
      hood.position.set(0, 0.25, 0);
      target.add(hood);

      for (const side of [-1, 1]) {
        const featherGeom = new THREE.ConeGeometry(0.2, 1.1, 8);
        const purpleMat = new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0x7e22ce,
          emissiveIntensity: 1.2,
          roughness: 0.2,
        });
        const feather = new THREE.Mesh(featherGeom, purpleMat);
        feather.position.set(side * 0.85, 0.75, -0.1);
        feather.rotation.z = side * -0.65;
        target.add(feather);
      }
      break;
    }

    case 'ugc_valkyrie_light': {
      const helmGeom = new THREE.CylinderGeometry(0.72, 0.78, 0.7, 16);
      const platMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.8, roughness: 0.2 });
      const helm = new THREE.Mesh(helmGeom, platMat);
      helm.position.set(0, 0.48, 0);
      target.add(helm);

      for (const side of [-1, 1]) {
        const wingGeom = new THREE.BoxGeometry(0.12, 1.1, 0.5);
        const cyanWingMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 1.5,
          transparent: true,
          opacity: 0.9,
        });
        const wing = new THREE.Mesh(wingGeom, cyanWingMat);
        wing.position.set(side * 0.85, 0.95, -0.1);
        wing.rotation.z = side * -0.55;
        target.add(wing);
      }
      break;
    }

    case 'ugc_cosmic_halo': {
      const haloGeom = new THREE.TorusGeometry(0.85, 0.08, 16, 32);
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 2.2,
        roughness: 0.1,
      });
      const halo = new THREE.Mesh(haloGeom, haloMat);
      halo.position.set(0, 1.35, 0);
      halo.rotation.x = Math.PI / 2;
      target.add(halo);
      break;
    }

    case 'ugc_celestial_crown': {
      const crownGeom = new THREE.CylinderGeometry(0.78, 0.65, 0.5, 16);
      const diamondMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.0,
        metalness: 0.9,
        roughness: 0.1,
      });
      const crown = new THREE.Mesh(crownGeom, diamondMat);
      crown.position.set(0, 0.8, 0);
      target.add(crown);
      break;
    }

    case 'lim_neon_fedora': {
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.15, 0.08, 24),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
      );
      brim.position.set(0, 0.62, 0);
      target.add(brim);

      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.72, 0.65, 24),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
      );
      top.position.set(0, 0.98, 0);
      target.add(top);

      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.71, 0.72, 0.14, 24),
        new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 1.5 })
      );
      stripe.position.set(0, 0.73, 0);
      target.add(stripe);
      break;
    }

    case 'lim_plasma_horns': {
      const hornMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 1.4,
      });
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.0, 10), hornMat);
        horn.position.set(side * 0.68, 0.95, 0);
        horn.rotation.z = side * -0.45;
        target.add(horn);
      }
      break;
    }

    case 'lim_void_crown': {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.68, 0.32, 16),
        new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.8, roughness: 0.2 })
      );
      base.position.set(0, 0.75, 0);
      target.add(base);
      const shardMat = new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 1.5,
      });
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), shardMat);
        shard.position.set(Math.cos(angle) * 0.68, 1.15, Math.sin(angle) * 0.68);
        target.add(shard);
      }
      break;
    }

    case 'lim_cyber_samurai': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.82, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.2 })
      );
      dome.position.set(0, 0.3, 0);
      target.add(dome);
      const crest = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.08, 8, 16, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 1.1 })
      );
      crest.position.set(0, 0.95, 0.55);
      crest.rotation.z = Math.PI;
      target.add(crest);
      break;
    }

    case 'lim_star_halo': {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.82, 0.07, 12, 32),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.8 })
      );
      halo.position.set(0, 1.32, 0);
      halo.rotation.x = Math.PI / 2;
      target.add(halo);
      for (const side of [-1, 1]) {
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.22),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 1.8 })
        );
        star.position.set(side * 0.88, 1.32, 0);
        target.add(star);
      }
      break;
    }

    case 'lim_emerald_hood': {
      const hood = new THREE.Mesh(
        new THREE.SphereGeometry(0.88, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.65 })
      );
      hood.scale.set(1.12, 1.2, 1.15);
      hood.position.set(0, 0.2, 0);
      target.add(hood);
      break;
    }
  }
}

function renderBackItem(target: THREE.Group, item: AvatarBackItem) {
  disposeHierarchy(target);
  while (target.children.length > 0) {
    target.remove(target.children[0]);
  }
  if (item === 'none') return;

  switch (item) {
    case 'cyber_wings': {
      for (const side of [-1, 1]) {
        const wingGroup = new THREE.Group();
        wingGroup.position.set(side * 0.6, 0.4, 0);
        wingGroup.rotation.y = side * 0.4;

        const bladeGeom = new THREE.BoxGeometry(1.6, 0.25, 0.08);
        const neonWingMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 1.2,
          transparent: true,
          opacity: 0.85,
        });
        const blade1 = new THREE.Mesh(bladeGeom, neonWingMat);
        blade1.position.set(side * 0.8, 0.3, 0);
        blade1.rotation.z = side * 0.35;
        wingGroup.add(blade1);

        const blade2 = new THREE.Mesh(bladeGeom, neonWingMat);
        blade2.position.set(side * 0.7, -0.15, 0);
        blade2.rotation.z = side * 0.15;
        wingGroup.add(blade2);

        target.add(wingGroup);
      }
      break;
    }

    case 'katana_scabbard': {
      const scabbardGeom = new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8);
      const scabbardMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.3 });
      const scabbard = new THREE.Mesh(scabbardGeom, scabbardMat);
      scabbard.position.set(0, 0.2, 0.08);
      scabbard.rotation.z = 0.65;
      target.add(scabbard);

      const hiltGeom = new THREE.CylinderGeometry(0.08, 0.08, 0.7, 8);
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
      const hilt = new THREE.Mesh(hiltGeom, goldMat);
      hilt.position.set(-0.85, 1.25, 0.08);
      hilt.rotation.z = 0.65;
      target.add(hilt);
      break;
    }

    case 'rocket_jetpack': {
      for (const side of [-1, 1]) {
        const canisterGeom = new THREE.CylinderGeometry(0.24, 0.24, 1.4, 16);
        const canisterMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
        const canister = new THREE.Mesh(canisterGeom, canisterMat);
        canister.position.set(side * 0.55, 0.2, 0.15);
        target.add(canister);

        const exhaustGeom = new THREE.ConeGeometry(0.26, 0.35, 16);
        const exhaustMat = new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 1.4,
        });
        const exhaust = new THREE.Mesh(exhaustGeom, exhaustMat);
        exhaust.position.set(side * 0.55, -0.65, 0.15);
        exhaust.rotation.x = Math.PI;
        target.add(exhaust);
      }
      break;
    }

    case 'neon_guitar': {
      const bodyGeom = new THREE.BoxGeometry(0.8, 1.2, 0.15);
      const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.5, roughness: 0.2 });
      const body = new THREE.Mesh(bodyGeom, redMat);
      body.position.set(0.3, 0, 0.1);
      body.rotation.z = -0.55;
      target.add(body);

      const neckGeom = new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8);
      const neckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
      const neck = new THREE.Mesh(neckGeom, neckMat);
      neck.position.set(-0.35, 0.7, 0.1);
      neck.rotation.z = -0.55;
      target.add(neck);
      break;
    }

    case 'star_cape': {
      const capeGeom = new THREE.PlaneGeometry(1.6, 2.2);
      const capeMat = new THREE.MeshStandardMaterial({
        color: 0x7e22ce,
        roughness: 0.8,
        side: THREE.DoubleSide,
      });
      const cape = new THREE.Mesh(capeGeom, capeMat);
      cape.position.set(0, -0.2, 0.15);
      cape.rotation.x = 0.12;
      target.add(cape);
      break;
    }

    case 'ugc_supreme_dragon_wings': {
      for (const side of [-1, 1]) {
        const wingGroup = new THREE.Group();
        wingGroup.position.set(side * 0.7, 0.6, 0.1);
        wingGroup.rotation.y = side * 0.35;

        for (let i = 0; i < 3; i++) {
          const sparGeom = new THREE.BoxGeometry(2.2 - i * 0.4, 0.22, 0.08);
          const dragonMat = new THREE.MeshStandardMaterial({
            color: i === 0 ? 0xfacc15 : i === 1 ? 0xef4444 : 0x8b5cf6,
            emissive: i === 0 ? 0xd97706 : i === 1 ? 0xb91c1c : 0x6d28d9,
            emissiveIntensity: 1.6,
          });
          const spar = new THREE.Mesh(sparGeom, dragonMat);
          spar.position.set(side * (1.1 - i * 0.2), 0.3 - i * 0.35, 0);
          spar.rotation.z = side * (0.45 - i * 0.2);
          wingGroup.add(spar);
        }
        target.add(wingGroup);
      }
      break;
    }

    case 'ugc_galaxy_star_cape': {
      const capeGeom = new THREE.PlaneGeometry(1.8, 2.5);
      const galaxyMat = new THREE.MeshStandardMaterial({
        color: 0x3b0764,
        emissive: 0x581c87,
        emissiveIntensity: 0.8,
        roughness: 0.4,
        side: THREE.DoubleSide,
      });
      const cape = new THREE.Mesh(capeGeom, galaxyMat);
      cape.position.set(0, -0.3, 0.18);
      cape.rotation.x = 0.14;
      target.add(cape);
      break;
    }

    case 'lim_angel_wings': {
      const featherMat = new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfacc15,
        emissiveIntensity: 0.8,
      });
      for (const side of [-1, 1]) {
        const wingGroup = new THREE.Group();
        wingGroup.position.set(side * 0.65, 0.5, 0.1);
        wingGroup.rotation.y = side * 0.3;
        for (let i = 0; i < 3; i++) {
          const feather = new THREE.Mesh(new THREE.BoxGeometry(2.0 - i * 0.35, 0.28, 0.08), featherMat);
          feather.position.set(side * (0.95 - i * 0.15), 0.35 - i * 0.36, 0);
          feather.rotation.z = side * (0.4 - i * 0.18);
          wingGroup.add(feather);
        }
        target.add(wingGroup);
      }
      break;
    }

    case 'lim_prism_cape': {
      const cape = new THREE.Mesh(
        new THREE.PlaneGeometry(1.8, 2.4),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x6366f1,
          emissiveIntensity: 0.7,
          side: THREE.DoubleSide,
        })
      );
      cape.position.set(0, -0.25, 0.18);
      cape.rotation.x = 0.14;
      target.add(cape);
      break;
    }

    case 'lim_cyber_katana': {
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xec4899,
        emissive: 0xdb2777,
        emissiveIntensity: 1.4,
      });
      for (const side of [-1, 1]) {
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 8), bladeMat);
        blade.position.set(0, 0.2, 0.1);
        blade.rotation.z = side * 0.65;
        target.add(blade);
      }
      break;
    }
  }
}

function renderAura(target: THREE.Group, aura: AvatarAura) {
  disposeHierarchy(target);
  while (target.children.length > 0) {
    target.remove(target.children[0]);
  }
  if (aura === 'none') return;

  const count = aura === 'supreme_prismatic' || aura === 'lim_galactic_orbit' ? 28 : 18;
  const geom = new THREE.SphereGeometry(aura === 'supreme_prismatic' || aura === 'lim_galactic_orbit' ? 0.16 : 0.12, 8, 8);

  let auraColor = 0x38bdf8;
  let emissiveColor = 0x0284c7;

  if (aura === 'fire' || aura === 'lim_phoenix_aura') {
    auraColor = 0xf97316;
    emissiveColor = 0xd97706;
  } else if (aura === 'neon_matrix') {
    auraColor = 0x10b981;
    emissiveColor = 0x059669;
  } else if (aura === 'cosmic_void') {
    auraColor = 0xa855f7;
    emissiveColor = 0x7e22ce;
  } else if (aura === 'rainbow_trail') {
    auraColor = 0xfacc15;
    emissiveColor = 0xeab308;
  } else if (aura === 'supreme_prismatic') {
    auraColor = 0xf43f5e;
    emissiveColor = 0xa855f7;
  } else if (aura === 'lim_galactic_orbit') {
    auraColor = 0x3b82f6;
    emissiveColor = 0x8b5cf6;
  }

  const mat = new THREE.MeshStandardMaterial({
    color: auraColor,
    emissive: emissiveColor,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });

  for (let i = 0; i < count; i++) {
    const orb = new THREE.Mesh(geom, mat);
    const angle = (i / count) * Math.PI * 2;
    const radius = 1.3 + (i % 4) * 0.25;
    const height = 0.4 + (i / count) * 3.8;
    orb.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    target.add(orb);
  }
}
