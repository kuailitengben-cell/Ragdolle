/**
 * Multiplayer 8-Player Chaos Match Lobby & Realtime Scoreboard
 * Simulates 8-player live ragdoll collisions, chain-reaction pileups, and scoreboard.
 */

import React from 'react';
import { MultiplayerPlayer } from '../types/game';
import { Users, Zap, Skull, Shield, Award, Play } from 'lucide-react';
import { sounds } from '../audio/soundEffects';

interface MultiplayerViewProps {
  players: MultiplayerPlayer[];
  onStartMatch: () => void;
  onExit: () => void;
}

export const MultiplayerView: React.FC<MultiplayerViewProps> = ({
  players,
  onStartMatch,
  onExit,
}) => {
  return (
    <div id="multiplayer-lobby-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-lg">
      <div className="relative w-full max-w-4xl overflow-hidden rounded-3xl bg-slate-900 border-2 border-slate-700 shadow-2xl text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-900 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 shadow-lg">
              <Users className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-amber-400">8-PLAYER CHAOS ARENA</div>
              <h2 className="text-xl font-black text-white">Multiplayer Chain-Reaction Match</h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                sounds.playClick();
                onExit();
              }}
              className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700"
            >
              BACK
            </button>
            <button
              onClick={() => {
                sounds.playCannon();
                onStartMatch();
              }}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 px-6 py-2.5 text-xs font-black text-slate-950 shadow-xl hover:brightness-110"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>START 8-PLAYER MATCH</span>
            </button>
          </div>
        </div>

        {/* Live Lobby Grid */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-slate-400">
            <span>CONNECTED RAGDOLL COMBATANTS (8/8)</span>
            <span className="text-emerald-400">● REALTIME PHYSICAL COLLISION ACTIVE</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {players.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-2xl bg-slate-950/70 p-4 border border-slate-800/80 shadow-md"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl font-black text-sm text-slate-950 shadow"
                    style={{ backgroundColor: p.color }}
                  >
                    #{idx + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-white">{p.name}</span>
                      {p.isBot && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                          AI BOT
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>{p.character.bodyPhysique}</span>
                      <span>•</span>
                      <span>{p.character.specialGear}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end">
                  <div className="text-xs font-black font-mono text-amber-400">
                    {p.score.toLocaleString()} PTS
                  </div>
                  <div className="text-[11px] font-bold mt-0.5 flex items-center gap-1">
                    {p.isDead ? (
                      <span className="text-red-400 flex items-center gap-1">
                        <Skull className="h-3 w-3" /> WRECKED
                      </span>
                    ) : p.isRagdoll ? (
                      <span className="text-amber-400 flex items-center gap-1">
                        <Zap className="h-3 w-3" /> RAGDOLL
                      </span>
                    ) : (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <Shield className="h-3 w-3" /> ACTIVE
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Rules Banner */}
          <div className="rounded-2xl bg-slate-950/50 p-4 border border-slate-800 text-xs text-slate-300 leading-relaxed">
            <div className="font-bold text-amber-300 mb-1 flex items-center gap-1.5">
              <Award className="h-4 w-4" />
              <span>CHAIN-REACTION COLLISION MECHANICS</span>
            </div>
            When you get blasted into another player, both of you enter Ragdoll Physics mode and tumble together!
            Triggering multi-player pileups multiplies your stunt combo points by up to ×8.
          </div>
        </div>
      </div>
    </div>
  );
};
