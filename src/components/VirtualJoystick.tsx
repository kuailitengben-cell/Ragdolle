/**
 * Virtual Touch Joystick Component for Mobile & Tablet
 * Provides smooth 360-degree analog vector output with visual thumbstick feedback.
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';

interface VirtualJoystickProps {
  onMove: (vector: { x: number; y: number; isSprinting: boolean }) => void;
  onStop: () => void;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove, onStop }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeTouchId, setActiveTouchId] = useState<number | null>(null);
  const [knobPos, setKnobPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isEngaged, setIsEngaged] = useState<boolean>(false);

  const radius = 48; // Max thumb displacement

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const target = containerRef.current;
    if (!target) return;

    target.setPointerCapture(e.pointerId);
    setActiveTouchId(e.pointerId);
    setIsEngaged(true);
    updatePosition(e.clientX, e.clientY);
  };

  const updatePosition = useCallback(
    (clientX: number, clientY: number) => {
      const target = containerRef.current;
      if (!target) return;

      const rect = target.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      let dx = clientX - centerX;
      let dy = clientY - centerY;

      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance > radius) {
        dx = (dx / distance) * radius;
        dy = (dy / distance) * radius;
      }

      setKnobPos({ x: dx, y: dy });

      const normX = dx / radius;
      const normY = dy / radius;
      const magnitude = Math.min(1.0, distance / radius);
      const isSprinting = magnitude > 0.85;

      onMove({
        x: normX,
        y: -normY, // Up is positive Z forward
        isSprinting,
      });
    },
    [onMove, radius]
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isEngaged || activeTouchId !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updatePosition(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTouchId === e.pointerId) {
      e.preventDefault();
      e.stopPropagation();
      setIsEngaged(false);
      setActiveTouchId(null);
      setKnobPos({ x: 0, y: 0 });
      onStop();
    }
  };

  return (
    <div
      id="virtual-joystick-container"
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="pointer-events-auto relative flex h-32 w-32 touch-none select-none items-center justify-center rounded-full bg-slate-900/60 backdrop-blur-md border-2 border-slate-700/80 shadow-2xl transition-transform active:scale-95"
    >
      {/* Outer Direction Guides */}
      <div className="pointer-events-none absolute inset-2 rounded-full border border-dashed border-slate-600/50" />
      <div className="pointer-events-none absolute h-2 w-2 rounded-full bg-cyan-400/40" />

      {/* Axis crosshairs */}
      <div className="pointer-events-none absolute h-full w-px bg-slate-700/30" />
      <div className="pointer-events-none absolute h-px w-full bg-slate-700/30" />

      {/* Direction indicators */}
      <div className="pointer-events-none absolute top-1.5 text-[9px] font-black text-slate-400/70">▲</div>
      <div className="pointer-events-none absolute bottom-1.5 text-[9px] font-black text-slate-400/70">▼</div>
      <div className="pointer-events-none absolute left-1.5 text-[9px] font-black text-slate-400/70">◀</div>
      <div className="pointer-events-none absolute right-1.5 text-[9px] font-black text-slate-400/70">▶</div>

      {/* Dynamic Thumb Knob */}
      <div
        className="pointer-events-none absolute flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-indigo-600 shadow-xl ring-2 ring-cyan-300/60"
        style={{
          transform: `translate3d(${knobPos.x}px, ${knobPos.y}px, 0)`,
          transition: isEngaged ? 'none' : 'transform 0.15s cubic-bezier(0.1, 1, 0.1, 1)',
        }}
      >
        <div className="h-4 w-4 rounded-full bg-white/80 shadow-inner" />
      </div>
    </div>
  );
};
