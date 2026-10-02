import React from 'react';
import { HighScoreEntry } from '../types/game';
import { Trophy, X, Medal } from 'lucide-react';
import { getPlaneById } from '../utils/planes';

interface LeaderboardModalProps {
  entries: HighScoreEntry[];
  onClose: () => void;
  onClear: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  entries,
  onClose,
  onClear,
}) => {
  return (
    <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-md flex flex-col p-4 sm:p-6 overflow-y-auto font-['Share_Tech_Mono',monospace]">
      <div className="flex items-center justify-between border-b border-yellow-500/30 pb-3 mb-4">
        <div className="flex items-center gap-3">
          <Trophy className="w-6 h-6 text-yellow-400 animate-bounce" />
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-wider text-yellow-400">
              HALL OF FAME 英雄名人堂
            </h2>
            <p className="text-xs text-slate-400">TOP ACE PILOTS ARCHIVE // 歷代王牌飛行員戰績</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 bg-slate-900/80 border border-slate-700/80 rounded-xl overflow-hidden flex flex-col">
        <div className="grid grid-cols-12 bg-slate-800/80 px-4 py-2.5 text-xs text-yellow-400 font-bold border-b border-slate-700">
          <div className="col-span-2 text-center">RANK</div>
          <div className="col-span-2">NAME</div>
          <div className="col-span-4 text-right">SCORE</div>
          <div className="col-span-3 text-center">AIRCRAFT</div>
          <div className="col-span-1 text-center">STG</div>
        </div>

        <div className="divide-y divide-slate-800/60 overflow-y-auto max-h-[380px]">
          {entries.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              尚無排名記錄，快出擊刷新最高分吧！
            </div>
          ) : (
            entries.map((entry, idx) => {
              const plane = getPlaneById(entry.planeId);
              const rankColor =
                idx === 0
                  ? 'text-yellow-400 font-bold'
                  : idx === 1
                  ? 'text-slate-200 font-bold'
                  : idx === 2
                  ? 'text-amber-600 font-bold'
                  : 'text-slate-400';

              return (
                <div
                  key={entry.id || idx}
                  className={`grid grid-cols-12 px-4 py-3 text-xs sm:text-sm items-center hover:bg-slate-800/40 transition-colors ${
                    idx < 3 ? 'bg-yellow-500/5' : ''
                  }`}
                >
                  <div className={`col-span-2 text-center flex items-center justify-center gap-1 ${rankColor}`}>
                    {idx === 0 && <Medal className="w-4 h-4 text-yellow-400" />}
                    <span>{idx + 1}</span>
                  </div>
                  <div className="col-span-2 font-bold tracking-widest text-white">
                    {entry.initials}
                  </div>
                  <div className="col-span-4 text-right font-['Press_Start_2P',monospace] text-[10px] sm:text-xs text-emerald-400">
                    {entry.score.toLocaleString()}
                  </div>
                  <div className="col-span-3 text-center text-slate-300 truncate px-1">
                    <span className="mr-1">{plane.flag}</span>
                    <span className="hidden sm:inline">{plane.name}</span>
                    <span className="sm:hidden">{plane.id.toUpperCase()}</span>
                  </div>
                  <div className="col-span-1 text-center text-slate-400">
                    {entry.stage}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="flex justify-between items-center mt-4">
        <button
          onClick={onClear}
          className="text-xs text-red-400/80 hover:text-red-300 underline underline-offset-4 cursor-pointer"
        >
          重置排行榜數據
        </button>
        <button
          onClick={onClose}
          className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
        >
          關閉
        </button>
      </div>
    </div>
  );
};
