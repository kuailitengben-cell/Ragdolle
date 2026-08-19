/**
 * Core 3D WebGL Canvas & Simulation Engine
 * Three.js + Cannon-es physics loop, character controller, articulated ragdolls,
 * 8-player bot collision simulation, camera modes, and stunt analytics.
 * Fully optimized for Mobile Touch Virtual Joystick and Jump/Fall Accidental Ragdolls.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { ArticulatedRagdoll } from '../physics/ragdoll';
import { StagePhysicsWorld } from '../physics/physicsWorld';
import { CharacterConfig, MultiplayerPlayer, ScoreBreakdown, StageDefinition } from '../types/game';
import { HUD } from './HUD';
import { ScoreResultModal } from './ScoreResultModal';
import { sounds } from '../audio/soundEffects';

interface ThreeCanvasProps {
  stage: StageDefinition;
  characterConfig: CharacterConfig;
  isMultiplayerMode: boolean;
  onExitToLobby: () => void;
  onNextStage?: () => void;
  onRecordHighScore: (stageId: string, score: number) => void;
}

export const ThreeCanvas: React.FC<ThreeCanvasProps> = ({
  stage,
  characterConfig,
  isMultiplayerMode,
  onExitToLobby,
  onNextStage,
  onRecordHighScore,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Simulation state refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const physicsWorldRef = useRef<StagePhysicsWorld | null>(null);
  const playerRagdollRef = useRef<ArticulatedRagdoll | null>(null);
  const botRagdollsRef = useRef<ArticulatedRagdoll[]>([]);

  // Player position & control state
  const playerPosRef = useRef<THREE.Vector3>(new THREE.Vector3(...stage.spawnPoint));
  const playerYawRef = useRef<number>(0);
  const walkPhaseRef = useRef<number>(0);
  const isGroundedRef = useRef<boolean>(true);
  const verticalVelocityRef = useRef<number>(0);
  const triggerJumpRef = useRef<boolean>(false);
  const isJumpingRef = useRef<boolean>(false);
  const jumpTakeoffYRef = useRef<number>(stage.spawnPoint[1]);
  const fallStartAltitudeRef = useRef<number>(stage.spawnPoint[1]);

  // Mobile Virtual Joystick input state
  const joystickVectorRef = useRef<{ x: number; y: number; isSprinting: boolean }>({
    x: 0,
    y: 0,
    isSprinting: false,
  });

  // Camera Orbit refs
  const cameraModeRef = useRef<'CHASE' | 'FIRST_PERSON' | 'FREE' | 'CRASH_CAM'>('CHASE');
  const [cameraMode, setCameraMode] = useState<'CHASE' | 'FIRST_PERSON' | 'FREE' | 'CRASH_CAM'>('CHASE');
  const camOrbitYaw = useRef<number>(0);
  const camOrbitPitch = useRef<number>(0.3);
  const isPointerDown = useRef<boolean>(false);
  const prevPointerPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Key input tracking
  const keysRef = useRef<{ [key: string]: boolean }>({});

  // Real-time HUD states
  const [speedKmh, setSpeedKmh] = useState(0);
  const [altitudeM, setAltitudeM] = useState(0);
  const [isRagdoll, setIsRagdoll] = useState(false);
  const [isDead, setIsDead] = useState(false);
  const [timeSec, setTimeSec] = useState(0);
  const [comboCount, setComboCount] = useState(0);
  const [comboMultiplier, setComboMultiplier] = useState(1.0);
  const [comboScore, setComboScore] = useState(0);
  const [activeStunts, setActiveStunts] = useState<any[]>([]);
  const [bodyParts, setBodyParts] = useState<any>({});
  const [deathRecord, setDeathRecord] = useState<any>(undefined);
  const [timeScale, setTimeScale] = useState(1.0);
  const [showResultModal, setShowResultModal] = useState(false);
  const [scoreBreakdown, setScoreBreakdown] = useState<ScoreBreakdown | null>(null);

  // Sync ref mirrors to avoid recreating 3D scene when state changes
  const isRagdollRef = useRef<boolean>(false);
  const isDeadRef = useRef<boolean>(false);
  const timeScaleRef = useRef<number>(1.0);
  const comboCountRef = useRef<number>(0);
  const comboMultiplierRef = useRef<number>(1.0);
  const comboScoreRef = useRef<number>(0);
  const deathRecordRef = useRef<any>(undefined);

  // Keep ref values up to date
  useEffect(() => {
    isRagdollRef.current = isRagdoll;
  }, [isRagdoll]);

  useEffect(() => {
    isDeadRef.current = isDead;
  }, [isDead]);

  useEffect(() => {
    timeScaleRef.current = timeScale;
  }, [timeScale]);

  // Analytics accumulators
  const flightDistanceRef = useRef<number>(0);
  const maxAltitudeRef = useRef<number>(0);
  const maxSpeedRef = useRef<number>(0);
  const airTimeSecRef = useRef<number>(0);
  const collisionCountRef = useRef<number>(0);
  const destructionPointsRef = useRef<number>(0);
  const stuntPointsRef = useRef<number>(0);
  const stuntsListRef = useRef<any[]>([]);
  const lastGroundedTimeRef = useRef<number>(performance.now());
  const stageStartTimeRef = useRef<number>(performance.now());
  const hasFinishedRef = useRef<boolean>(false);

  // Multiplayer bot state
  const [multiplayerPlayers, setMultiplayerPlayers] = useState<MultiplayerPlayer[]>([]);

  // Stand Up Action (return to animated mode)
  const handleStandUp = useCallback(() => {
    const ragdoll = playerRagdollRef.current;
    if (!ragdoll || ragdoll.isDead) return;

    const torsoPos = ragdoll.getMainPosition();
    playerPosRef.current.set(torsoPos.x, Math.max(0.1, torsoPos.y), torsoPos.z);
    verticalVelocityRef.current = 4;
    ragdoll.setRagdollMode(false);
    isRagdollRef.current = false;
    setIsRagdoll(false);
    sounds.playClick();
  }, []);

  // Flail / Twitch Action
  const handleTwitch = useCallback(() => {
    const ragdoll = playerRagdollRef.current;
    if (!ragdoll) return;
    ragdoll.twitch(ragdoll.isDead ? 25 : 45);
  }, []);

  // Dive / Flop into Ragdoll
  const handleDive = useCallback(() => {
    const ragdoll = playerRagdollRef.current;
    if (!ragdoll) return;

    if (!ragdoll.isRagdoll) {
      const yaw = playerYawRef.current;
      const forwardX = -Math.sin(yaw);
      const forwardZ = Math.cos(yaw);
      const diveImpulse = new CANNON.Vec3(forwardX * 280, 140, forwardZ * 280);
      ragdoll.setRagdollMode(true, diveImpulse, new THREE.Vector3(forwardX * 13, 4.5, forwardZ * 13));
      isRagdollRef.current = true;
      setIsRagdoll(true);
      sounds.playJump();
    }
  }, []);

  // Handle Jump / Recover / Twitch
  const handleJump = useCallback(() => {
    const ragdoll = playerRagdollRef.current;
    if (!ragdoll) return;

    if (ragdoll.isRagdoll) {
      if (!ragdoll.isDead) {
        const speed = ragdoll.getSpeedKmh();
        if (speed < 12) {
          handleStandUp();
        } else {
          handleTwitch();
        }
      } else {
        handleTwitch();
      }
    } else {
      triggerJumpRef.current = true;
    }
  }, [handleStandUp, handleTwitch]);

  const toggleCamera = useCallback(() => {
    const modes: Array<'CHASE' | 'FIRST_PERSON' | 'FREE' | 'CRASH_CAM'> = ['CHASE', 'FIRST_PERSON', 'FREE', 'CRASH_CAM'];
    const nextIdx = (modes.indexOf(cameraModeRef.current) + 1) % modes.length;
    cameraModeRef.current = modes[nextIdx];
    setCameraMode(modes[nextIdx]);
    sounds.playClick();
  }, []);

  const handleRespawn = useCallback(() => {
    sounds.playClick();
    hasFinishedRef.current = false;
    setShowResultModal(false);
    isDeadRef.current = false;
    isRagdollRef.current = false;
    setIsDead(false);
    setIsRagdoll(false);
    comboCountRef.current = 0;
    comboMultiplierRef.current = 1.0;
    comboScoreRef.current = 0;
    deathRecordRef.current = undefined;
    setComboCount(0);
    setComboMultiplier(1.0);
    setComboScore(0);
    setDeathRecord(undefined);

    const ragdoll = playerRagdollRef.current;
    if (ragdoll) {
      ragdoll.isDead = false;
      playerPosRef.current.set(...stage.spawnPoint);
      verticalVelocityRef.current = 0;
      ragdoll.setRagdollMode(false);
      // Reset health
      Object.keys(ragdoll.bodyPartsStatus).forEach((k) => {
        const p = ragdoll.bodyPartsStatus[k as any];
        p.status = 'normal';
        p.damage = 0;
        p.impactVelocity = 0;
      });
      setBodyParts({ ...ragdoll.bodyPartsStatus });
    }
  }, [stage]);

  // Key Event Handlers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      keysRef.current[code] = true;

      if (code === 'Space') {
        handleJump();
      } else if (code === 'KeyF') {
        handleDive();
      } else if (code === 'KeyC') {
        toggleCamera();
      } else if (code === 'KeyT') {
        setTimeScale((prev) => (prev === 1.0 ? 0.25 : 1.0));
      } else if (code === 'KeyR') {
        handleRespawn();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleJump, handleDive, toggleCamera, handleRespawn]);

  // Mouse / Touch Camera Orbit
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onPointerDown = (e: PointerEvent) => {
      // If clicking directly on a button or joystick, ignore camera drag
      const target = e.target as HTMLElement;
      if (target && target.closest('button, #virtual-joystick-container')) {
        return;
      }
      isPointerDown.current = true;
      prevPointerPos.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isPointerDown.current) return;
      const dx = e.clientX - prevPointerPos.current.x;
      const dy = e.clientY - prevPointerPos.current.y;
      prevPointerPos.current = { x: e.clientX, y: e.clientY };

      camOrbitYaw.current -= dx * 0.005;
      camOrbitPitch.current = Math.max(0.05, Math.min(Math.PI / 2.2, camOrbitPitch.current + dy * 0.005));
    };

    const onPointerUp = () => {
      isPointerDown.current = false;
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleFinishCourse = useCallback(
    (customBonus: number = 0) => {
      if (hasFinishedRef.current) return;
      hasFinishedRef.current = true;

      const elapsed = (performance.now() - stageStartTimeRef.current) / 1000;
      const targetTime = 40;
      const timeBonus = Math.max(0, Math.round((targetTime - elapsed) * 200));
      const dead = isDeadRef.current;
      const survivalBonus = dead ? 0 : 5000;
      const goalBonus = 10000 + customBonus;
      const deathBonus = dead ? 3500 : 0;
      const cScore = comboScoreRef.current;
      const cCount = comboCountRef.current;
      const cMult = comboMultiplierRef.current;
      const dRecord = deathRecordRef.current;

      const total =
        flightDistanceRef.current * 80 +
        maxAltitudeRef.current * 120 +
        maxSpeedRef.current * 50 +
        destructionPointsRef.current +
        stuntPointsRef.current +
        cScore +
        deathBonus +
        goalBonus +
        timeBonus +
        survivalBonus;

      let rank: 'S+' | 'S' | 'A' | 'B' | 'C' | 'D' = 'C';
      if (total >= stage.targetScore * 1.5) rank = 'S+';
      else if (total >= stage.targetScore * 1.1) rank = 'S';
      else if (total >= stage.targetScore * 0.8) rank = 'A';
      else if (total >= stage.targetScore * 0.5) rank = 'B';

      const breakdown: ScoreBreakdown = {
        flightDistanceM: flightDistanceRef.current,
        maxAltitudeM: maxAltitudeRef.current,
        airTimeSec: airTimeSecRef.current,
        maxSpeedKmh: maxSpeedRef.current,
        collisionCount: collisionCountRef.current,
        destructionCount: Math.round(destructionPointsRef.current / 400),
        destructionPoints: destructionPointsRef.current,
        stunts: stuntsListRef.current,
        stuntPoints: stuntPointsRef.current,
        comboCount: cCount,
        comboMultiplier: cMult,
        comboPoints: cScore,
        deathBonus,
        deathTag: dRecord?.tag,
        goalBonus,
        timeBonus,
        survivalBonus,
        totalScore: total,
        rank,
      };

      setScoreBreakdown(breakdown);
      setShowResultModal(true);
      sounds.playGoal();
      onRecordHighScore(stage.id, total);
    },
    [stage, onRecordHighScore]
  );

  const handleFinishCourseRef = useRef(handleFinishCourse);
  useEffect(() => {
    handleFinishCourseRef.current = handleFinishCourse;
  }, [handleFinishCourse]);

  // Initialize Three.js & Physics Simulation
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Scene Setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(stage.skyColor || '#38bdf8');
    scene.fog = new THREE.FogExp2(stage.fogColor || '#bae6fd', 0.008);

    // 2. Camera Setup
    const camera = new THREE.PerspectiveCamera(65, container.clientWidth / container.clientHeight, 0.1, 1200);
    cameraRef.current = camera;
    camera.position.set(0, stage.spawnPoint[1] + 5, stage.spawnPoint[2] - 8);

    // 3. WebGL Renderer Setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    rendererRef.current = renderer;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    // Clear previous children
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    // 4. Dynamic Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.2);
    dirLight.position.set(40, 80, 40);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 300;
    dirLight.shadow.camera.left = -60;
    dirLight.shadow.camera.right = 60;
    dirLight.shadow.camera.top = 60;
    dirLight.shadow.camera.bottom = -60;
    scene.add(dirLight);

    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.4);
    scene.add(hemiLight);

    // 5. Physics World Setup
    const physicsWorld = new StagePhysicsWorld(scene);
    physicsWorldRef.current = physicsWorld;
    physicsWorld.loadStage(stage);

    // Callbacks from physics world
    physicsWorld.onDestruction = (pts, _desc) => {
      destructionPointsRef.current += pts;
      comboCountRef.current += 1;
      comboMultiplierRef.current = Math.min(comboMultiplierRef.current + 0.2, 5.0);
      comboScoreRef.current += pts;
      setComboCount((c) => c + 1);
      setComboMultiplier((m) => Math.min(m + 0.2, 5.0));
      setComboScore((s) => s + pts);
    };

    physicsWorld.onComboTrigger = (label, bonus) => {
      comboCountRef.current += 1;
      comboMultiplierRef.current = Math.min(comboMultiplierRef.current + 0.3, 5.0);
      comboScoreRef.current += bonus;
      setComboCount((c) => c + 1);
      setComboMultiplier((m) => Math.min(m + 0.3, 5.0));
      setComboScore((s) => s + bonus);
    };

    physicsWorld.onDeathTrigger = (tag, message) => {
      isDeadRef.current = true;
      setIsDead(true);
      const formatted = message.replace('{PLAYER}', characterConfig.name);
      const rec = {
        tag,
        message: formatted,
        points: 3500,
        timestamp: Date.now(),
      };
      deathRecordRef.current = rec;
      setDeathRecord(rec);
      sounds.playImpact(30, true);
    };

    physicsWorld.onGoalReached = () => {
      handleFinishCourseRef.current();
    };

    // 6. Spawn Player Ragdoll
    const playerRagdoll = new ArticulatedRagdoll(physicsWorld.world, scene, characterConfig);
    playerRagdollRef.current = playerRagdoll;
    playerRagdoll.updateKinematicPose(new THREE.Vector3(...stage.spawnPoint), 0, 0, true, false);

    // Reset analytics
    flightDistanceRef.current = 0;
    maxAltitudeRef.current = stage.spawnPoint[1];
    maxSpeedRef.current = 0;
    airTimeSecRef.current = 0;
    collisionCountRef.current = 0;
    destructionPointsRef.current = 0;
    stuntPointsRef.current = 0;
    stuntsListRef.current = [];
    stageStartTimeRef.current = performance.now();
    playerPosRef.current.set(...stage.spawnPoint);
    verticalVelocityRef.current = 0;

    // 7. Spawn Bots in Multiplayer Mode
    const bots: ArticulatedRagdoll[] = [];
    if (isMultiplayerMode) {
      const botNames = ['SpeedySam', 'RagdollRex', 'PhysicsPhil', 'ChaosChloe', 'BumperBob', 'ApexAlex'];
      const botColors = ['#f43f5e', '#3b82f6', '#10b981', '#a855f7', '#f59e0b', '#06b6d4'];
      const playersList: MultiplayerPlayer[] = [
        {
          id: 'player_main',
          name: characterConfig.name,
          isBot: false,
          character: characterConfig,
          position: stage.spawnPoint,
          velocity: [0, 0, 0],
          isRagdoll: false,
          isDead: false,
          score: 0,
          color: characterConfig.colorShirt,
        },
      ];

      for (let i = 0; i < 6; i++) {
        const botConfig: CharacterConfig = {
          name: botNames[i],
          bodyPhysique: 'NORMAL',
          massMultiplier: 1.0,
          bounciness: 0.3,
          colorSkin: '#fcd34d',
          colorShirt: botColors[i],
          colorPants: '#1e293b',
          colorHair: '#0f172a',
          headStyle: 'helmet',
          faceStyle: 'confident',
          accessory: 'none',
          specialGear: 'none',
        };
        const bot = new ArticulatedRagdoll(physicsWorld.world, scene, botConfig);
        const botSpawn = new THREE.Vector3(
          stage.spawnPoint[0] + (i % 2 === 0 ? 1 : -1) * (Math.floor(i / 2) + 1) * 2.5,
          stage.spawnPoint[1],
          stage.spawnPoint[2] - (i * 1.5)
        );
        bot.updateKinematicPose(botSpawn, 0, 0, true, false);
        bots.push(bot);

        playersList.push({
          id: `bot_${i}`,
          name: botNames[i],
          isBot: true,
          character: botConfig,
          position: [botSpawn.x, botSpawn.y, botSpawn.z],
          velocity: [0, 0, 0],
          isRagdoll: false,
          isDead: false,
          score: Math.floor(Math.random() * 8000),
          color: botColors[i],
        });
      }
      botRagdollsRef.current = bots;
      setMultiplayerPlayers(playersList);
    }

    // 8. Main Render & Physics Animation Loop
    let animationFrameId: number;
    let lastTime = performance.now();

    const animate = (currentTime: number) => {
      animationFrameId = requestAnimationFrame(animate);

      const rawDelta = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;
      const delta = rawDelta * timeScaleRef.current;
      const elapsedTime = (currentTime - stageStartTimeRef.current) / 1000;
      setTimeSec(elapsedTime);

      const keys = keysRef.current;
      const joy = joystickVectorRef.current;
      const ragdoll = playerRagdollRef.current;
      if (!ragdoll) return;

      // Update Character Control (when in normal animated mode)
      if (!ragdoll.isRagdoll) {
        // Find ground/platform height directly below player
        const groundQuery = physicsWorld.getGroundHeightAt(
          playerPosRef.current.x,
          playerPosRef.current.z,
          playerPosRef.current.y
        );
        const surfaceY = groundQuery.height;

        let moveX = 0;
        let moveZ = 0;

        if (keys['KeyW'] || keys['ArrowUp']) moveZ += 1;
        if (keys['KeyS'] || keys['ArrowDown']) moveZ -= 1;
        if (keys['KeyA'] || keys['ArrowLeft']) moveX += 1;
        if (keys['KeyD'] || keys['ArrowRight']) moveX -= 1;

        // Combine Mobile Joystick vector
        if (joy.x !== 0 || joy.y !== 0) {
          moveX += joy.x;
          moveZ += joy.y;
        }

        const isMoving = moveX !== 0 || moveZ !== 0;
        const isSprinting = keys['ShiftLeft'] || keys['ShiftRight'] || joy.isSprinting;
        const moveSpeed = isSprinting ? 16.5 : 9.5;

        if (isMoving) {
          // Calculate movement direction relative to camera orbit yaw
          const inputAngle = Math.atan2(moveX, moveZ);
          const worldMoveAngle = camOrbitYaw.current + inputAngle;

          playerYawRef.current = worldMoveAngle;
          walkPhaseRef.current += delta * (isSprinting ? 18 : 12);

          const sinY = Math.sin(worldMoveAngle);
          const cosY = Math.cos(worldMoveAngle);
          playerPosRef.current.x -= sinY * moveSpeed * delta;
          playerPosRef.current.z += cosY * moveSpeed * delta;
        }

        // Solid obstacle collision resolution & dynamic hazard triggers
        physicsWorld.resolvePlayerCollisions(playerPosRef.current, (impulseVel, stuntName) => {
          ragdoll.setRagdollMode(true);
          setIsRagdoll(true);
          if (impulseVel) {
            const torso = ragdoll.parts.get('torso');
            if (torso) {
              torso.body.velocity.set(impulseVel.x, impulseVel.y, impulseVel.z);
            }
          }
          if (stuntName) {
            physicsWorld.onComboTrigger?.(stuntName, 1200);
          }
        });

        // Jump physics (Space key or Touch Jump button)
        if (triggerJumpRef.current && isGroundedRef.current) {
          triggerJumpRef.current = false;
          isJumpingRef.current = true;
          jumpTakeoffYRef.current = playerPosRef.current.y;
          const jumpBonus = characterConfig.specialGear === 'springShoes' ? 24 : 15;
          verticalVelocityRef.current = jumpBonus;
          isGroundedRef.current = false;
          sounds.playJump();
        } else {
          triggerJumpRef.current = false;
        }

        // Gravity on character controller
        verticalVelocityRef.current -= 32 * delta;
        playerPosRef.current.y += verticalVelocityRef.current * delta;

        // Ground / Platform Collision & Fall Damage Check
        if (playerPosRef.current.y <= surfaceY) {
          const fallSpeed = -verticalVelocityRef.current; // Downward impact speed
          playerPosRef.current.y = surfaceY;
          verticalVelocityRef.current = 0;

          // Drop distance calculation
          const takeoffY = isJumpingRef.current ? jumpTakeoffYRef.current : fallStartAltitudeRef.current;
          const dropHeight = takeoffY - surfaceY;
          isJumpingRef.current = false;
          isGroundedRef.current = true;
          lastGroundedTimeRef.current = currentTime;

          // Only catastrophic skyscraper falls (> 18m drop & extreme speed > 26) cause ragdoll impact
          if (dropHeight > 18 && fallSpeed > 26) {
            const isLethal = ragdoll.applyGroundSlamImpact(fallSpeed);
            setIsRagdoll(true);

            if (isLethal) {
              setIsDead(true);
              const customMsg = stage.customDeathMessages?.FALL || '{PLAYER} fell from a lethal height and shattered.';
              const formattedMsg = customMsg.replace('{PLAYER}', characterConfig.name);
              setDeathRecord({
                tag: 'FALL',
                message: formattedMsg,
                points: 4000,
                timestamp: Date.now(),
              });
              physicsWorld.onDeathTrigger?.('FALL', formattedMsg);
              physicsWorld.onComboTrigger?.('TERMINAL FALL SLAM!', 2500);
            } else {
              physicsWorld.onComboTrigger?.('GROUND SLAM IMPACT!', 1000);
            }
          }
        } else {
          if (isGroundedRef.current) {
            fallStartAltitudeRef.current = playerPosRef.current.y;
          }
          if (playerPosRef.current.y > surfaceY + 0.3) {
            isGroundedRef.current = false;
          }
        }

        // Check if player fell into deep void
        if (playerPosRef.current.y < -15 && !ragdoll.isDead) {
          ragdoll.isDead = true;
          setIsDead(true);
          setIsRagdoll(true);
          const customMsg = stage.customDeathMessages?.FALL || '{PLAYER} took the express elevator down without cables.';
          const formattedMsg = customMsg.replace('{PLAYER}', characterConfig.name);
          setDeathRecord({
            tag: 'FALL',
            message: formattedMsg,
            points: 3500,
            timestamp: Date.now(),
          });
          physicsWorld.onDeathTrigger?.('FALL', formattedMsg);
        }

        ragdoll.updateKinematicPose(
          playerPosRef.current,
          playerYawRef.current,
          walkPhaseRef.current,
          isGroundedRef.current,
          isSprinting
        );
      } else {
        // Active Ragdoll mode: handle player flailing & crawling using joystick or keyboard
        if (joy.x !== 0 || joy.y !== 0) {
          ragdoll.flail(joy, joy.isSprinting);
        } else {
          let kx = 0;
          let ky = 0;
          if (keys['KeyW'] || keys['ArrowUp']) ky += 1;
          if (keys['KeyS'] || keys['ArrowDown']) ky -= 1;
          if (keys['KeyA'] || keys['ArrowLeft']) kx += 1;
          if (keys['KeyD'] || keys['ArrowRight']) kx -= 1;
          if (kx !== 0 || ky !== 0) {
            ragdoll.flail({ x: kx, y: ky }, keys['ShiftLeft'] || keys['ShiftRight']);
          }
        }

        // Keep player position tracked at the ragdoll torso
        const currentTorsoPos = ragdoll.getMainPosition();
        playerPosRef.current.copy(currentTorsoPos);

        // Check if player in ragdoll fell into deep void
        if (currentTorsoPos.y < -15 && !ragdoll.isDead) {
          ragdoll.isDead = true;
          setIsDead(true);
          const customMsg = stage.customDeathMessages?.FALL || '{PLAYER} tumbled into the endless abyss.';
          const formattedMsg = customMsg.replace('{PLAYER}', characterConfig.name);
          setDeathRecord({
            tag: 'FALL',
            message: formattedMsg,
            points: 4000,
            timestamp: Date.now(),
          });
          physicsWorld.onDeathTrigger?.('FALL', formattedMsg);
        }

        // Apply continuous interactive forces (Tornado, Bombs, Bumpers) to ragdoll parts
        physicsWorld.updateRagdollInteractions(ragdoll, delta);
      }

      // Step Physics & Sync Visual Meshes
      physicsWorld.update(delta, currentTime * 0.001, playerPosRef.current);
      const newStunts = ragdoll.updatePhysicsMeshes();

      // Handle Stunt Detection & Scoring
      if (newStunts.length > 0) {
        newStunts.forEach((stunt) => {
          const pts = stunt === 'FRONT_FLIP' || stunt === 'BACK_FLIP' ? 500 : 700;
          stuntPointsRef.current += pts;
          const activeStunt = { type: stunt, name: stunt.replace('_', ' '), points: pts, timestamp: Date.now() };
          stuntsListRef.current.push(activeStunt);
          setActiveStunts((prev) => [...prev.slice(-3), activeStunt]);
          physicsWorld.onComboTrigger?.(activeStunt.name, pts);
        });
      }

      // Bots simulation in Multiplayer Mode
      if (isMultiplayerMode && bots.length > 0) {
        bots.forEach((bot, bIdx) => {
          if (!bot.isRagdoll) {
            const botMesh = bot.getMainPosition();
            const forwardDelta = (10 + bIdx * 2) * delta;
            bot.updateKinematicPose(
              new THREE.Vector3(botMesh.x + Math.sin(currentTime * 0.002 + bIdx) * 0.4, botMesh.y, botMesh.z + forwardDelta),
              0,
              walkPhaseRef.current + bIdx,
              true,
              true
            );

            // Random chance for bot to dive into ragdoll
            if (botMesh.z > 25 && Math.random() < 0.02) {
              bot.setRagdollMode(true, new CANNON.Vec3((Math.random() - 0.5) * 15, 12, 25));
            }
          } else {
            bot.updatePhysicsMeshes();
          }
        });
      }

      // Update Analytics & HUD
      const mainPos = ragdoll.getMainPosition();
      const currentSpeed = ragdoll.getSpeedKmh();
      const currentAlt = Math.max(0, mainPos.y);

      setSpeedKmh(currentSpeed);
      setAltitudeM(currentAlt);
      setIsRagdoll(ragdoll.isRagdoll);
      if (ragdoll.isDead && !isDead) {
        setIsDead(true);
      }
      setBodyParts({ ...ragdoll.bodyPartsStatus });

      maxAltitudeRef.current = Math.max(maxAltitudeRef.current, currentAlt);
      maxSpeedRef.current = Math.max(maxSpeedRef.current, currentSpeed);
      const startP = new THREE.Vector3(...stage.spawnPoint);
      const distFromStart = mainPos.distanceTo(startP);
      flightDistanceRef.current = Math.max(flightDistanceRef.current, distFromStart);

      if (!isGroundedRef.current || ragdoll.isRagdoll) {
        airTimeSecRef.current += delta;
      }

      // Update Camera Tracking
      const targetPos = mainPos;
      if (cameraModeRef.current === 'CHASE') {
        const camDistance = ragdoll.isRagdoll ? 10 : 7.5;
        const camHeight = ragdoll.isRagdoll ? 4.5 : 3.5;
        const camTarget = new THREE.Vector3(
          targetPos.x + Math.sin(camOrbitYaw.current) * camDistance,
          targetPos.y + camHeight + Math.sin(camOrbitPitch.current) * 2,
          targetPos.z - Math.cos(camOrbitYaw.current) * camDistance
        );
        camera.position.lerp(camTarget, 0.1);
        camera.lookAt(targetPos.x, targetPos.y + 1.2, targetPos.z);
      } else if (cameraModeRef.current === 'FIRST_PERSON') {
        camera.position.set(targetPos.x, targetPos.y + 1.9, targetPos.z);
        const lookDir = new THREE.Vector3(0, 0, 10).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerYawRef.current);
        camera.lookAt(targetPos.x + lookDir.x, targetPos.y + 1.9 + lookDir.y, targetPos.z + lookDir.z);
      } else if (cameraModeRef.current === 'CRASH_CAM') {
        camera.position.set(targetPos.x + 4, targetPos.y + 2, targetPos.z + 4);
        camera.lookAt(targetPos);
      }

      // Render Three.js scene
      renderer.render(scene, camera);
    };

    animationFrameId = requestAnimationFrame(animate);

    // Handle Window Resize
    const onResize = () => {
      if (!container || !camera || !renderer) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', onResize);
      playerRagdoll.dispose();
      bots.forEach((b) => b.dispose());
      physicsWorld.clear();
      renderer.dispose();
    };
  }, [stage, characterConfig, isMultiplayerMode]);

  const handleJoystickMove = useCallback((v: { x: number; y: number; isSprinting: boolean }) => {
    joystickVectorRef.current = v;
  }, []);

  const handleJoystickStop = useCallback(() => {
    joystickVectorRef.current = { x: 0, y: 0, isSprinting: false };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 select-none touch-none">
      {/* 3D Canvas Viewport */}
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* In-Game HUD with Mobile Joystick and Jump Button */}
      <HUD
        speedKmh={speedKmh}
        altitudeM={altitudeM}
        isRagdoll={isRagdoll}
        isDead={isDead}
        timeSec={timeSec}
        comboCount={comboCount}
        comboMultiplier={comboMultiplier}
        comboScore={comboScore}
        activeStunts={activeStunts}
        bodyParts={bodyParts}
        deathRecord={deathRecord}
        timeScale={timeScale}
        onSetTimeScale={setTimeScale}
        onJump={handleJump}
        onDive={handleDive}
        onStandUp={handleStandUp}
        onTwitch={handleTwitch}
        onRespawn={handleRespawn}
        onToggleCamera={toggleCamera}
        onJoystickMove={handleJoystickMove}
        onJoystickStop={handleJoystickStop}
        cameraMode={cameraMode}
      />

      {/* Score Result Modal */}
      {showResultModal && scoreBreakdown && (
        <ScoreResultModal
          score={scoreBreakdown}
          stage={stage}
          onRetry={handleRespawn}
          onNextStage={onNextStage}
          onLobby={onExitToLobby}
        />
      )}
    </div>
  );
};
