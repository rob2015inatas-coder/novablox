/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Plus, 
  Trash2, 
  Copy, 
  Play, 
  Download, 
  Upload,
  RotateCcw, 
  Box, 
  ArrowUp,
  Zap,
  Flame,
  Flag,
  Coins,
  Grid,
  Sparkles,
  LayoutTemplate,
  Layers,
  TreePine,
  Shield,
  Armchair,
  Music,
  Gamepad2,
  LampFloor,
  Waves,
  SlidersHorizontal,
  X,
  Palette,
  Maximize2,
  RotateCw
} from 'lucide-react';
import { GameWorld, WorldObject, WorldObjectType, ObjectMaterialType } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface StudioViewProps {
  world: GameWorld;
  onUpdateWorld: (world: GameWorld) => void;
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  onTestPlay: () => void;
}

export const StudioView: React.FC<StudioViewProps> = ({
  world,
  onUpdateWorld,
  selectedObjectId,
  onSelectObject,
  onTestPlay,
}) => {
  const [gridSnap, setGridSnap] = useState<number>(1);
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const selectedObj = world.objects.find((o) => o.id === selectedObjectId);

  const blockColors = [
    '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
    '#ec4899', '#06b6d4', '#facc15', '#f97316', '#1e293b', '#64748b', '#f8fafc',
  ];

  const materialOptions: { id: ObjectMaterialType; label: string; previewClass: string }[] = [
    { id: 'plastic', label: 'Plastic', previewClass: 'bg-slate-400' },
    { id: 'neon', label: 'Neon Glow', previewClass: 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]' },
    { id: 'metal', label: 'Metal', previewClass: 'bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600' },
    { id: 'glass', label: 'Glass', previewClass: 'bg-sky-300/40 border border-sky-200/70' },
    { id: 'ice', label: 'Ice', previewClass: 'bg-gradient-to-br from-cyan-200 to-blue-400/80' },
    { id: 'wood', label: 'Wood', previewClass: 'bg-gradient-to-br from-amber-600 to-amber-900' },
    { id: 'checker', label: 'Grid', previewClass: 'bg-gradient-to-br from-slate-700 via-cyan-500 to-slate-800' },
  ];

  // Add Object to World with Grid Snapping
  const handleAddObject = (type: WorldObjectType) => {
    soundEngine.playBlockPlace();
    const newId = `obj_${Date.now()}`;
    let newObj: WorldObject = {
      id: newId,
      type,
      name: `New ${type}`,
      position: [0, 2, 0],
      size: [3, 1, 3],
      color: '#3b82f6',
      material: 'plastic',
      isSolid: true,
    };

    if (type === 'jumppad') {
      newObj.color = '#a855f7';
      newObj.material = 'neon';
      newObj.metadata = { jumpBoost: 22 };
    } else if (type === 'trampoline') {
      newObj.name = 'Mega Trampoline';
      newObj.color = '#ec4899';
      newObj.material = 'neon';
      newObj.size = [4, 0.5, 4];
      newObj.metadata = { jumpBoost: 28 };
    } else if (type === 'speedpad') {
      newObj.color = '#06b6d4';
      newObj.material = 'neon';
      newObj.metadata = { speedBoost: 2.0 };
    } else if (type === 'lava') {
      newObj.color = '#ef4444';
      newObj.material = 'neon';
      newObj.metadata = { damage: 100 };
    } else if (type === 'coin') {
      newObj.name = 'Energy Orb';
      newObj.color = '#38bdf8';
      newObj.material = 'neon';
      newObj.isSolid = false;
      newObj.size = [1.4, 1.4, 1.4];
    } else if (type === 'checkpoint') {
      newObj.color = '#10b981';
      newObj.material = 'neon';
      newObj.size = [2.5, 0.25, 2.5];
      newObj.metadata = { checkpointIndex: world.objects.filter((o) => o.type === 'checkpoint').length };
    } else if (type === 'disappearing_block') {
      newObj.name = 'Fade Platform';
      newObj.color = '#ec4899';
      newObj.material = 'neon';
    } else if (type === 'spinner') {
      newObj.name = 'Spinning Sweeper';
      newObj.color = '#f59e0b';
      newObj.material = 'neon';
      newObj.size = [8, 0.6, 0.8];
      newObj.metadata = { spinSpeed: 2.0 };
    } else if (type === 'tree') {
      newObj.name = 'Pine Tree';
      newObj.color = '#16a34a';
      newObj.position = [0, 0, 0];
      newObj.size = [2.4, 4.5, 2.4];
    } else if (type === 'crate') {
      newObj.name = 'Wooden Crate';
      newObj.color = '#b45309';
      newObj.material = 'wood';
      newObj.size = [2, 2, 2];
    } else if (type === 'ramp') {
      newObj.name = 'Sky Ramp';
      newObj.color = '#f59e0b';
      newObj.size = [4, 2.5, 8];
    } else if (type === 'sofa') {
      newObj.name = 'Velvet Sofa';
      newObj.color = '#10b981';
      newObj.position = [0, 1.0, 0];
      newObj.size = [4.4, 1.3, 1.8];
    } else if (type === 'lounge_table') {
      newObj.name = 'Marble Table';
      newObj.color = '#f8fafc';
      newObj.position = [0, 0.9, 0];
      newObj.size = [2.2, 0.85, 2.2];
    } else if (type === 'bar_counter') {
      newObj.name = 'Espresso Bar';
      newObj.color = '#f8fafc';
      newObj.material = 'wood';
      newObj.position = [0, 1.3, 0];
      newObj.size = [6.5, 1.6, 2.0];
    } else if (type === 'dj_booth') {
      newObj.name = 'DJ Booth';
      newObj.color = '#ec4899';
      newObj.material = 'neon';
      newObj.position = [0, 1.3, 0];
      newObj.size = [5.2, 1.5, 2.0];
    } else if (type === 'arcade_cabinet') {
      newObj.name = 'Arcade Machine';
      newObj.color = '#3b82f6';
      newObj.position = [0, 1.65, 0];
      newObj.size = [1.5, 2.4, 1.4];
    } else if (type === 'fountain') {
      newObj.name = 'Marble Fountain';
      newObj.color = '#f8fafc';
      newObj.position = [0, 1.3, 0];
      newObj.size = [6, 2.2, 6];
    } else if (type === 'dance_floor') {
      newObj.name = 'Club Dance Floor';
      newObj.color = '#ec4899';
      newObj.material = 'neon';
      newObj.position = [0, 0.6, 0];
      newObj.size = [10, 0.25, 10];
    } else if (type === 'planter') {
      newObj.name = 'Botanical Planter';
      newObj.color = '#10b981';
      newObj.position = [0, 1.1, 0];
      newObj.size = [1.8, 1.4, 1.8];
    } else if (type === 'lamp') {
      newObj.name = 'Lounge Lamp';
      newObj.color = '#fde047';
      newObj.material = 'neon';
      newObj.position = [0, 1.8, 0];
      newObj.size = [0.9, 2.6, 0.9];
    } else if (type === 'neon_arch') {
      newObj.name = 'Neon Arch';
      newObj.color = '#38bdf8';
      newObj.material = 'neon';
      newObj.isSolid = false;
      newObj.position = [0, 3.8, 0];
      newObj.size = [8, 7, 1.2];
    } else if (type === 'pool_table') {
      newObj.name = 'Billiards Table';
      newObj.color = '#059669';
      newObj.material = 'wood';
      newObj.position = [0, 1.1, 0];
      newObj.size = [4.4, 1.2, 2.6];
    }

    onUpdateWorld({
      ...world,
      objects: [...world.objects, newObj],
    });
    onSelectObject(newId);
  };

  // Spawn Prefab (Staircase, Lava Pit, Coin Arch)
  const handleSpawnPrefab = (prefabType: 'stairs' | 'lava_pit' | 'coin_ring') => {
    soundEngine.playBlockPlace();
    const newObjects: WorldObject[] = [...world.objects];

    if (prefabType === 'stairs') {
      for (let i = 0; i < 5; i++) {
        newObjects.push({
          id: `prefab_step_${Date.now()}_${i}`,
          type: 'block',
          position: [0, i * 0.8, -i * 2.5],
          size: [3, 0.8, 2.5],
          color: blockColors[i % blockColors.length],
          material: 'plastic',
          isSolid: true,
        });
      }
    } else if (prefabType === 'lava_pit') {
      newObjects.push({
        id: `prefab_lava_${Date.now()}`,
        type: 'lava',
        position: [0, 0.2, 0],
        size: [8, 0.4, 8],
        color: '#ef4444',
        material: 'neon',
        isSolid: true,
        metadata: { damage: 100 },
      });
      // Safety rim
      newObjects.push({
        id: `prefab_rim_${Date.now()}`,
        type: 'block',
        position: [0, 0, 0],
        size: [10, 0.3, 10],
        color: '#1e293b',
        material: 'plastic',
        isSolid: true,
      });
    } else if (prefabType === 'coin_ring') {
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        newObjects.push({
          id: `prefab_coin_${Date.now()}_${i}`,
          type: 'coin',
          position: [Math.cos(angle) * 4, 2.5, Math.sin(angle) * 4],
          size: [1, 1, 1],
          color: '#facc15',
          material: 'neon',
          isSolid: false,
        });
      }
    }

    onUpdateWorld({
      ...world,
      objects: newObjects,
    });
  };

  // Modify Selected Object
  const handleUpdateSelected = (patch: Partial<WorldObject>) => {
    if (!selectedObj) return;
    const updated = world.objects.map((o) => (o.id === selectedObj.id ? { ...o, ...patch } : o));
    onUpdateWorld({
      ...world,
      objects: updated,
    });
  };

  const snapValue = (val: number) => {
    if (gridSnap <= 0) return val;
    return Math.round(val / gridSnap) * gridSnap;
  };

  // Delete Object
  const handleDeleteSelected = () => {
    if (!selectedObj) return;
    soundEngine.playBlockPlace();
    const updated = world.objects.filter((o) => o.id !== selectedObj.id);
    onUpdateWorld({
      ...world,
      objects: updated,
    });
    onSelectObject(null);
  };

  // Duplicate Object
  const handleDuplicateSelected = () => {
    if (!selectedObj) return;
    soundEngine.playBlockPlace();
    const cloned: WorldObject = {
      ...selectedObj,
      id: `obj_${Date.now()}`,
      position: [selectedObj.position[0] + 2, selectedObj.position[1], selectedObj.position[2] + 2],
    };
    onUpdateWorld({
      ...world,
      objects: [...world.objects, cloned],
    });
    onSelectObject(cloned.id);
  };

  // Export Map to JSON
  const handleExportJSON = () => {
    const data = JSON.stringify(world, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${world.id || 'my_novablox_world'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import Map from JSON
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result || '{}'));
        if (!raw || !Array.isArray(raw.objects)) {
          setImportStatus({ type: 'err', msg: 'Invalid map JSON: missing objects array.' });
          return;
        }
        const validObjects: WorldObject[] = raw.objects
          .filter(
            (o: unknown): o is WorldObject =>
              Boolean(o && typeof o === 'object' && Array.isArray((o as WorldObject).position) && Array.isArray((o as WorldObject).size))
          )
          .map((o: WorldObject, idx: number) => ({
            ...o,
            id: typeof o.id === 'string' && o.id ? o.id : `imported_${Date.now()}_${idx}`,
          }));
        onUpdateWorld({
          ...world,
          title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : world.title,
          objects: validObjects,
        });
        soundEngine.playCheckpoint();
        onSelectObject(null);
        setImportStatus({ type: 'ok', msg: `Imported ${validObjects.length} parts!` });
      } catch {
        soundEngine.playOof();
        setImportStatus({ type: 'err', msg: 'Could not parse JSON file.' });
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <aside className="w-72 xl:w-80 max-w-[42vw] shrink-0 h-full bg-slate-900/95 border-l border-slate-800 p-4 flex flex-col justify-between text-slate-100 z-30 select-none overflow-y-auto custom-scrollbar">
      <div className="space-y-5">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <span>NovaBlox Studio</span>
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Fly: Space/C • Wand [4] Clicks</p>
          </div>

          <button
            onClick={onTestPlay}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>Play</span>
          </button>
        </div>

        {/* Grid Snapping */}
        <div className="flex items-center justify-between bg-slate-950/70 p-2 rounded-xl border border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-300 font-bold">
            <Grid className="w-3.5 h-3.5 text-cyan-400" />
            <span>Grid Snap</span>
          </div>
          <div className="flex items-center gap-1">
            {[0, 1, 2, 4].map((snap) => (
              <button
                key={snap}
                onClick={() => setGridSnap(snap)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                  gridSnap === snap ? 'bg-cyan-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                }`}
              >
                {snap === 0 ? 'Free' : `${snap}s`}
              </button>
            ))}
          </div>
        </div>

        {/* Dedicated Real-Time Properties Panel (Appears whenever an object is selected) */}
        {selectedObj ? (
          <div
            data-testid="studio-properties-panel"
            className="p-3.5 rounded-2xl bg-slate-950/90 border border-cyan-500/50 shadow-lg shadow-cyan-500/10 space-y-3.5 animate-in fade-in duration-150"
          >
            {/* Panel Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <SlidersHorizontal className="w-4 h-4 text-cyan-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-xs font-black uppercase tracking-wider text-cyan-300 leading-none">
                    Properties Panel
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400 uppercase truncate block mt-0.5">
                    {selectedObj.type}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleDuplicateSelected}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                  title="Duplicate Part"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-800/60 text-rose-300 hover:text-rose-100 transition-all cursor-pointer"
                  title="Delete Part"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectObject(null)}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-all cursor-pointer"
                  title="Deselect Part"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Name & Solid Collision */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={selectedObj.name || ''}
                placeholder="Part Name"
                onChange={(e) => handleUpdateSelected({ name: e.target.value })}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white focus:outline-none focus:border-cyan-500"
              />
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer shrink-0">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span>Solid</span>
                <input
                  type="checkbox"
                  checked={selectedObj.isSolid}
                  onChange={(e) => handleUpdateSelected({ isSolid: e.target.checked })}
                  className="accent-cyan-500 cursor-pointer"
                />
              </label>
            </div>

            {/* Real-Time Color Picker + Swatches */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-pink-400" />
                  <span>Color</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    aria-label="Pick part color"
                    value={/^#[0-9a-fA-F]{6}$/.test(selectedObj.color) ? selectedObj.color : '#3b82f6'}
                    onChange={(e) => handleUpdateSelected({ color: e.target.value })}
                    className="w-6 h-6 rounded-md border border-slate-700 bg-transparent cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    aria-label="Hex color"
                    value={selectedObj.color}
                    onChange={(e) => handleUpdateSelected({ color: e.target.value })}
                    className="w-20 px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] font-bold text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {blockColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleUpdateSelected({ color: c })}
                    className={`w-5 h-5 rounded-md border transition-transform cursor-pointer ${
                      selectedObj.color.toLowerCase() === c.toLowerCase()
                        ? 'scale-125 border-white ring-2 ring-cyan-400'
                        : 'border-black/50 hover:scale-110'
                    }`}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            </div>

            {/* Real-Time Size (Width, Height, Depth) Sliders & Numeric Inputs */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Size (W, H, D)</span>
                </span>
                <div className="flex items-center gap-1">
                  {[
                    { label: '0.5×', mult: 0.5 },
                    { label: '1.5×', mult: 1.5 },
                    { label: '2×', mult: 2 },
                  ].map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => {
                        const nextSize: [number, number, number] = [
                          Number(Math.max(0.2, Math.min(80, selectedObj.size[0] * s.mult)).toFixed(1)),
                          Number(Math.max(0.2, Math.min(80, selectedObj.size[1] * s.mult)).toFixed(1)),
                          Number(Math.max(0.2, Math.min(80, selectedObj.size[2] * s.mult)).toFixed(1)),
                        ];
                        handleUpdateSelected({ size: nextSize });
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono font-bold text-cyan-300 cursor-pointer"
                      title={`Scale size by ${s.label}`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                {[
                  { label: 'Width (X)', idx: 0 },
                  { label: 'Height (Y)', idx: 1 },
                  { label: 'Depth (Z)', idx: 2 },
                ].map(({ label, idx }) => (
                  <div key={label} className="bg-slate-900/90 px-2.5 py-1.5 rounded-xl border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-slate-400">{label}</span>
                      <input
                        type="number"
                        min="0.2"
                        max="80"
                        step="0.2"
                        value={selectedObj.size[idx]}
                        onChange={(e) => {
                          const parsed = parseFloat(e.target.value);
                          const newSize = [...selectedObj.size] as [number, number, number];
                          newSize[idx] = Number.isFinite(parsed) ? Math.max(0.2, Math.min(80, parsed)) : 1;
                          handleUpdateSelected({ size: newSize });
                        }}
                        className="w-16 bg-slate-950 border border-slate-800 rounded-md px-1.5 py-0.5 text-right font-mono text-[11px] font-bold text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <input
                      type="range"
                      min="0.2"
                      max="40"
                      step="0.2"
                      value={Math.min(40, selectedObj.size[idx])}
                      onChange={(e) => {
                        const newSize = [...selectedObj.size] as [number, number, number];
                        newSize[idx] = Math.max(0.2, parseFloat(e.target.value) || 1);
                        handleUpdateSelected({ size: newSize });
                      }}
                      className="w-full accent-cyan-400 cursor-pointer h-1.5"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Real-Time Material Finish */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Material</span>
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {materialOptions.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleUpdateSelected({ material: m.id })}
                    className={`px-2 py-1.5 rounded-xl text-[10px] font-extrabold uppercase flex items-center gap-2 transition-all cursor-pointer border ${
                      selectedObj.material === m.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-sm'
                        : 'bg-slate-900 text-slate-400 hover:text-white border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-sm shrink-0 ${m.previewClass}`} />
                    <span className="truncate">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Position & Y-Rotation */}
            <div className="space-y-2 pt-1 border-t border-slate-800/80">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400">Position (X, Y, Z)</span>
                <button
                  type="button"
                  onClick={() => {
                    const currentRot = selectedObj.rotation || [0, 0, 0];
                    handleUpdateSelected({
                      rotation: [currentRot[0], Number((currentRot[1] + Math.PI / 4).toFixed(3)), currentRot[2]],
                    });
                  }}
                  className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                  title="Rotate 45° around Y axis"
                >
                  <RotateCw className="w-3 h-3 text-amber-400" />
                  <span>+45°</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {['X', 'Y', 'Z'].map((axis, idx) => (
                  <div key={axis} className="bg-slate-900 p-1.5 rounded-xl border border-slate-800 text-center">
                    <span className="text-[9px] font-mono text-slate-500 block">{axis}</span>
                    <input
                      type="number"
                      step={gridSnap || 0.5}
                      value={selectedObj.position[idx]}
                      onChange={(e) => {
                        const newPos = [...selectedObj.position] as [number, number, number];
                        newPos[idx] = snapValue(parseFloat(e.target.value) || 0);
                        handleUpdateSelected({ position: newPos });
                      }}
                      className="w-full bg-transparent text-center font-mono text-xs font-bold text-white focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-center text-[11px] text-slate-400">
            Click any 3D object or select from the <span className="text-cyan-400 font-bold">Scene Explorer</span> to open the <span className="text-white font-bold">Properties Panel</span>.
          </div>
        )}

        {/* Add Object Palette */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            Spawn Parts
          </h3>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => handleAddObject('block')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 text-blue-400" />
              <span>Block</span>
            </button>
            <button
              onClick={() => handleAddObject('jumppad')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5 text-purple-400" />
              <span>Jump Pad</span>
            </button>
            <button
              onClick={() => handleAddObject('speedpad')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              <span>Speed Pad</span>
            </button>
            <button
              onClick={() => handleAddObject('lava')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              <span>Lava Trap</span>
            </button>
            <button
              onClick={() => handleAddObject('checkpoint')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5 text-emerald-400" />
              <span>Checkpoint</span>
            </button>
            <button
              onClick={() => handleAddObject('coin')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5 text-cyan-400" />
              <span>Energy Orb</span>
            </button>
            <button
              onClick={() => handleAddObject('disappearing_block')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-pink-400" />
              <span>Fade Tile</span>
            </button>
            <button
              onClick={() => handleAddObject('trampoline')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5 text-pink-400" />
              <span>Trampoline</span>
            </button>
            <button
              onClick={() => handleAddObject('spinner')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Spinner</span>
            </button>
            <button
              onClick={() => handleAddObject('tree')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <TreePine className="w-3.5 h-3.5 text-emerald-400" />
              <span>Tree Prop</span>
            </button>
            <button
              onClick={() => handleAddObject('crate')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 text-amber-600" />
              <span>Crate</span>
            </button>
            <button
              onClick={() => handleAddObject('ramp')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5 text-orange-400" />
              <span>Ramp</span>
            </button>
            <button
              onClick={() => handleAddObject('sofa')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Armchair className="w-3.5 h-3.5 text-emerald-400" />
              <span>VIP Sofa</span>
            </button>
            <button
              onClick={() => handleAddObject('bar_counter')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 text-amber-300" />
              <span>Bar Counter</span>
            </button>
            <button
              onClick={() => handleAddObject('dj_booth')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Music className="w-3.5 h-3.5 text-pink-400" />
              <span>DJ Booth</span>
            </button>
            <button
              onClick={() => handleAddObject('dance_floor')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
              <span>Dance Floor</span>
            </button>
            <button
              onClick={() => handleAddObject('arcade_cabinet')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Arcade</span>
            </button>
            <button
              onClick={() => handleAddObject('fountain')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Waves className="w-3.5 h-3.5 text-sky-400" />
              <span>Fountain</span>
            </button>
            <button
              onClick={() => handleAddObject('lamp')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <LampFloor className="w-3.5 h-3.5 text-yellow-300" />
              <span>Lounge Lamp</span>
            </button>
          </div>
        </div>

        {/* Quick Prefabs */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
            <LayoutTemplate className="w-3.5 h-3.5 text-cyan-400" />
            Quick Prefabs
          </h3>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => handleSpawnPrefab('stairs')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-[10px] font-bold text-slate-200 transition-all cursor-pointer"
            >
              🪜 Staircase
            </button>
            <button
              onClick={() => handleSpawnPrefab('lava_pit')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-[10px] font-bold text-slate-200 transition-all cursor-pointer"
            >
              🔥 Lava Pit
            </button>
            <button
              onClick={() => handleSpawnPrefab('coin_ring')}
              className="p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-[10px] font-bold text-slate-200 transition-all cursor-pointer"
            >
              ✨ Orb Ring
            </button>
          </div>
        </div>

        {/* World Explorer Part List */}
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              Scene Explorer ({world.objects.length})
            </span>
          </h3>
          <div className="max-h-36 overflow-y-auto custom-scrollbar space-y-1 pr-1">
            {world.objects.map((o) => (
              <button
                key={o.id}
                onClick={() => onSelectObject(o.id)}
                className={`w-full px-2.5 py-1.5 rounded-xl text-left text-[11px] font-bold flex items-center justify-between border transition-all cursor-pointer ${
                  selectedObjectId === o.id
                    ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                    : 'bg-slate-950/60 border-slate-800/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{o.name || o.type}</span>
                <span className="text-[9px] font-mono text-slate-500 uppercase">{o.type}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer / Map Management */}
      <div className="pt-4 border-t border-slate-800 space-y-2">
        {importStatus && (
          <div
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
              importStatus.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            }`}
          >
            {importStatus.msg}
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportJSON}
          className="hidden"
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            onClick={handleExportJSON}
            className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
