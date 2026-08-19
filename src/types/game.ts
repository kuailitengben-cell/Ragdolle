/**
 * RAGDOLL CHAOS - Type Definitions
 * Complete physics, body parts, stunts, scoring, stages, and customization types.
 */

export type GameMode = 'SOLO' | 'MULTIPLAYER' | 'SANDBOX' | 'EDITOR';

export type BodyPartId =
  | 'head'
  | 'neck'
  | 'torso'
  | 'pelvis'
  | 'leftUpperArm'
  | 'leftForearm'
  | 'leftHand'
  | 'rightUpperArm'
  | 'rightForearm'
  | 'rightHand'
  | 'leftThigh'
  | 'leftShin'
  | 'leftFoot'
  | 'rightThigh'
  | 'rightShin'
  | 'rightFoot';

export type PartHealthStatus = 'normal' | 'bruised' | 'injured' | 'fractured' | 'dislocated' | 'critical' | 'lethal';

export interface BodyPartStatus {
  id: BodyPartId;
  name: string;
  nameJa: string;
  status: PartHealthStatus;
  damage: number; // 0 to 100
  impactVelocity: number;
}

export type DeathTag =
  | 'FALL'
  | 'LAVA'
  | 'BURN'
  | 'TRAIN'
  | 'EXPLOSION'
  | 'CRUSH'
  | 'PROPELLER'
  | 'LASER'
  | 'PINBALL'
  | 'BLUNT_IMPACT'
  | 'CANNON'
  | 'TORNADO';

export interface DeathRecord {
  tag: DeathTag;
  message: string;
  timestamp: number;
  speedKmh: number;
  altitude: number;
  killerObject?: string;
}

export type StuntType =
  | 'FRONT_FLIP'
  | 'BACK_FLIP'
  | 'BARREL_ROLL'
  | 'SUPERMAN'
  | 'HELICOPTER'
  | 'FACEPLANT'
  | 'SCORPION'
  | 'WALL_SLAM'
  | 'HIGH_BOUNCE'
  | 'SPEED_DEMON'
  | 'PINBALL_WIZARD'
  | 'ROOF_SURF'
  | 'CHAIN_EXPLOSION';

export interface ActiveStunt {
  type: StuntType;
  name: string;
  points: number;
  timestamp: number;
}

export interface ScoreBreakdown {
  flightDistanceM: number;
  maxAltitudeM: number;
  airTimeSec: number;
  maxSpeedKmh: number;
  collisionCount: number;
  destructionCount: number;
  destructionPoints: number;
  stunts: ActiveStunt[];
  stuntPoints: number;
  comboCount: number;
  comboMultiplier: number;
  comboPoints: number;
  deathBonus: number;
  deathTag?: DeathTag;
  goalBonus: number;
  timeBonus: number;
  survivalBonus: number;
  totalScore: number;
  rank: 'S+' | 'S' | 'A' | 'B' | 'C' | 'D';
}

export type BodyPhysique = 'LIGHT' | 'NORMAL' | 'HEAVY' | 'SUMO';

export interface CharacterConfig {
  name: string;
  bodyPhysique: BodyPhysique;
  massMultiplier: number;
  bounciness: number;
  colorSkin: string;
  colorShirt: string;
  colorPants: string;
  colorHair: string;
  headStyle: 'classic' | 'helmet' | 'astronaut' | 'beanie' | 'crown' | 'dino';
  faceStyle: 'confident' | 'scared' | 'derp' | 'sunglasses' | 'mustache' | 'rage';
  accessory: 'none' | 'cape' | 'jetpack' | 'balloon' | 'target' | 'spikes';
  specialGear: 'none' | 'springShoes' | 'superBouncy' | 'heavyBoots' | 'magnetChest' | 'rocketThruster';
}

export type GimmickType =
  | 'LAUNCHER_CANNON'
  | 'SPRING_PAD'
  | 'SUPER_FAN'
  | 'EXPLOSIVE_BARREL'
  | 'BOMB'
  | 'TORNADO'
  | 'SPEED_TRAIN'
  | 'SWINGING_WRECKING_BALL'
  | 'PINBALL_BUMPER'
  | 'PINBALL_FLIPPER'
  | 'LAVA_ZONE'
  | 'CONVEYOR_BELT'
  | 'ROTATING_BLADES'
  | 'HYDRAULIC_PRESS'
  | 'GLASS_WINDOW'
  | 'DESTRUCTIBLE_CRATE'
  | 'DESTRUCTIBLE_PILLAR'
  | 'SPEED_CAR'
  | 'TRAMPOLINE'
  | 'CHECKPOINT'
  | 'GOAL_PAD';

export interface StageObjectDef {
  id: string;
  type: GimmickType;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  customParams?: Record<string, any>;
  color?: string;
  destructible?: boolean;
  health?: number;
}

export interface StageDefinition {
  id: string;
  name: string;
  nameJa: string;
  description: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'CHAOS';
  theme: 'CITY' | 'CONSTRUCTION' | 'PINBALL' | 'VOLCANO' | 'TRAIN' | 'SANDBOX';
  skyColor: string;
  fogColor: string;
  groundColor: string;
  spawnPoint: [number, number, number];
  goalPoint: [number, number, number];
  targetScore: number;
  objects: StageObjectDef[];
  customDeathMessages?: Record<string, string>;
}

export interface PlayerState {
  isRagdoll: boolean;
  isDead: boolean;
  isGrounded: boolean;
  isDrivingVehicle: boolean;
  currentVehicleId?: string;
  speedKmh: number;
  altitudeM: number;
  ragdollStartTime: number;
  airStartTime: number;
  totalAirTime: number;
  lastCollisionTime: number;
  comboCount: number;
  comboMultiplier: number;
  currentComboScore: number;
  activeStunts: ActiveStunt[];
  bodyParts: Record<BodyPartId, BodyPartStatus>;
  deathRecord?: DeathRecord;
  hasReachedGoal: boolean;
  checkpointsReached: string[];
}

export interface MultiplayerPlayer {
  id: string;
  name: string;
  isBot: boolean;
  character: CharacterConfig;
  position: [number, number, number];
  velocity: [number, number, number];
  isRagdoll: boolean;
  isDead: boolean;
  score: number;
  color: string;
}
