/**
 * In-Game HUD for Mobile & Desktop
 * Virtual Joystick, Big Jump Button, Speedometer, Altitude, Anatomical Body Part Health Doll,
 * Real-time Stunts, Combo Multipliers, Death Toasts, and Camera Controls.
 */

import React from 'react';
import { ActiveStunt, BodyPartId, BodyPartStatus, DeathRecord } from '../types/game';
import { Zap, Skull, Award, Gauge, Wind, RotateCcw, Play, Pause, Camera, Crosshair, ArrowUp, RefreshCw } from 'lucide-react';
import { VirtualJoystick } from './VirtualJoystick';

interface HUDProps {
  speedKmh: number;
  altitudeM: number;
  isRagdoll: boolean;
  isDead: boolean;
  timeSec: number;
  comboCount: number;
  comboMultiplier: number;
  comboScore: number;
  activeStunts: ActiveStunt[];
  bodyParts: Record<BodyPartId, BodyPartStatus>;
  deathRecord?: DeathRecord;
  timeScale: number;
  onSetTimeScale: (scale: number) => void;
  onJump: () => void;
  onDive: () => void;
  onStandUp: () => void;
  onTwitch: () => void;
  onRespawn: () => void;
  onToggleCamera: () => void;
  onJoystickMove: (vector: { x: number; y: number; isSprinting: boolean }) => void;
  onJoystickStop: () => void;
  cameraMode: 'CHASE' | 'FIRST_PERSON' | 'FREE' | 'CRASH_CAM';
}

