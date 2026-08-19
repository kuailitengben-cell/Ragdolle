/**
 * Main Lobby & Stage Selection View
 * Stage carousel, mode selection (Solo, 8-Player, Procedural, Editor),
 * character customization shortcut, and leaderboards.
 */

import React, { useState } from 'react';
import { CharacterConfig, StageDefinition } from '../types/game';
import { OFFICIAL_STAGES, generateProceduralStage } from '../stages/stageData';
import { Play, Users, Wrench, User, Volume2, VolumeX, Sparkles, Trophy, Flame } from 'lucide-react';
import { sounds } from '../audio/soundEffects';

interface LobbyViewProps {
  onStartStage: (stage: StageDefinition) => void;
  onOpenEditor: () => void;
  onOpenMultiplayer: () => void;
  onOpenCustomizer: () => void;
  characterConfig: CharacterConfig;
  highScores: Record<string, number>;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  onStartStage,
  onOpenEditor,
  onOpenMultiplayer,
  onOpenCustomizer,
  characterConfig,
  highScores,
}) => {
  const [selectedStageIndex, setSelectedStageIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const stages = OFFICIAL_STAGES;
  const currentStage = stages[selectedStageIndex];

  const toggleAudio = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    sounds.setMuted(nextMute);
  };

  const getDifficultyBadge = (diff: string) => {
    switch (diff) {
      case 'EASY':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'MEDIUM':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      case 'HARD':
        return 'bg-orange-500/20 text-orange-300 border-orange-500/40';
      case 'CHAOS':
      default:
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse';
    }
  };

  return (
    <div id="lobby-view" className="relative flex min-h-screen w-full flex-col justify-between bg-slate-950 text-white font-sans overflow-x-hidden select-none p-4 sm:p-8">
      {/* Background Ambience */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/40 via-slate-950 to-slate-950 -z-10" />

      {/* Top Navbar */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-rose-600 shadow-xl shadow-rose-900/30">
            <Flame className="h-6 w-6 text-slate-950 fill-current" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-white via-slate-200 to-amber-300 bg-clip-text text-transparent">
              RAGDOLL CHAOS
            </h1>
            <div className="text-[11px] font-black uppercase tracking-widest text-amber-400">
              ラグドール・カオス 物理アクション V0.1
            </div>
          </div>
        </div>

        {/* Right buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={toggleAudio}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            onClick={() => {
              sounds.playClick();
              onOpenCustomizer();
            }}
            className="flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800 hover:border-amber-400/50 transition-all shadow-md"
          >
            <User className="h-4 w-4 text-amber-400" />
            <span className="hidden sm:inline">{characterConfig.name}</span>
            <span className="text-[10px] rounded bg-slate-800 px-1.5 py-0.5 text-amber-300 font-mono">
              {characterConfig.bodyPhysique}
            </span>
          </button>
        </div>
      </header>

      {/* Center: Stage Selection & Card */}
      <main className="my-6 flex flex-col items-center">
        <div className="w-full max-w-4xl">
          {/* Stage Selector Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 scrollbar-none">
            {stages.map((stg, idx) => {
              const isSelected = selectedStageIndex === idx;
              return (
                <button
                  key={stg.id}
                  onClick={() => {
                    sounds.playClick();
                    setSelectedStageIndex(idx);
                  }}
                  className={`flex-shrink-0 rounded-2xl px-4 py-2.5 text-xs font-black transition-all border ${
                    isSelected
                      ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 border-amber-300 shadow-lg scale-105'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <span>{stg.nameJa}</span>
                </button>
              );
            })}

            {/* Infinite Procedural Quick Button */}
            <button
              onClick={() => {
                sounds.playCannon();
                const proc = generateProceduralStage();
                onStartStage(proc);
              }}
              className="flex-shrink-0 flex items-center gap-1.5 rounded-2xl bg-indigo-900/80 border border-indigo-500/50 px-4 py-2.5 text-xs font-black text-indigo-200 hover:bg-indigo-800 hover:text-white transition-all shadow-md"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>INFINITE RANDOM</span>
            </button>
          </div>

          {/* Featured Stage Big Card */}
          <div className="mt-4 overflow-hidden rounded-3xl bg-slate-900/80 border-2 border-slate-800 shadow-2xl backdrop-blur-xl">
            <div className="relative p-6 sm:p-8 flex flex-col justify-between min-h-[260px]">
              {/* Card Top */}
              <div>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider border ${getDifficultyBadge(
                        currentStage.difficulty
                      )}`}
                    >
                      {currentStage.difficulty}
                    </span>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      THEME: {currentStage.theme}
                    </span>
                  </div>

                  {/* High score badge */}
                  <div className="flex items-center gap-1.5 rounded-xl bg-slate-950/80 px-3 py-1.5 text-xs font-black text-amber-400 border border-slate-800">
                    <Trophy className="h-3.5 w-3.5" />
                    <span>BEST: {(highScores[currentStage.id] || 0).toLocaleString()} PTS</span>
                  </div>
                </div>

                <h2 className="mt-3 text-3xl sm:text-4xl font-black text-white tracking-tight">
                  {currentStage.name}
                </h2>
                <div className="text-sm font-bold text-amber-400 mt-0.5">{currentStage.nameJa}</div>
                <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                  {currentStage.description}
                </p>
              </div>

              {/* Card Bottom: Start Button & Gimmicks count */}
              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4 text-xs font-bold text-slate-400">
                  <span>🎯 TARGET: {currentStage.targetScore.toLocaleString()} PTS</span>
                  <span>⚙️ GADGETS: {currentStage.objects.length} OBSTACLES</span>
                </div>

                <button
                  id="start-stage-btn"
                  onClick={() => {
                    sounds.playCannon();
                    onStartStage(currentStage);
                  }}
                  className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-rose-500 to-pink-500 px-8 py-3.5 text-sm font-black text-slate-950 shadow-2xl hover:brightness-110 active:scale-95 transition-all"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>START RUN (スペース/クリック)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Mode Grid */}
      <footer className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-4xl mx-auto w-full">
        {/* 8-Player Chaos Match */}
        <button
          id="multiplayer-mode-btn"
          onClick={() => {
            sounds.playClick();
            onOpenMultiplayer();
          }}
          className="flex items-center gap-3.5 rounded-2xl bg-slate-900/60 p-4 border border-slate-800/80 hover:border-indigo-500 hover:bg-slate-850 transition-all text-left group"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/30 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-black text-white group-hover:text-indigo-300">8-PLAYER ARENA</div>
            <div className="text-[11px] text-slate-400">Chain-reaction ragdoll collisions</div>
          </div>
        </button>

        {/* 3D Stage Editor */}
        <button
          id="stage-editor-btn"
          onClick={() => {
            sounds.playClick();
            onOpenEditor();
          }}
          className="flex items-center gap-3.5 rounded-2xl bg-slate-900/60 p-4 border border-slate-800/80 hover:border-amber-500 hover:bg-slate-850 transition-all text-left group"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-600/30 text-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-black text-white group-hover:text-amber-300">STAGE BUILDER</div>
            <div className="text-[11px] text-slate-400">Build & share custom deathtraps</div>
          </div>
        </button>

        {/* Character & Gear */}
        <button
          id="character-custom-btn"
          onClick={() => {
            sounds.playClick();
            onOpenCustomizer();
          }}
          className="flex items-center gap-3.5 rounded-2xl bg-slate-900/60 p-4 border border-slate-800/80 hover:border-emerald-500 hover:bg-slate-850 transition-all text-left group"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/30 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
            <User className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-black text-white group-hover:text-emerald-300">PHYSICS GEAR</div>
            <div className="text-[11px] text-slate-400">Light / Sumo physique & shoes</div>
          </div>
        </button>
      </footer>
    </div>
  );
};
