/**
 * Score Result & Crash Analysis Modal
 * Displays comprehensive physics metrics, stunt list, combo multiplier,
 * death details, and final Chaos Rank.
 */

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { ScoreBreakdown, StageDefinition } from '../types/game';
import { Trophy, RotateCcw, ArrowRight, Home, Skull, Zap, Gauge, Wind, Target } from 'lucide-react';
import { sounds } from '../audio/soundEffects';

interface ScoreResultModalProps {
  score: ScoreBreakdown;
  stage: StageDefinition;
  onRetry: () => void;
  onNextStage?: () => void;
  onLobby: () => void;
}

export const ScoreResultModal: React.FC<ScoreResultModalProps> = ({
  score,
  stage,
  onRetry,
  onNextStage,
  onLobby,
}) => {
  useEffect(() => {
    sounds.playGoal();
    if (score.rank === 'S+' || score.rank === 'S' || score.rank === 'A') {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    }
  }, [score.rank]);

  const getRankColor = (rank: string) => {
    switch (rank) {
      case 'S+':
        return 'from-amber-400 via-rose-500 to-purple-600 text-white border-amber-300';
      case 'S':
        return 'from-amber-400 to-yellow-500 text-slate-950 border-amber-300';
      case 'A':
        return 'from-purple-500 to-indigo-600 text-white border-purple-300';
      case 'B':
        return 'from-blue-500 to-cyan-500 text-white border-blue-300';
      case 'C':
        return 'from-emerald-500 to-teal-500 text-white border-emerald-300';
      default:
        return 'from-slate-600 to-slate-700 text-slate-200 border-slate-500';
    }
  };

  return (
    <div id="score-result-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-lg animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-slate-900 border-2 border-slate-700/80 shadow-2xl text-white">
        {/* Glowing header banner */}
        <div className="relative bg-gradient-to-r from-indigo-900/60 via-purple-900/60 to-slate-900 px-6 py-5 border-b border-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-400">
                <Trophy className="h-4 w-4" />
                <span>STAGE CLEARED • {stage.nameJa}</span>
              </div>
              <h2 className="text-2xl font-black tracking-tight text-white mt-0.5">{stage.name}</h2>
            </div>

            {/* Huge Rank Emblem */}
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br font-black text-3xl shadow-xl border-2 ${getRankColor(
                score.rank
              )}`}
            >
              {score.rank}
            </div>
          </div>
        </div>

        {/* Total Score Banner */}
        <div className="bg-slate-950/70 px-6 py-3 flex items-center justify-between border-b border-slate-800/80">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">TOTAL CHAOS SCORE</div>
          <div className="text-3xl font-black font-mono text-amber-400 tracking-tight">
            {Math.round(score.totalScore).toLocaleString()}{' '}
            <span className="text-xs font-bold text-amber-200">PTS</span>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Flight Distance */}
          <div className="rounded-2xl bg-slate-800/50 p-3 border border-slate-700/50">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold mb-1">
              <Target className="h-3.5 w-3.5 text-emerald-400" />
              <span>Distance</span>
            </div>
            <div className="text-xl font-black font-mono text-emerald-300">
              {score.flightDistanceM.toFixed(1)} <span className="text-xs text-slate-400">m</span>
            </div>
          </div>

          {/* Max Altitude */}
          <div className="rounded-2xl bg-slate-800/50 p-3 border border-slate-700/50">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold mb-1">
              <Wind className="h-3.5 w-3.5 text-indigo-400" />
              <span>Max Altitude</span>
            </div>
            <div className="text-xl font-black font-mono text-indigo-300">
              {score.maxAltitudeM.toFixed(1)} <span className="text-xs text-slate-400">m</span>
            </div>
          </div>

          {/* Max Speed */}
          <div className="rounded-2xl bg-slate-800/50 p-3 border border-slate-700/50">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold mb-1">
              <Gauge className="h-3.5 w-3.5 text-cyan-400" />
              <span>Top Speed</span>
            </div>
            <div className="text-xl font-black font-mono text-cyan-300">
              {Math.round(score.maxSpeedKmh)} <span className="text-xs text-slate-400">km/h</span>
            </div>
          </div>

          {/* Combo Multiplier */}
          <div className="rounded-2xl bg-slate-800/50 p-3 border border-slate-700/50">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold mb-1">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              <span>Max Combo</span>
            </div>
            <div className="text-xl font-black font-mono text-amber-300">
              ×{score.comboMultiplier.toFixed(1)}
            </div>
          </div>
        </div>

        {/* Detailed Points List */}
        <div className="px-6 pb-4 space-y-2 text-xs font-semibold">
          <div className="flex items-center justify-between text-slate-300">
            <span>💥 Collisions ({score.collisionCount} hits) & Destruction</span>
            <span className="font-mono text-white font-bold">+{score.destructionPoints.toLocaleString()} PTS</span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>🤸 Stunt Skills ({score.stunts.length} tricks executed)</span>
            <span className="font-mono text-white font-bold">+{score.stuntPoints.toLocaleString()} PTS</span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>🔥 Physics Combo Chain Bonus</span>
            <span className="font-mono text-amber-300 font-bold">+{score.comboPoints.toLocaleString()} PTS</span>
          </div>
          {score.deathBonus > 0 && (
            <div className="flex items-center justify-between text-rose-300">
              <span className="flex items-center gap-1">
                <Skull className="h-3.5 w-3.5" />
                <span>Casualty Score ({score.deathTag || 'DEATH'})</span>
              </span>
              <span className="font-mono text-rose-400 font-bold">+{score.deathBonus.toLocaleString()} PTS</span>
            </div>
          )}
          <div className="flex items-center justify-between text-emerald-300">
            <span>🏁 Goal Arrival & Time Clearance ({score.airTimeSec.toFixed(1)}s)</span>
            <span className="font-mono text-emerald-400 font-bold">
              +{(score.goalBonus + score.timeBonus).toLocaleString()} PTS
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="bg-slate-950 p-4 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            id="modal-lobby-btn"
            onClick={onLobby}
            className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700 transition-all"
          >
            <Home className="h-4 w-4" />
            <span>LOBBY</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              id="modal-retry-btn"
              onClick={onRetry}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700 transition-all"
            >
              <RotateCcw className="h-4 w-4" />
              <span>RETRY</span>
            </button>

            {onNextStage && (
              <button
                id="modal-next-stage-btn"
                onClick={onNextStage}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-xs font-black text-slate-950 shadow-lg hover:brightness-110 transition-all"
              >
                <span>NEXT STAGE</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
