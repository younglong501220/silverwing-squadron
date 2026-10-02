import React, { useRef, useState } from 'react';
import { GameEngine } from '../game/GameEngine';
import { Bomb, Flame, Play, Pause, Repeat } from 'lucide-react';

interface TouchControlsProps {
  engine: GameEngine | null;
  bombs: number;
  autofire: boolean;
  onToggleAutofire: () => void;
  isPaused: boolean;
  onTogglePause: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  engine,
  bombs,
  autofire,
  onToggleAutofire,
  isPaused,
  onTogglePause,
}) => {
  const [stickPos, setStickPos] = useState<{ x: number; y: number } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleStickStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    touchStartRef.current = { x: centerX, y: centerY };

    const dx = touch.clientX - centerX;
    const dy = touch.clientY - centerY;
    const maxR = 40;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);

    setStickPos({
      x: Math.cos(angle) * clampedDist,
      y: Math.sin(angle) * clampedDist,
    });

    if (engine) {
      engine.keys['ArrowLeft'] = dx < -10;
      engine.keys['ArrowRight'] = dx > 10;
      engine.keys['ArrowUp'] = dy < -10;
      engine.keys['ArrowDown'] = dy > 10;
    }
  };

  const handleStickMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    const maxR = 40;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);

    setStickPos({
      x: Math.cos(angle) * clampedDist,
      y: Math.sin(angle) * clampedDist,
    });

    if (engine) {
      engine.keys['ArrowLeft'] = dx < -10;
      engine.keys['ArrowRight'] = dx > 10;
      engine.keys['ArrowUp'] = dy < -10;
      engine.keys['ArrowDown'] = dy > 10;
    }
  };

  const handleStickEnd = () => {
    touchStartRef.current = null;
    setStickPos(null);
    if (engine) {
      engine.keys['ArrowLeft'] = false;
      engine.keys['ArrowRight'] = false;
      engine.keys['ArrowUp'] = false;
      engine.keys['ArrowDown'] = false;
    }
  };

  const handleFireStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (engine) engine.touchFire = true;
  };

  const handleFireEnd = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (engine) engine.touchFire = false;
  };

  const handleBombStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (engine) engine.touchBomb = true;
  };

  const handleBombEnd = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (engine) engine.touchBomb = false;
  };

  return (
    <div className="absolute inset-0 pointer-events-none select-none z-20 flex flex-col justify-between p-3 sm:hidden">
      {/* Top quick actions */}
      <div className="flex justify-between items-center pointer-events-auto">
        <button
          onClick={onTogglePause}
          className="p-2 rounded-lg bg-black/60 border border-slate-700 text-white backdrop-blur-sm active:bg-slate-800"
          aria-label={isPaused ? 'Resume' : 'Pause'}
        >
          {isPaused ? <Play className="w-5 h-5 text-yellow-400" /> : <Pause className="w-5 h-5 text-slate-300" />}
        </button>

        <button
          onClick={onToggleAutofire}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold backdrop-blur-sm ${
            autofire
              ? 'bg-yellow-500/20 border-yellow-400 text-yellow-300'
              : 'bg-black/60 border-slate-700 text-slate-400'
          }`}
        >
          <Repeat className="w-3.5 h-3.5" />
          <span>{autofire ? 'AUTO: ON' : 'AUTO: OFF'}</span>
        </button>
      </div>

      {/* Bottom controls */}
      <div className="flex justify-between items-end pb-2 pointer-events-auto">
        {/* Virtual Joystick */}
        <div
          onTouchStart={handleStickStart}
          onTouchMove={handleStickMove}
          onTouchEnd={handleStickEnd}
          onTouchCancel={handleStickEnd}
          className="w-28 h-28 rounded-full border-2 border-slate-700/80 bg-black/40 backdrop-blur-sm relative flex items-center justify-center touch-none"
        >
          {/* Center Stick Thumb */}
          <div
            className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-amber-600 shadow-[0_0_12px_rgba(234,179,8,0.5)] border border-yellow-200 transition-transform duration-75"
            style={{
              transform: stickPos
                ? `translate(${stickPos.x}px, ${stickPos.y}px)`
                : 'translate(0px, 0px)',
            }}
          />
        </div>

        {/* Action Buttons (Fire & Bomb) */}
        <div className="flex items-end gap-3">
          {/* Bomb button */}
          <button
            onTouchStart={handleBombStart}
            onTouchEnd={handleBombEnd}
            onMouseDown={handleBombStart}
            onMouseUp={handleBombEnd}
            className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-indigo-800 border-2 border-blue-400/80 shadow-[0_0_15px_rgba(37,99,235,0.4)] flex flex-col items-center justify-center text-white active:scale-90 transition-transform relative"
          >
            <Bomb className="w-6 h-6 text-white" />
            <span className="text-[10px] font-black tracking-wider text-blue-200">BOMB</span>
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 text-black text-[10px] font-extrabold rounded-full flex items-center justify-center shadow">
              {bombs}
            </span>
          </button>

          {/* Fire / Charge button */}
          <button
            onTouchStart={handleFireStart}
            onTouchEnd={handleFireEnd}
            onMouseDown={handleFireStart}
            onMouseUp={handleFireEnd}
            className="w-20 h-20 rounded-full bg-gradient-to-br from-red-600 via-orange-500 to-amber-600 border-2 border-yellow-300 shadow-[0_0_20px_rgba(239,68,68,0.5)] flex flex-col items-center justify-center text-white active:scale-90 transition-transform"
          >
            <Flame className="w-8 h-8 text-yellow-200 animate-pulse" />
            <span className="text-[11px] font-black tracking-wider text-yellow-100">FIRE</span>
            <span className="text-[8px] text-yellow-300">長按蓄力</span>
          </button>
        </div>
      </div>
    </div>
  );
};
