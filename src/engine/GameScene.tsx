/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import confetti from 'canvas-confetti';
import { 
  AvatarConfig, 
  GameWorld, 
  PlayerStats, 
  BotPlayer, 
  WorldObject, 
  AvatarEmote, 
  GameSettings,
  FloatingPopup,
  KillFeedItem,
  DailyQuestCategory,
  MembershipTier,
  VirtualControlInput
} from '../types/game';
import { buildProceduralAvatar, AvatarNode } from './avatarBuilder';
import { buildWorldObject3D } from './worldPropsBuilder';
import { soundEngine } from '../audio/soundEngine';
import { PlayerHoverCard } from '../components/PlayerHoverCard';

interface GameSceneProps {
  world: GameWorld;
  avatarConfig: AvatarConfig;
  playerStats: PlayerStats;
  onUpdateStats: (stats: Partial<PlayerStats>) => void;
  isStudioMode: boolean;
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  onWorldObjectsChange: (objects: WorldObject[]) => void;
  settings: GameSettings;
  onToggleShiftLock?: () => void;
  onAddKillFeed?: (item: KillFeedItem) => void;
  virtualInput?: VirtualControlInput;
  virtualInputRef?: React.MutableRefObject<VirtualControlInput>;
  isMobile?: boolean;
  skipStageTrigger?: number;
  respawnTrigger?: number;
  serverType?: 'standard' | 'premium_only' | 'supreme_only' | 'paid_vip';
  onQuestProgress?: (category: DailyQuestCategory, amount: number) => void;
  onTelemetryUpdate?: (pos: [number, number, number], yaw: number, botPositions: [number, number, number][]) => void;
}

// Pre-allocated math variables (Zero GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _mouse = new THREE.Vector2();
const _unitZ = new THREE.Vector3(0, 0, 1);

const dampAngle = (current: number, target: number, lambda: number, dt: number): number => {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
};

function detectSoftwareWebGL(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
    if (!gl || !('getParameter' in gl)) return false;
    const webgl = gl as WebGLRenderingContext;
    const ext = webgl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(webgl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(rendererStr);
  } catch {
    return false;
  }
}

