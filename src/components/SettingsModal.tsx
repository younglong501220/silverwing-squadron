import React from 'react';
import { Difficulty } from '../types/game';
import { Volume2, VolumeX, Monitor, Sliders, X, Keyboard } from 'lucide-react';
import { soundEngine } from '../utils/audio';

interface SettingsModalProps {
  difficulty: Difficulty;
  onSetDifficulty: (diff: Difficulty) => void;
  crtFilter: boolean;
  onToggleCrt: (enabled: boolean) => void;
  autofire: boolean;
  onToggleAutofire: (enabled: boolean) => void;
  bgmVolume: number;
  onSetBgmVolume: (v: number) => void;
  sfxVolume: number;
  onSetSfxVolume: (v: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  difficulty,
  onSetDifficulty,
  crtFilter,
  onToggleCrt,
  autofire,
  onToggleAutofire,
  bgmVolume,
  onSetBgmVolume,
  sfxVolume,
  onSetSfxVolume,
  isMuted,
  onToggleMute,
  onClose,
}) => {
  return (
    <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-md flex flex-col p-4 sm:p-6 overflow-y-auto font-['Share_Tech_Mono',monospace]">
      <div className="flex items-center justify-between border-b border-yellow-500/30 pb-3 mb-4">
        <div className="flex items-center gap-3">
          <Sliders className="w-6 h-6 text-yellow-400" />
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-wider text-yellow-400">
              SYSTEM SETTINGS 系統設定
            </h2>
            <p className="text-xs text-slate-400">ARCADE CABINET DIP SWITCH // 機台參數調節</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
        {/* Game Difficulty & Visuals */}
        <div className="bg-slate-900/80 border border-slate-700/80 rounded-xl p-4 space-y-4">
          <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
            <Monitor className="w-4 h-4" /> 難度與畫面渲染
          </h3>

          <div>
            <label className="text-xs text-slate-300 block mb-1.5">難度選擇 (DIFFICULTY)</label>
            <div className="grid grid-cols-3 gap-2">
              {(['NORMAL', 'HARD', 'PSIKYO'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  onClick={() => onSetDifficulty(d)}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                    difficulty === d
                      ? 'border-yellow-400 bg-yellow-950/50 text-yellow-300 shadow-[0_0_10px_rgba(234,179,8,0.2)]'
                      : 'border-slate-700 bg-slate-800/60 text-slate-400 hover:text-white'
                  }`}
                >
                  {d === 'NORMAL' ? '普通 (NORMAL)' : d === 'HARD' ? '困難 (HARD)' : '彩京魔界 (PSIKYO)'}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              {difficulty === 'PSIKYO' ? '高速狙擊彈速增加 30%，狂暴彈幕再現！' : '經典彩京 1945 街機手感平衡'}
            </p>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-200">CRT 街機掃描線濾鏡</div>
              <div className="text-[10px] text-slate-500">模擬 90 年代街機顯像管發光與水平掃描線</div>
            </div>
            <button
              onClick={() => onToggleCrt(!crtFilter)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors ${
                crtFilter
                  ? 'border-cyan-400 bg-cyan-950/40 text-cyan-300'
                  : 'border-slate-700 bg-slate-800 text-slate-400'
              }`}
            >
              {crtFilter ? 'ON 已開啟' : 'OFF 已關閉'}
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-200">連射連發模式 (AUTOFIRE)</div>
              <div className="text-[10px] text-slate-500">長按蓄力不受影響，解放雙指</div>
            </div>
            <button
              onClick={() => onToggleAutofire(!autofire)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors ${
                autofire
                  ? 'border-yellow-400 bg-yellow-950/40 text-yellow-300'
                  : 'border-slate-700 bg-slate-800 text-slate-400'
              }`}
            >
              {autofire ? 'ON 連發開' : 'OFF 連發關'}
            </button>
          </div>
        </div>

        {/* Audio Engine Settings */}
        <div className="bg-slate-900/80 border border-slate-700/80 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
              <Volume2 className="w-4 h-4" /> 音效與復古 FM 配樂
            </h3>
            <button
              onClick={onToggleMute}
              className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 ${
                isMuted
                  ? 'border-red-500 bg-red-950/40 text-red-400'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{isMuted ? '靜音中' : '正常'}</span>
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>街機 FM 合成背景音樂 (BGM)</span>
                <span>{Math.round(bgmVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={bgmVolume}
                onChange={(e) => onSetBgmVolume(parseFloat(e.target.value))}
                className="w-full accent-yellow-400 bg-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>爆炸、機砲與金幣音效 (SFX)</span>
                <span>{Math.round(sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={sfxVolume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onSetSfxVolume(val);
                  soundEngine.playCoin();
                }}
                className="w-full accent-yellow-400 bg-slate-800"
              />
            </div>
          </div>

          {/* Keybindings Reference */}
          <div className="pt-2 border-t border-slate-800">
            <div className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
              <Keyboard className="w-4 h-4 text-slate-400" /> 操作按鍵速查 (CONTROLS)
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
              <div>[W/A/S/D] 或 [方向鍵] : 移動</div>
              <div>[J] / [Z] / [Space] : 射擊/蓄力</div>
              <div>[K] / [X] / [B] : 轟炸機大招</div>
              <div>[C] : 切換連發模式</div>
              <div>[P] : 暫停遊戲</div>
              <div>觸控設備支援螢幕搖桿與虛擬按鍵</div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end mt-4">
        <button
          onClick={onClose}
          className="px-6 py-2.5 bg-yellow-500 hover:bg-yellow-400 text-black font-extrabold rounded-lg text-xs transition-colors cursor-pointer"
        >
          確認儲存 (SAVE & CLOSE)
        </button>
      </div>
    </div>
  );
};
