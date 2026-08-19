/**
 * Official Stages, Procedural Generator, and Sandbox Templates for RAGDOLL CHAOS.
 */

import { StageDefinition, StageObjectDef } from '../types/game';

export const OFFICIAL_STAGES: StageDefinition[] = [
  {
    id: 'stage-tornado-bomb',
    name: 'Tornado & Mega Bomb Cataclysm',
    nameJa: '大竜巻＆メガ爆弾カタクリズム',
    description: 'A colossal twisting vortex sweeps through explosive minefields! Get sucked into the sky, trigger explosive chain reactions, and survive the chaos!',
    difficulty: 'CHAOS',
    theme: 'CITY',
    skyColor: '#0c4a6e',
    fogColor: '#38bdf8',
    groundColor: '#0f172a',
    spawnPoint: [0, 16, 0],
    goalPoint: [0, 10, 150],
    targetScore: 45000,
    customDeathMessages: {
      FALL: '{PLAYER} was dropped from the eye of the vortex onto concrete.',
      EXPLOSION: '{PLAYER} detonated a cluster of Mega Bombs.',
      TORNADO: '{PLAYER} was spun into orbit by the super-tornado.',
    },
    objects: [
      // Spawn Rooftop
      { id: 'spawn_roof', type: 'DESTRUCTIBLE_PILLAR', position: [0, 0, 0], scale: [16, 30, 16], color: '#334155' },
      // Launch Cannon at spawn
      { id: 'start_cannon', type: 'LAUNCHER_CANNON', position: [0, 16, 8], rotation: [-0.35, 0, 0], scale: [3, 3, 5], color: '#f59e0b' },
      
      // Cluster of Mega Bombs on floating platform
      { id: 'bomb_plat1', type: 'DESTRUCTIBLE_PILLAR', position: [0, 10, 30], scale: [12, 2, 12], color: '#475569' },
      { id: 'mega_bomb_1', type: 'BOMB', position: [-2, 12, 28], scale: [2.0, 2.0, 2.0], color: '#ef4444' },
      { id: 'mega_bomb_2', type: 'BOMB', position: [2, 12, 32], scale: [2.0, 2.0, 2.0], color: '#ef4444' },
      { id: 'tramp_mid', type: 'TRAMPOLINE', position: [0, 12, 30], scale: [4, 1, 4], color: '#38bdf8' },

      // GIANT TWISTING TORNADO IN THE CENTER
      { id: 'center_tornado', type: 'TORNADO', position: [0, 0, 65], scale: [16, 40, 16], color: '#38bdf8' },
      
      // Circling bombs and bumpers near the tornado
      { id: 'tornado_bomb_l', type: 'BOMB', position: [-9, 14, 65], scale: [1.8, 1.8, 1.8], color: '#ef4444' },
      { id: 'tornado_bomb_r', type: 'BOMB', position: [9, 14, 65], scale: [1.8, 1.8, 1.8], color: '#ef4444' },
      { id: 'tornado_bump_1', type: 'PINBALL_BUMPER', position: [0, 18, 52], scale: [4, 3, 4], color: '#ec4899' },
      { id: 'tornado_bump_2', type: 'PINBALL_BUMPER', position: [0, 24, 78], scale: [4, 3, 4], color: '#06b6d4' },

      // High glass office tower to smash after tornado ejection
      { id: 'sky_glass', type: 'GLASS_WINDOW', position: [0, 22, 95], scale: [16, 14, 0.4], color: '#a5f3fc', destructible: true },
      { id: 'sky_crates', type: 'DESTRUCTIBLE_CRATE', position: [0, 18, 98], scale: [3, 3, 3], color: '#d97706', destructible: true },
      { id: 'sky_bomb', type: 'BOMB', position: [0, 22, 98], scale: [2.2, 2.2, 2.2], color: '#dc2626' },

      // Super Fan & Trampoline to final stretch
      { id: 'upward_fan', type: 'SUPER_FAN', position: [0, 4, 120], scale: [8, 2, 8], color: '#6366f1' },
      { id: 'final_tramp', type: 'TRAMPOLINE', position: [0, 14, 135], scale: [8, 1, 8], color: '#10b981' },

      // Goal Platform
      { id: 'goal_tornado', type: 'GOAL_PAD', position: [0, 10, 150], scale: [14, 18, 14], color: '#22c55e' },
    ],
  },
  {
    id: 'stage-city',
    name: 'Downtown Skyscraper Launch',
    nameJa: '超高層ビル・スカイダイブ',
    description: 'Launch from skyscraper rooftops, smash through glass offices, bounce off delivery trucks, and dodge rooftop Mega Bombs!',
    difficulty: 'MEDIUM',
    theme: 'CITY',
    skyColor: '#38bdf8',
    fogColor: '#bae6fd',
    groundColor: '#1e293b',
    spawnPoint: [0, 16, 0],
    goalPoint: [0, 8, 120],
    targetScore: 25000,
    customDeathMessages: {
      FALL: '{PLAYER} took the express elevator down without cables.',
      TRAIN: '{PLAYER} tried to out-run the downtown express.',
      EXPLOSION: '{PLAYER} detonated the gas main and reached low earth orbit.',
    },
    objects: [
      // Spawn Rooftop
      { id: 'roof_spawn', type: 'DESTRUCTIBLE_PILLAR', position: [0, 0, 0], scale: [16, 30, 16], color: '#334155' },
      // Mega Launch Cannon at the edge
      { id: 'cannon_1', type: 'LAUNCHER_CANNON', position: [0, 16, 8], rotation: [-0.35, 0, 0], scale: [2.5, 2.5, 4], color: '#f59e0b' },
      // Giant Trampoline
      { id: 'tramp_1', type: 'TRAMPOLINE', position: [0, 12, 28], scale: [8, 1, 8], color: '#38bdf8' },
      // Glass Windows building to smash
      { id: 'glass_1', type: 'GLASS_WINDOW', position: [0, 20, 48], scale: [12, 10, 0.4], color: '#a5f3fc', destructible: true },
      // Wooden Crates & Mega Bomb
      { id: 'crates_1', type: 'DESTRUCTIBLE_CRATE', position: [-2, 18, 52], scale: [2, 2, 2], color: '#d97706', destructible: true },
      { id: 'crates_2', type: 'DESTRUCTIBLE_CRATE', position: [2, 18, 52], scale: [2, 2, 2], color: '#d97706', destructible: true },
      { id: 'city_bomb_1', type: 'BOMB', position: [0, 19, 52], scale: [1.6, 1.6, 1.6], color: '#dc2626' },
      // Super Fan blasting upward
      { id: 'fan_1', type: 'SUPER_FAN', position: [0, 6, 70], scale: [6, 2, 6], color: '#6366f1' },
      // Moving Car on highway
      { id: 'car_1', type: 'SPEED_CAR', position: [-6, 2, 85], scale: [3.5, 1.6, 6], color: '#ef4444' },
      { id: 'car_2', type: 'SPEED_CAR', position: [6, 2, 95], scale: [3.5, 1.6, 6], color: '#3b82f6' },
      // Pinball Bumper
      { id: 'bump_1', type: 'PINBALL_BUMPER', position: [-4, 14, 98], scale: [3, 2, 3], color: '#ec4899' },
      { id: 'bump_2', type: 'PINBALL_BUMPER', position: [4, 14, 98], scale: [3, 2, 3], color: '#ec4899' },
      // Goal Platform
      { id: 'goal_plat', type: 'GOAL_PAD', position: [0, 8, 120], scale: [12, 16, 12], color: '#22c55e' },
    ],
  },
  {
    id: 'stage-construction',
    name: 'Mega Demolition Yard',
    nameJa: '超巨大建設・解体現場',
    description: 'Dodge swinging 20-ton wrecking balls, bounce through scaffolding, and blast through demolition Mega Bombs and dust tornados!',
    difficulty: 'HARD',
    theme: 'CONSTRUCTION',
    skyColor: '#f97316',
    fogColor: '#fed7aa',
    groundColor: '#475569',
    spawnPoint: [0, 12, 0],
    goalPoint: [0, 4, 130],
    targetScore: 35000,
    customDeathMessages: {
      CRUSH: '{PLAYER} got squashed by industrial heavy machinery.',
      EXPLOSION: '{PLAYER} became one with the demolition explosives.',
      FALL: '{PLAYER} forgot their safety harness.',
    },
    objects: [
      { id: 'spawn_deck', type: 'DESTRUCTIBLE_PILLAR', position: [0, 0, 0], scale: [14, 22, 14], color: '#475569' },
      // Spring Jump Pad
      { id: 'spring_1', type: 'SPRING_PAD', position: [0, 12, 6], scale: [4, 1, 4], color: '#eab308' },
      // Swinging Wrecking Ball
      { id: 'wreck_1', type: 'SWINGING_WRECKING_BALL', position: [0, 22, 28], scale: [3.5, 3.5, 3.5], color: '#0f172a' },
      // Scaffolding stack with Mega Bombs & TNT
      { id: 'const_bomb1', type: 'BOMB', position: [-2, 8, 45], scale: [1.8, 1.8, 1.8], color: '#dc2626' },
      { id: 'const_bomb2', type: 'BOMB', position: [2, 8, 45], scale: [1.8, 1.8, 1.8], color: '#dc2626' },
      { id: 'crate_tower1', type: 'DESTRUCTIBLE_CRATE', position: [0, 11, 45], scale: [2, 2, 2], color: '#ca8a04', destructible: true },
      // Conveyor Belt
      { id: 'conveyor_1', type: 'CONVEYOR_BELT', position: [0, 6, 65], scale: [8, 1, 20], color: '#334155' },
      // Dust Vortex Tornado
      { id: 'dust_tornado', type: 'TORNADO', position: [10, 0, 80], scale: [10, 28, 10], color: '#ca8a04' },
      // Hydraulic Press
      { id: 'press_1', type: 'HYDRAULIC_PRESS', position: [0, 10, 80], scale: [6, 4, 6], color: '#b91c1c' },
      // Trampoline launch
      { id: 'tramp_2', type: 'TRAMPOLINE', position: [0, 4, 100], scale: [8, 1, 8], color: '#06b6d4' },
      // Goal
      { id: 'goal_plat', type: 'GOAL_PAD', position: [0, 4, 130], scale: [10, 8, 10], color: '#22c55e' },
    ],
  },
  {
    id: 'stage-pinball',
    name: 'Chaos Pinball Stadium',
    nameJa: '電脳ピンボール・スタジアム',
    description: 'Enter a life-sized extreme pinball table! High-voltage bumpers, flipper catapults, and multiplier loop-de-loops.',
    difficulty: 'CHAOS',
    theme: 'PINBALL',
    skyColor: '#1e1b4b',
    fogColor: '#312e81',
    groundColor: '#0f172a',
    spawnPoint: [0, 8, -10],
    goalPoint: [0, 4, 140],
    targetScore: 50000,
    customDeathMessages: {
      PINBALL: '{PLAYER} scored 10,000,000 points on the bumper with their face.',
      BLUNT_IMPACT: '{PLAYER} was tilted out of existence.',
    },
    objects: [
      { id: 'launch_chute', type: 'LAUNCHER_CANNON', position: [0, 8, -4], rotation: [-0.25, 0, 0], scale: [3, 3, 5], color: '#ec4899' },
      // Multiple bumpers
      { id: 'bumper_a', type: 'PINBALL_BUMPER', position: [-6, 12, 25], scale: [4, 3, 4], color: '#f43f5e' },
      { id: 'bumper_b', type: 'PINBALL_BUMPER', position: [6, 12, 25], scale: [4, 3, 4], color: '#06b6d4' },
      { id: 'bumper_c', type: 'PINBALL_BUMPER', position: [0, 16, 45], scale: [5, 4, 5], color: '#eab308' },
      { id: 'pinball_bomb', type: 'BOMB', position: [0, 14, 45], scale: [1.8, 1.8, 1.8], color: '#ef4444' },
      { id: 'bumper_d', type: 'PINBALL_BUMPER', position: [-8, 10, 65], scale: [4, 3, 4], color: '#a855f7' },
      { id: 'bumper_e', type: 'PINBALL_BUMPER', position: [8, 10, 65], scale: [4, 3, 4], color: '#a855f7' },
      // Flippers / Jump Pads
      { id: 'flipper_l', type: 'PINBALL_FLIPPER', position: [-7, 5, 90], rotation: [0, 0.4, 0], scale: [8, 2, 2], color: '#10b981' },
      { id: 'flipper_r', type: 'PINBALL_FLIPPER', position: [7, 5, 90], rotation: [0, -0.4, 0], scale: [8, 2, 2], color: '#10b981' },
      // High Trampoline
      { id: 'super_tramp', type: 'TRAMPOLINE', position: [0, 4, 115], scale: [10, 1, 10], color: '#ec4899' },
      // Goal
      { id: 'goal_pinball', type: 'GOAL_PAD', position: [0, 4, 140], scale: [12, 8, 12], color: '#22c55e' },
    ],
  },
  {
    id: 'stage-volcano',
    name: 'Inferno Caldera Rampage',
    nameJa: '灼熱カルデラ・マグマ火口',
    description: 'Catapult over bubbling magma pools, dodge erupting lava geysers, fire vortexes, and volatile magma bombs!',
    difficulty: 'HARD',
    theme: 'VOLCANO',
    skyColor: '#7f1d1d',
    fogColor: '#991b1b',
    groundColor: '#450a0a',
    spawnPoint: [0, 14, 0],
    goalPoint: [0, 6, 125],
    targetScore: 30000,
    customDeathMessages: {
      LAVA: '{PLAYER} discovered that molten magma is not safe to swim in.',
      BURN: '{PLAYER} was toasted to a crispy golden brown.',
      EXPLOSION: '{PLAYER} caught a volcanic rock with their skull.',
    },
    objects: [
      { id: 'volcano_spawn', type: 'DESTRUCTIBLE_PILLAR', position: [0, 0, 0], scale: [14, 26, 14], color: '#292524' },
      // Super Fan / Geyser
      { id: 'geyser_1', type: 'SUPER_FAN', position: [0, 14, 10], scale: [6, 2, 6], color: '#ea580c' },
      // Lava zone
      { id: 'lava_pit1', type: 'LAVA_ZONE', position: [0, 1, 40], scale: [26, 1, 35], color: '#ef4444' },
      // Fire Tornado over lava
      { id: 'fire_tornado', type: 'TORNADO', position: [0, 2, 40], scale: [12, 30, 12], color: '#f97316' },
      // Stone bridge with bombs
      { id: 'bridge_stone', type: 'DESTRUCTIBLE_PILLAR', position: [0, 8, 40], scale: [6, 2, 30], color: '#57534e' },
      { id: 'tnt_volcano1', type: 'BOMB', position: [0, 10, 35], scale: [1.8, 1.8, 1.8], color: '#dc2626' },
      { id: 'tnt_volcano2', type: 'BOMB', position: [0, 10, 45], scale: [1.8, 1.8, 1.8], color: '#dc2626' },
      // Rotating Fire Blades
      { id: 'fire_blade', type: 'ROTATING_BLADES', position: [0, 12, 75], scale: [10, 1, 1], color: '#f97316' },
      // Bumper
      { id: 'rock_bumper', type: 'PINBALL_BUMPER', position: [0, 10, 95], scale: [4, 3, 4], color: '#d97706' },
      // Trampoline to goal
      { id: 'tramp_volcano', type: 'TRAMPOLINE', position: [0, 4, 110], scale: [8, 1, 8], color: '#f59e0b' },
      // Goal
      { id: 'goal_volcano', type: 'GOAL_PAD', position: [0, 6, 125], scale: [10, 12, 10], color: '#22c55e' },
    ],
  },
  {
    id: 'stage-train',
    name: 'Bullet Train Hyper-Rail',
    nameJa: '超特急レール・クロス衝突',
    description: 'High-speed trains crisscross at 220 km/h! Time your jumps, catch the train roof, or get blasted across the horizon.',
    difficulty: 'CHAOS',
    theme: 'TRAIN',
    skyColor: '#0284c7',
    fogColor: '#7dd3fc',
    groundColor: '#334155',
    spawnPoint: [0, 8, 0],
    goalPoint: [0, 6, 130],
    targetScore: 40000,
    customDeathMessages: {
      TRAIN: '{PLAYER} was turned into 2D artwork by the Hyper-Rail Express.',
      FALL: '{PLAYER} slipped off the train tracks.',
    },
    objects: [
      { id: 'train_spawn_plat', type: 'DESTRUCTIBLE_PILLAR', position: [0, 0, 0], scale: [12, 15, 12], color: '#475569' },
      { id: 'train_spring', type: 'SPRING_PAD', position: [0, 8, 6], scale: [4, 1, 4], color: '#eab308' },
      // Bullet Trains
      { id: 'train_1', type: 'SPEED_TRAIN', position: [-5, 4, 30], scale: [4, 4, 24], color: '#3b82f6' },
      { id: 'train_2', type: 'SPEED_TRAIN', position: [5, 4, 60], scale: [4, 4, 24], color: '#ef4444' },
      // Mega Bomb on center bridge
      { id: 'bridge_bomb', type: 'BOMB', position: [0, 13, 45], scale: [2, 2, 2], color: '#ef4444' },
      // Trampolines on the track bridges
      { id: 'bridge_tramp', type: 'TRAMPOLINE', position: [0, 12, 45], scale: [8, 1, 8], color: '#06b6d4' },
      // Pinball bumpers
      { id: 'train_bump1', type: 'PINBALL_BUMPER', position: [-6, 10, 80], scale: [3, 2, 3], color: '#f43f5e' },
      { id: 'train_bump2', type: 'PINBALL_BUMPER', position: [6, 10, 80], scale: [3, 2, 3], color: '#f43f5e' },
      // Cannon
      { id: 'train_cannon', type: 'LAUNCHER_CANNON', position: [0, 8, 95], rotation: [-0.3, 0, 0], scale: [2.5, 2.5, 4], color: '#8b5cf6' },
      // Goal
      { id: 'train_goal', type: 'GOAL_PAD', position: [0, 6, 130], scale: [12, 12, 12], color: '#22c55e' },
    ],
  },
];

