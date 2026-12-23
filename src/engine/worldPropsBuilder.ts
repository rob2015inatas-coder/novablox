/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { WorldObject } from '../types/game';
import {
  createArchitecturalNormalTexture,
  createArchitecturalPanelTexture,
  createArcadeScreenTexture,
  createBrushedMetalTexture,
  createChevronTrackTexture,
  createContactShadowTexture,
  createDanceFloorTexture,
  createGridTexture,
  createLavaTexture,
  createMarbleTexture,
  createPlushFabricTexture,
  createWaterRippleTexture,
  createWoodPlankTexture,
} from './proceduralTextures';

function tagSubtree(root: THREE.Object3D, obj: WorldObject) {
  const payload = { id: obj.id, type: obj.type, metadata: obj.metadata };
  root.userData = payload;
  root.traverse((child) => {
    if (!child.userData?.animRole) {
      child.userData = { ...child.userData, ...payload };
    } else {
      child.userData = { ...payload, ...child.userData };
    }
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
}

function addContactShadow(parent: THREE.Group, width: number, depth: number, yOffset: number) {
  const tex = createContactShadowTexture();
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.18, depth * 1.18), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = yOffset + 0.015;
  plane.renderOrder = 1;
  plane.userData = { noShadow: true };
  parent.add(plane);
}

function cloneRepeatedTexture(base: THREE.CanvasTexture, repX: number, repY: number): THREE.CanvasTexture {
  const rx = Math.max(1, Math.round(repX));
  const ry = Math.max(1, Math.round(repY));
  if (rx === 1 && ry === 1) return base;
  const cloned = base.clone();
  cloned.repeat.set(rx, ry);
  cloned.needsUpdate = true;
  return cloned;
}

function createSurfaceMaterial(obj: WorldObject, scaleHint?: [number, number]): THREE.MeshStandardMaterial {
  const baseColor = new THREE.Color(obj.color || '#3b82f6');
  const repX = scaleHint ? Math.max(1, scaleHint[0] / 4) : 1;
  const repY = scaleHint ? Math.max(1, scaleHint[1] / 4) : 1;

  if (obj.material === 'neon') {
    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.92,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 0.65,
      clearcoatRoughness: 0.12,
    });
  }
  if (obj.material === 'metal') {
    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      map: cloneRepeatedTexture(createBrushedMetalTexture(), repX, repY),
      metalness: 0.84,
      roughness: 0.22,
      clearcoat: 0.25,
      clearcoatRoughness: 0.2,
    });
  }
  if (obj.material === 'glass') {
    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.9,
      transparent: true,
      opacity: 0.56,
    });
  }
  if (obj.material === 'ice') {
    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      map: cloneRepeatedTexture(createWaterRippleTexture(), repX, repY),
      roughness: 0.09,
      metalness: 0.12,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.88,
    });
  }
  if (obj.material === 'wood') {
    return new THREE.MeshStandardMaterial({
      color: baseColor,
      map: cloneRepeatedTexture(createWoodPlankTexture(), repX, repY),
      roughness: 0.72,
      metalness: 0.04,
    });
  }
  if (obj.material === 'checker') {
    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      map: cloneRepeatedTexture(createGridTexture('#1e293b', '#38bdf8'), repX, repY),
      roughness: 0.28,
      metalness: 0.18,
      clearcoat: 0.35,
    });
  }

  // Smooth modern architectural surface (no Lego studs!)
  const isMarbleStyle =
    obj.metadata?.style === 'marble' ||
    (obj.name && /marble|lounge|plaza|terrace|fountain|club|sanctum|citadel/i.test(obj.name));

  if (isMarbleStyle) {
    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      map: cloneRepeatedTexture(createMarbleTexture(), repX, repY),
      roughness: 0.18,
      metalness: 0.06,
      clearcoat: 0.75,
      clearcoatRoughness: 0.1,
    });
  }

  return new THREE.MeshStandardMaterial({
    color: baseColor,
    map: cloneRepeatedTexture(createArchitecturalPanelTexture(), repX, repY),
    normalMap: cloneRepeatedTexture(createArchitecturalNormalTexture(), repX, repY),
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.36,
    metalness: 0.08,
  });
}

function makeRoundedSlab(w: number, h: number, d: number, radiusRatio = 0.18, segs = 3): THREE.BufferGeometry {
  const minDim = Math.min(w, h, d);
  const radius = Math.min(0.32, Math.max(0.03, minDim * radiusRatio));
  return new RoundedBoxGeometry(w, h, d, segs, radius);
}

/**
 * Builds a crisp, multi-part, non-blocky 3D object for every WorldObjectType
 */