export const HUD: React.FC<HUDProps> = ({
  speedKmh,
  altitudeM,
  isRagdoll,
  isDead,
  timeSec,
  comboCount,
  comboMultiplier,
  comboScore,
  activeStunts,
  bodyParts,
  deathRecord,
  timeScale,
  onSetTimeScale,
  onJump,
  onDive,
  onStandUp,
  onTwitch,
  onRespawn,
  onToggleCamera,
  onJoystickMove,
  onJoystickStop,
  cameraMode,
}) => {
  // Helper for body part status color
  const getPartColor = (partId: BodyPartId) => {
    const p = bodyParts[partId];
    if (!p) return 'bg-emerald-500';
    if (p.status === 'lethal') return 'bg-red-600 animate-pulse';
    if (p.status === 'critical') return 'bg-red-500';
    if (p.status === 'fractured' || p.status === 'dislocated') return 'bg-orange-500';
    if (p.status === 'injured') return 'bg-amber-400';
    if (p.status === 'bruised') return 'bg-yellow-300';
    return 'bg-emerald-400';
  };

  const getPartLabel = (partId: BodyPartId) => {
    const p = bodyParts[partId];
    return p ? `${p.nameJa}: ${p.status.toUpperCase()}` : '';
  };

  return (
    <div id="game-hud" className="pointer-events-none absolute inset-0 select-none overflow-hidden p-2 sm:p-4 text-white font-sans flex flex-col justify-between">
      {/* TOP HEADER: Gauges, Stunt Alerts, Body Status */}
      <div className="flex items-start justify-between gap-2">
        {/* Left: Speedometer & Altitude Gauges */}
        <div className="flex flex-col gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2 sm:gap-3 rounded-2xl bg-slate-950/85 px-3 py-2 sm:px-4 sm:py-2.5 backdrop-blur-md border border-slate-700/60 shadow-xl">
            <div className="flex items-center gap-1.5 sm:gap-2 text-cyan-400">
              <Gauge className="h-5 w-5 sm:h-6 sm:w-6 animate-pulse" />
              <div>
                <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">Speed</div>
                <div className="text-lg sm:text-2xl font-black font-mono tracking-tight text-cyan-300">
                  {Math.round(speedKmh)} <span className="text-[10px] sm:text-xs font-normal text-slate-400">km/h</span>
                </div>
              </div>
            </div>

            <div className="h-6 sm:h-8 w-px bg-slate-700/80 mx-0.5 sm:mx-1" />

            <div className="flex items-center gap-1.5 sm:gap-2 text-indigo-400">
              <Wind className="h-5 w-5 sm:h-6 sm:w-6" />
              <div>
                <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">Altitude</div>
                <div className="text-lg sm:text-2xl font-black font-mono tracking-tight text-indigo-300">
                  {Math.max(0, Math.round(altitudeM))} <span className="text-[10px] sm:text-xs font-normal text-slate-400">m</span>
                </div>
              </div>
            </div>

            <div className="h-6 sm:h-8 w-px bg-slate-700/80 mx-0.5 sm:mx-1" />

            <div>
              <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">Time</div>
              <div className="text-lg sm:text-2xl font-black font-mono text-amber-400">{timeSec.toFixed(1)}s</div>
            </div>
          </div>

          {/* Mode Status Pill */}
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-md transition-all ${
                isDead
                  ? 'bg-red-600 text-white animate-bounce'
                  : isRagdoll
                  ? 'bg-amber-500 text-slate-950 animate-pulse'
                  : 'bg-emerald-500/90 text-slate-950'
              }`}
            >
              {isDead ? '💀 LETHAL CASUALTY' : isRagdoll ? '💥 RAGDOLL CHAOS' : '🏃 NORMAL CONTROL'}
            </span>

            <span className="rounded-full bg-slate-900/80 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-bold text-slate-300 backdrop-blur-sm border border-slate-700/40">
              CAM: {cameraMode}
            </span>
          </div>
        </div>

        {/* Center: Live Stunt & Combo Alert */}
        <div className="flex flex-col items-center">
          {comboCount > 0 && (
            <div className="flex flex-col items-center animate-bounce">
              <div className="flex items-center gap-1.5 sm:gap-2 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-3 py-1 sm:px-5 sm:py-1.5 font-black text-slate-950 shadow-lg border border-amber-300">
                <Zap className="h-4 w-4 sm:h-5 sm:w-5 fill-current" />
                <span className="text-xs sm:text-base tracking-wider">COMBO ×{comboMultiplier.toFixed(1)}</span>
              </div>
              <div className="text-[10px] sm:text-xs font-extrabold text-amber-300 mt-0.5 drop-shadow-md">
                +{comboScore.toLocaleString()} PTS
              </div>
            </div>
          )}

          {/* Stunt Popups */}
          <div className="mt-1 flex flex-col items-center gap-1">
            {activeStunts.slice(-2).map((stunt, idx) => (
              <div
                key={`${stunt.type}-${stunt.timestamp}-${idx}`}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600/90 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-black text-white shadow-md backdrop-blur-md border border-indigo-400"
              >
                <Award className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-300" />
                <span>{stunt.name}</span>
                <span className="text-amber-300 font-mono">+{stunt.points}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Anatomical Body Damage Doll */}
        <div className="rounded-2xl bg-slate-950/85 p-2 sm:p-3 backdrop-blur-md border border-slate-700/60 shadow-xl flex flex-col items-center">
          <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
            <Crosshair className="h-3 w-3 text-rose-400" />
            <span className="hidden sm:inline">Body Status</span>
            <span className="sm:hidden">Health</span>
          </div>

          {/* Minimal anatomical doll silhouette */}
          <div className="relative h-20 w-14 sm:h-24 sm:w-16 flex flex-col items-center justify-between py-0.5">
            {/* Head */}
            <div
              title={getPartLabel('head')}
              className={`h-4 w-4 sm:h-4.5 sm:w-4.5 rounded-full ${getPartColor('head')} transition-colors duration-300 shadow-sm border border-slate-900`}
            />

            {/* Torso & Arms */}
            <div className="flex items-center gap-0.5 my-0.5">
              {/* Left Arm */}
              <div className="flex flex-col gap-0.5">
                <div
                  title={getPartLabel('leftUpperArm')}
                  className={`h-3 w-1.5 sm:h-3.5 sm:w-1.5 rounded-sm ${getPartColor('leftUpperArm')} border border-slate-900`}
                />
                <div
                  title={getPartLabel('leftForearm')}
                  className={`h-3 w-1.5 sm:h-3.5 sm:w-1.5 rounded-sm ${getPartColor('leftForearm')} border border-slate-900`}
                />
              </div>

              {/* Chest / Torso */}
              <div className="flex flex-col gap-0.5">
                <div
                  title={getPartLabel('torso')}
                  className={`h-4.5 w-4.5 sm:h-5 sm:w-5 rounded-md ${getPartColor('torso')} border border-slate-900`}
                />
                <div
                  title={getPartLabel('pelvis')}
                  className={`h-2.5 w-4 rounded-sm mx-auto ${getPartColor('pelvis')} border border-slate-900`}
                />
              </div>

              {/* Right Arm */}
              <div className="flex flex-col gap-0.5">
                <div
                  title={getPartLabel('rightUpperArm')}
                  className={`h-3 w-1.5 sm:h-3.5 sm:w-1.5 rounded-sm ${getPartColor('rightUpperArm')} border border-slate-900`}
                />
                <div
                  title={getPartLabel('rightForearm')}
                  className={`h-3 w-1.5 sm:h-3.5 sm:w-1.5 rounded-sm ${getPartColor('rightForearm')} border border-slate-900`}
                />
              </div>
            </div>

            {/* Legs */}
            <div className="flex items-center gap-1.5">
              <div className="flex flex-col gap-0.5">
                <div
                  title={getPartLabel('leftThigh')}
                  className={`h-3.5 w-1.5 sm:h-4 sm:w-1.5 rounded-sm ${getPartColor('leftThigh')} border border-slate-900`}
                />
                <div
                  title={getPartLabel('leftShin')}
                  className={`h-3.5 w-1.5 sm:h-4 sm:w-1.5 rounded-sm ${getPartColor('leftShin')} border border-slate-900`}
                />
              </div>
              <div className="flex flex-col gap-0.5">
                <div
                  title={getPartLabel('rightThigh')}
                  className={`h-3.5 w-1.5 sm:h-4 sm:w-1.5 rounded-sm ${getPartColor('rightThigh')} border border-slate-900`}
                />
                <div
                  title={getPartLabel('rightShin')}
                  className={`h-3.5 w-1.5 sm:h-4 sm:w-1.5 rounded-sm ${getPartColor('rightShin')} border border-slate-900`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CENTER: Death Toast (Minecraft Style) */}
      {isDead && deathRecord && (
        <div className="pointer-events-auto self-center flex items-center gap-3 rounded-2xl bg-black/95 px-5 py-3 border-2 border-red-500 shadow-2xl backdrop-blur-md animate-in fade-in zoom-in duration-200 max-w-md text-center">
          <Skull className="h-7 w-7 text-red-500 animate-pulse flex-shrink-0" />
          <div className="text-left">
            <div className="text-[10px] font-black uppercase tracking-wider text-red-400">Casualty Report</div>
            <div className="text-sm sm:text-base font-bold text-white leading-tight">{deathRecord.message}</div>
          </div>
        </div>
      )}

      {/* BOTTOM CONTROLS & INTERACTION AREA */}
      <div className="flex items-end justify-between w-full pb-1 sm:pb-2">
        {/* Left: Mobile Virtual Joystick */}
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          <VirtualJoystick onMove={onJoystickMove} onStop={onJoystickStop} />
          
          {/* Desktop Keyboard Helper hint */}
          <div className="hidden md:flex items-center gap-1.5 rounded-lg bg-slate-950/60 px-2.5 py-1 text-[10px] text-slate-400 backdrop-blur-sm border border-slate-800">
            <kbd className="rounded bg-slate-800 px-1 py-0.5 font-mono text-slate-200">WASD</kbd> Move
            <kbd className="rounded bg-slate-800 px-1 py-0.5 font-mono text-slate-200">SPACE</kbd> Jump
            <kbd className="rounded bg-slate-800 px-1 py-0.5 font-mono text-slate-200">SHIFT</kbd> Sprint
          </div>
        </div>

        {/* Right: Primary Jump & Action Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-3">
          {/* Quick Utility Tool buttons */}
          <div className="flex items-center gap-2">
            {/* Slow Motion Controls */}
            <button
              id="slowmo-toggle-btn"
              onClick={() => onSetTimeScale(timeScale === 1.0 ? 0.25 : 1.0)}
              className={`flex items-center gap-1 rounded-xl px-2.5 py-2 sm:px-3 sm:py-2 text-xs font-bold transition-all shadow-lg backdrop-blur-md border border-slate-700 active:scale-95 ${
                timeScale < 1.0 ? 'bg-indigo-600 text-white' : 'bg-slate-950/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {timeScale < 1.0 ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{timeScale < 1.0 ? 'SLOW (0.25x)' : '1.0x'}</span>
            </button>

            {/* Camera Switch */}
            <button
              id="camera-toggle-btn"
              onClick={onToggleCamera}
              className="flex items-center gap-1 rounded-xl bg-slate-950/80 px-2.5 py-2 sm:px-3 sm:py-2 text-xs font-bold text-slate-200 backdrop-blur-md border border-slate-700 hover:bg-slate-800 transition-all shadow-lg active:scale-95"
            >
              <Camera className="h-3.5 w-3.5 text-cyan-400" />
              <span>CAM</span>
            </button>

            {/* Respawn Button */}
            <button
              id="respawn-btn"
              onClick={onRespawn}
              className="flex items-center gap-1 rounded-xl bg-slate-900/90 px-2.5 py-2 sm:px-3 sm:py-2 text-xs font-bold text-slate-300 backdrop-blur-md border border-slate-700 hover:bg-slate-800 transition-all shadow-lg active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
              <span>RESPAWN</span>
            </button>
          </div>

          {/* PRIMARY & SECONDARY ACTION BUTTONS */}
          <div className="flex items-center gap-2.5">
            {/* Dive / Flop / Twitch Button */}
            {!isRagdoll ? (
              <button
                id="dive-flop-btn"
                onClick={onDive}
                className="flex flex-col items-center justify-center h-16 w-16 sm:h-18 sm:w-18 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-700 text-white shadow-xl border border-indigo-300 transition-all active:scale-90 hover:brightness-110"
                title="Dive forward into ragdoll physics mode"
              >
                <Zap className="h-6 w-6 text-amber-300 mb-0.5" />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider">DIVE</span>
                <span className="text-[8px] font-bold text-indigo-200">(F)</span>
              </button>
            ) : (
              <button
                id="ragdoll-twitch-btn"
                onClick={onTwitch}
                className="flex flex-col items-center justify-center h-16 w-16 sm:h-18 sm:w-18 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-xl border border-pink-300 transition-all active:scale-90 hover:brightness-110"
                title="Twitch or kick limbs"
              >
                <Zap className="h-6 w-6 text-yellow-300 animate-bounce mb-0.5" />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider">{isDead ? 'TWITCH' : 'FLAIL'}</span>
                <span className="text-[8px] font-bold text-pink-200">(F)</span>
              </button>
            )}

            {/* Main Primary Button (JUMP / STAND UP / RESPAWN) */}
            <button
              id="primary-jump-btn"
              onClick={isDead ? onRespawn : isRagdoll ? onStandUp : onJump}
              className={`flex flex-col items-center justify-center h-20 w-20 sm:h-24 sm:w-24 rounded-full shadow-2xl border-2 transition-all active:scale-90 ${
                isDead
                  ? 'bg-gradient-to-br from-red-600 via-rose-700 to-slate-900 border-red-400 text-white animate-pulse'
                  : isRagdoll
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-600 border-emerald-300 text-slate-950 hover:brightness-110'
                  : 'bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 border-amber-300 text-slate-950 hover:brightness-110'
              }`}
            >
              {isDead ? (
                <>
                  <RotateCcw className="h-7 w-7 sm:h-8 sm:w-8 text-amber-300 mb-0.5" />
                  <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider">RESPAWN</span>
                  <span className="text-[8px] font-bold text-slate-300">(R)</span>
                </>
              ) : isRagdoll ? (
                <>
                  <RefreshCw className="h-7 w-7 sm:h-8 sm:w-8 text-white mb-0.5" />
                  <span className="text-[11px] sm:text-xs font-black text-white uppercase tracking-wider">STAND UP</span>
                  <span className="text-[8px] font-bold text-teal-100">(SPACE)</span>
                </>
              ) : (
                <>
                  <ArrowUp className="h-7 w-7 sm:h-9 sm:w-9 font-black mb-0.5 drop-shadow" />
                  <span className="text-xs sm:text-sm font-black uppercase tracking-wider">JUMP</span>
                  <span className="text-[9px] font-bold opacity-80">(SPACE)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
