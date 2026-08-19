/**
 * Character & Equipment Customizer
 * Customizes body physique (Light, Normal, Heavy, Sumo), outfits,
 * headwear, colors, and special ragdoll physics gear.
 */

import React from 'react';
import { BodyPhysique, CharacterConfig } from '../types/game';
import { User, Sparkles, Shield, Zap, Check } from 'lucide-react';
import { sounds } from '../audio/soundEffects';

interface CharacterCustomizerProps {
  config: CharacterConfig;
  onChange: (newConfig: CharacterConfig) => void;
  onClose: () => void;
}

export const CharacterCustomizer: React.FC<CharacterCustomizerProps> = ({
  config,
  onChange,
  onClose,
}) => {
  const physiques: { type: BodyPhysique; label: string; desc: string; mass: number }[] = [
    {
      type: 'LIGHT',
      label: 'Lightweight (軽量)',
      desc: 'Blows away like a leaf! Incredible airtime, high velocity shockwave reactions.',
      mass: 0.6,
    },
    {
      type: 'NORMAL',
      label: 'Standard (標準)',
      desc: 'Balanced mass and friction for agile parkour and satisfying crashes.',
      mass: 1.0,
    },
    {
      type: 'HEAVY',
      label: 'Armored (重量)',
      desc: 'High momentum and impact resistance. Crushes obstacles in its path.',
      mass: 1.6,
    },
    {
      type: 'SUMO',
      label: 'Sumo Titan (超重量)',
      desc: 'Massive inertia! Unstoppable wrecking force through walls and crates.',
      mass: 2.5,
    },
  ];

  const headStyles = [
    { id: 'classic', label: 'Classic Cap' },
    { id: 'helmet', label: 'Crash Helmet' },
    { id: 'astronaut', label: 'Astro Bubble' },
    { id: 'crown', label: 'Golden Crown' },
    { id: 'dino', label: 'Dino Spikes' },
  ];

  const specialGears = [
    { id: 'none', label: 'Standard Shoes', desc: 'No special modifiers' },
    { id: 'springShoes', label: 'Hyper Spring Soles', desc: '+60% jump height and bounce force' },
    { id: 'superBouncy', label: 'Rubber Suit', desc: 'Body rebounds like a pinball ball' },
    { id: 'heavyBoots', label: 'Iron Stompers', desc: 'Smashes floor tiles and crates easily' },
    { id: 'rocketThruster', label: 'Nitrous Thruster', desc: 'Adds forward thrust during ragdoll flight' },
  ];

  const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#475569', '#1e293b'];

  return (
    <div id="character-customizer-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-6 py-4">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-amber-400" />
            <h2 className="text-xl font-black">CHARACTER & PHYSICS GEAR</h2>
          </div>
          <button
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700"
          >
            DONE
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[75vh] overflow-y-auto p-6 space-y-6">
          {/* Character Name */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-slate-400">Player Name</label>
            <input
              type="text"
              value={config.name}
              maxLength={16}
              onChange={(e) => onChange({ ...config, name: e.target.value })}
              className="mt-1.5 w-full rounded-xl bg-slate-950 border border-slate-800 px-4 py-2.5 text-sm font-bold text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          {/* Body Physique (Physics Mass) */}
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
              <Shield className="h-4 w-4 text-cyan-400" />
              <span>Body Physique & Mass Simulation</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {physiques.map((p) => {
                const isSelected = config.bodyPhysique === p.type;
                return (
                  <button
                    key={p.type}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onChange({ ...config, bodyPhysique: p.type, massMultiplier: p.mass });
                    }}
                    className={`flex flex-col items-start rounded-2xl p-3.5 text-left border transition-all ${
                      isSelected
                        ? 'bg-indigo-950/80 border-indigo-500 shadow-md ring-1 ring-indigo-400'
                        : 'bg-slate-950/50 border-slate-800 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-sm font-black text-white">{p.label}</span>
                      {isSelected && <Check className="h-4 w-4 text-indigo-400" />}
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{p.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Headwear & Accessories */}
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>Headwear Style</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {headStyles.map((h) => {
                const isSelected = config.headStyle === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onChange({ ...config, headStyle: h.id as any });
                    }}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition-all border ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-black'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {h.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Palette Customization */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Shirt Color */}
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2 block">
                Shirt / Outfit Color
              </label>
              <div className="flex flex-wrap gap-2">
                {colors.map((c) => (
                  <button
                    key={`shirt-${c}`}
                    type="button"
                    style={{ backgroundColor: c }}
                    onClick={() => {
                      sounds.playClick();
                      onChange({ ...config, colorShirt: c });
                    }}
                    className={`h-8 w-8 rounded-full border-2 transition-transform ${
                      config.colorShirt === c ? 'scale-110 border-white ring-2 ring-amber-400' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Pants Color */}
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2 block">
                Pants Color
              </label>
              <div className="flex flex-wrap gap-2">
                {colors.map((c) => (
                  <button
                    key={`pants-${c}`}
                    type="button"
                    style={{ backgroundColor: c }}
                    onClick={() => {
                      sounds.playClick();
                      onChange({ ...config, colorPants: c });
                    }}
                    className={`h-8 w-8 rounded-full border-2 transition-transform ${
                      config.colorPants === c ? 'scale-110 border-white ring-2 ring-amber-400' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Special Physics Gear */}
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
              <Zap className="h-4 w-4 text-emerald-400" />
              <span>Special Physics Gear & Modifiers</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {specialGears.map((g) => {
                const isSelected = config.specialGear === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onChange({ ...config, specialGear: g.id as any });
                    }}
                    className={`flex flex-col items-start rounded-2xl p-3 text-left border transition-all ${
                      isSelected
                        ? 'bg-emerald-950/80 border-emerald-500 shadow-md ring-1 ring-emerald-400'
                        : 'bg-slate-950/50 border-slate-800 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-black text-white">{g.label}</span>
                      {isSelected && <Check className="h-4 w-4 text-emerald-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{g.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
