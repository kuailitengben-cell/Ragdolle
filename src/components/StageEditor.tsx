/**
 * Interactive 3D Stage Editor
 * Create custom chaotic courses with a full gadget palette,
 * death message configurations, and instant test play!
 */

import React, { useState } from 'react';
import { GimmickType, StageDefinition, StageObjectDef } from '../types/game';
import { Plus, Trash2, Play, Download, Upload, ArrowLeft } from 'lucide-react';
import { sounds } from '../audio/soundEffects';

interface StageEditorProps {
  onPlayCustomStage: (stage: StageDefinition) => void;
  onExit: () => void;
}

export const StageEditor: React.FC<StageEditorProps> = ({ onPlayCustomStage, onExit }) => {
  const [stage, setStage] = useState<StageDefinition>({
    id: `user-stage-${Date.now()}`,
    name: 'My Custom Chaos Course',
    nameJa: '自作カオス・ステージ',
    description: 'A custom player-built physics playground with death traps and mega launches.',
    difficulty: 'CHAOS',
    theme: 'PINBALL',
    skyColor: '#1e1b4b',
    fogColor: '#312e81',
    groundColor: '#0f172a',
    spawnPoint: [0, 8, 0],
    goalPoint: [0, 6, 120],
    targetScore: 30000,
    customDeathMessages: {
      EXPLOSION: '{PLAYER} stepped on their own custom landmine.',
      PINBALL: '{PLAYER} got ping-ponged into oblivion.',
      TRAIN: '{PLAYER} stood on the test railway.',
    },
    objects: [
      { id: 'spawn_pad', type: 'DESTRUCTIBLE_PILLAR', position: [0, 0, 0], scale: [12, 16, 12], color: '#334155' },
      { id: 'start_cannon', type: 'LAUNCHER_CANNON', position: [0, 8, 6], rotation: [-0.3, 0, 0], scale: [2.5, 2.5, 4], color: '#f59e0b' },
      { id: 'mid_bumper', type: 'PINBALL_BUMPER', position: [0, 14, 35], scale: [4, 3, 4], color: '#ec4899' },
      { id: 'tnt_stack', type: 'EXPLOSIVE_BARREL', position: [-3, 8, 55], scale: [1.2, 1.8, 1.2], color: '#dc2626' },
      { id: 'super_tramp', type: 'TRAMPOLINE', position: [0, 4, 75], scale: [8, 1, 8], color: '#06b6d4' },
      { id: 'custom_goal', type: 'GOAL_PAD', position: [0, 6, 120], scale: [12, 12, 12], color: '#22c55e' },
    ],
  });

  const [selectedObjIndex, setSelectedObjIndex] = useState<number | null>(0);

  const gadgetPalette: { type: GimmickType; label: string; defaultScale: [number, number, number]; color: string }[] = [
    { type: 'BOMB', label: 'Mega Bomb / Dynamite', defaultScale: [2, 2, 2], color: '#ef4444' },
    { type: 'TORNADO', label: 'Twisting Tornado Vortex', defaultScale: [14, 35, 14], color: '#38bdf8' },
    { type: 'LAUNCHER_CANNON', label: 'Launcher Cannon', defaultScale: [2.5, 2.5, 4], color: '#f59e0b' },
    { type: 'PINBALL_BUMPER', label: 'Pinball Bumper', defaultScale: [4, 3, 4], color: '#ec4899' },
    { type: 'TRAMPOLINE', label: 'Mega Trampoline', defaultScale: [8, 1, 8], color: '#06b6d4' },
    { type: 'SPRING_PAD', label: 'Spring Pad', defaultScale: [4, 1, 4], color: '#eab308' },
    { type: 'EXPLOSIVE_BARREL', label: 'TNT Explosive', defaultScale: [1.2, 1.8, 1.2], color: '#dc2626' },
    { type: 'SPEED_TRAIN', label: 'Bullet Express Train', defaultScale: [4, 4, 24], color: '#3b82f6' },
    { type: 'SPEED_CAR', label: 'Speeding Car', defaultScale: [3.5, 1.6, 6], color: '#ef4444' },
    { type: 'SWINGING_WRECKING_BALL', label: 'Swinging Wrecking Ball', defaultScale: [3.5, 3.5, 3.5], color: '#0f172a' },
    { type: 'SUPER_FAN', label: 'Super Jet Fan', defaultScale: [6, 2, 6], color: '#6366f1' },
    { type: 'LAVA_ZONE', label: 'Molten Lava Pit', defaultScale: [20, 1, 30], color: '#ef4444' },
    { type: 'GLASS_WINDOW', label: 'Breakable Skyscraper Glass', defaultScale: [10, 8, 0.4], color: '#a5f3fc' },
    { type: 'DESTRUCTIBLE_CRATE', label: 'Destructible Wooden Crate', defaultScale: [2, 2, 2], color: '#d97706' },
    { type: 'DESTRUCTIBLE_PILLAR', label: 'Concrete Platform / Pillar', defaultScale: [10, 10, 10], color: '#475569' },
  ];

  const handleAddGadget = (paletteItem: typeof gadgetPalette[0]) => {
    sounds.playClick();
    const newObj: StageObjectDef = {
      id: `custom_${paletteItem.type.toLowerCase()}_${Date.now()}`,
      type: paletteItem.type,
      position: [0, 8, (stage.objects.length * 15) % 100],
      scale: [...paletteItem.defaultScale],
      color: paletteItem.color,
    };
    const updated = [...stage.objects, newObj];
    setStage({ ...stage, objects: updated });
    setSelectedObjIndex(updated.length - 1);
  };

  const handleRemoveGadget = (index: number) => {
    sounds.playClick();
    const updated = stage.objects.filter((_, i) => i !== index);
    setStage({ ...stage, objects: updated });
    setSelectedObjIndex(updated.length > 0 ? 0 : null);
  };

  const updateSelectedObj = (partial: Partial<StageObjectDef>) => {
    if (selectedObjIndex === null || !stage.objects[selectedObjIndex]) return;
    const updated = [...stage.objects];
    updated[selectedObjIndex] = { ...updated[selectedObjIndex], ...partial };
    setStage({ ...stage, objects: updated });
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(stage, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${stage.id}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (parsed.objects && parsed.spawnPoint) {
          setStage(parsed);
          setSelectedObjIndex(0);
          sounds.playGoal();
        }
      } catch (err) {
        alert('Invalid stage JSON file');
      }
    };
    reader.readAsText(file);
  };

  const selectedObj = selectedObjIndex !== null ? stage.objects[selectedObjIndex] : null;

  return (
    <div id="stage-editor-container" className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white font-sans overflow-hidden">
      {/* Top Navbar */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/80 px-6 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              sounds.playClick();
              onExit();
            }}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>EXIT</span>
          </button>
          <div>
            <div className="text-xs font-black uppercase text-amber-400">STAGE BUILDER V0.1</div>
            <input
              type="text"
              value={stage.name}
              onChange={(e) => setStage({ ...stage, name: e.target.value })}
              className="bg-transparent text-base font-black text-white focus:outline-none border-b border-dashed border-slate-600 focus:border-amber-400"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Export / Import */}
          <button
            onClick={handleExportJSON}
            title="Export Stage JSON"
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">EXPORT</span>
          </button>

          <label className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700 cursor-pointer">
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">IMPORT</span>
            <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
          </label>

          {/* Test Play Button */}
          <button
            onClick={() => {
              sounds.playCannon();
              onPlayCustomStage(stage);
            }}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2 text-xs font-black text-slate-950 shadow-lg hover:brightness-110"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>TEST PLAY STAGE</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar: Gadget Palette */}
        <div className="w-64 border-r border-slate-800 bg-slate-900/50 p-4 flex flex-col gap-3 overflow-y-auto">
          <div className="text-xs font-black uppercase tracking-wider text-slate-400">GADGET PALETTE</div>
          <div className="flex flex-col gap-2">
            {gadgetPalette.map((item) => (
              <button
                key={item.type}
                onClick={() => handleAddGadget(item)}
                className="flex items-center justify-between rounded-xl bg-slate-950/60 p-2.5 text-left border border-slate-800 hover:border-amber-400 hover:bg-slate-850 transition-all group"
              >
                <div className="flex items-center gap-2">
                  <div className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-xs font-bold text-slate-200 group-hover:text-amber-300">{item.label}</span>
                </div>
                <Plus className="h-4 w-4 text-slate-500 group-hover:text-amber-400" />
              </button>
            ))}
          </div>
        </div>

        {/* Center: Stage Objects List & Timeline */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-400">
                PLACED STAGE OBJECTS ({stage.objects.length})
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {stage.objects.map((obj, idx) => {
                const isSelected = selectedObjIndex === idx;
                return (
                  <div
                    key={obj.id}
                    onClick={() => {
                      sounds.playClick();
                      setSelectedObjIndex(idx);
                    }}
                    className={`flex items-center justify-between rounded-2xl p-3.5 border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-indigo-950/80 border-indigo-500 shadow-md ring-1 ring-indigo-400'
                        : 'bg-slate-900/60 border-slate-800 hover:bg-slate-850'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-4 w-4 rounded-full shadow-sm" style={{ backgroundColor: obj.color || '#94a3b8' }} />
                      <div>
                        <div className="text-xs font-bold text-white">{obj.type}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          Pos: ({obj.position[0]}, {obj.position[1]}, {obj.position[2]})
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveGadget(idx);
                      }}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-red-950 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Death Messages Config */}
          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 mb-3">
              STAGE DEATH MESSAGES (MINECRAFT STYLE)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-400">EXPLOSION Message</label>
                <input
                  type="text"
                  value={stage.customDeathMessages?.EXPLOSION || ''}
                  onChange={(e) =>
                    setStage({
                      ...stage,
                      customDeathMessages: { ...stage.customDeathMessages, EXPLOSION: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400">PINBALL / BUMPER Message</label>
                <input
                  type="text"
                  value={stage.customDeathMessages?.PINBALL || ''}
                  onChange={(e) =>
                    setStage({
                      ...stage,
                      customDeathMessages: { ...stage.customDeathMessages, PINBALL: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Selected Object Properties */}
        {selectedObj && (
          <div className="w-72 border-l border-slate-800 bg-slate-900/70 p-4 flex flex-col gap-4 overflow-y-auto">
            <div className="text-xs font-black uppercase tracking-wider text-indigo-400">OBJECT PROPERTIES</div>
            <div>
              <div className="text-sm font-black text-white">{selectedObj.type}</div>
              <div className="text-[10px] font-mono text-slate-400">{selectedObj.id}</div>
            </div>

            {/* Position X, Y, Z */}
            <div>
              <div className="text-xs font-bold text-slate-300 mb-1.5">Position (X, Y, Z)</div>
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="text-[10px] text-slate-400">X</label>
                  <input
                    type="number"
                    value={selectedObj.position[0]}
                    onChange={(e) =>
                      updateSelectedObj({
                        position: [parseFloat(e.target.value) || 0, selectedObj.position[1], selectedObj.position[2]],
                      })
                    }
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2 py-1.5 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Y</label>
                  <input
                    type="number"
                    value={selectedObj.position[1]}
                    onChange={(e) =>
                      updateSelectedObj({
                        position: [selectedObj.position[0], parseFloat(e.target.value) || 0, selectedObj.position[2]],
                      })
                    }
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2 py-1.5 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Z</label>
                  <input
                    type="number"
                    value={selectedObj.position[2]}
                    onChange={(e) =>
                      updateSelectedObj({
                        position: [selectedObj.position[0], selectedObj.position[1], parseFloat(e.target.value) || 0],
                      })
                    }
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2 py-1.5 text-xs font-mono text-white"
                  />
                </div>
              </div>
            </div>

            {/* Scale X, Y, Z */}
            <div>
              <div className="text-xs font-bold text-slate-300 mb-1.5">Scale (W, H, D)</div>
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="text-[10px] text-slate-400">SX</label>
                  <input
                    type="number"
                    value={selectedObj.scale?.[0] || 1}
                    onChange={(e) =>
                      updateSelectedObj({
                        scale: [
                          parseFloat(e.target.value) || 1,
                          selectedObj.scale?.[1] || 1,
                          selectedObj.scale?.[2] || 1,
                        ],
                      })
                    }
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2 py-1.5 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">SY</label>
                  <input
                    type="number"
                    value={selectedObj.scale?.[1] || 1}
                    onChange={(e) =>
                      updateSelectedObj({
                        scale: [
                          selectedObj.scale?.[0] || 1,
                          parseFloat(e.target.value) || 1,
                          selectedObj.scale?.[2] || 1,
                        ],
                      })
                    }
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2 py-1.5 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">SZ</label>
                  <input
                    type="number"
                    value={selectedObj.scale?.[2] || 1}
                    onChange={(e) =>
                      updateSelectedObj({
                        scale: [
                          selectedObj.scale?.[0] || 1,
                          selectedObj.scale?.[1] || 1,
                          parseFloat(e.target.value) || 1,
                        ],
                      })
                    }
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2 py-1.5 text-xs font-mono text-white"
                  />
                </div>
              </div>
            </div>

            {/* Color */}
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Color</label>
              <input
                type="color"
                value={selectedObj.color || '#f59e0b'}
                onChange={(e) => updateSelectedObj({ color: e.target.value })}
                className="h-8 w-full cursor-pointer rounded-lg bg-slate-950 border border-slate-800"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