export function buildWorldObject3D(obj: WorldObject): THREE.Group {
  const group = new THREE.Group();
  group.position.set(obj.position[0], obj.position[1], obj.position[2]);
  if (obj.rotation) {
    group.rotation.set(obj.rotation[0], obj.rotation[1], obj.rotation[2]);
  }

  const [w, h, d] = obj.size;
  const baseColor = new THREE.Color(obj.color || '#3b82f6');
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.72,
    roughness: 0.3,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.88,
    roughness: 0.22,
  });

  switch (obj.type) {
    case 'coin': {
      // Sculpted floating energy crystal + rotating gyro ring
      const radius = Math.max(0.45, Math.min(w, h, d) * 0.42);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(radius * 0.72, 0),
        new THREE.MeshPhysicalMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: 0.95,
          metalness: 0.35,
          roughness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
        })
      );
      crystal.scale.set(0.85, 1.25, 0.85);
      crystal.userData = { animRole: 'orb_crystal' };
      group.add(crystal);

      const gyroRing = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.98, Math.max(0.05, radius * 0.08), 10, 28),
        brassMat
      );
      gyroRing.rotation.x = Math.PI * 0.35;
      gyroRing.userData = { animRole: 'orb_ring' };
      group.add(gyroRing);

      const innerCore = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 0.28, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      group.add(innerCore);
      break;
    }

    case 'tree': {
      const isPalm = Boolean(obj.name && /palm|tropical|beach|yacht|lounge/i.test(obj.name));
      const height = Math.max(3.5, h);
      const barkMat = new THREE.MeshStandardMaterial({
        color: isPalm ? 0x92400e : 0x78350f,
        map: createWoodPlankTexture(),
        roughness: 0.88,
        metalness: 0.02,
      });

      if (isPalm) {
        // Curved segmented palm trunk + lush drooping frond arc leaves
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.25, height * 0.35, 0.12),
          new THREE.Vector3(0.42, height * 0.72, -0.08),
          new THREE.Vector3(0.18, height * 0.95, 0),
        ]);
        const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.24, 10, false), barkMat);
        group.add(trunk);

        const frondMat = new THREE.MeshStandardMaterial({
          color: baseColor,
          roughness: 0.55,
          metalness: 0.04,
          side: THREE.DoubleSide,
        });
        const crownPos = new THREE.Vector3(0.18, height * 0.95, 0);
        for (let i = 0; i < 6; i++) {
          const angle = (i / 6) * Math.PI * 2;
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 5), frondMat);
          frond.scale.set(1.2, 1, 0.18);
          frond.position.copy(crownPos).add(new THREE.Vector3(Math.cos(angle) * 0.85, -0.1, Math.sin(angle) * 0.85));
          frond.rotation.order = 'YXZ';
          frond.rotation.y = -angle + Math.PI / 2;
          frond.rotation.x = Math.PI * 0.38;
          group.add(frond);
        }
        // Coconuts cluster
        for (let c = 0; c < 3; c++) {
          const a = (c / 3) * Math.PI * 2;
          const nut = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), darkTrimMat);
          nut.position.set(crownPos.x + Math.cos(a) * 0.24, crownPos.y - 0.18, crownPos.z + Math.sin(a) * 0.24);
          group.add(nut);
        }
      } else {
        // Sculpted flared oak/pine trunk with root flare + layered foliage spheres
        const profile = [
          new THREE.Vector2(0.58, 0),
          new THREE.Vector2(0.36, 0.35),
          new THREE.Vector2(0.28, height * 0.42),
          new THREE.Vector2(0.22, height * 0.62),
        ];
        const trunk = new THREE.Mesh(new THREE.LatheGeometry(profile, 10), barkMat);
        group.add(trunk);

        const leafMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.65, metalness: 0.03 });
        const leafHighlightMat = new THREE.MeshStandardMaterial({
          color: baseColor.clone().offsetHSL(0.02, 0.05, 0.08),
          roughness: 0.62,
        });

        const clusters: [number, number, number, number, boolean][] = [
          [0, height * 0.72, 0, 1.35, false],
          [-0.75, height * 0.64, 0.45, 0.95, true],
          [0.78, height * 0.66, -0.38, 0.92, true],
          [0.15, height * 0.92, 0.15, 1.0, true],
        ];
        clusters.forEach(([cx, cy, cz, r, hi]) => {
          const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), hi ? leafHighlightMat : leafMat);
          sphere.position.set(cx, cy, cz);
          group.add(sphere);
        });
      }
      addContactShadow(group, 2.6, 2.6, 0);
      break;
    }

    case 'checkpoint': {
      // Sculpted octagonal beacon platform + twin glowing arch pylons + animated flag
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(Math.max(w, d) * 0.52, Math.max(w, d) * 0.58, Math.max(0.22, h), 8),
        darkTrimMat
      );
      group.add(base);

      const glowMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 1.0,
        roughness: 0.2,
      });
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(Math.max(w, d) * 0.38, 0.09, 10, 28),
        glowMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = Math.max(0.14, h * 0.55);
      ring.userData = { animRole: 'checkpoint_ring' };
      group.add(ring);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.0, 10), darkTrimMat);
      pole.position.set(w * 0.36, 1.5, -d * 0.36);
      group.add(pole);

      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat);
      finial.position.set(w * 0.36, 3.12, -d * 0.36);
      group.add(finial);

      const flag = new THREE.Mesh(makeRoundedSlab(0.08, 0.85, 1.25, 0.2, 2), glowMat);
      flag.position.set(w * 0.36, 2.55, -d * 0.36 + 0.62);
      flag.userData = { animRole: 'checkpoint_flag' };
      group.add(flag);
      break;
    }

    case 'ramp': {
      // Real sloped inclined wedge geometry + side safety curbs + chevron track!
      const shape = new THREE.Shape();
      shape.moveTo(-d / 2, -h / 2);
      shape.lineTo(d / 2, -h / 2);
      shape.lineTo(d / 2, h / 2);
      shape.closePath();

      const extrude = new THREE.ExtrudeGeometry(shape, {
        steps: 1,
        depth: Math.max(0.2, w - 0.12),
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.06,
        bevelSegments: 2,
      });
      extrude.center();
      // Rotate so slope climbs toward -Z (facing forward along -Z when rotation is default)
      extrude.rotateY(Math.PI / 2);

      const rampMat = createSurfaceMaterial(obj, [w, d]);
      const body = new THREE.Mesh(extrude, rampMat);
      group.add(body);

      // Sloped glowing guide rails along sides
      const slopeAngle = Math.atan2(h, d);
      const slopeLen = Math.hypot(h, d);
      const railMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      });
      [-w * 0.46, w * 0.46].forEach((rx) => {
        const rail = new THREE.Mesh(makeRoundedSlab(0.16, 0.22, slopeLen * 0.96, 0.2, 2), railMat);
        rail.position.set(rx, 0.14, 0);
        rail.rotation.x = slopeAngle;
        group.add(rail);
      });
      break;
    }

    case 'jumppad': {
      // Sci-fi hydraulic octagonal bounce launcher
      const rad = Math.max(w, d) * 0.5;
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.06, Math.max(0.28, h), 8), darkTrimMat);
      group.add(housing);

      const ringGlow = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 1.15,
        roughness: 0.15,
      });
      const coil = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.68, 0.11, 10, 24), ringGlow);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = h * 0.45;
      coil.userData = { animRole: 'pulse_glow' };
      group.add(coil);

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.6, rad * 0.6, 0.14, 16), ringGlow);
      disc.position.y = h * 0.52;
      group.add(disc);
      break;
    }

    case 'trampoline': {
      const rad = Math.max(w, d) * 0.5;
      const frameY = Math.max(0.22, h * 0.55);
      // Chrome frame ring
      const frame = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.92, 0.14, 12, 24), darkTrimMat);
      frame.rotation.x = Math.PI / 2;
      frame.position.y = frameY;
      group.add(frame);

      // 6 angled support legs
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, frameY + 0.35, 8), darkTrimMat);
        leg.position.set(Math.cos(a) * rad * 0.84, frameY * 0.25, Math.sin(a) * rad * 0.84);
        leg.rotation.z = -Math.cos(a) * 0.18;
        leg.rotation.x = Math.sin(a) * 0.18;
        group.add(leg);
      }

      // Glowing trampoline mat
      const matColor = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.75,
        roughness: 0.35,
      });
      const bounceMat = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.85, rad * 0.85, 0.12, 24), matColor);
      bounceMat.position.y = frameY - 0.02;
      bounceMat.userData = { animRole: 'pulse_glow' };
      group.add(bounceMat);
      addContactShadow(group, w, d, -frameY * 0.4);
      break;
    }

    case 'speedpad':
    case 'conveyor': {
      // Sculpted side guide rails + rotating rollers + chevron belt!
      const frame = new THREE.Mesh(makeRoundedSlab(w, h, d, 0.22, 2), darkTrimMat);
      group.add(frame);

      const beltTex = cloneRepeatedTexture(
        createChevronTrackTexture(obj.color || '#38bdf8'),
        Math.max(1, w / 4),
        Math.max(1, d / 4)
      );
      const beltMat = new THREE.MeshStandardMaterial({
        map: beltTex,
        emissive: baseColor,
        emissiveIntensity: obj.type === 'speedpad' ? 0.85 : 0.45,
        roughness: 0.22,
        metalness: 0.2,
      });
      const belt = new THREE.Mesh(makeRoundedSlab(w * 0.88, h * 0.35, d * 0.96, 0.15, 2), beltMat);
      belt.position.y = h * 0.42;
      belt.userData = { animRole: 'conveyor_belt' };
      group.add(belt);

      // End rollers
      [-d * 0.47, d * 0.47].forEach((rz) => {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.48, h * 0.48, w * 0.94, 12), brassMat);
        roller.rotation.z = Math.PI / 2;
        roller.position.set(0, 0, rz);
        group.add(roller);
      });
      break;
    }

    case 'spinner': {
      // Aerodynamic twin-blade turbine rotor with central glowing core
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, Math.max(0.7, h * 1.4), 16), darkTrimMat);
      group.add(hub);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), brassMat);
      cap.position.y = Math.max(0.38, h * 0.7);
      group.add(cap);

      const bladeMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.95,
        roughness: 0.18,
        metalness: 0.35,
      });
      const blade = new THREE.Mesh(makeRoundedSlab(w, h * 0.95, d, 0.35, 3), bladeMat);
      group.add(blade);
      break;
    }

    case 'dropper': {
      // Industrial crystal refinery hopper with tapered funnel & plasma tube
      const arch = new THREE.Mesh(makeRoundedSlab(w, h * 0.35, d, 0.25, 2), darkTrimMat);
      arch.position.y = h * 0.3;
      group.add(arch);

      const hopper = new THREE.Mesh(
        new THREE.CylinderGeometry(w * 0.35, w * 0.18, h * 0.65, 12),
        new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: 0.7,
          roughness: 0.2,
          metalness: 0.5,
        })
      );
      hopper.position.y = -h * 0.18;
      group.add(hopper);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(w * 0.32, 0.08, 8, 20), brassMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = h * 0.05;
      group.add(ring);
      break;
    }

    case 'collector': {
      const ped = new THREE.Mesh(makeRoundedSlab(w, h * 0.65, d, 0.22, 2), darkTrimMat);
      ped.position.y = -h * 0.18;
      group.add(ped);

      const funnel = new THREE.Mesh(
        new THREE.CylinderGeometry(w * 0.45, w * 0.28, h * 0.5, 16),
        new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: 0.85,
          roughness: 0.2,
          metalness: 0.3,
        })
      );
      funnel.position.y = h * 0.25;
      group.add(funnel);
      break;
    }

    case 'laser_barrier': {
      // Twin futuristic emitter pylons + triple translucent plasma beams
      const span = Math.max(w, d);
      const pylonMat = darkTrimMat;
      const beamMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 1.4,
        transparent: true,
        opacity: 0.72,
        roughness: 0.1,
      });

      const isXSpan = w >= d;
      const half = (span / 2) - 0.22;
      [-half, half].forEach((offset) => {
        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, h, 10), pylonMat);
        pylon.position.set(isXSpan ? offset : 0, 0, isXSpan ? 0 : offset);
        group.add(pylon);
      });

      [-h * 0.28, 0, h * 0.28].forEach((by) => {
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, span - 0.3, 8), beamMat);
        beam.position.y = by;
        if (isXSpan) beam.rotation.z = Math.PI / 2;
        else beam.rotation.x = Math.PI / 2;
        beam.userData = { animRole: 'laser_beam' };
        group.add(beam);
      });
      break;
    }

    case 'crate': {
      // Detailed reinforced cargo crate with beveled frame, recessed faces, and cross braces
      const bodyMat = createSurfaceMaterial(obj, [w, d]);
      const body = new THREE.Mesh(makeRoundedSlab(w * 0.94, h * 0.94, d * 0.94, 0.14, 2), bodyMat);
      group.add(body);

      const frameColor = new THREE.MeshStandardMaterial({
        color: baseColor.clone().multiplyScalar(0.55),
        roughness: 0.55,
        metalness: 0.25,
      });
      // Corner vertical struts
      const sw = w * 0.45;
      const sd = d * 0.45;
      [[-sw, -sd], [sw, -sd], [-sw, sd], [sw, sd]].forEach(([cx, cz]) => {
        const post = new THREE.Mesh(makeRoundedSlab(w * 0.12, h, d * 0.12, 0.2, 2), frameColor);
        post.position.set(cx, 0, cz);
        group.add(post);
      });
      // Top & Bottom collars
      [-h * 0.45, h * 0.45].forEach((cy) => {
        const cap = new THREE.Mesh(makeRoundedSlab(w, h * 0.12, d, 0.2, 2), frameColor);
        cap.position.y = cy;
        group.add(cap);
      });
      addContactShadow(group, w, d, -h / 2);
      break;
    }

    case 'disappearing_block': {
      // Translucent crystal holo-tile with metallic floating frame
      const frame = new THREE.Mesh(makeRoundedSlab(w, h * 0.35, d, 0.25, 2), darkTrimMat);
      frame.position.y = -h * 0.28;
      group.add(frame);

      const tileMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.72,
        roughness: 0.12,
        metalness: 0.18,
        transparent: true,
        opacity: 0.82,
      });
      const tile = new THREE.Mesh(makeRoundedSlab(w * 0.92, h * 0.7, d * 0.92, 0.22, 3), tileMat);
      tile.position.y = h * 0.1;
      group.add(tile);
      break;
    }

    case 'lava': {
      // Layered molten magma pool with basalt border
      const rim = new THREE.Mesh(makeRoundedSlab(w + 0.4, h, d + 0.4, 0.2, 2), darkTrimMat);
      rim.position.y = -0.05;
      group.add(rim);

      const magmaMat = new THREE.MeshStandardMaterial({
        map: cloneRepeatedTexture(createLavaTexture(), Math.max(1, w / 6), Math.max(1, d / 6)),
        color: 0xffffff,
        emissive: 0xef4444,
        emissiveIntensity: 1.35,
        roughness: 0.22,
      });
      const magma = new THREE.Mesh(makeRoundedSlab(w, h * 0.95, d, 0.15, 2), magmaMat);
      magma.userData = { animRole: 'lava_surface' };
      group.add(magma);
      break;
    }

    // ============ BRAND-NEW LUXURY LOUNGE & WORLD PROPS ============

    case 'sofa': {
      // Plush multi-cushion velvet/leather lounge sofa (8–10 parts!)
      const fabricTex = createPlushFabricTexture();
      const sofaMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        map: fabricTex,
        roughness: 0.78,
        metalness: 0.04,
      });
      const pillowMat = new THREE.MeshStandardMaterial({
        color: baseColor.clone().offsetHSL(0.08, 0.1, 0.18),
        map: fabricTex,
        roughness: 0.75,
      });

      const seatY = h * 0.32;
      // 4 tapered brass legs
      const lx = w * 0.42;
      const lz = d * 0.36;
      [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, seatY, 8), brassMat);
        leg.position.set(px, -h * 0.5 + seatY * 0.5, pz);
        group.add(leg);
      });

      // Upholstered plinth base
      const plinth = new THREE.Mesh(makeRoundedSlab(w * 0.96, h * 0.22, d * 0.92, 0.22, 2), darkTrimMat);
      plinth.position.y = -h * 0.5 + seatY + h * 0.08;
      group.add(plinth);

      // 3 plump rounded seat cushions
      const cushCount = w > 2.6 ? 3 : 2;
      const cw = (w * 0.84) / cushCount;
      for (let i = 0; i < cushCount; i++) {
        const cush = new THREE.Mesh(makeRoundedSlab(cw * 0.95, h * 0.22, d * 0.76, 0.32, 3), sofaMat);
        cush.position.set(-w * 0.42 + cw * (i + 0.5), -h * 0.5 + seatY + h * 0.24, d * 0.08);
        group.add(cush);
      }

      // Contoured backrest
      const back = new THREE.Mesh(makeRoundedSlab(w * 0.98, h * 0.56, d * 0.26, 0.28, 3), sofaMat);
      back.position.set(0, h * 0.14, -d * 0.35);
      back.rotation.x = -0.08;
      group.add(back);

      // Rounded armrests
      [-w * 0.45, w * 0.45].forEach((ax) => {
        const arm = new THREE.Mesh(makeRoundedSlab(w * 0.11, h * 0.42, d * 0.88, 0.35, 3), sofaMat);
        arm.position.set(ax, -h * 0.06, 0);
        group.add(arm);
      });

      // Twin angled accent throw pillows
      [-w * 0.32, w * 0.32].forEach((px, idx) => {
        const pillow = new THREE.Mesh(makeRoundedSlab(0.46, 0.42, 0.18, 0.35, 2), pillowMat);
        pillow.position.set(px, h * 0.08, -d * 0.16);
        pillow.rotation.z = idx === 0 ? 0.18 : -0.18;
        pillow.rotation.x = -0.22;
        group.add(pillow);
      });

      addContactShadow(group, w, d, -h / 2);
      break;
    }

    case 'lounge_table': {
      // Sculpted marble/glass cocktail table with centerpiece glowing candle/drinks
      const legMat = brassMat;
      const topMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        map: createMarbleTexture(),
        roughness: 0.18,
        metalness: 0.12,
      });

      const rad = Math.min(w, d) * 0.48;
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.45, rad * 0.56, 0.1, 16), legMat);
      plinth.position.y = -h / 2 + 0.05;
      group.add(plinth);

      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.16, rad * 0.22, h * 0.85, 14), darkTrimMat);
      pedestal.position.y = -0.04;
      group.add(pedestal);

      const tabletop = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.96, 0.14, 24), topMat);
      tabletop.position.y = h / 2 - 0.07;
      group.add(tabletop);

      // Centerpiece glowing lantern bowl + twin cocktail glasses
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.13, 0.24, 12),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.2, roughness: 0.2 })
      );
      lantern.position.set(0, h / 2 + 0.12, 0);
      group.add(lantern);

      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        roughness: 0.08,
        metalness: 0.2,
        transparent: true,
        opacity: 0.75,
      });
      [[-0.35, 0.28], [0.38, -0.22]].forEach(([gx, gz]) => {
        const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.22, 10), glassMat);
        glass.position.set(gx, h / 2 + 0.11, gz);
        group.add(glass);
      });
      addContactShadow(group, w, d, -h / 2);
      break;
    }

    case 'bar_counter': {
      // Luxury curved/beveled Lounge Bar & Espresso Counter + Footrail + Tap Tower + 2 Barstools
      const woodMat = new THREE.MeshStandardMaterial({
        color: 0x78350f,
        map: createWoodPlankTexture(),
        roughness: 0.55,
        metalness: 0.05,
      });
      const marbleMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        map: createMarbleTexture(),
        roughness: 0.18,
        metalness: 0.1,
      });
      const neonStripMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.0,
      });

      // Counter body
      const counterBase = new THREE.Mesh(makeRoundedSlab(w * 0.94, h * 0.84, d * 0.72, 0.16, 3), woodMat);
      counterBase.position.y = -h * 0.06;
      group.add(counterBase);

      // Overhang marble top
      const counterTop = new THREE.Mesh(makeRoundedSlab(w, h * 0.14, d * 0.94, 0.25, 3), marbleMat);
      counterTop.position.y = h * 0.42;
      group.add(counterTop);

      // Under-bar warm amber LED strip
      const ledStrip = new THREE.Mesh(makeRoundedSlab(w * 0.92, 0.06, 0.08, 0.2, 2), neonStripMat);
      ledStrip.position.set(0, h * 0.33, d * 0.38);
      group.add(ledStrip);

      // Brass footrest rail
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, w * 0.9, 10), brassMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, -h * 0.36, d * 0.46);
      group.add(rail);

      // Glowing Espresso / Beverage Tap Tower
      const tapTower = new THREE.Mesh(makeRoundedSlab(0.85, 0.65, 0.45, 0.25, 2), darkTrimMat);
      tapTower.position.set(-w * 0.2, h * 0.8, 0);
      group.add(tapTower);

      // Sleek Barstools in front
      [-w * 0.28, w * 0.28].forEach((sx) => {
        const stoolStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, h * 0.62, 10), brassMat);
        stoolStem.position.set(sx, -h * 0.18, d * 0.75);
        group.add(stoolStem);

        const cushion = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.34, 0.14, 16),
          new THREE.MeshStandardMaterial({ color: 0xbe123c, map: createPlushFabricTexture(), roughness: 0.7 })
        );
        cushion.position.set(sx, h * 0.16, d * 0.75);
        group.add(cushion);
      });

      addContactShadow(group, w, d * 1.4, -h / 2);
      break;
    }

    case 'dj_booth': {
      // Illuminated Club DJ Console, Spinning Vinyl Decks, Studio Speakers & Overhead Lighting Truss
      const boothBody = new THREE.Mesh(makeRoundedSlab(w * 0.92, h * 0.68, d * 0.68, 0.18, 3), darkTrimMat);
      boothBody.position.y = -h * 0.16;
      group.add(boothBody);

      const ledScreen = new THREE.Mesh(
        makeRoundedSlab(w * 0.82, h * 0.48, 0.08, 0.2, 2),
        new THREE.MeshStandardMaterial({
          map: createDanceFloorTexture(),
          emissive: baseColor,
          emissiveIntensity: 1.0,
          roughness: 0.2,
        })
      );
      ledScreen.position.set(0, -h * 0.15, d * 0.35);
      ledScreen.userData = { animRole: 'dance_tiles' };
      group.add(ledScreen);

      // Dual spinning turntables
      [-w * 0.24, w * 0.24].forEach((tx, idx) => {
        const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.08, 20), brassMat);
        deck.position.set(tx, h * 0.22, 0);
        deck.userData = { animRole: idx === 0 ? 'dj_platter_l' : 'dj_platter_r' };
        group.add(deck);

        const vinyl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 20), darkTrimMat);
        vinyl.position.set(tx, h * 0.23, 0);
        group.add(vinyl);
      });

      // Bouncing EQ visualizer bars behind console
      const eqColors = [0xec4899, 0xa855f7, 0x38bdf8, 0x22d3ee, 0xfacc15];
      eqColors.forEach((col, i) => {
        const eq = new THREE.Mesh(
          makeRoundedSlab(0.24, 0.9, 0.18, 0.25, 2),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.15 })
        );
        eq.position.set(-0.9 + i * 0.45, h * 0.55, -d * 0.32);
        eq.userData = { animRole: 'dj_eq', eqIndex: i };
        group.add(eq);
      });

      // Twin side speaker stacks
      [-w * 0.48, w * 0.48].forEach((sx) => {
        const cab = new THREE.Mesh(makeRoundedSlab(0.68, h * 0.95, d * 0.62, 0.16, 2), darkTrimMat);
        cab.position.set(sx, 0, 0);
        group.add(cab);

        const woofer = new THREE.Mesh(
          new THREE.TorusGeometry(0.22, 0.045, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.0 })
        );
        woofer.position.set(sx, 0.18, d * 0.32);
        woofer.userData = { animRole: 'pulse_glow' };
        group.add(woofer);
      });

      addContactShadow(group, w, d, -h / 2);
      break;
    }

    case 'arcade_cabinet': {
      // Sculpted Upright Retro-Futuristic Arcade Machine (beveled cabinet, slanted CRT/LCD, joystick + buttons, neon T-molding)
      const cabMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.35,
        metalness: 0.28,
      });
      const screenTex = createArcadeScreenTexture(obj.color || '#38bdf8');
      const screenMat = new THREE.MeshStandardMaterial({
        map: screenTex,
        emissive: 0xffffff,
        emissiveMap: screenTex,
        emissiveIntensity: 0.95,
        roughness: 0.1,
      });

      // Main cabinet tower
      const tower = new THREE.Mesh(makeRoundedSlab(w * 0.92, h * 0.92, d * 0.82, 0.16, 3), cabMat);
      tower.position.set(0, -h * 0.02, -d * 0.06);
      group.add(tower);

      // Illuminated Top Marquee Banner
      const marquee = new THREE.Mesh(
        makeRoundedSlab(w * 0.9, h * 0.14, d * 0.42, 0.22, 2),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.15,
        })
      );
      marquee.position.set(0, h * 0.42, d * 0.12);
      group.add(marquee);

      // Slanted monitor display bezel
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.74, h * 0.34), screenMat);
      screen.position.set(0, h * 0.14, d * 0.36);
      screen.rotation.x = -0.22;
      screen.userData = { animRole: 'arcade_screen' };
      group.add(screen);

      // Control Deck with joystick & neon buttons
      const deck = new THREE.Mesh(makeRoundedSlab(w * 0.96, 0.14, d * 0.5, 0.25, 2), darkTrimMat);
      deck.position.set(0, -h * 0.08, d * 0.32);
      deck.rotation.x = 0.12;
      group.add(deck);

      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), darkTrimMat);
      stick.position.set(-w * 0.2, h * 0.02, d * 0.38);
      group.add(stick);
      const knob = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.6 })
      );
      knob.position.set(-w * 0.2, h * 0.1, d * 0.38);
      group.add(knob);

      [0.06, 0.2].forEach((bx, bi) => {
        const btn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10),
          new THREE.MeshStandardMaterial({
            color: bi === 0 ? 0x38bdf8 : 0xec4899,
            emissive: bi === 0 ? 0x38bdf8 : 0xec4899,
            emissiveIntensity: 0.9,
          })
        );
        btn.position.set(bx, -h * 0.01, d * 0.38);
        group.add(btn);
      });

      addContactShadow(group, w, d * 1.15, -h / 2);
      break;
    }

    case 'fountain': {
      // Sculptural Marble Multi-Tier Water Fountain (LatheGeometry spire + shimmering water basin)
      const stoneMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        map: createMarbleTexture(),
        roughness: 0.26,
        metalness: 0.08,
      });
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        map: createWaterRippleTexture(),
        roughness: 0.08,
        metalness: 0.2,
        transparent: true,
        opacity: 0.88,
      });

      const outerR = Math.max(w, d) * 0.5;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(outerR * 0.9, 0.28, 12, 24), stoneMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -h * 0.35;
      group.add(rim);

      const basin = new THREE.Mesh(new THREE.CylinderGeometry(outerR * 0.88, outerR * 0.94, 0.42, 24), stoneMat);
      basin.position.y = -h * 0.42;
      group.add(basin);

      const waterPool = new THREE.Mesh(new THREE.CylinderGeometry(outerR * 0.82, outerR * 0.82, 0.14, 24), waterMat);
      waterPool.position.y = -h * 0.26;
      waterPool.userData = { animRole: 'water_ripple' };
      group.add(waterPool);

      // Lathe sculpted centerpiece column & bowls
      const spirePts = [
        new THREE.Vector2(outerR * 0.22, -h * 0.35),
        new THREE.Vector2(outerR * 0.16, h * 0.05),
        new THREE.Vector2(outerR * 0.46, h * 0.18),
        new THREE.Vector2(outerR * 0.12, h * 0.25),
        new THREE.Vector2(outerR * 0.1, h * 0.55),
        new THREE.Vector2(outerR * 0.28, h * 0.65),
        new THREE.Vector2(0.06, h * 0.85),
      ];
      const spire = new THREE.Mesh(new THREE.LatheGeometry(spirePts, 20), stoneMat);
      group.add(spire);

      // Animated shimmering crystal water crown
      const crownRing = new THREE.Mesh(
        new THREE.TorusGeometry(outerR * 0.25, 0.07, 10, 24),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 1.0,
          transparent: true,
          opacity: 0.85,
        })
      );
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.y = h * 0.88;
      crownRing.userData = { animRole: 'fountain_crown' };
      group.add(crownRing);

      addContactShadow(group, w, d, -h / 2);
      break;
    }

    case 'planter': {
      // Modern designer architectural planter with ornamental foliage fronds
      const potMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        map: createMarbleTexture(),
        roughness: 0.32,
        metalness: 0.06,
      });
      const pot = new THREE.Mesh(makeRoundedSlab(w, h * 0.48, d, 0.22, 3), potMat);
      pot.position.y = -h * 0.26;
      group.add(pot);

      const soil = new THREE.Mesh(
        makeRoundedSlab(w * 0.86, 0.12, d * 0.86, 0.2, 2),
        new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 })
      );
      soil.position.y = -h * 0.04;
      group.add(soil);

      const leafMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.55 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.28, h * 0.65, 5), leafMat);
        leaf.scale.set(1.1, 1, 0.25);
        leaf.position.set(Math.cos(a) * w * 0.2, h * 0.24, Math.sin(a) * d * 0.2);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = -a;
        leaf.rotation.x = 0.45;
        group.add(leaf);
      }
      addContactShadow(group, w, d, -h / 2);
      break;
    }

    case 'lamp': {
      // Sleek Ambient Brass & Frosted Glass Floor / Bollard Lounge Lamp
      const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.48, 0.12, 16), brassMat);
      basePlate.position.y = -h / 2 + 0.06;
      group.add(basePlate);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, h * 0.72, 10), brassMat);
      stem.position.y = -h * 0.1;
      group.add(stem);

      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(w * 0.34, w * 0.48, h * 0.28, 18),
        new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: 0.95,
          roughness: 0.25,
          transparent: true,
          opacity: 0.92,
        })
      );
      shade.position.y = h * 0.35;
      shade.userData = { animRole: 'pulse_glow' };
      group.add(shade);

      addContactShadow(group, w, d, -h / 2);
      break;
    }

    case 'dance_floor': {
      // Flush illuminated disco/club tile grid with metallic bezel trim
      const bezel = new THREE.Mesh(makeRoundedSlab(w + 0.4, h, d + 0.4, 0.2, 2), darkTrimMat);
      group.add(bezel);

      const tileTex = cloneRepeatedTexture(createDanceFloorTexture(), Math.max(1, w / 4), Math.max(1, d / 4));
      const tilesMat = new THREE.MeshStandardMaterial({
        map: tileTex,
        emissive: 0xffffff,
        emissiveMap: tileTex,
        emissiveIntensity: 1.05,
        roughness: 0.14,
        metalness: 0.2,
      });
      const tiles = new THREE.Mesh(makeRoundedSlab(w, h * 0.45, d, 0.12, 2), tilesMat);
      tiles.position.y = h * 0.32;
      tiles.userData = { animRole: 'dance_tiles' };
      group.add(tiles);
      break;
    }

    case 'neon_arch': {
      // Sculpted semicircular neon portal arch on armored plinths
      const archRad = Math.max(2.0, w * 0.46);
      const pillarH = Math.max(0.8, h - archRad);
      const neonMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 1.15,
        roughness: 0.18,
      });

      [-archRad, archRad].forEach((px) => {
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, pillarH, 12), darkTrimMat);
        plinth.position.set(px, -h / 2 + pillarH / 2, 0);
        group.add(plinth);
      });

      const archTube = new THREE.Mesh(
        new THREE.TorusGeometry(archRad, 0.22, 12, 28, Math.PI),
        neonMat
      );
      archTube.position.y = -h / 2 + pillarH;
      archTube.userData = { animRole: 'pulse_glow' };
      group.add(archTube);
      break;
    }

    case 'pool_table': {
      // Classic Luxury Billiards Table (tapered mahogany legs, brass corners, emerald felt bed, racked spheres)
      const cabinetMat = new THREE.MeshStandardMaterial({
        color: 0x451a03,
        map: createWoodPlankTexture(),
        roughness: 0.45,
        metalness: 0.08,
      });
      const feltMat = new THREE.MeshStandardMaterial({
        color: baseColor || 0x059669,
        map: createPlushFabricTexture(),
        roughness: 0.85,
      });

      const lx = w * 0.42;
      const lz = d * 0.42;
      [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, h * 0.68, 10), cabinetMat);
        leg.position.set(px, -h * 0.16, pz);
        group.add(leg);
      });

      const tableFrame = new THREE.Mesh(makeRoundedSlab(w, h * 0.34, d, 0.18, 3), cabinetMat);
      tableFrame.position.y = h * 0.25;
      group.add(tableFrame);

      const felt = new THREE.Mesh(makeRoundedSlab(w * 0.86, 0.08, d * 0.86, 0.15, 2), feltMat);
      felt.position.y = h * 0.43;
      group.add(felt);

      // Rack of glossy billiard balls
      const ballCols = [0xfacc15, 0xef4444, 0x3b82f6, 0xa855f7, 0xf8fafc];
      for (let b = 0; b < 5; b++) {
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 10),
          new THREE.MeshStandardMaterial({ color: ballCols[b], roughness: 0.12, metalness: 0.15 })
        );
        ball.position.set((b - 2) * 0.22, h * 0.54, b === 4 ? d * 0.25 : -d * 0.18);
        group.add(ball);
      }

      addContactShadow(group, w, d, -h / 2);
      break;
    }

    default: {
      // 'block', 'bouncy', 'spawner', etc.: Sleek rounded slab with subtle architectural rim/cap!
      const isThinSlab = h <= 2.2 && Math.max(w, d) >= 6;
      const isPillar = h > 3.0 && Math.max(w, d) <= 4.5;
      const mat = createSurfaceMaterial(obj, [w, d]);

      if (isPillar) {
        // Sculpted architectural column with plinth & capital instead of raw rectangle!
        const shaft = new THREE.Mesh(makeRoundedSlab(w * 0.88, h * 0.88, d * 0.88, 0.24, 3), mat);
        group.add(shaft);

        const cap = new THREE.Mesh(makeRoundedSlab(w, h * 0.1, d, 0.22, 2), darkTrimMat);
        cap.position.y = h * 0.45;
        group.add(cap);

        const baseCap = new THREE.Mesh(makeRoundedSlab(w, h * 0.1, d, 0.22, 2), darkTrimMat);
        baseCap.position.y = -h * 0.45;
        group.add(baseCap);
      } else if (isThinSlab && obj.material !== 'glass' && obj.material !== 'ice') {
        // Architectural platform/deck with beveled metallic trim skirt!
        const deck = new THREE.Mesh(makeRoundedSlab(w, h * 0.86, d, 0.22, 3), mat);
        deck.position.y = h * 0.07;
        group.add(deck);

        const trimSkirt = new THREE.Mesh(
          makeRoundedSlab(w + 0.16, h * 0.32, d + 0.16, 0.22, 2),
          darkTrimMat
        );
        trimSkirt.position.y = -h * 0.3;
        group.add(trimSkirt);
      } else {
        // Smooth chamfered rounded block (never raw sharp Cube/stud brick)
        const mesh = new THREE.Mesh(makeRoundedSlab(w, h, d, 0.18, 3), mat);
        group.add(mesh);
      }
      break;
    }
  }

  tagSubtree(group, obj);
  return group;
}
