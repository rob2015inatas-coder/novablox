/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { ArrowUp, Crosshair, Zap, Wand2, Wind } from 'lucide-react';
import { VirtualControlInput } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface MobileControlsProps {
  virtualInputRef: React.MutableRefObject<VirtualControlInput>;
  activeTool: 'hands' | 'laser_blaster' | 'gravity_gun' | 'builder_wand';
  isStudioMode: boolean;
  hasDoubleJump?: boolean;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  virtualInputRef,
  activeTool,
  isStudioMode,
  hasDoubleJump,
}) => {
  const padRef = useRef<HTMLDivElement>(null);
  const activeStickTouchIdRef = useRef<number | null>(null);
  const activeJumpTouchIdRef = useRef<number | null>(null);
  const activeFireTouchIdRef = useRef<number | null>(null);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isStickActive, setIsStickActive] = useState(false);
  const [isSprintOn, setIsSprintOn] = useState(false);
  const [isJumpingPressed, setIsJumpingPressed] = useState(false);
  const [isFirePressed, setIsFirePressed] = useState(false);

  const MAX_RADIUS = 44;
  const DEADZONE = 0.12;

  const updateStickFromTouch = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > MAX_RADIUS) {
      const scale = MAX_RADIUS / dist;
      dx *= scale;
      dy *= scale;
    }

    setKnobOffset({ x: dx, y: dy });

    const normX = dx / MAX_RADIUS;
    const normY = -dy / MAX_RADIUS;
    const mag = Math.hypot(normX, normY);

    if (mag < DEADZONE) {
      virtualInputRef.current.strafe = 0;
      virtualInputRef.current.forward = 0;
    } else {
      virtualInputRef.current.strafe = normX;
      virtualInputRef.current.forward = normY;
    }
  };

  const resetStick = () => {
    activeStickTouchIdRef.current = null;
    setIsStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    virtualInputRef.current.strafe = 0;
    virtualInputRef.current.forward = 0;
  };

  const handleStickTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activeStickTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    activeStickTouchIdRef.current = touch.identifier;
    setIsStickActive(true);
    updateStickFromTouch(touch.clientX, touch.clientY);
  };

  const handleStickTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activeStickTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === activeStickTouchIdRef.current) {
        updateStickFromTouch(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleStickTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activeStickTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeStickTouchIdRef.current) {
        resetStick();
        break;
      }
    }
  };

  const handleJumpTouchStart = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const touch = e.changedTouches[0];
    if (touch) activeJumpTouchIdRef.current = touch.identifier;
    setIsJumpingPressed(true);
    virtualInputRef.current.jump = true;
  };

  const handleJumpTouchEnd = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (
        activeJumpTouchIdRef.current === null ||
        e.changedTouches[i].identifier === activeJumpTouchIdRef.current
      ) {
        activeJumpTouchIdRef.current = null;
        setIsJumpingPressed(false);
        virtualInputRef.current.jump = false;
        break;
      }
    }
  };

  const handleFireTouchStart = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const touch = e.changedTouches[0];
    if (touch) activeFireTouchIdRef.current = touch.identifier;
    setIsFirePressed(true);
    virtualInputRef.current.fire = true;
  };

  const handleFireTouchEnd = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (
        activeFireTouchIdRef.current === null ||
        e.changedTouches[i].identifier === activeFireTouchIdRef.current
      ) {
        activeFireTouchIdRef.current = null;
        setIsFirePressed(false);
        virtualInputRef.current.fire = false;
        break;
      }
    }
  };

  const handleToggleSprint = (e: React.TouchEvent | React.MouseEvent) => {
    e.stopPropagation();
    soundEngine.playBlockPlace();
    const next = !isSprintOn;
    setIsSprintOn(next);
    virtualInputRef.current.sprint = next;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-16 sm:bottom-20 z-30 flex items-end justify-between px-3 sm:px-6 select-none">
      {/* Left: Virtual Analog Thumbstick */}
      <div className="pointer-events-auto flex flex-col items-center gap-2 touch-none">
        <div
          ref={padRef}
          onTouchStart={handleStickTouchStart}
          onTouchMove={handleStickTouchMove}
          onTouchEnd={handleStickTouchEnd}
          onTouchCancel={handleStickTouchEnd}
          className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 flex items-center justify-center touch-none transition-colors ${
            isStickActive
              ? 'bg-slate-900/75 border-cyan-400/70 shadow-lg shadow-cyan-500/20'
              : 'bg-slate-950/55 border-white/25'
          }`}
        >
          {/* Crosshair guide */}
          <div className="absolute inset-3 rounded-full border border-white/10 pointer-events-none" />
          <div
            className={`w-12 h-12 rounded-full border-2 shadow-xl pointer-events-none transition-colors flex items-center justify-center ${
              isStickActive
                ? 'bg-cyan-400/90 border-white text-slate-950'
                : 'bg-slate-200/80 border-white/60 text-slate-800'
            }`}
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          >
            <div className="w-3 h-3 rounded-full bg-current opacity-40" />
          </div>
        </div>
      </div>

      {/* Right: Sprint Toggle, Context Action/Fire Button & Jump Button */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5 touch-none">
        <div className="flex items-center gap-2">
          {/* Sprint Lock Toggle */}
          <button
            type="button"
            onClick={handleToggleSprint}
            className={`px-3 py-2 rounded-full border text-xs font-black flex items-center gap-1.5 shadow-lg touch-none active:scale-95 transition-all ${
              isSprintOn
                ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-emerald-500/30'
                : 'bg-slate-950/75 text-slate-200 border-white/25'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span>{isSprintOn ? 'Sprint ON' : 'Sprint'}</span>
          </button>

          {/* Context Tool Fire / Action Button */}
          {!isStudioMode && activeTool !== 'hands' && (
            <button
              type="button"
              onTouchStart={handleFireTouchStart}
              onTouchEnd={handleFireTouchEnd}
              onTouchCancel={handleFireTouchEnd}
              className={`w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center shadow-xl touch-none transition-transform ${
                isFirePressed
                  ? 'scale-90 bg-rose-500 border-white text-white'
                  : 'bg-rose-600/85 border-rose-300/70 text-white'
              }`}
            >
              {activeTool === 'laser_blaster' ? (
                <>
                  <Crosshair className="w-5 h-5" />
                  <span className="text-[10px] font-black mt-0.5">FIRE</span>
                </>
              ) : activeTool === 'gravity_gun' ? (
                <>
                  <Zap className="w-5 h-5" />
                  <span className="text-[10px] font-black mt-0.5">PULSE</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5" />
                  <span className="text-[10px] font-black mt-0.5">USE</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Large Jump Button */}
        <button
          type="button"
          onTouchStart={handleJumpTouchStart}
          onTouchEnd={handleJumpTouchEnd}
          onTouchCancel={handleJumpTouchEnd}
          className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 flex flex-col items-center justify-center shadow-2xl touch-none transition-transform ${
            isJumpingPressed
              ? 'scale-90 bg-cyan-400 border-white text-slate-950'
              : 'bg-slate-900/80 border-cyan-400/70 text-white'
          }`}
        >
          <ArrowUp className="w-7 h-7 stroke-[3]" />
          <span className="text-[10px] font-black tracking-wide">
            {hasDoubleJump ? '2X JUMP' : isStudioMode ? 'UP' : 'JUMP'}
          </span>
        </button>
      </div>
    </div>
  );
};
