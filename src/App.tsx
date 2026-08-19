/**
 * RAGDOLL CHAOS - Main Application Component
 * Manages game views (Lobby, 3D Game Canvas, Stage Editor, Multiplayer Arena, Character Customizer).
 */

import React, { useState, useEffect } from 'react';
import { CharacterConfig, GameMode, MultiplayerPlayer, StageDefinition } from './types/game';
import { OFFICIAL_STAGES } from './stages/stageData';
import { LobbyView } from './components/LobbyView';
import { ThreeCanvas } from './components/ThreeCanvas';
import { StageEditor } from './components/StageEditor';
import { CharacterCustomizer } from './components/CharacterCustomizer';
import { MultiplayerView } from './components/MultiplayerView';

const DEFAULT_CHARACTER: CharacterConfig = {
  name: 'CrashDummy',
  bodyPhysique: 'NORMAL',
  massMultiplier: 1.0,
  bounciness: 0.3,
  colorSkin: '#fed7aa',
  colorShirt: '#3b82f6',
  colorPants: '#1e293b',
  colorHair: '#475569',
  headStyle: 'helmet',
  faceStyle: 'confident',
  accessory: 'none',
  specialGear: 'none',
};

export default function App() {
  const [view, setView] = useState<'LOBBY' | 'PLAYING' | 'EDITOR' | 'MULTIPLAYER'>('LOBBY');
  const [currentStage, setCurrentStage] = useState<StageDefinition>(OFFICIAL_STAGES[0]);
  const [isMultiplayerActive, setIsMultiplayerActive] = useState(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  // Character config with localStorage persistence
  const [characterConfig, setCharacterConfig] = useState<CharacterConfig>(() => {
    try {
      const saved = localStorage.getItem('ragdoll_chaos_character');
      return saved ? JSON.parse(saved) : DEFAULT_CHARACTER;
    } catch {
      return DEFAULT_CHARACTER;
    }
  });

  // High score tracking per stage
  const [highScores, setHighScores] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('ragdoll_chaos_highscores');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Save character changes
  const handleCharacterChange = (newConfig: CharacterConfig) => {
    setCharacterConfig(newConfig);
    try {
      localStorage.setItem('ragdoll_chaos_character', JSON.stringify(newConfig));
    } catch (e) {
      console.warn('Could not save character config to localStorage', e);
    }
  };

  // Record stage high score
  const handleRecordHighScore = (stageId: string, score: number) => {
    setHighScores((prev) => {
      const best = Math.max(prev[stageId] || 0, score);
      const updated = { ...prev, [stageId]: best };
      try {
        localStorage.setItem('ragdoll_chaos_highscores', JSON.stringify(updated));
      } catch (e) {
        console.warn('Could not save high score to localStorage', e);
      }
      return updated;
    });
  };

  const handleStartStage = (stage: StageDefinition) => {
    setCurrentStage(stage);
    setIsMultiplayerActive(false);
    setView('PLAYING');
  };

  const handleStartMultiplayer = () => {
    setCurrentStage(OFFICIAL_STAGES[2]); // Pinball / Chaos Arena
    setIsMultiplayerActive(true);
    setView('PLAYING');
  };

  const handleNextStage = () => {
    const currentIndex = OFFICIAL_STAGES.findIndex((s) => s.id === currentStage.id);
    if (currentIndex >= 0 && currentIndex < OFFICIAL_STAGES.length - 1) {
      setCurrentStage(OFFICIAL_STAGES[currentIndex + 1]);
    } else {
      setCurrentStage(OFFICIAL_STAGES[0]);
    }
  };

  // Simulated multiplayer players list for multiplayer lobby view
  const simulatedPlayers: MultiplayerPlayer[] = [
    {
      id: 'p1',
      name: `${characterConfig.name} (YOU)`,
      isBot: false,
      character: characterConfig,
      position: [0, 0, 0],
      velocity: [0, 0, 0],
      isRagdoll: false,
      isDead: false,
      score: 12400,
      color: '#3b82f6',
    },
    {
      id: 'p2',
      name: 'TurboTumble',
      isBot: true,
      character: { ...characterConfig, bodyPhysique: 'LIGHT', specialGear: 'springShoes' },
      position: [2, 0, 0],
      velocity: [0, 0, 0],
      isRagdoll: true,
      isDead: false,
      score: 28500,
      color: '#ef4444',
    },
    {
      id: 'p3',
      name: 'SumoSmash',
      isBot: true,
      character: { ...characterConfig, bodyPhysique: 'SUMO', specialGear: 'heavyBoots' },
      position: [-2, 0, 0],
      velocity: [0, 0, 0],
      isRagdoll: false,
      isDead: false,
      score: 19800,
      color: '#f59e0b',
    },
    {
      id: 'p4',
      name: 'PinballKing',
      isBot: true,
      character: { ...characterConfig, bodyPhysique: 'NORMAL', specialGear: 'superBouncy' },
      position: [4, 0, 0],
      velocity: [0, 0, 0],
      isRagdoll: false,
      isDead: false,
      score: 34200,
      color: '#ec4899',
    },
    {
      id: 'p5',
      name: 'RocketRagdoll',
      isBot: true,
      character: { ...characterConfig, bodyPhysique: 'LIGHT', specialGear: 'rocketThruster' },
      position: [-4, 0, 0],
      velocity: [0, 0, 0],
      isRagdoll: false,
      isDead: true,
      score: 8600,
      color: '#8b5cf6',
    },
    {
      id: 'p6',
      name: 'WreckingBot',
      isBot: true,
      character: { ...characterConfig, bodyPhysique: 'HEAVY' },
      position: [6, 0, 0],
      velocity: [0, 0, 0],
      isRagdoll: true,
      isDead: false,
      score: 22100,
      color: '#06b6d4',
    },
    {
      id: 'p7',
      name: 'BoneBreaker',
      isBot: true,
      character: { ...characterConfig, bodyPhysique: 'SUMO' },
      position: [-6, 0, 0],
      velocity: [0, 0, 0],
      isRagdoll: false,
      isDead: false,
      score: 15300,
      color: '#10b981',
    },
    {
      id: 'p8',
      name: 'Daredevil',
      isBot: true,
      character: { ...characterConfig, bodyPhysique: 'LIGHT' },
      position: [8, 0, 0],
      velocity: [0, 0, 0],
      isRagdoll: true,
      isDead: false,
      score: 31000,
      color: '#f97316',
    },
  ];

  return (
    <div className="relative min-h-screen w-full bg-slate-950 text-white font-sans select-none overflow-hidden">
      {/* 1. Lobby Screen */}
      {view === 'LOBBY' && (
        <LobbyView
          onStartStage={handleStartStage}
          onOpenEditor={() => setView('EDITOR')}
          onOpenMultiplayer={() => setView('MULTIPLAYER')}
          onOpenCustomizer={() => setIsCustomizerOpen(true)}
          characterConfig={characterConfig}
          highScores={highScores}
        />
      )}

      {/* 2. 3D Game Canvas Viewport */}
      {view === 'PLAYING' && (
        <ThreeCanvas
          stage={currentStage}
          characterConfig={characterConfig}
          isMultiplayerMode={isMultiplayerActive}
          onExitToLobby={() => setView('LOBBY')}
          onNextStage={handleNextStage}
          onRecordHighScore={handleRecordHighScore}
        />
      )}

      {/* 3. Stage Editor */}
      {view === 'EDITOR' && (
        <StageEditor
          onPlayCustomStage={(customStage) => {
            setCurrentStage(customStage);
            setIsMultiplayerActive(false);
            setView('PLAYING');
          }}
          onExit={() => setView('LOBBY')}
        />
      )}

      {/* 4. 8-Player Arena Lobby Modal */}
      {view === 'MULTIPLAYER' && (
        <MultiplayerView
          players={simulatedPlayers}
          onStartMatch={handleStartMultiplayer}
          onExit={() => setView('LOBBY')}
        />
      )}

      {/* 5. Character Customizer Modal */}
      {isCustomizerOpen && (
        <CharacterCustomizer
          config={characterConfig}
          onChange={handleCharacterChange}
          onClose={() => setIsCustomizerOpen(false)}
        />
      )}
    </div>
  );
}