// Dispose only Geometry and Material (never dispose cached singleton CanvasTextures)
function disposeMeshHierarchy(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

export const GameScene: React.FC<GameSceneProps> = ({
  world,
  avatarConfig,
  playerStats,
  onUpdateStats,
  isStudioMode,
  selectedObjectId,
  onSelectObject,
  onWorldObjectsChange,
  settings,
  onToggleShiftLock,
  onAddKillFeed,
  virtualInput,
  virtualInputRef: externalVirtualInputRef,
  isMobile = false,
  skipStageTrigger,
  respawnTrigger,
  serverType = 'standard',
  onQuestProgress,
  onTelemetryUpdate,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const playerAvatarRef = useRef<AvatarNode | null>(null);
  const rebuildWorldRef = useRef<((w: GameWorld) => void) | null>(null);
  const updateHighlightRef = useRef<((selectedId: string | null, studio: boolean) => void) | null>(null);
  const applyAtmosphereRef = useRef<(() => void) | null>(null);
  const applyQualityRef = useRef<(() => void) | null>(null);
  const onQuestProgressRef = useRef(onQuestProgress);
  onQuestProgressRef.current = onQuestProgress;
  const onWorldObjectsChangeRef = useRef(onWorldObjectsChange);
  onWorldObjectsChangeRef.current = onWorldObjectsChange;
  const onToggleShiftLockRef = useRef(onToggleShiftLock);
  onToggleShiftLockRef.current = onToggleShiftLock;
  const onTelemetryUpdateRef = useRef(onTelemetryUpdate);
  onTelemetryUpdateRef.current = onTelemetryUpdate;

  // Floating Popups, Interactive Prop Prompt & 3D Bot Hover Card
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [contextLost, setContextLost] = useState(false);
  const [nearbyInteractProp, setNearbyInteractProp] = useState<{
    id: string;
    label: string;
    type: WorldObject['type'];
  } | null>(null);
  const interactTriggerRef = useRef<(() => void) | null>(null);
  const [hoveredBotCard, setHoveredBotCard] = useState<{
    bot: BotPlayer;
    x: number;
    y: number;
  } | null>(null);

  const addPopup = (text: string, color: string, screenX: number, screenY: number) => {
    const id = `popup_${Date.now()}_${Math.random()}`;
    setPopups((prev) => [...prev, { id, text, color, x: screenX, y: screenY }]);
    setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 1200);
  };

  const worldRef = useRef(world);
  worldRef.current = world;

  const statsRef = useRef(playerStats);
  statsRef.current = playerStats;

  const avatarConfigRef = useRef(avatarConfig);
  avatarConfigRef.current = avatarConfig;

  const isStudioRef = useRef(isStudioMode);
  isStudioRef.current = isStudioMode;

  const selectedObjIdRef = useRef(selectedObjectId);
  selectedObjIdRef.current = selectedObjectId;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const fallbackVirtualInputRef = useRef<VirtualControlInput | undefined>(virtualInput);
  fallbackVirtualInputRef.current = virtualInput;

  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;

  // Key tracking
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const shiftKeyPressTimeRef = useRef<number>(0);
  const mouseStateRef = useRef({
    isDown: false,
    button: 0,
    prevX: 0,
    prevY: 0,
    hasPrev: false,
    rightDown: false,
  });

  // Camera Orbit state (includes smooth Shift-Lock shoulder offset)
  const camStateRef = useRef({
    yaw: 0,
    pitch: 0.35,
    distance: 7.5,
    shoulderMix: 0,
  });

  // Player physical state
  const playerPhysicsRef = useRef({
    pos: new THREE.Vector3(world.spawnPoint[0], world.spawnPoint[1], world.spawnPoint[2]),
    vel: new THREE.Vector3(0, 0, 0),
    isGrounded: false,
    wasGrounded: false,
    coyoteTimer: 0,
    doubleJumpUsed: false,
    currentCheckpoint: 0,
    respawnPos: new THREE.Vector3(world.spawnPoint[0], world.spawnPoint[1], world.spawnPoint[2]),
    rotationY: Math.PI, // Default facing forward (-Z)
    invulnerableTimer: 0,
    currentEmote: avatarConfig.currentEmote as AvatarEmote,
    activeTool: playerStats.activeTool,
    runCycleAccumulator: 0,
  });

  // Tycoon cash timer & Dropped gems
  const tycoonStateRef = useRef({
    lastDropTime: 0,
    dropTimers: new Map<string, number>(),
    gems: [] as {
      id: string;
      mesh: THREE.Mesh;
      value: number;
      targetX: number;
      targetZ: number;
      beltY: number;
    }[],
    unlockedProps: new Set<string>(),
  });

  // Disappearing blocks tracking
  const disappearingBlocksRef = useRef<
    Map<string, { steppedTime: number; vanished: boolean; respawnTime: number }>
  >(new Map());

  // Build Server Bots dynamically matching server exclusivity & rank weights
  const createServerBots = (srvType: 'standard' | 'premium_only' | 'supreme_only' | 'paid_vip'): BotPlayer[] => {
    const pickWeightedTier = (): MembershipTier => {
      if (srvType === 'supreme_only') return 'supreme';
      if (srvType === 'premium_only') return 'premium';
      // Weighted distribution (~80 normal / ~40 premium / ~10 supreme normalized)
      const r = Math.random() * 130;
      if (r < 80) return 'standard';
      if (r < 120) return 'premium';
      return 'supreme';
    };

    const presets = [
      {
        id: 'bot_1',
        name: 'xX_SpeedRunner_Xx',
        skin: '#fde047',
        torso: '#ef4444',
        legs: '#1e293b',
        stdHat: 'ninja_headband' as const,
        stdBack: 'katana_scabbard' as const,
        stdFace: 'cool_shades' as const,
        pos: [2, 1.2, 2] as [number, number, number],
      },
      {
        id: 'bot_2',
        name: 'Cyber_Nova99',
        skin: '#38bdf8',
        torso: '#0f172a',
        legs: '#0f172a',
        stdHat: 'neon_tophat' as const,
        stdBack: 'cyber_wings' as const,
        stdFace: 'gamer_visor' as const,
        pos: [-2, 1.2, 2] as [number, number, number],
      },
      {
        id: 'bot_3',
        name: 'GoldenGamer_Pro',
        skin: '#fef08a',
        torso: '#facc15',
        legs: '#b45309',
        stdHat: 'golden_crown' as const,
        stdBack: 'star_cape' as const,
        stdFace: 'giga_smile' as const,
        pos: [0, 1.2, 4] as [number, number, number],
      },
      {
        id: 'bot_4',
        name: 'Starlight_Builder',
        skin: '#fed7aa',
        torso: '#10b981',
        legs: '#064e3b',
        stdHat: 'astro_helmet' as const,
        stdBack: 'rocket_jetpack' as const,
        stdFace: 'lim_star_eyes' as const,
        pos: [3, 1.2, -2] as [number, number, number],
      },
    ];

    return presets.map((p, idx) => {
      const assignedTier = pickWeightedTier();
      const displayName =
        assignedTier === 'supreme'
          ? `✦ [Supreme] ${p.name}`
          : assignedTier === 'premium'
            ? `★ [VIP] ${p.name}`
            : p.name;

      return {
        id: p.id,
        name: displayName,
        tier: assignedTier,
        avatar: {
          ...avatarConfig,
          name: displayName,
          skinColor: p.skin,
          torsoColor: assignedTier === 'supreme' ? '#581c87' : p.torso,
          leftArmColor: assignedTier === 'supreme' ? '#a855f7' : p.torso,
          rightArmColor: assignedTier === 'supreme' ? '#a855f7' : p.torso,
          leftLegColor: p.legs,
          rightLegColor: p.legs,
          hat:
            assignedTier === 'supreme'
              ? 'ugc_golden_dominus_supreme'
              : assignedTier === 'premium'
                ? 'ugc_valkyrie_light'
                : p.stdHat,
          backItem:
            assignedTier === 'supreme'
              ? 'ugc_supreme_dragon_wings'
              : assignedTier === 'premium'
                ? 'cyber_wings'
                : p.stdBack,
          face:
            assignedTier === 'supreme'
              ? 'supreme_glow'
              : assignedTier === 'premium'
                ? 'giga_smile'
                : p.stdFace,
          aura:
            assignedTier === 'supreme'
              ? 'supreme_prismatic'
              : assignedTier === 'premium'
                ? 'sparkles'
                : 'none',
          currentEmote: 'idle',
          badges:
            assignedTier === 'supreme'
              ? ['alpha_tester', 'vip_legend', 'obby_king', 'arena_champion']
              : assignedTier === 'premium'
                ? ['alpha_tester', 'vip_legend', 'top_tycoon']
                : ['alpha_tester', idx % 2 === 0 ? 'obby_king' : 'social_star'],
        },
        position: [p.pos[0], 0.5, p.pos[2]],
        velocity: [0, 0, 0],
        targetPos: [p.pos[0], 0.5, p.pos[2] - 4],
        health: 100,
        score: 100 + idx * 45,
        kills: idx + 1,
      };
    });
  };

  const botsRef = useRef<BotPlayer[]>(createServerBots(serverType));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareWebGL = detectSoftwareWebGL();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(worldRef.current.skyColor);
    scene.fog = new THREE.Fog(worldRef.current.horizonColor, 28, 220);

    const initW = Math.max(1, container.clientWidth);
    const initH = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(
      settingsRef.current.fov || 65,
      initW / initH,
      0.1,
      650
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareWebGL,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const getTargetPixelRatio = () => {
      if (isSoftwareWebGL) return 1;
      const q = settingsRef.current.graphicsQuality || 'high';
      if (q === 'balanced') return Math.min(window.devicePixelRatio, 1.25);
      if (q === 'high') return Math.min(window.devicePixelRatio, 1.75);
      return Math.min(window.devicePixelRatio, 2);
    };

    renderer.setPixelRatio(getTargetPixelRatio());
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.shadowMap.enabled = !isSoftwareWebGL;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // Lighting (3-point studio lighting + rim light)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
    sunLight.position.set(38, 68, 35);
    sunLight.castShadow = !isSoftwareWebGL;
    if (sunLight.castShadow) {
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 0.5;
      sunLight.shadow.camera.far = 175;
      const d = 54;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0004;
    }
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    fillLight.position.set(-35, 25, -35);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe879f9, 0.45);
    rimLight.position.set(0, 28, -55);
    scene.add(rimLight);

    // Procedural Gradient Sky Dome & Celestial Sun/Moon Disc
    const skyUniforms = {
      topColor: { value: new THREE.Color(worldRef.current.skyColor) },
      bottomColor: { value: new THREE.Color(worldRef.current.horizonColor) },
    };
    const skyDomeGeom = new THREE.SphereGeometry(320, 24, 16);
    const skyDomeMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          float t = pow(max(h, 0.0), 0.58);
          gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const skyDomeMesh = new THREE.Mesh(skyDomeGeom, skyDomeMat);
    scene.add(skyDomeMesh);

    const celestialGeom = new THREE.CircleGeometry(14, 24);
    const celestialMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false });
    const celestialMesh = new THREE.Mesh(celestialGeom, celestialMat);
    celestialMesh.position.set(110, 155, -180);
    celestialMesh.lookAt(0, 0, 0);
    scene.add(celestialMesh);

    // Atmospheric Dust / Star Motes (Three.js Points)
    const particleCount = isSoftwareWebGL ? 90 : 220;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 110;
      particlePositions[i * 3 + 1] = Math.random() * 40 + 1;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 140 - 20;
    }
    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.42,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const ambientParticles = new THREE.Points(particleGeom, particleMat);
    scene.add(ambientParticles);

    const applyAtmosphere = () => {
      const preset = settingsRef.current.weatherPreset || 'auto';
      const w = worldRef.current;
      let skyHex = w.skyColor;
      let horizHex = w.horizonColor;
      let sunIntensity = 1.9;
      let sunColor = 0xfffbeb;
      let hemiIntensity = 0.95;
      let celestialColor = 0xfef08a;
      let fogNear = 28;
      let fogFar = 230;

      if (preset === 'day') {
        skyHex = '#38bdf8';
        horizHex = '#e0f2fe';
        sunIntensity = 2.1;
        sunColor = 0xffffff;
        hemiIntensity = 1.1;
        celestialColor = 0xfef08a;
      } else if (preset === 'sunset') {
        skyHex = '#7c2d12';
        horizHex = '#fb923c';
        sunIntensity = 1.75;
        sunColor = 0xfdba74;
        hemiIntensity = 0.85;
        celestialColor = 0xf97316;
        fogFar = 195;
      } else if (preset === 'night') {
        skyHex = '#020617';
        horizHex = '#1e1b4b';
        sunIntensity = 1.15;
        sunColor = 0x93c5fd;
        hemiIntensity = 0.65;
        celestialColor = 0xe2e8f0;
        fogNear = 22;
        fogFar = 175;
      }

      scene.background = new THREE.Color(skyHex);
      scene.fog = new THREE.Fog(horizHex, fogNear, fogFar);
      skyUniforms.topColor.value.set(skyHex);
      skyUniforms.bottomColor.value.set(horizHex);
      sunLight.intensity = sunIntensity;
      sunLight.color.setHex(sunColor);
      hemiLight.intensity = hemiIntensity;
      celestialMat.color.setHex(celestialColor);
      particleMat.color.setHex(preset === 'night' ? 0xa5f3fc : preset === 'sunset' ? 0xfed7aa : 0xe0f2fe);
      particleMat.opacity = preset === 'night' ? 0.78 : 0.5;
    };
    applyAtmosphereRef.current = applyAtmosphere;

    const applyQuality = () => {
      const q = settingsRef.current.graphicsQuality || 'high';
      renderer.setPixelRatio(getTargetPixelRatio());
      renderer.shadowMap.enabled = !isSoftwareWebGL && q !== 'balanced';
      sunLight.castShadow = !isSoftwareWebGL && q !== 'balanced';
      ambientParticles.visible = q !== 'balanced';
      renderer.toneMappingExposure = q === 'ultra' ? 1.2 : 1.12;
      const shadowSize = q === 'ultra' ? 2048 : 1024;
      if (sunLight.shadow.mapSize.width !== shadowSize) {
        sunLight.shadow.mapSize.set(shadowSize, shadowSize);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
      }
    };
    applyQualityRef.current = applyQuality;
    applyQuality();

    // Groups
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const interactiveObjectsMap = new Map<string, THREE.Mesh | THREE.Group>();
    const solidColliders: { box: THREE.Box3; obj: WorldObject; mesh: THREE.Object3D }[] = [];
    const collectedOrbsRespawnMap = new Map<string, number>();
    const propCooldownsMap = new Map<string, number>();
    let tempEspressoBuffUntil = 0;
    let lastDanceBonusTime = -10;
    let lastShownPromptId: string | null = null;
    let orbComboCount = 0;
    let lastOrbCollectAt = -10;

    // Reset Player Spawn when entering a world
    const sp = worldRef.current.spawnPoint || [0, 1.2, 0];
    playerPhysicsRef.current.pos.set(sp[0], sp[1], sp[2]);
    playerPhysicsRef.current.respawnPos.set(sp[0], sp[1], sp[2]);
    playerPhysicsRef.current.vel.set(0, 0, 0);
    playerPhysicsRef.current.currentCheckpoint = 0;

    // Player Avatar Instance
    const playerAvatar = buildProceduralAvatar(avatarConfigRef.current);
    playerAvatar.setHeldTool(statsRef.current.activeTool);
    playerAvatarRef.current = playerAvatar;
    scene.add(playerAvatar.group);

    // Rebuild Server-Tiered Bot Avatars with Player-like AI Physics State
    interface BotAIState {
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      rotationY: number;
      isGrounded: boolean;
      mode: 'explore' | 'sprint' | 'pause' | 'emote' | 'chase_player';
      modeTimer: number;
      jumpCooldown: number;
      targetPos: THREE.Vector3;
      targetPlatform: WorldObject | null;
      activeEmote: AvatarEmote;
      desiredSpeed: number;
    }

    botsRef.current = createServerBots(serverType);
    const botNodes: { bot: BotPlayer; node: AvatarNode; ai: BotAIState }[] = [];
    const initialWalkables = worldRef.current.objects.filter(
      (o) => o.isSolid && o.type !== 'lava' && o.type !== 'laser_barrier'
    );
    const basePlat = initialWalkables[0];
    const baseTopY = basePlat ? basePlat.position[1] + basePlat.size[1] / 2 : sp[1];

    botsRef.current.forEach((bot, idx) => {
      const bNode = buildProceduralAvatar(bot.avatar);
      const startX = basePlat ? basePlat.position[0] + (idx - 1.5) * 2.2 : bot.position[0];
      const startZ = basePlat ? basePlat.position[2] + (idx % 2 === 0 ? 2 : -2) : bot.position[2];
      bot.position = [startX, baseTopY, startZ];
      bNode.group.position.set(startX, baseTopY, startZ);
      bNode.group.userData = { botId: bot.id };
      const isCombatWorld = ['Arena', 'Sci-Fi', 'RPG', 'Martial Arts', 'Pirate', 'Cyberpunk'].includes(worldRef.current.category);
      if (isCombatWorld) {
        bNode.setHeldTool('laser_blaster');
      }
      scene.add(bNode.group);
      botNodes.push({
        bot,
        node: bNode,
        ai: {
          pos: new THREE.Vector3(startX, baseTopY, startZ),
          vel: new THREE.Vector3(0, 0, 0),
          rotationY: Math.PI * (idx * 0.5),
          isGrounded: true,
          mode: idx % 2 === 0 ? 'explore' : 'sprint',
          modeTimer: 1.5 + idx * 0.6,
          jumpCooldown: 1.2 + idx * 0.5,
          targetPos: new THREE.Vector3(startX, baseTopY, startZ - 4),
          targetPlatform: basePlat || null,
          activeEmote: 'idle',
          desiredSpeed: 6.5,
        },
      });
    });

    // Lasers
    const laserBeamsGroup = new THREE.Group();
    scene.add(laserBeamsGroup);
    const activeLasers: { mesh: THREE.Mesh; dir: THREE.Vector3; life: number; isBot?: boolean }[] = [];

    // Selection Wireframe Highlight Box (Studio Mode)
    const selectionBoxHelper = new THREE.BoxHelper(new THREE.Object3D(), 0x22d3ee);
    selectionBoxHelper.visible = false;
    scene.add(selectionBoxHelper);

    const updateHighlight = (selId: string | null, studio: boolean) => {
      if (!studio || !selId) {
        selectionBoxHelper.visible = false;
        return;
      }
      const targetMesh = interactiveObjectsMap.get(selId);
      if (targetMesh) {
        targetMesh.updateMatrixWorld(true);
        selectionBoxHelper.setFromObject(targetMesh);
        selectionBoxHelper.visible = true;
      } else {
        selectionBoxHelper.visible = false;
      }
    };
    updateHighlightRef.current = updateHighlight;

    const tycoonGemGeom = new THREE.DodecahedronGeometry(0.36);
    const sharedLaserGeom = new THREE.CylinderGeometry(0.12, 0.12, 2.5, 8);
    sharedLaserGeom.rotateX(Math.PI / 2);
    const playerLaserMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const botLaserMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    const clearTycoonGems = () => {
      for (const g of tycoonStateRef.current.gems) {
        worldGroup.remove(g.mesh);
        const mat = g.mesh.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else {
          mat.dispose();
        }
      }
      tycoonStateRef.current.gems = [];
      tycoonStateRef.current.dropTimers.clear();
    };

    // Build World Geometry Function (Uses Sculpted Composite Multi-Part Props + disposes stale meshes cleanly)
    const rebuildWorld = (currentWorld: GameWorld) => {
      clearTycoonGems();
      while (worldGroup.children.length > 0) {
        const child = worldGroup.children[0];
        worldGroup.remove(child);
        disposeMeshHierarchy(child);
      }
      interactiveObjectsMap.clear();
      solidColliders.length = 0;
      collectedOrbsRespawnMap.clear();

      applyAtmosphere();

      currentWorld.objects.forEach((obj) => {
        const mesh = buildWorldObject3D(obj);
        worldGroup.add(mesh);
        interactiveObjectsMap.set(obj.id, mesh);

        if (obj.isSolid) {
          mesh.updateMatrixWorld(true);
          let box: THREE.Box3;
          if (obj.type === 'checkpoint') {
            // Only collide with the low octagonal base pad, not the tall decorative flag/pole.
            const baseRadius = Math.max(obj.size[0], obj.size[2]) * 0.52;
            const baseHalfH = Math.max(0.22, obj.size[1]) * 0.5;
            const [cx, cy, cz] = obj.position;
            box = new THREE.Box3(
              new THREE.Vector3(cx - baseRadius, cy - baseHalfH, cz - baseRadius),
              new THREE.Vector3(cx + baseRadius, cy + baseHalfH, cz + baseRadius)
            );
          } else {
            box = new THREE.Box3().setFromObject(mesh);
          }
          solidColliders.push({ box, obj, mesh });
        }
      });

      updateHighlight(selectedObjIdRef.current, isStudioRef.current);
    };

    rebuildWorldRef.current = rebuildWorld;
    rebuildWorld(worldRef.current);

    // Laser firing (uses shared pooled geometry & material for zero leak)
    const fireLaserBeam = (fromPos: THREE.Vector3, dir: THREE.Vector3, isBot: boolean = false) => {
      soundEngine.playLaser();
      const laserMesh = new THREE.Mesh(sharedLaserGeom, isBot ? botLaserMat : playerLaserMat);
      laserMesh.position.copy(fromPos);
      laserMesh.quaternion.setFromUnitVectors(_unitZ, dir);

      laserBeamsGroup.add(laserMesh);
      activeLasers.push({ mesh: laserMesh, dir, life: 1.8, isBot });

      if (!isBot) {
        botNodes.forEach(({ bot, node }) => {
          const dist = node.group.position.distanceTo(fromPos);
          if (dist < 45) {
            const toBot = node.group.position.clone().sub(fromPos).normalize();
            if (dir.dot(toBot) > 0.94) {
              bot.health -= 35;
              soundEngine.playLaserHit();
              addPopup('-35 HP', '#ef4444', window.innerWidth / 2, window.innerHeight / 2 - 30);

              if (bot.health <= 0) {
                bot.health = 100;
                node.group.position.set(
                  (Math.random() - 0.5) * 35,
                  1.5,
                  (Math.random() - 0.5) * 35
                );
                statsRef.current.score += 1;
                statsRef.current.kills += 1;
                onUpdateStats({
                  score: statsRef.current.score,
                  kills: statsRef.current.kills,
                });
                onQuestProgressRef.current?.('kills', 1);
                onQuestProgressRef.current?.('score', 1);
                addPopup('+1 PTS KILL', '#38bdf8', window.innerWidth / 2, window.innerHeight / 2 - 70);
                if (onAddKillFeed) {
                  onAddKillFeed({
                    id: `kill_${Date.now()}`,
                    killer: avatarConfigRef.current.name,
                    victim: bot.name,
                    weapon: 'Laser Blaster',
                  });
                }
              }
            }
          }
        });
      }
    };

    // Respawn Player helper
    const respawnPlayer = () => {
      soundEngine.playOof();
      playerPhysicsRef.current.pos.copy(playerPhysicsRef.current.respawnPos);
      playerPhysicsRef.current.vel.set(0, 0, 0);
      playerPhysicsRef.current.invulnerableTimer = 1.2;
      statsRef.current.health = 100;
      statsRef.current.deaths += 1;
      onUpdateStats({
        health: 100,
        deaths: statsRef.current.deaths,
      });
      addPopup('OOF! Respawned', '#f87171', window.innerWidth / 2, window.innerHeight / 2);
    };

    // Input Listeners
    const isTypingInUI = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingInUI(e.target)) return;

      keysRef.current[e.code] = true;

      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
        shiftKeyPressTimeRef.current = performance.now();
      }

      if (e.code === 'Digit1') {
        playerAvatar.setHeldTool('hands');
        onUpdateStats({ activeTool: 'hands' });
      }
      if (e.code === 'Digit2') {
        playerAvatar.setHeldTool('laser_blaster');
        onUpdateStats({ activeTool: 'laser_blaster' });
      }
      if (e.code === 'Digit3') {
        playerAvatar.setHeldTool('gravity_gun');
        onUpdateStats({ activeTool: 'gravity_gun' });
      }
      if (e.code === 'Digit4') {
        playerAvatar.setHeldTool('builder_wand');
        onUpdateStats({ activeTool: 'builder_wand' });
      }

      if (e.code === 'KeyE') {
        playerPhysicsRef.current.currentEmote =
          playerPhysicsRef.current.currentEmote === 'dance_default' ? 'idle' : 'dance_default';
      }
      if (e.code === 'KeyF') {
        interactTriggerRef.current?.();
      }
      if (e.code === 'KeyR') {
        respawnPlayer();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        const heldMs = performance.now() - shiftKeyPressTimeRef.current;
        if (heldMs > 0 && heldMs < 240 && !isStudioRef.current) {
          soundEngine.playBlockPlace();
          onToggleShiftLockRef.current?.();
        }
        shiftKeyPressTimeRef.current = 0;
      }
    };

    const tryRequestPointerLock = () => {
      if (isMobileRef.current) return;
      try {
        if (document.pointerLockElement !== container && typeof container.requestPointerLock === 'function') {
          const maybePromise = container.requestPointerLock() as unknown;
          if (maybePromise && typeof (maybePromise as Promise<void>).catch === 'function') {
            (maybePromise as Promise<void>).catch(() => {});
          }
        }
      } catch {
        // Ignore pointer lock restriction in embedded sandboxes
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      mouseStateRef.current.isDown = true;
      mouseStateRef.current.button = e.button;
      mouseStateRef.current.prevX = e.clientX;
      mouseStateRef.current.prevY = e.clientY;
      mouseStateRef.current.hasPrev = true;

      if (e.button === 2) {
        mouseStateRef.current.rightDown = true;
      }

      if (settingsRef.current.shiftLock && !isStudioRef.current && !isMobileRef.current) {
        tryRequestPointerLock();
      }

      if (e.button === 0 && !isStudioRef.current && statsRef.current.activeTool === 'laser_blaster') {
        const spawnPos = playerPhysicsRef.current.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
        let shootDir: THREE.Vector3;
        if (settingsRef.current.shiftLock) {
          _raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
          const aimPoint = _raycaster.ray.origin.clone().addScaledVector(_raycaster.ray.direction, 45);
          shootDir = aimPoint.sub(spawnPos).normalize();
        } else {
          shootDir = new THREE.Vector3(
            -Math.sin(camStateRef.current.yaw),
            -Math.sin(camStateRef.current.pitch) * 0.45,
            -Math.cos(camStateRef.current.yaw)
          ).normalize();
        }
        fireLaserBeam(spawnPos, shootDir, false);
      }

      if (e.button === 0 && isStudioRef.current) {
        const rect = container.getBoundingClientRect();
        _mouse.x = ((e.clientX - rect.left) / container.clientWidth) * 2 - 1;
        _mouse.y = -((e.clientY - rect.top) / container.clientHeight) * 2 + 1;
        _raycaster.setFromCamera(_mouse, camera);

        const intersects = _raycaster.intersectObjects(worldGroup.children, true);
        if (intersects.length > 0) {
          // If Builder Wand active in Studio Mode, snap-place a new block onto the hit face!
          if (statsRef.current.activeTool === 'builder_wand' && !e.shiftKey) {
            const hit = intersects[0];
            const normal = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
            const placePoint = hit.point.clone().addScaledVector(normal, 1.0);
            const newId = `wand_${Date.now()}`;
            const newBlock: WorldObject = {
              id: newId,
              type: 'block',
              name: 'Placed Block',
              position: [
                Math.round(placePoint.x),
                Math.round(placePoint.y),
                Math.round(placePoint.z),
              ],
              size: [2, 2, 2],
              color: '#3b82f6',
              material: 'plastic',
              isSolid: true,
            };
            onWorldObjectsChangeRef.current([...worldRef.current.objects, newBlock]);
            onSelectObject(newId);
            soundEngine.playBlockPlace();
            addPopup('Block Placed! 🪄', '#22d3ee', e.clientX, e.clientY - 20);
            return;
          }

          let topObj: THREE.Object3D | null = intersects[0].object;
          while (topObj && !topObj.userData?.id && topObj.parent && topObj.parent !== worldGroup) {
            topObj = topObj.parent;
          }
          if (topObj && topObj.userData?.id) {
            onSelectObject(topObj.userData.id);
            soundEngine.playBlockPlace();
          }
        } else {
          onSelectObject(null);
        }
      }
    };

    let lastHoverCheckAt = 0;

    const onMouseMove = (e: MouseEvent) => {
      const isShiftLocked = settingsRef.current.shiftLock && !isStudioRef.current;
      const isPointerLocked = document.pointerLockElement === container;

      if (!mouseStateRef.current.hasPrev) {
        mouseStateRef.current.prevX = e.clientX;
        mouseStateRef.current.prevY = e.clientY;
        mouseStateRef.current.hasPrev = true;
        if (!isPointerLocked) return;
      }

      const rawDx = isPointerLocked ? e.movementX : e.movementX || (e.clientX - mouseStateRef.current.prevX);
      const rawDy = isPointerLocked ? e.movementY : e.movementY || (e.clientY - mouseStateRef.current.prevY);
      mouseStateRef.current.prevX = e.clientX;
      mouseStateRef.current.prevY = e.clientY;

      const overCanvas = e.target === renderer.domElement || isPointerLocked;
      const canRotate =
        isPointerLocked ||
        mouseStateRef.current.isDown ||
        mouseStateRef.current.rightDown ||
        (isShiftLocked && overCanvas);

      if (canRotate) {
        const sensitivity = settingsRef.current.cameraSensitivity || 1.0;
        const dx = Math.max(-120, Math.min(120, rawDx));
        const dy = Math.max(-120, Math.min(120, rawDy));

        camStateRef.current.yaw -= dx * 0.005 * sensitivity;
        camStateRef.current.pitch = Math.max(
          -0.25,
          Math.min(Math.PI * 0.45, camStateRef.current.pitch + dy * 0.005 * sensitivity)
        );
      }

      // Throttled 3D Bot Hover Card Raycast when cursor is visible over canvas
      const now = performance.now();
      if (!isPointerLocked && overCanvas && now - lastHoverCheckAt > 75) {
        lastHoverCheckAt = now;
        const rect = container.getBoundingClientRect();
        _mouse.x = ((e.clientX - rect.left) / container.clientWidth) * 2 - 1;
        _mouse.y = -((e.clientY - rect.top) / container.clientHeight) * 2 + 1;
        _raycaster.setFromCamera(_mouse, camera);

        const botRoots = botNodes.map((b) => b.node.group);
        const hits = _raycaster.intersectObjects(botRoots, true);
        if (hits.length > 0) {
          let curr: THREE.Object3D | null = hits[0].object;
          while (curr && !curr.userData?.botId) {
            curr = curr.parent;
          }
          const matched = curr ? botNodes.find((b) => b.bot.id === curr!.userData.botId) : null;
          if (matched) {
            setHoveredBotCard({
              bot: { ...matched.bot },
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
            });
          } else {
            setHoveredBotCard(null);
          }
        } else {
          setHoveredBotCard(null);
        }
      } else if (isPointerLocked || !overCanvas) {
        setHoveredBotCard(null);
      }
    };

    const onMouseLeave = () => {
      mouseStateRef.current.hasPrev = false;
      setHoveredBotCard(null);
    };

    const onMouseUp = (e: MouseEvent) => {
      mouseStateRef.current.isDown = false;
      if (e.button === 2) {
        mouseStateRef.current.rightDown = false;
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camStateRef.current.distance = Math.max(
        2.0,
        Math.min(26, camStateRef.current.distance + e.deltaY * 0.015)
      );
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    // Mobile Touch Camera Orbit, Pinch-to-Zoom & Tap Interaction
    let activeCamTouchId: number | null = null;
    let camTouchStartX = 0;
    let camTouchStartY = 0;
    let camTouchPrevX = 0;
    let camTouchPrevY = 0;
    let camTouchMovedDist = 0;
    let pinchPrevDist: number | null = null;

    const getTouchDistance = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchPrevDist = getTouchDistance(e.touches[0], e.touches[1]);
        activeCamTouchId = null;
        return;
      }
      if (e.touches.length === 1 && activeCamTouchId === null) {
        const t = e.touches[0];
        activeCamTouchId = t.identifier;
        camTouchStartX = t.clientX;
        camTouchStartY = t.clientY;
        camTouchPrevX = t.clientX;
        camTouchPrevY = t.clientY;
        camTouchMovedDist = 0;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      if (e.touches.length === 2) {
        const curDist = getTouchDistance(e.touches[0], e.touches[1]);
        if (pinchPrevDist !== null) {
          const deltaDist = pinchPrevDist - curDist;
          camStateRef.current.distance = Math.max(
            2.0,
            Math.min(26, camStateRef.current.distance + deltaDist * 0.035)
          );
        }
        pinchPrevDist = curDist;
        return;
      }

      if (activeCamTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeCamTouchId) {
          const dx = t.clientX - camTouchPrevX;
          const dy = t.clientY - camTouchPrevY;
          camTouchPrevX = t.clientX;
          camTouchPrevY = t.clientY;
          camTouchMovedDist += Math.hypot(dx, dy);

          const sensitivity = settingsRef.current.cameraSensitivity || 1.0;
          camStateRef.current.yaw -= dx * 0.0065 * sensitivity;
          camStateRef.current.pitch = Math.max(
            -0.25,
            Math.min(Math.PI * 0.45, camStateRef.current.pitch + dy * 0.0065 * sensitivity)
          );
          break;
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinchPrevDist = null;
      }
      if (activeCamTouchId === null) return;

      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeCamTouchId) {
          const wasTap = camTouchMovedDist < 12 && Math.hypot(t.clientX - camTouchStartX, t.clientY - camTouchStartY) < 12;
          activeCamTouchId = null;

          if (wasTap) {
            const rect = container.getBoundingClientRect();
            const tapX = t.clientX;
            const tapY = t.clientY;

            if (isStudioRef.current) {
              _mouse.x = ((tapX - rect.left) / container.clientWidth) * 2 - 1;
              _mouse.y = -((tapY - rect.top) / container.clientHeight) * 2 + 1;
              _raycaster.setFromCamera(_mouse, camera);

              const intersects = _raycaster.intersectObjects(worldGroup.children, true);
              if (intersects.length > 0) {
                if (statsRef.current.activeTool === 'builder_wand') {
                  const hit = intersects[0];
                  const normal = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
                  const placePoint = hit.point.clone().addScaledVector(normal, 1.0);
                  const newId = `wand_${Date.now()}`;
                  const newBlock: WorldObject = {
                    id: newId,
                    type: 'block',
                    name: 'Placed Block',
                    position: [Math.round(placePoint.x), Math.round(placePoint.y), Math.round(placePoint.z)],
                    size: [2, 2, 2],
                    color: '#3b82f6',
                    material: 'plastic',
                    isSolid: true,
                  };
                  onWorldObjectsChangeRef.current([...worldRef.current.objects, newBlock]);
                  onSelectObject(newId);
                  soundEngine.playBlockPlace();
                  addPopup('Block Placed! 🪄', '#22d3ee', tapX - rect.left, tapY - rect.top - 20);
                  return;
                }

                let topObj: THREE.Object3D | null = intersects[0].object;
                while (topObj && !topObj.userData?.id && topObj.parent && topObj.parent !== worldGroup) {
                  topObj = topObj.parent;
                }
                if (topObj && topObj.userData?.id) {
                  onSelectObject(topObj.userData.id);
                  soundEngine.playBlockPlace();
                }
              } else {
                onSelectObject(null);
              }
            } else if (statsRef.current.activeTool === 'laser_blaster') {
              const spawnPos = playerPhysicsRef.current.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
              if (settingsRef.current.shiftLock) {
                _raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
              } else {
                _mouse.x = ((tapX - rect.left) / container.clientWidth) * 2 - 1;
                _mouse.y = -((tapY - rect.top) / container.clientHeight) * 2 + 1;
                _raycaster.setFromCamera(_mouse, camera);
              }
              const aimPoint = _raycaster.ray.origin.clone().addScaledVector(_raycaster.ray.direction, 45);
              const shootDir = aimPoint.sub(spawnPos).normalize();
              fireLaserBeam(spawnPos, shootDir, false);
            }
          }
          break;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    container.addEventListener('mousedown', onMouseDown);
    container.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('contextmenu', onContextMenu);
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd);
    container.addEventListener('touchcancel', onTouchEnd);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    // Animation Tick Loop
    let clock = new THREE.Clock();
    let frameId = 0;
    let botShootCooldown = 0;
    let virtualFireCooldown = 0;
    let prevJumpHeld = false;
    let lastTelemetrySent = 0;

    const tick = () => {
      const delta = Math.min(clock.getDelta(), 0.1);
      const time = clock.getElapsedTime();

      // Gentle atmospheric particle & celestial drift
      skyDomeMesh.position.copy(playerPhysicsRef.current.pos);
      if (ambientParticles.visible) {
        ambientParticles.rotation.y += delta * 0.025;
        ambientParticles.position.y = Math.sin(time * 0.4) * 1.2;
      }

      const currentCat = worldRef.current.category;
      const isCombatMode = ['Arena', 'Sci-Fi', 'RPG', 'Martial Arts', 'Pirate', 'Cyberpunk'].includes(currentCat);
      const isTycoonMode = currentCat === 'Tycoon' || currentCat === 'Simulator';

      // Bot firing lasers in combat worlds
      if (isCombatMode && !isStudioRef.current) {
        botShootCooldown += delta;
        if (botShootCooldown > 2.6) {
          botShootCooldown = 0;
          const randomBot = botNodes[Math.floor(Math.random() * botNodes.length)];
          if (randomBot) {
            const bPos = randomBot.node.group.position.clone().add(new THREE.Vector3(0, 1.4, 0));
            const toPlayer = playerPhysicsRef.current.pos.clone().add(new THREE.Vector3(0, 1.2, 0)).sub(bPos).normalize();
            fireLaserBeam(bPos, toPlayer, true);
          }
        }
      }

      // Tycoon / Simulator automated diamond dropper & collector (each dropped diamond awards +1 B$)
      if (isTycoonMode && !isStudioRef.current) {
        const droppers = worldRef.current.objects.filter((o) => o.type === 'dropper');
        const collectors = worldRef.current.objects.filter((o) => o.type === 'collector');

        if (droppers.length > 0 && tycoonStateRef.current.gems.length < 18) {
          droppers.forEach((dropper) => {
            const interval = Math.max(1.2, dropper.metadata?.dropperRate || 2.0);
            const lastAt = tycoonStateRef.current.dropTimers.get(dropper.id) ?? -interval;
            if (time - lastAt >= interval) {
              tycoonStateRef.current.dropTimers.set(dropper.id, time);

              // Pair with targetPropId or nearest collector
              let targetCollector = dropper.metadata?.targetPropId
                ? collectors.find((c) => c.id === dropper.metadata?.targetPropId)
                : undefined;
              if (!targetCollector && collectors.length > 0) {
                let bestD = Infinity;
                for (const c of collectors) {
                  const d = Math.hypot(c.position[0] - dropper.position[0], c.position[2] - dropper.position[2]);
                  if (d < bestD) {
                    bestD = d;
                    targetCollector = c;
                  }
                }
              }

              const targetX = targetCollector ? targetCollector.position[0] : dropper.position[0];
              const targetZ = targetCollector ? targetCollector.position[2] : dropper.position[2] + 14;
              const beltY = targetCollector ? Math.max(0.85, targetCollector.position[1] - 0.1) : 0.9;
              const gemColor = new THREE.Color(dropper.color || '#06b6d4');

              const gemMat = new THREE.MeshStandardMaterial({
                color: gemColor,
                emissive: gemColor,
                emissiveIntensity: 0.95,
                roughness: 0.15,
                metalness: 0.35,
              });
              const gem = new THREE.Mesh(tycoonGemGeom, gemMat);
              gem.position.set(
                dropper.position[0],
                Math.max(beltY + 0.4, dropper.position[1] - 0.8),
                dropper.position[2] + (targetZ >= dropper.position[2] ? 1.2 : -1.2)
              );
              worldGroup.add(gem);
              tycoonStateRef.current.gems.push({
                id: `gem_${dropper.id}_${Date.now()}_${Math.random()}`,
                mesh: gem,
                value: 1,
                targetX,
                targetZ,
                beltY,
              });
            }
          });
        }

        let coinsEarnedThisFrame = 0;
        for (let i = tycoonStateRef.current.gems.length - 1; i >= 0; i--) {
          const g = tycoonStateRef.current.gems[i];
          if (g.mesh.position.y > g.beltY) {
            g.mesh.position.y = Math.max(g.beltY, g.mesh.position.y - delta * 4.5);
          } else {
            const dx = g.targetX - g.mesh.position.x;
            const dz = g.targetZ - g.mesh.position.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 0.01) {
              const step = Math.min(dist, delta * 4.2);
              g.mesh.position.x += (dx / dist) * step;
              g.mesh.position.z += (dz / dist) * step;
            }
          }
          g.mesh.rotation.x += delta * 2;
          g.mesh.rotation.y += delta * 3;

          const distToTarget = Math.hypot(g.targetX - g.mesh.position.x, g.targetZ - g.mesh.position.z);
          if (distToTarget < 1.25) {
            worldGroup.remove(g.mesh);
            const mat = g.mesh.material;
            if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
            else mat.dispose();
            tycoonStateRef.current.gems.splice(i, 1);
            soundEngine.playCoin();
            coinsEarnedThisFrame += g.value;
            addPopup(`+${g.value} B$ 💎`, '#fbbf24', window.innerWidth / 2, window.innerHeight / 2 - 50);
          }
        }
        if (coinsEarnedThisFrame > 0) {
          statsRef.current.bloxCoins += coinsEarnedThisFrame;
          onUpdateStats({
            bloxCoins: statsRef.current.bloxCoins,
          });
        }
      }

      // Update Active Lasers
      for (let i = activeLasers.length - 1; i >= 0; i--) {
        const laser = activeLasers[i];
        laser.mesh.position.addScaledVector(laser.dir, delta * 75);
        laser.life -= delta;

        if (laser.isBot) {
          const distToPlayer = laser.mesh.position.distanceTo(playerPhysicsRef.current.pos);
          if (distToPlayer < 1.4 && playerPhysicsRef.current.invulnerableTimer <= 0) {
            soundEngine.playOof();
            const nextHp = Math.max(0, statsRef.current.health - 15);
            statsRef.current.health = nextHp;
            onUpdateStats({ health: nextHp });
            addPopup('-15 HP', '#ef4444', window.innerWidth / 2, window.innerHeight / 2);
            laser.life = 0;
            if (nextHp <= 0) {
              respawnPlayer();
            }
          }
        }

        if (laser.life <= 0) {
          laserBeamsGroup.remove(laser.mesh);
          activeLasers.splice(i, 1);
        }
      }

      // Animate Energy Orbs, Spinners, DJ Booths, Fountains, Arcade Screens & Dance Floors
      const hasOrbMagnet =
        statsRef.current.hasDoubleJump ||
        (statsRef.current.ownedPasses || []).some((p) => p.includes('magnet') || p.includes('orb') || p.includes('star'));
      const orbMagnetRadius = hasOrbMagnet ? 4.8 : 2.3;

      // Respawn collected Star Orbs after 6s with a crisp pop-in scale animation
      for (const [orbId, respawnAt] of collectedOrbsRespawnMap.entries()) {
        if (time >= respawnAt) {
          collectedOrbsRespawnMap.delete(orbId);
          const m = interactiveObjectsMap.get(orbId);
          if (m) {
            m.visible = true;
            m.scale.setScalar(0.15);
          }
        }
      }

      let closestInteract: { id: string; label: string; type: WorldObject['type']; dist: number } | null = null;

      for (const [id, mesh] of interactiveObjectsMap.entries()) {
        const objDef = worldRef.current.objects.find((o) => o.id === id);
        if (!objDef) continue;

        if (objDef.type === 'coin') {
          if (!mesh.visible) continue;
          if (mesh.scale.x < 0.995) {
            const nextScale = THREE.MathUtils.damp(mesh.scale.x, 1, 12, delta);
            mesh.scale.setScalar(nextScale);
          }
          mesh.rotation.y += delta * 2.2;
          mesh.position.y = objDef.position[1] + Math.sin(time * 3 + objDef.position[0]) * 0.22;

          if (!isStudioRef.current) {
            const dist = playerPhysicsRef.current.pos.distanceTo(mesh.position);
            if (dist < orbMagnetRadius) {
              soundEngine.playCoin();
              mesh.visible = false;
              collectedOrbsRespawnMap.set(id, time + 6);
              if (time - lastOrbCollectAt <= 4.5) {
                orbComboCount = Math.min(5, orbComboCount + 1);
              } else {
                orbComboCount = 1;
              }
              lastOrbCollectAt = time;
              statsRef.current.score += 1;
              onUpdateStats({
                score: statsRef.current.score,
              });
              onQuestProgressRef.current?.('orbs', 1);
              onQuestProgressRef.current?.('score', 1);
              const comboSuffix = orbComboCount >= 2 ? ` • ${orbComboCount}x STREAK!` : '';
              addPopup(
                `+1 PTS ★${comboSuffix}`,
                orbComboCount >= 3 ? '#facc15' : '#38bdf8',
                container.clientWidth / 2,
                container.clientHeight / 2 - 40
              );
            }
          }
        } else if (objDef.type === 'spinner') {
          const speed = objDef.metadata?.spinSpeed || 1.5;
          mesh.rotation.y += delta * speed;
        } else if (
          objDef.type === 'dj_booth' ||
          objDef.type === 'fountain' ||
          objDef.type === 'dance_floor' ||
          objDef.type === 'checkpoint' ||
          objDef.type === 'arcade_cabinet' ||
          objDef.type === 'bar_counter' ||
          objDef.type === 'sofa' ||
          objDef.type === 'pool_table' ||
          objDef.type === 'dropper' ||
          objDef.type === 'collector'
        ) {
          // Animate child parts by animRole
          mesh.traverse((child) => {
            const role = child.userData?.animRole;
            if (!role) return;
            if (role === 'dj_platter_l') child.rotation.y += delta * 4.5;
            else if (role === 'dj_platter_r') child.rotation.y -= delta * 3.8;
            else if (role === 'dj_eq') {
              const idx = child.userData.eqIndex || 0;
              child.scale.y = 0.45 + Math.abs(Math.sin(time * 6.5 + idx * 1.1)) * 1.15;
            } else if (role === 'fountain_crown') {
              child.rotation.z += delta * 1.6;
              child.scale.setScalar(0.95 + Math.sin(time * 4) * 0.08);
            } else if (role === 'checkpoint_ring') {
              child.rotation.z += delta * 1.4;
            } else if (role === 'dance_tiles') {
              const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
              if (mat) {
                mat.emissiveIntensity = 0.8 + Math.sin(time * 4.5) * 0.35;
              }
            }
          });

          // Proximity check for interactive lounge / arcade / tycoon props
          if (
            !isStudioRef.current &&
            (objDef.type === 'arcade_cabinet' ||
              objDef.type === 'dj_booth' ||
              objDef.type === 'bar_counter' ||
              objDef.type === 'sofa' ||
              objDef.type === 'pool_table' ||
              objDef.type === 'fountain' ||
              objDef.type === 'dropper' ||
              objDef.type === 'collector')
          ) {
            const dist = playerPhysicsRef.current.pos.distanceTo(mesh.position);
            const interactRange = objDef.type === 'dropper' || objDef.type === 'collector' ? 5.2 : 4.2;
            if (dist < interactRange && (!closestInteract || dist < closestInteract.dist)) {
              const defaultLabel =
                objDef.type === 'arcade_cabinet'
                  ? 'Play Arcade (+1 PTS)'
                  : objDef.type === 'dj_booth'
                    ? 'Drop the Beat (+1 PTS)'
                    : objDef.type === 'bar_counter'
                      ? 'Order Nova Espresso (+1 PTS)'
                      : objDef.type === 'sofa'
                        ? 'Chill & Heal (+HP)'
                        : objDef.type === 'pool_table'
                          ? 'Sink Trick Shot (+1 PTS)'
                          : objDef.type === 'dropper'
                            ? 'Overclock Dropper (+1 PTS)'
                            : objDef.type === 'collector'
                              ? 'Harvest Vault (+1 PTS)'
                              : 'Toss Lucky Coin (+1 PTS)';
              closestInteract = {
                id: objDef.id,
                label: objDef.metadata?.interactiveLabel || defaultLabel,
                type: objDef.type,
                dist,
              };
            }
          }
        }
      }

      if ((closestInteract?.id ?? null) !== lastShownPromptId) {
        lastShownPromptId = closestInteract?.id ?? null;
        setNearbyInteractProp(
          closestInteract ? { id: closestInteract.id, label: closestInteract.label, type: closestInteract.type } : null
        );
      }

      interactTriggerRef.current = () => {
        if (!closestInteract) return;
        const cdUntil = propCooldownsMap.get(closestInteract.id) || 0;
        if (time < cdUntil) {
          addPopup('Cooling down...', '#94a3b8', container.clientWidth / 2, container.clientHeight / 2 - 40);
          return;
        }
        propCooldownsMap.set(closestInteract.id, time + 8);

        if (closestInteract.type === 'arcade_cabinet') {
          soundEngine.playCoin();
          statsRef.current.score += 1;
          onUpdateStats({ score: statsRef.current.score });
          onQuestProgressRef.current?.('score', 1);
          addPopup('ARCADE HIGH SCORE! +1 PTS 🕹️', '#facc15', container.clientWidth / 2, container.clientHeight / 2 - 45);
        } else if (closestInteract.type === 'dj_booth') {
          soundEngine.playCheckpoint();
          confetti({ particleCount: 55, spread: 80, origin: { y: 0.6 } });
          playerPhysicsRef.current.currentEmote = 'dance_floss';
          statsRef.current.score += 1;
          onUpdateStats({ score: statsRef.current.score });
          onQuestProgressRef.current?.('score', 1);
          addPopup('BEAT DROPPED! +1 PTS 🎧', '#ec4899', container.clientWidth / 2, container.clientHeight / 2 - 45);
        } else if (closestInteract.type === 'bar_counter') {
          soundEngine.playBouncePad();
          tempEspressoBuffUntil = time + 12;
          statsRef.current.score += 1;
          onUpdateStats({ score: statsRef.current.score });
          onQuestProgressRef.current?.('score', 1);
          addPopup('ESPRESSO TURBO (12s)! +1 PTS ☕', '#f59e0b', container.clientWidth / 2, container.clientHeight / 2 - 45);
        } else if (closestInteract.type === 'sofa') {
          soundEngine.playCoin();
          onUpdateStats({ health: 100 });
          playerPhysicsRef.current.currentEmote = 'wave';
          addPopup('VIP LOUNGE CHILL (+100 HP) 🛋️', '#34d399', container.clientWidth / 2, container.clientHeight / 2 - 45);
        } else if (closestInteract.type === 'pool_table') {
          soundEngine.playBlockPlace();
          statsRef.current.score += 1;
          onUpdateStats({ score: statsRef.current.score });
          onQuestProgressRef.current?.('score', 1);
          addPopup('TRICK SHOT! +1 PTS 🎱', '#10b981', container.clientWidth / 2, container.clientHeight / 2 - 45);
        } else if (closestInteract.type === 'fountain') {
          soundEngine.playCoin();
          confetti({ particleCount: 30, spread: 50, origin: { y: 0.65 } });
          statsRef.current.score += 1;
          onUpdateStats({ score: statsRef.current.score });
          onQuestProgressRef.current?.('score', 1);
          addPopup('LUCKY FOUNTAIN WISH! +1 PTS ⛲', '#38bdf8', container.clientWidth / 2, container.clientHeight / 2 - 45);
        } else if (closestInteract.type === 'dropper') {
          soundEngine.playBouncePad();
          confetti({ particleCount: 35, spread: 60, origin: { y: 0.6 } });
          statsRef.current.score += 1;
          onUpdateStats({ score: statsRef.current.score });
          onQuestProgressRef.current?.('score', 1);
          addPopup('DROPPER OVERCLOCKED! +1 PTS ⚙️', '#38bdf8', container.clientWidth / 2, container.clientHeight / 2 - 45);
        } else if (closestInteract.type === 'collector') {
          soundEngine.playCheckpoint();
          confetti({ particleCount: 45, spread: 70, origin: { y: 0.6 } });
          statsRef.current.score += 1;
          onUpdateStats({ score: statsRef.current.score });
          onQuestProgressRef.current?.('score', 1);
          addPopup('VAULT HARVESTED! +1 PTS 💎', '#facc15', container.clientWidth / 2, container.clientHeight / 2 - 45);
        }
      };

      // Disappearing Blocks
      disappearingBlocksRef.current.forEach((data, id) => {
        const mesh = interactiveObjectsMap.get(id);
        if (!mesh) return;
        const elapsed = time - data.steppedTime;
        if (!data.vanished && elapsed > 1.2) {
          data.vanished = true;
          data.respawnTime = time + 2.5;
          mesh.visible = false;
        } else if (data.vanished && time > data.respawnTime) {
          data.vanished = false;
          mesh.visible = true;
          disappearingBlocksRef.current.delete(id);
        }
      });

      // PLAYER MOVEMENT & PLATFORMER PHYSICS
      const phys = playerPhysicsRef.current;
      const keys = keysRef.current;
      const vIn = externalVirtualInputRef?.current || fallbackVirtualInputRef.current;

      // Mobile Virtual Fire Button support
      virtualFireCooldown = Math.max(0, virtualFireCooldown - delta);
      if (vIn?.fire && !isStudioRef.current && statsRef.current.activeTool === 'laser_blaster' && virtualFireCooldown <= 0) {
        virtualFireCooldown = 0.24;
        const spawnPos = phys.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
        _raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const aimPoint = _raycaster.ray.origin.clone().addScaledVector(_raycaster.ray.direction, 45);
        const shootDir = aimPoint.sub(spawnPos).normalize();
        fireLaserBeam(spawnPos, shootDir, false);
      }

      const isSprinting = keys['ShiftLeft'] || keys['ShiftRight'] || Boolean(vIn?.sprint);
      const espressoMult = time < tempEspressoBuffUntil ? 1.25 : 1.0;
      const passSpeedMult = (statsRef.current.speedMultiplier || 1.0) * espressoMult;
      const baseSpeed = (isSprinting ? 12.5 : 7.5) * passSpeedMult;

      _v1.set(0, 0, 0);

      if (keys['KeyW'] || keys['ArrowUp']) _v1.z -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) _v1.z += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) _v1.x -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) _v1.x += 1;

      if (vIn && (Math.abs(vIn.forward) > 0.08 || Math.abs(vIn.strafe) > 0.08)) {
        _v1.x += vIn.strafe;
        _v1.z -= vIn.forward;
      }

      const inputMag = Math.min(1, _v1.length());
      const hasMovementInput = inputMag > 0.05;

      if (hasMovementInput) {
        phys.currentEmote = 'walk';
        _v1.normalize();
        _v1.applyAxisAngle(new THREE.Vector3(0, 1, 0), camStateRef.current.yaw);

        const targetSpeed = baseSpeed * inputMag;
        phys.vel.x = THREE.MathUtils.damp(phys.vel.x, _v1.x * targetSpeed, 16, delta);
        phys.vel.z = THREE.MathUtils.damp(phys.vel.z, _v1.z * targetSpeed, 16, delta);

        if (settingsRef.current.shiftLock && !isStudioRef.current) {
          // In Shift-Lock mode: Avatar strictly aligns with camera forward direction via shortest-angle damp
          const camForwardAngle = Math.atan2(-Math.sin(camStateRef.current.yaw), -Math.cos(camStateRef.current.yaw));
          phys.rotationY = dampAngle(phys.rotationY, camForwardAngle, 26, delta);
        } else {
          // Free Camera mode: Avatar faces the direction of travel (_v1.x, _v1.z)
          const targetRot = Math.atan2(_v1.x, _v1.z);
          phys.rotationY = dampAngle(phys.rotationY, targetRot, 18, delta);
        }
      } else {
        phys.currentEmote = avatarConfigRef.current.currentEmote || 'idle';
        phys.vel.x = THREE.MathUtils.damp(phys.vel.x, 0, 20, delta);
        phys.vel.z = THREE.MathUtils.damp(phys.vel.z, 0, 20, delta);

        if (settingsRef.current.shiftLock && !isStudioRef.current) {
          const camForwardAngle = Math.atan2(-Math.sin(camStateRef.current.yaw), -Math.cos(camStateRef.current.yaw));
          phys.rotationY = dampAngle(phys.rotationY, camForwardAngle, 26, delta);
        }
      }

      // Studio Mode Free-Fly vs Normal Platformer Gravity & Jump
      const jumpHeld = Boolean(keys['Space'] || (vIn && vIn.jump));
      const jumpJustPressed = jumpHeld && !prevJumpHeld;
      prevJumpHeld = jumpHeld;

      if (isStudioRef.current) {
        phys.vel.y = 0;
        if (jumpHeld) phys.vel.y = 11;
        if (keys['KeyC'] || keys['ControlLeft']) phys.vel.y = -11;
      } else {
        if (phys.isGrounded) {
          phys.coyoteTimer = 0.15;
          phys.doubleJumpUsed = false;
        } else {
          phys.coyoteTimer = Math.max(0, phys.coyoteTimer - delta);
        }

        if (jumpHeld) {
          if (phys.coyoteTimer > 0) {
            phys.vel.y = 13.5;
            phys.isGrounded = false;
            phys.coyoteTimer = 0;
            soundEngine.playJump();
          } else if (jumpJustPressed && statsRef.current.hasDoubleJump && !phys.doubleJumpUsed && phys.vel.y < 6) {
            phys.vel.y = 13.5;
            phys.doubleJumpUsed = true;
            soundEngine.playJump();
            addPopup('DOUBLE JUMP! 🪽', '#38bdf8', container.clientWidth / 2, container.clientHeight / 2 - 30);
          }
        }

        phys.vel.y -= worldRef.current.gravity * delta;
      }

      let nextX = phys.pos.x + phys.vel.x * delta;
      let nextY = phys.pos.y + phys.vel.y * delta;
      let nextZ = phys.pos.z + phys.vel.z * delta;

      const playerRadius = 0.5;
      const playerHeight = 2.0;
      let grounded = false;

      // 3D Collision with wall sliding & auto-step
      for (const { box, obj, mesh } of solidColliders) {
        if (!mesh.visible || isStudioRef.current) continue;

        const isHorizontallyOver =
          nextX + playerRadius > box.min.x &&
          nextX - playerRadius < box.max.x &&
          nextZ + playerRadius > box.min.z &&
          nextZ - playerRadius < box.max.z;

        if (isHorizontallyOver) {
          let topY = box.max.y;

          // Smooth sloped incline collision for ramps (climbs toward local -Z, rotation-aware)
          if (obj.type === 'ramp') {
            const rotY = obj.rotation?.[1] || 0;
            const dx = nextX - obj.position[0];
            const dz = nextZ - obj.position[2];
            const localZ = dx * Math.sin(rotY) + dz * Math.cos(rotY);
            const rampLen = Math.max(0.1, obj.size[2]);
            const t = THREE.MathUtils.clamp((rampLen / 2 - localZ) / rampLen, 0, 1);
            topY = THREE.MathUtils.lerp(box.min.y, box.max.y, t);
          }

          const canStepUp = phys.pos.y >= topY - 0.65 && phys.pos.y <= topY + 0.35;

          if ((phys.pos.y >= topY - 0.45 && nextY <= topY + 0.18 && phys.vel.y <= 0) || (canStepUp && hasMovementInput && phys.vel.y <= 0)) {
            nextY = topY;
            phys.vel.y = 0;
            grounded = true;

            if (obj.type === 'jumppad' || obj.type === 'bouncy') {
              const boost = obj.metadata?.jumpBoost || 22;
              phys.vel.y = boost;
              grounded = false;
              soundEngine.playBouncePad();
              addPopup('MEGA LAUNCH!', '#a855f7', container.clientWidth / 2, container.clientHeight / 2 - 30);
            } else if (obj.type === 'trampoline') {
              phys.vel.y = obj.metadata?.jumpBoost || 28;
              grounded = false;
              soundEngine.playBouncePad();
            } else if (obj.type === 'speedpad') {
              phys.vel.x *= 2.0;
              phys.vel.z *= 2.0;
            } else if (obj.type === 'conveyor') {
              phys.vel.z += (obj.metadata?.conveyorSpeed || 3.5) * delta * 6;
            } else if (obj.type === 'dance_floor') {
              if (!hasMovementInput) {
                phys.currentEmote = 'dance_default';
              }
              if (time - lastDanceBonusTime > 4.5) {
                lastDanceBonusTime = time;
                statsRef.current.score += 1;
                onUpdateStats({ score: statsRef.current.score });
                onQuestProgressRef.current?.('score', 1);
                addPopup('+1 PTS 🪩 Groove!', '#e879f9', container.clientWidth / 2, container.clientHeight / 2 - 35);
              }
            } else if (obj.type === 'disappearing_block') {
              if (!disappearingBlocksRef.current.has(obj.id)) {
                disappearingBlocksRef.current.set(obj.id, {
                  steppedTime: time,
                  vanished: false,
                  respawnTime: 0,
                });
                soundEngine.playBlockPlace();
              }
            } else if (obj.type === 'lava' || obj.type === 'laser_barrier') {
              if (phys.invulnerableTimer <= 0) {
                soundEngine.playLavaSizzle();
                respawnPlayer();
              }
            } else if (obj.type === 'checkpoint') {
              const cpIdx = obj.metadata?.checkpointIndex ?? 0;
              if (cpIdx > phys.currentCheckpoint) {
                phys.currentCheckpoint = cpIdx;
                phys.respawnPos.set(obj.position[0], obj.position[1] + 1.2, obj.position[2]);
                soundEngine.playCheckpoint();
                const isMilestone = cpIdx > 0 && cpIdx % 3 === 0;
                const ptsReward = 1;
                statsRef.current.score += ptsReward;
                onUpdateStats({
                  checkpointsPassed: cpIdx,
                  score: statsRef.current.score,
                });
                onQuestProgressRef.current?.('checkpoints', 1);
                onQuestProgressRef.current?.('score', ptsReward);
                if (isMilestone) {
                  addPopup(`MILESTONE! +${ptsReward} PTS`, '#10b981', container.clientWidth / 2, container.clientHeight / 2 - 50);
                } else {
                  addPopup(`Checkpoint ${cpIdx + 1} Saved! +1 PTS`, '#38bdf8', container.clientWidth / 2, container.clientHeight / 2 - 50);
                }
                confetti({
                  particleCount: isMilestone ? 60 : 35,
                  spread: 60,
                  origin: { y: 0.7 },
                });
              }
            }
            continue;
          }
        }

        // Checkpoint pads are low step-on beacons and should never block sideways movement.
        if (obj.type === 'checkpoint') continue;

        const isVerticallyIntersecting = nextY < box.max.y - 0.1 && nextY + playerHeight > box.min.y + 0.1;

        if (isVerticallyIntersecting) {
          if (
            nextX + playerRadius > box.min.x &&
            nextX - playerRadius < box.max.x &&
            phys.pos.z + playerRadius > box.min.z &&
            phys.pos.z - playerRadius < box.max.z
          ) {
            if (phys.pos.x <= box.min.x) {
              nextX = box.min.x - playerRadius;
            } else if (phys.pos.x >= box.max.x) {
              nextX = box.max.x + playerRadius;
            }
            phys.vel.x = 0;
          }

          if (
            nextZ + playerRadius > box.min.z &&
            nextZ - playerRadius < box.max.z &&
            phys.pos.x + playerRadius > box.min.x &&
            phys.pos.x - playerRadius < box.max.x
          ) {
            if (phys.pos.z <= box.min.z) {
              nextZ = box.min.z - playerRadius;
            } else if (phys.pos.z >= box.max.z) {
              nextZ = box.max.z + playerRadius;
            }
            phys.vel.z = 0;
          }
        }
      }

      if (!phys.wasGrounded && grounded) {
        soundEngine.playLanding();
      }
      phys.wasGrounded = phys.isGrounded;
      phys.isGrounded = grounded;

      phys.pos.set(nextX, nextY, nextZ);

      // Footsteps sound
      const currentHorizontalSpeed = Math.sqrt(phys.vel.x * phys.vel.x + phys.vel.z * phys.vel.z);
      if (phys.isGrounded && currentHorizontalSpeed > 1.2) {
        phys.runCycleAccumulator += delta * currentHorizontalSpeed;
        if (phys.runCycleAccumulator > 3.6) {
          phys.runCycleAccumulator = 0;
          soundEngine.playFootstep();
        }
      }

      if (phys.invulnerableTimer > 0) {
        phys.invulnerableTimer = Math.max(0, phys.invulnerableTimer - delta);
      }

      // Void check
      if (phys.pos.y < -18) {
        respawnPlayer();
      }

      // Update Player Avatar mesh
      playerAvatar.group.position.copy(phys.pos);
      playerAvatar.group.rotation.y = phys.rotationY;
      playerAvatar.animate(
        delta,
        currentHorizontalSpeed,
        phys.isGrounded,
        phys.currentEmote,
        statsRef.current.activeTool
      );

      // Update Bots (Human-like Player Movement: smooth accel/decel, jumping across platforms, sprinting, pausing, strafing, emotes)
      const walkableColliders = solidColliders.filter(
        ({ obj, mesh }) => mesh.visible && obj.type !== 'lava' && obj.type !== 'laser_barrier'
      );
      const isArena = isCombatMode;

      botNodes.forEach(({ bot, node, ai }, i) => {
        ai.modeTimer -= delta;
        ai.jumpCooldown = Math.max(0, ai.jumpCooldown - delta);

        // Identify current collider standing under or near the bot
        const standingCollider = walkableColliders.find(({ box }) => {
          const margin = 0.65;
          return (
            ai.pos.x >= box.min.x - margin &&
            ai.pos.x <= box.max.x + margin &&
            ai.pos.z >= box.min.z - margin &&
            ai.pos.z <= box.max.z + margin &&
            Math.abs(ai.pos.y - box.max.y) < 1.6
          );
        });

        const playerDist = phys.pos.distanceTo(ai.pos);

        // Choose next natural player behavior when timer expires or target reached
        const horizDistToTarget = Math.hypot(ai.targetPos.x - ai.pos.x, ai.targetPos.z - ai.pos.z);
        if (ai.modeTimer <= 0 || ((ai.mode === 'explore' || ai.mode === 'sprint') && horizDistToTarget < 1.15)) {
          const roll = Math.random();

          if (isArena && playerDist < 22 && roll < 0.65) {
            // Combat strafe & circle around player
            ai.mode = 'chase_player';
            ai.modeTimer = 1.6 + Math.random() * 1.8;
            ai.desiredSpeed = 8.5 + Math.random() * 2.0;
            ai.activeEmote = 'walk';
            const strafeAngle = Math.atan2(ai.pos.z - phys.pos.z, ai.pos.x - phys.pos.x) + (Math.random() > 0.5 ? 0.9 : -0.9);
            const orbitRadius = 7 + Math.random() * 5;
            ai.targetPos.set(
              phys.pos.x + Math.cos(strafeAngle) * orbitRadius,
              phys.pos.y,
              phys.pos.z + Math.sin(strafeAngle) * orbitRadius
            );
          } else if (playerDist < 5.2 && roll < 0.35 && ai.mode !== 'emote') {
            // Stop and greet / emote near the player like a real player
            ai.mode = 'emote';
            ai.modeTimer = 1.5 + Math.random() * 1.5;
            ai.desiredSpeed = 0;
            ai.activeEmote =
              bot.tier === 'supreme'
                ? Math.random() > 0.45 ? 'dance_floss' : 'cheer'
                : bot.tier === 'premium'
                  ? Math.random() > 0.5 ? 'dance_default' : 'wave'
                  : Math.random() > 0.5 ? 'wave' : 'cheer';
          } else if (roll < 0.18 && ai.mode !== 'pause') {
            // Natural pause/look around
            ai.mode = 'pause';
            ai.modeTimer = 0.6 + Math.random() * 1.1;
            ai.desiredSpeed = 0;
            ai.activeEmote = 'idle';
          } else {
            // Pick an adjacent reachable platform or fresh waypoint on current platform
            ai.mode = roll > 0.62 ? 'sprint' : 'explore';
            ai.modeTimer = 2.0 + Math.random() * 2.4;
            ai.desiredSpeed = ai.mode === 'sprint' ? 10.2 : 6.8 + Math.random() * 1.2;
            ai.activeEmote = 'walk';

            if (walkableColliders.length > 0) {
              // Filter to platforms reachable within reasonable jump distance
              const reachable = walkableColliders.filter(({ obj }) => {
                const dx = obj.position[0] - ai.pos.x;
                const dz = obj.position[2] - ai.pos.z;
                const dy = (obj.position[1] + obj.size[1] / 2) - ai.pos.y;
                return Math.hypot(dx, dz) < 15 && dy <= 4.0 && dy >= -6.0;
              });

              const pool = reachable.length > 0 ? reachable : walkableColliders;
              const chosen =
                standingCollider && Math.random() < 0.45
                  ? standingCollider
                  : pool[Math.floor(Math.random() * pool.length)];

              ai.targetPlatform = chosen.obj;
              const insetX = Math.max(0.25, chosen.obj.size[0] / 2 - 0.8);
              const insetZ = Math.max(0.25, chosen.obj.size[2] / 2 - 0.8);
              ai.targetPos.set(
                chosen.obj.position[0] + (Math.random() * 2 - 1) * insetX,
                chosen.obj.position[1] + chosen.obj.size[1] / 2,
                chosen.obj.position[2] + (Math.random() * 2 - 1) * insetZ
              );
            }
          }
        }

        // Steering & velocity damping
        let moveDirX = 0;
        let moveDirZ = 0;
        if (ai.mode !== 'pause' && ai.mode !== 'emote') {
          const dx = ai.targetPos.x - ai.pos.x;
          const dz = ai.targetPos.z - ai.pos.z;
          const len = Math.hypot(dx, dz);
          if (len > 0.2) {
            moveDirX = dx / len;
            moveDirZ = dz / len;
          }
        }

        ai.vel.x = THREE.MathUtils.damp(ai.vel.x, moveDirX * ai.desiredSpeed, 12, delta);
        ai.vel.z = THREE.MathUtils.damp(ai.vel.z, moveDirZ * ai.desiredSpeed, 12, delta);

        const horizSpeed = Math.hypot(ai.vel.x, ai.vel.z);

        // Smooth human-like turning
        if (ai.mode === 'emote' && playerDist < 7.5) {
          const lookAtPlayerAngle = Math.atan2(phys.pos.x - ai.pos.x, phys.pos.z - ai.pos.z);
          ai.rotationY = dampAngle(ai.rotationY, lookAtPlayerAngle, 8, delta);
        } else if (horizSpeed > 0.35) {
          const desiredAngle = Math.atan2(ai.vel.x, ai.vel.z);
          ai.rotationY = dampAngle(ai.rotationY, desiredAngle, 12, delta);
        }

        // Edge-detection auto-jump + occasional natural player bunny-hop
        if (ai.isGrounded && ai.jumpCooldown <= 0 && horizSpeed > 1.8) {
          const probeX = ai.pos.x + (ai.vel.x / horizSpeed) * 1.15;
          const probeZ = ai.pos.z + (ai.vel.z / horizSpeed) * 1.15;
          const groundAhead = walkableColliders.some(
            ({ box }) =>
              probeX >= box.min.x &&
              probeX <= box.max.x &&
              probeZ >= box.min.z &&
              probeZ <= box.max.z &&
              Math.abs(box.max.y - ai.pos.y) < 1.5
          );

          const needsPlatformJump =
            !groundAhead &&
            ai.targetPlatform &&
            (!standingCollider || standingCollider.obj.id !== ai.targetPlatform.id);

          const bunnyHop = ai.mode === 'sprint' && groundAhead && Math.random() < 0.025;

          if (needsPlatformJump || bunnyHop) {
            ai.vel.y = 12.8;
            ai.isGrounded = false;
            ai.jumpCooldown = 1.1 + Math.random() * 1.2;
          } else if (!groundAhead && standingCollider) {
            // Turn smoothly back toward platform center instead of walking off edge blindly
            ai.targetPos.set(
              standingCollider.obj.position[0] + (Math.random() - 0.5) * Math.max(1, standingCollider.obj.size[0] * 0.4),
              standingCollider.box.max.y,
              standingCollider.obj.position[2] + (Math.random() - 0.5) * Math.max(1, standingCollider.obj.size[2] * 0.4)
            );
          }
        }

        // Apply real gravity
        ai.vel.y -= worldRef.current.gravity * delta;

        let bNextX = ai.pos.x + ai.vel.x * delta;
        let bNextY = ai.pos.y + ai.vel.y * delta;
        let bNextZ = ai.pos.z + ai.vel.z * delta;

        const botRadius = 0.45;
        let botGrounded = false;

        for (const { box, obj } of walkableColliders) {
          const overXZ =
            bNextX + botRadius > box.min.x &&
            bNextX - botRadius < box.max.x &&
            bNextZ + botRadius > box.min.z &&
            bNextZ - botRadius < box.max.z;

          if (overXZ) {
            let topY = box.max.y;
            if (obj.type === 'ramp') {
              const rotY = obj.rotation?.[1] || 0;
              const dx = bNextX - obj.position[0];
              const dz = bNextZ - obj.position[2];
              const localZ = dx * Math.sin(rotY) + dz * Math.cos(rotY);
              const rampLen = Math.max(0.1, obj.size[2]);
              const t = THREE.MathUtils.clamp((rampLen / 2 - localZ) / rampLen, 0, 1);
              topY = THREE.MathUtils.lerp(box.min.y, box.max.y, t);
            }
            if (ai.pos.y >= topY - 0.55 && bNextY <= topY + 0.15 && ai.vel.y <= 0) {
              bNextY = topY;
              ai.vel.y = 0;
              botGrounded = true;

              if (obj.type === 'jumppad' || obj.type === 'trampoline') {
                ai.vel.y = obj.metadata?.jumpBoost || 20;
                botGrounded = false;
              } else if (obj.type === 'speedpad') {
                ai.vel.x *= 1.35;
                ai.vel.z *= 1.35;
              } else if (obj.type === 'dance_floor' && ai.mode === 'pause') {
                ai.mode = 'emote';
                ai.activeEmote = Math.random() > 0.5 ? 'dance_floss' : 'dance_default';
              }
              continue;
            }
          }

          // Side wall sliding
          if (bNextY < box.max.y - 0.15 && bNextY + 1.8 > box.min.y + 0.15) {
            if (
              bNextX + botRadius > box.min.x &&
              bNextX - botRadius < box.max.x &&
              ai.pos.z + botRadius > box.min.z &&
              ai.pos.z - botRadius < box.max.z
            ) {
              bNextX = ai.pos.x <= box.min.x ? box.min.x - botRadius : box.max.x + botRadius;
              ai.vel.x = 0;
            }
            if (
              bNextZ + botRadius > box.min.z &&
              bNextZ - botRadius < box.max.z &&
              ai.pos.x + botRadius > box.min.x &&
              ai.pos.x - botRadius < box.max.x
            ) {
              bNextZ = ai.pos.z <= box.min.z ? box.min.z - botRadius : box.max.z + botRadius;
              ai.vel.z = 0;
            }
          }
        }

        ai.isGrounded = botGrounded;
        ai.pos.set(bNextX, bNextY, bNextZ);

        // Respawn cleanly onto a walkable platform if bot fell below map
        if (ai.pos.y < -10) {
          const safe = walkableColliders[i % Math.max(1, walkableColliders.length)];
          if (safe) {
            ai.pos.set(safe.obj.position[0], safe.box.max.y + 0.2, safe.obj.position[2]);
            ai.vel.set(0, 0, 0);
            ai.isGrounded = true;
            ai.targetPos.copy(ai.pos);
          }
        }

        bot.position = [ai.pos.x, ai.pos.y, ai.pos.z];
        node.group.position.copy(ai.pos);
        node.group.rotation.y = ai.rotationY;

        const botTool = isArena ? 'laser_blaster' : 'hands';
        const animEmote: AvatarEmote =
          !ai.isGrounded
            ? 'jump'
            : horizSpeed > 0.35
              ? 'walk'
              : ai.mode === 'emote'
                ? ai.activeEmote
                : 'idle';
        node.animate(delta, horizSpeed, ai.isGrounded, animEmote, botTool);
      });

      // Live Camera FOV sync
      const desiredFov = settingsRef.current.fov || 65;
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = desiredFov;
        camera.updateProjectionMatrix();
      }

      // Third-Person Follow Camera with smooth Roblox Shift-Lock Over-The-Shoulder Offset
      const targetShoulderMix = settingsRef.current.shiftLock && !isStudioRef.current ? 1 : 0;
      camStateRef.current.shoulderMix = THREE.MathUtils.damp(
        camStateRef.current.shoulderMix,
        targetShoulderMix,
        14,
        delta
      );

      _rightVec.set(Math.cos(camStateRef.current.yaw), 0, -Math.sin(camStateRef.current.yaw));
      const shoulderOffsetAmount = 1.2 * camStateRef.current.shoulderMix;

      _camOffset.set(
        Math.sin(camStateRef.current.yaw) * Math.cos(camStateRef.current.pitch),
        Math.sin(camStateRef.current.pitch),
        Math.cos(camStateRef.current.yaw) * Math.cos(camStateRef.current.pitch)
      ).multiplyScalar(camStateRef.current.distance);

      const targetLookAt = phys.pos
        .clone()
        .add(new THREE.Vector3(0, 1.5, 0))
        .addScaledVector(_rightVec, shoulderOffsetAmount);
      const targetCamPos = targetLookAt.clone().add(_camOffset);

      camera.position.lerp(targetCamPos, isStudioRef.current ? 0.25 : 0.35);
      camera.lookAt(targetLookAt);

      renderer.render(scene, camera);

      if (onTelemetryUpdateRef.current && time - lastTelemetrySent >= 0.14) {
        lastTelemetrySent = time;
        onTelemetryUpdateRef.current(
          [phys.pos.x, phys.pos.y, phys.pos.z],
          camStateRef.current.yaw,
          botNodes.map((b) => [b.ai.pos.x, b.ai.pos.y, b.ai.pos.z])
        );
      }

      frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(frameId);
      if (document.pointerLockElement === container) {
        document.exitPointerLock?.();
      }
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      container.removeEventListener('mousedown', onMouseDown);
      container.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('contextmenu', onContextMenu);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();

      clearTycoonGems();
      while (worldGroup.children.length > 0) {
        const child = worldGroup.children[0];
        worldGroup.remove(child);
        disposeMeshHierarchy(child);
      }
      tycoonGemGeom.dispose();
      sharedLaserGeom.dispose();
      playerLaserMat.dispose();
      botLaserMat.dispose();
      skyDomeGeom.dispose();
      skyDomeMat.dispose();
      celestialGeom.dispose();
      celestialMat.dispose();
      particleGeom.dispose();
      particleMat.dispose();
      envRT.dispose();
      playerAvatar.cleanup();
      botNodes.forEach((b) => b.node.cleanup());
      renderer.dispose();
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
    };
  }, [world.id, serverType]);

  // Manage browser Pointer Lock cleanly whenever Shift-Lock or Studio Mode toggles (desktop only)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    if (settings.shiftLock && !isStudioMode && !isMobile) {
      try {
        if (document.pointerLockElement !== container && typeof container.requestPointerLock === 'function') {
          const res = container.requestPointerLock() as unknown;
          if (res && typeof (res as Promise<void>).catch === 'function') {
            (res as Promise<void>).catch(() => {});
          }
        }
      } catch {
        // Ignore if not triggered by direct click; onMouseDown retries on click
      }
    } else if (document.pointerLockElement === container) {
      document.exitPointerLock?.();
    }
  }, [settings.shiftLock, isStudioMode, isMobile]);

  // Dynamically rebuild 3D world & selection wireframe when Studio edits world.objects or selection
  useEffect(() => {
    if (rebuildWorldRef.current) {
      rebuildWorldRef.current(world);
    }
    if (updateHighlightRef.current) {
      updateHighlightRef.current(selectedObjectId, isStudioMode);
    }
  }, [world, selectedObjectId, isStudioMode]);

  // Sync graphicsQuality and weatherPreset dynamically without world reload
  useEffect(() => {
    applyQualityRef.current?.();
  }, [settings.graphicsQuality]);

  useEffect(() => {
    applyAtmosphereRef.current?.();
  }, [settings.weatherPreset]);

  // Sync UI-selected held tool directly onto player's 3D avatar
  useEffect(() => {
    if (playerAvatarRef.current) {
      playerAvatarRef.current.setHeldTool(playerStats.activeTool);
    }
  }, [playerStats.activeTool]);

  // Dynamically update player avatar in-game when avatarConfig changes
  useEffect(() => {
    if (playerAvatarRef.current) {
      playerAvatarRef.current.updateConfig(avatarConfig);
    }
  }, [avatarConfig]);

  // Handle Skip Stage Teleportation
  const lastSkipRef = useRef(skipStageTrigger || 0);
  useEffect(() => {
    if (skipStageTrigger && skipStageTrigger !== lastSkipRef.current) {
      lastSkipRef.current = skipStageTrigger;
      const checkpoints = worldRef.current.objects
        .filter((o) => o.type === 'checkpoint')
        .sort((a, b) => (a.metadata?.checkpointIndex ?? 0) - (b.metadata?.checkpointIndex ?? 0));

      const nextCp = checkpoints.find(
        (cp) => (cp.metadata?.checkpointIndex ?? 0) > playerPhysicsRef.current.currentCheckpoint
      );

      if (nextCp) {
        const cpIdx = nextCp.metadata?.checkpointIndex ?? (playerPhysicsRef.current.currentCheckpoint + 1);
        playerPhysicsRef.current.currentCheckpoint = cpIdx;
        playerPhysicsRef.current.pos.set(nextCp.position[0], nextCp.position[1] + 1.2, nextCp.position[2]);
        playerPhysicsRef.current.respawnPos.copy(playerPhysicsRef.current.pos);
        playerPhysicsRef.current.vel.set(0, 0, 0);
        soundEngine.playCheckpoint();
        confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
        statsRef.current.score += 1;
        onUpdateStats({
          checkpointsPassed: cpIdx,
          score: statsRef.current.score,
        });
        addPopup('STAGE SKIPPED! +1 PTS 🚀', '#38bdf8', window.innerWidth / 2, window.innerHeight / 2 - 40);
      } else {
        // Teleport to highest victory point or spawn + offset
        const summit = worldRef.current.objects.find((o) => o.name?.includes('Victory') || o.name?.includes('Summit'));
        if (summit) {
          playerPhysicsRef.current.pos.set(summit.position[0], summit.position[1] + 1.5, summit.position[2]);
          playerPhysicsRef.current.respawnPos.copy(playerPhysicsRef.current.pos);
          playerPhysicsRef.current.vel.set(0, 0, 0);
          soundEngine.playCheckpoint();
          confetti({ particleCount: 100, spread: 90, origin: { y: 0.5 } });
          addPopup('SUMMIT REACHED! 🏆', '#facc15', window.innerWidth / 2, window.innerHeight / 2 - 40);
        }
      }
    }
  }, [skipStageTrigger]);

  const lastRespawnRef = useRef(respawnTrigger || 0);
  useEffect(() => {
    if (respawnTrigger && respawnTrigger !== lastRespawnRef.current) {
      lastRespawnRef.current = respawnTrigger;
      playerPhysicsRef.current.pos.copy(playerPhysicsRef.current.respawnPos);
      playerPhysicsRef.current.vel.set(0, 0, 0);
      playerPhysicsRef.current.invulnerableTimer = 1.2;
      soundEngine.playOof();
      addPopup('Respawned!', '#f87171', window.innerWidth / 2, window.innerHeight / 2);
    }
  }, [respawnTrigger]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-slate-950 touch-none">
      <div
        ref={mountRef}
        className={`absolute inset-0 w-full h-full touch-none ${
          settings.shiftLock ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {contextLost && (
        <div className="absolute inset-0 z-50 bg-slate-950/90 flex items-center justify-center text-center p-6">
          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-700 text-slate-200 max-w-sm space-y-2">
            <h3 className="font-black text-base">Restoring 3D Renderer...</h3>
            <p className="text-xs text-slate-400">Your graphics context was temporarily interrupted and will resume shortly.</p>
          </div>
        </div>
      )}

      {/* 3D Bot Player Hover Card */}
      {hoveredBotCard && !settings.shiftLock && (
        <div
          className="absolute pointer-events-none z-30 transition-transform duration-75"
          style={{
            left: `${Math.min(window.innerWidth - 300, hoveredBotCard.x + 16)}px`,
            top: `${Math.max(12, hoveredBotCard.y - 24)}px`,
          }}
        >
          <PlayerHoverCard
            name={hoveredBotCard.bot.name}
            avatar={hoveredBotCard.bot.avatar}
            tier={hoveredBotCard.bot.tier}
            currentWorld={world.title}
            score={hoveredBotCard.bot.score}
            kills={hoveredBotCard.bot.kills}
            isDarkMode={true}
          />
        </div>
      )}

      {/* Interactive Prop Prompt Pill ([F] / Tap) */}
      {nearbyInteractProp && !isStudioMode && (
        <div className="absolute bottom-24 md:bottom-28 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
          <button
            onClick={() => interactTriggerRef.current?.()}
            className="px-4 py-2 rounded-2xl bg-slate-950/90 hover:bg-slate-900 text-white font-black text-xs sm:text-sm border border-amber-400/70 shadow-2xl shadow-amber-500/20 flex items-center gap-2.5 backdrop-blur-md transition-all active:scale-95 cursor-pointer"
          >
            <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-black text-xs">
              {isMobile ? 'TAP' : 'F'}
            </span>
            <span>{nearbyInteractProp.label}</span>
          </button>
        </div>
      )}

      <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
        {popups.map((p) => (
          <div
            key={p.id}
            className="absolute font-black text-sm md:text-base animate-bounce drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
            style={{
              left: `${p.x}px`,
              top: `${p.y}px`,
              color: p.color,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {p.text}
          </div>
        ))}
      </div>
    </div>
  );
};