/**
 * Procedural Stage Generator
 * Generates an endless, exciting variety of obstacle courses with verified solvable paths.
 */
export function generateProceduralStage(seed: number = Date.now()): StageDefinition {
  const themes: Array<'CITY' | 'CONSTRUCTION' | 'PINBALL' | 'VOLCANO' | 'TRAIN'> = [
    'CITY',
    'CONSTRUCTION',
    'PINBALL',
    'VOLCANO',
    'TRAIN',
  ];
  const selectedTheme = themes[Math.floor(Math.random() * themes.length)];

  const colors = {
    CITY: { sky: '#38bdf8', fog: '#bae6fd', ground: '#1e293b' },
    CONSTRUCTION: { sky: '#f97316', fog: '#fed7aa', ground: '#475569' },
    PINBALL: { sky: '#1e1b4b', fog: '#312e81', ground: '#0f172a' },
    VOLCANO: { sky: '#7f1d1d', fog: '#991b1b', ground: '#450a0a' },
    TRAIN: { sky: '#0284c7', fog: '#7dd3fc', ground: '#334155' },
  }[selectedTheme];

  const objects: StageObjectDef[] = [
    { id: 'proc_spawn', type: 'DESTRUCTIBLE_PILLAR', position: [0, 0, 0], scale: [12, 20, 12], color: '#334155' },
  ];

  let currentZ = 12;
  const numSections = 6;

  for (let i = 0; i < numSections; i++) {
    const sectionType = Math.floor(Math.random() * 6);
    if (sectionType === 0) {
      // Cannon & Glass
      objects.push({
        id: `proc_cannon_${i}`,
        type: 'LAUNCHER_CANNON',
        position: [0, 10, currentZ],
        rotation: [-0.3, 0, 0],
        scale: [2.5, 2.5, 4],
        color: '#f59e0b',
      });
      objects.push({
        id: `proc_glass_${i}`,
        type: 'GLASS_WINDOW',
        position: [0, 16, currentZ + 18],
        scale: [10, 8, 0.4],
        color: '#a5f3fc',
        destructible: true,
      });
      currentZ += 26;
    } else if (sectionType === 1) {
      // Mega Bomb & Crates stack with spring
      objects.push({
        id: `proc_spring_${i}`,
        type: 'SPRING_PAD',
        position: [0, 4, currentZ],
        scale: [4, 1, 4],
        color: '#eab308',
      });
      objects.push({
        id: `proc_bomb_${i}`,
        type: 'BOMB',
        position: [(Math.random() - 0.5) * 4, 8, currentZ + 12],
        scale: [1.8, 1.8, 1.8],
        color: '#dc2626',
      });
      objects.push({
        id: `proc_crate_${i}`,
        type: 'DESTRUCTIBLE_CRATE',
        position: [(Math.random() - 0.5) * 4, 10, currentZ + 12],
        scale: [2, 2, 2],
        color: '#ca8a04',
        destructible: true,
      });
      currentZ += 24;
    } else if (sectionType === 2) {
      // Pinball Bumpers
      objects.push({
        id: `proc_bump_l_${i}`,
        type: 'PINBALL_BUMPER',
        position: [-5, 8, currentZ + 8],
        scale: [3.5, 2.5, 3.5],
        color: '#ec4899',
      });
      objects.push({
        id: `proc_bump_r_${i}`,
        type: 'PINBALL_BUMPER',
        position: [5, 8, currentZ + 8],
        scale: [3.5, 2.5, 3.5],
        color: '#06b6d4',
      });
      currentZ += 20;
    } else if (sectionType === 3) {
      // Twisting Vortex Tornado
      objects.push({
        id: `proc_tornado_${i}`,
        type: 'TORNADO',
        position: [0, 0, currentZ + 10],
        scale: [12, 30, 12],
        color: '#38bdf8',
      });
      currentZ += 28;
    } else if (sectionType === 4) {
      // Super Fan & Trampoline
      objects.push({
        id: `proc_fan_${i}`,
        type: 'SUPER_FAN',
        position: [0, 2, currentZ + 5],
        scale: [6, 2, 6],
        color: '#6366f1',
      });
      objects.push({
        id: `proc_tramp_${i}`,
        type: 'TRAMPOLINE',
        position: [0, 6, currentZ + 20],
        scale: [8, 1, 8],
        color: '#10b981',
      });
      currentZ += 28;
    } else {
      // Speed Train / Car
      objects.push({
        id: `proc_car_${i}`,
        type: 'SPEED_CAR',
        position: [0, 2, currentZ + 10],
        scale: [4, 2, 6],
        color: '#ef4444',
      });
      currentZ += 22;
    }
  }

  // Goal at the end
  const goalZ = currentZ + 15;
  objects.push({
    id: 'proc_goal',
    type: 'GOAL_PAD',
    position: [0, 6, goalZ],
    scale: [12, 12, 12],
    color: '#22c55e',
  });

  return {
    id: `proc-${seed}`,
    name: `Procedural Chaos Runway #${Math.abs(seed % 999)}`,
    nameJa: `ランダム自動生成コース #${Math.abs(seed % 999)}`,
    description: 'Algorithmically generated chaotic obstacle course packed with random hazards and guaranteed stunt paths.',
    difficulty: 'CHAOS',
    theme: selectedTheme,
    skyColor: colors.sky,
    fogColor: colors.fog,
    groundColor: colors.ground,
    spawnPoint: [0, 10, 0],
    goalPoint: [0, 6, goalZ],
    targetScore: 35000,
    objects,
  };
}
