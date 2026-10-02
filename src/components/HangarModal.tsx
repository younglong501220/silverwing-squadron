import React from 'react';
import { PlaneConfig, PlaneId } from '../types/game';
import { AIRCRAFT_LIST } from '../utils/planes';
import { soundEngine } from '../utils/audio';
import { Plane, Zap, Shield, Flame, Gauge, ArrowRight, X } from 'lucide-react';

interface HangarModalProps {
  selectedPlaneId: PlaneId;
  onSelectPlane: (id: PlaneId) => void;
  onClose: () => void;
  onLaunch: () => void;
}

export const HangarModal: React.FC<HangarModalProps> = ({
  selectedPlaneId,
  onSelectPlane,
  onClose,
  onLaunch,
}) => {
  const currentPlane = AIRCRAFT_LIST.find((p) => p.id === selectedPlaneId) || AIRCRAFT_LIST[0];

  const handleSelect = (plane: PlaneConfig) => {
    soundEngine.playCoin();
    onSelectPlane(plane.id);
  };

  return (
    <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-md flex flex-col p-4 sm:p-6 overflow-y-auto font-['Share_Tech_Mono',monospace]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-yellow-500/30 pb-3 mb-4">
        <div className="flex items-center gap-3">
          <Plane className="w-6 h-6 text-yellow-400 animate-pulse" />
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-wider text-yellow-400">
              STRIKERS HANGAR 機庫整備
            </h2>
            <p className="text-xs text-slate-400">SELECT YOUR COMBAT AIRCRAFT // 選擇出擊戰機</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Planes Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mb-4">
        {AIRCRAFT_LIST.map((plane) => {
          const isSelected = plane.id === selectedPlaneId;
          return (
            <button
              key={plane.id}
              onClick={() => handleSelect(plane)}
              className={`p-2.5 rounded-lg border text-left transition-all relative overflow-hidden flex flex-col justify-between ${
                isSelected
                  ? 'border-yellow-400 bg-yellow-950/40 shadow-[0_0_15px_rgba(234,179,8,0.25)]'
                  : 'border-slate-700 bg-slate-900/60 hover:border-slate-500 hover:bg-slate-800/60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-base">{plane.flag}</span>
                  {isSelected && (
                    <span className="text-[10px] bg-yellow-500 text-black font-bold px-1.5 py-0.2 rounded">
                      READY
                    </span>
                  )}
                </div>
                <div className="font-bold text-sm text-slate-100 truncate">{plane.name}</div>
                <div className="text-[10px] text-slate-400 truncate">{plane.nameEn}</div>
              </div>

              <div className="mt-2 text-[10px] text-slate-500 flex justify-between">
                <span>SPD {plane.stats.speed}</span>
                <span>PWR {plane.stats.power}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Plane Dossier */}
      <div className="flex-1 bg-slate-900/80 border border-slate-700/80 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row gap-6 mb-4">
        {/* Left: Silhouette & Specs */}
        <div className="flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline gap-3 mb-2">
              <span className="text-2xl">{currentPlane.flag}</span>
              <h3 className="text-2xl font-bold text-white tracking-wide">{currentPlane.name}</h3>
              <span className="text-xs text-yellow-400/90">{currentPlane.nameEn}</span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">{currentPlane.description}</p>
          </div>

          {/* Stat Meters */}
          <div className="space-y-2.5 bg-black/40 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Gauge className="w-3.5 h-3.5 text-cyan-400" /> 機動速度 (SPEED)
              </span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className={`w-4 h-2 rounded-sm ${
                      idx <= currentPlane.stats.speed ? 'bg-cyan-400 shadow-[0_0_6px_#00e5ff]' : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Flame className="w-3.5 h-3.5 text-orange-400" /> 主砲威力 (POWER)
              </span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className={`w-4 h-2 rounded-sm ${
                      idx <= currentPlane.stats.power ? 'bg-orange-400 shadow-[0_0_6px_#ff9100]' : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Shield className="w-3.5 h-3.5 text-emerald-400" /> 彈幕範圍 (RANGE)
              </span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className={`w-4 h-2 rounded-sm ${
                      idx <= currentPlane.stats.range ? 'bg-emerald-400 shadow-[0_0_6px_#00e676]' : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Zap className="w-3.5 h-3.5 text-yellow-400" /> 絕招轟炸 (SUPER BOMB)
              </span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className={`w-4 h-2 rounded-sm ${
                      idx <= currentPlane.stats.bomb ? 'bg-yellow-400 shadow-[0_0_6px_#ffd700]' : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Special Weapons Briefing */}
        <div className="flex-1 flex flex-col justify-between space-y-3">
          <div className="bg-yellow-950/20 border border-yellow-500/30 p-3.5 rounded-lg">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-1.5 py-0.5 bg-yellow-500/20 border border-yellow-500/50 text-yellow-300 text-[11px] font-bold rounded">
                彩京蓄力技 (CHARGE SHOT)
              </span>
              <span className="text-sm font-bold text-white">{currentPlane.chargeName}</span>
            </div>
            <p className="text-xs text-slate-300">{currentPlane.chargeDesc}</p>
            <p className="text-[10px] text-yellow-400/80 mt-1">按住發射鍵蓄滿後放開觸發，不消耗炸彈</p>
          </div>

          <div className="bg-blue-950/20 border border-blue-500/30 p-3.5 rounded-lg">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-1.5 py-0.5 bg-blue-500/20 border border-blue-500/50 text-blue-300 text-[11px] font-bold rounded">
                全螢幕大招 (SUPER BOMB)
              </span>
              <span className="text-sm font-bold text-white">{currentPlane.bombName}</span>
            </div>
            <p className="text-xs text-slate-300">{currentPlane.bombDesc}</p>
            <p className="text-[10px] text-blue-400/80 mt-1">按 [K] / [B] 呼叫支援，清除全螢幕敵彈並造成毀滅性重創</p>
          </div>

          <button
            onClick={() => {
              soundEngine.playCoin();
              onLaunch();
            }}
            className="w-full py-3 bg-gradient-to-r from-yellow-500 via-amber-400 to-yellow-500 text-black font-extrabold text-base rounded-lg shadow-[0_0_20px_rgba(234,179,8,0.4)] hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>駕駛此機立即出擊 (SORTIE)</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
