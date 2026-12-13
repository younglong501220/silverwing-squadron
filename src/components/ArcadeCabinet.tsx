import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import { Difficulty, FloatingText, GameState, HighScoreEntry, PlaneId } from '../types/game';
import { AIRCRAFT_LIST, getPlaneById } from '../utils/planes';
import { soundEngine } from '../utils/audio';
import { HangarModal } from './HangarModal';
import { LeaderboardModal } from './LeaderboardModal';
import { SettingsModal } from './SettingsModal';
import { TouchControls } from './TouchControls';
import {
  Coins,
  Settings,
  Trophy,
  Plane,
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Sparkles,
  Info,
} from 'lucide-react';

export const ArcadeCabinet: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // Game UI State
  const [gameState, setGameState] = useState<GameState>('TITLE');
  const [selectedPlaneId, setSelectedPlaneId] = useState<PlaneId>('p38');
  const [score, setScore] = useState<number>(0);
  const [hiScore, setHiScore] = useState<number>(100000);
  const [lives, setLives] = useState<number>(3);
  const [bombs, setBombs] = useState<number>(2);
  const [power, setPower] = useState<number>(1);
  const [stage, setStage] = useState<number>(1);
  const [bossHpRatio, setBossHpRatio] = useState<number | null>(null);
  const [bossName, setBossName] = useState<string | null>(null);
  const [credits, setCredits] = useState<number>(2);

  // Settings
  const [difficulty, setDifficulty] = useState<Difficulty>('NORMAL');
  const [crtFilter, setCrtFilter] = useState<boolean>(true);
  const [autofire, setAutofire] = useState<boolean>(false);
  const [bgmVolume, setBgmVolume] = useState<number>(0.5);
  const [sfxVolume, setSfxVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Modals
  const [showHangar, setShowHangar] = useState<boolean>(false);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);

  // Initials entry for Hall of Fame
  const [playerInitials, setPlayerInitials] = useState<string>('ACE');
  const [leaderboard, setLeaderboard] = useState<HighScoreEntry[]>([]);

  // Load high scores & init
  useEffect(() => {
    const savedLeaderboard = (localStorage.getItem('silverwing_leaderboard') ?? localStorage.getItem('strikers1945_leaderboard'));
    if (savedLeaderboard) {
      try {
        setLeaderboard(JSON.parse(savedLeaderboard));
      } catch {
        // Fallback default
      }
    } else {
      const defaultEntries: HighScoreEntry[] = [
        { id: '1', initials: 'ACE', score: 382000, planeId: 'p38', stage: 2, date: '1995-10-02' },
        { id: '2', initials: 'STK', score: 265000, planeId: 'shinden', stage: 2, date: '1995-10-02' },
        { id: '3', initials: 'TOP', score: 198000, planeId: 'zero', stage: 1, date: '1995-10-02' },
        { id: '4', initials: 'GUN', score: 142000, planeId: 'spitfire', stage: 1, date: '1995-10-02' },
      ];
      setLeaderboard(defaultEntries);
      localStorage.setItem('silverwing_leaderboard', JSON.stringify(defaultEntries));
    }

    const savedHi = (localStorage.getItem('silverwing_hiscore') ?? localStorage.getItem('strikers1945_hiscore'));
    if (savedHi) {
      setHiScore(parseInt(savedHi, 10));
    }
  }, []);

  // Initialize Game Engine
  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new GameEngine(
      canvasRef.current,
      {
        onScoreUpdate: (s) => {
          setScore(s);
          setHiScore((prev) => Math.max(prev, s));
        },
        onLivesUpdate: (l) => setLives(l),
        onBombsUpdate: (b) => setBombs(b),
        onPowerUpdate: (p) => setPower(p),
        onBossHpUpdate: (ratio, name) => {
          setBossHpRatio(ratio);
          setBossName(name);
        },
        onGameOver: (finalScore) => {
          setScore(finalScore);
          setGameState('GAME_OVER');
        },
        onVictory: (finalScore) => {
          setScore(finalScore);
          setGameState('VICTORY');
        },
        onStageChange: (stg) => setStage(stg),
        onFloatingText: (_ft: FloatingText) => {},
      },
      selectedPlaneId
    );

    engine.setDifficulty(difficulty);
    engine.setAutofire(autofire);
    engineRef.current = engine;

    return () => {
      engine.stop();
    };
  }, []);

  // Update plane in engine when changed
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setPlane(selectedPlaneId);
    }
  }, [selectedPlaneId]);

  // Update difficulty
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setDifficulty(difficulty);
    }
  }, [difficulty]);

  // Update autofire
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setAutofire(autofire);
    }
  }, [autofire]);

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      soundEngine.init();
      if (!engineRef.current) return;

      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'KeyP') {
        if (gameState === 'PLAYING') {
          engineRef.current.pause();
          setGameState('PAUSED');
        } else if (gameState === 'PAUSED') {
          engineRef.current.resume();
          setGameState('PLAYING');
        }
        return;
      }

      if (e.code === 'KeyC') {
        setAutofire((prev) => !prev);
        return;
      }

      engineRef.current.keys[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!engineRef.current) return;
      engineRef.current.keys[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState]);

  // Start / Restart game
  const handleStartGame = useCallback(() => {
    soundEngine.init();
    soundEngine.playCoin();
    if (credits <= 0) {
      setCredits(1);
    }
    if (engineRef.current) {
      engineRef.current.resetGame(1);
      engineRef.current.start();
      setGameState('PLAYING');
    }
  }, [credits]);

  const handleResumeGame = () => {
    if (engineRef.current) {
      engineRef.current.resume();
      setGameState('PLAYING');
    }
  };

  const handleInsertCoin = () => {
    soundEngine.playCoin();
    setCredits((prev) => prev + 1);
  };

  const handleSaveScore = () => {
    const entry: HighScoreEntry = {
      id: Date.now().toString(),
      initials: (playerInitials || 'ACE').slice(0, 3).toUpperCase(),
      score,
      planeId: selectedPlaneId,
      stage,
      date: new Date().toISOString().split('T')[0],
    };

    const updated = [...leaderboard, entry].sort((a, b) => b.score - a.score).slice(0, 10);
    setLeaderboard(updated);
    localStorage.setItem('silverwing_leaderboard', JSON.stringify(updated));
    setShowLeaderboard(true);
  };

  const handleClearLeaderboard = () => {
    setLeaderboard([]);
    localStorage.removeItem('silverwing_leaderboard');
    localStorage.removeItem('strikers1945_leaderboard');
  };

  const handleToggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    soundEngine.setMuted(nextMute);
  };

  const handleSetBgm = (v: number) => {
    setBgmVolume(v);
    soundEngine.setBgmVolume(v);
  };

  const handleSetSfx = (v: number) => {
    setSfxVolume(v);
    soundEngine.setSfxVolume(v);
  };

  const currentPlane = getPlaneById(selectedPlaneId);

  return (
    <div className="min-h-screen bg-[#07090e] flex flex-col items-center justify-center p-0 sm:p-4 text-white font-['Share_Tech_Mono',monospace] select-none">
      {/* Arcade Cabinet Frame */}
      <div className="relative w-full max-w-[500px] h-[100dvh] sm:h-[720px] bg-[#10141d] border-0 sm:border-4 border-[#2b3547] rounded-none sm:rounded-2xl shadow-[0_0_50px_rgba(0,180,255,0.15)] flex flex-col overflow-hidden">
        
        {/* Top Marquee Header */}
        <div className="bg-gradient-to-r from-[#171e2c] via-[#20293a] to-[#171e2c] border-b border-[#2b3547] px-3 py-1.5 flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
            <h1 className="font-['Press_Start_2P',monospace] text-xs sm:text-sm text-yellow-400 tracking-wider">
              SILVERWING 1945
            </h1>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <button
              onClick={() => setShowHangar(true)}
              className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-yellow-400 border border-slate-700 flex items-center gap-1 px-2"
              title="機庫換機"
            >
              <Plane className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px]">機庫</span>
            </button>

            <button
              onClick={() => setShowLeaderboard(true)}
              className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-amber-400 border border-slate-700 flex items-center gap-1 px-2"
              title="排行榜"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px]">排行</span>
            </button>

            <button
              onClick={() => setShowSettings(true)}
              className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700"
              title="設定"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleToggleMute}
              className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700"
              title={isMuted ? '解除靜音' : '靜音'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Arcade In-Game LED HUD Bar */}
        <div className="bg-black/90 px-3 py-1 flex items-center justify-between text-xs border-b border-slate-800 z-10">
          <div>
            <div className="text-[10px] text-red-400 font-bold leading-none">1P SCORE</div>
            <div className="font-['Press_Start_2P',monospace] text-xs text-emerald-400 tracking-wider">
              {score.toString().padStart(7, '0')}
            </div>
          </div>

          <div className="text-center hidden sm:block">
            <div className="text-[10px] text-yellow-500 font-bold leading-none">STAGE</div>
            <div className="font-bold text-yellow-300 text-xs">STAGE 0{stage}</div>
          </div>

          <div className="text-right">
            <div className="text-[10px] text-amber-500 font-bold leading-none">HIGH SCORE</div>
            <div className="font-['Press_Start_2P',monospace] text-xs text-yellow-300 tracking-wider">
              {hiScore.toString().padStart(7, '0')}
            </div>
          </div>
        </div>

        {/* Boss HP Bar (When active) */}
        {bossHpRatio !== null && (
          <div className="bg-black/95 px-3 py-1 border-b border-red-500/40 z-10 flex flex-col gap-0.5 animate-pulse">
            <div className="flex justify-between text-[11px] text-red-400 font-bold">
              <span>BOSS: {bossName}</span>
              <span>{Math.round(bossHpRatio * 100)}%</span>
            </div>
            <div className="w-full h-2 bg-slate-900 rounded-sm overflow-hidden border border-red-900">
              <div
                className="h-full bg-gradient-to-r from-red-600 via-orange-500 to-yellow-400 transition-all duration-100"
                style={{ width: `${bossHpRatio * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Central Game Screen Viewport with CRT shader */}
        <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            width={480}
            height={640}
            className="w-full h-full object-contain block"
          />

          {/* CRT Scanline and Vignette Filter Overlay */}
          {crtFilter && (
            <div
              className="absolute inset-0 pointer-events-none z-10 opacity-70"
              style={{
                backgroundImage:
                  'radial-gradient(circle at center, transparent 65%, rgba(0,0,0,0.65) 100%), linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.4) 50%)',
                backgroundSize: '100% 100%, 100% 4px',
              }}
            />
          )}

          {/* Virtual Touch Controls for Mobile */}
          {gameState === 'PLAYING' && (
            <TouchControls
              engine={engineRef.current}
              bombs={bombs}
              autofire={autofire}
              onToggleAutofire={() => setAutofire((prev) => !prev)}
              isPaused={false}
              onTogglePause={() => {
                if (engineRef.current) {
                  engineRef.current.pause();
                  setGameState('PAUSED');
                }
              }}
            />
          )}

          {/* TITLE SCREEN OVERLAY */}
          {gameState === 'TITLE' && (
            <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <div className="mb-2">
                <span className="text-[10px] tracking-[0.3em] text-red-500 font-extrabold uppercase">
                  SILVERWING ARCADE STG
                </span>
                <h2 className="text-3xl sm:text-4xl font-['Press_Start_2P',monospace] text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 via-amber-400 to-red-600 drop-shadow-[0_4px_12px_rgba(234,179,8,0.5)] my-2">
                  SILVERWING
                  <br />
                  1945
                </h2>
                <div className="text-xs text-yellow-400/90 font-bold">銀翼聯隊・街機空戰典藏版</div>
              </div>

              {/* Current Plane Card */}
              <div className="my-3 p-3 bg-slate-900/90 border border-yellow-500/40 rounded-xl w-full max-w-[280px] text-left">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-400">目前出擊戰機</span>
                  <span className="text-xs">{currentPlane.flag}</span>
                </div>
                <div className="font-bold text-base text-yellow-300">{currentPlane.name}</div>
                <div className="text-[10px] text-slate-400 truncate mb-2">{currentPlane.description}</div>
                <button
                  onClick={() => setShowHangar(true)}
                  className="w-full py-1 text-center bg-slate-800 hover:bg-slate-700 text-xs text-yellow-400 rounded border border-slate-700 flex items-center justify-center gap-1"
                >
                  <Plane className="w-3.5 h-3.5" /> 更換出擊戰機 (CHANGE)
                </button>
              </div>

              {/* Start Button */}
              <div className="space-y-2 w-full max-w-[280px]">
                <button
                  onClick={handleStartGame}
                  className="w-full py-3 bg-gradient-to-r from-red-600 via-amber-500 to-yellow-400 text-black font-extrabold text-sm sm:text-base rounded-lg shadow-[0_0_25px_rgba(245,158,11,0.6)] hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>START MISSION 出擊</span>
                </button>

                <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 pt-1">
                  <span className="text-yellow-400/80">CREDIT 0{credits} (FREE PLAY)</span>
                  <span>[J] / [SPACE] 開始</span>
                </div>
              </div>

              {/* Psychological prompt for coin pickup */}
              <div className="mt-4 flex items-center gap-1.5 text-[10px] text-yellow-400/80 bg-yellow-500/10 border border-yellow-500/20 px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                <span>秘技：金幣旋轉至正面反光瞬間拾取可獲 +4000 MAXIMUM!</span>
              </div>
            </div>
          )}

          {/* PAUSED OVERLAY */}
          {gameState === 'PAUSED' && (
            <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
              <h2 className="text-3xl font-['Press_Start_2P',monospace] text-yellow-400 mb-4 animate-pulse">
                PAUSED
              </h2>
              <div className="space-y-3 w-full max-w-[240px]">
                <button
                  onClick={handleResumeGame}
                  className="w-full py-2.5 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-lg text-sm transition-colors cursor-pointer"
                >
                  繼續作戰 (RESUME)
                </button>
                <button
                  onClick={() => setShowHangar(true)}
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg text-xs transition-colors border border-slate-700"
                >
                  更換戰機 (HANGAR)
                </button>
                <button
                  onClick={() => setShowSettings(true)}
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg text-xs transition-colors border border-slate-700"
                >
                  系統設定 (SETTINGS)
                </button>
                <button
                  onClick={handleStartGame}
                  className="w-full py-2 bg-red-950/60 hover:bg-red-900/60 text-red-300 font-bold rounded-lg text-xs transition-colors border border-red-800"
                >
                  重新開始 (RESTART)
                </button>
              </div>
            </div>
          )}

          {/* GAME OVER OVERLAY */}
          {gameState === 'GAME_OVER' && (
            <div className="absolute inset-0 z-30 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
              <h2 className="text-3xl sm:text-4xl font-['Press_Start_2P',monospace] text-red-500 mb-2 drop-shadow-[0_0_15px_#ff0033]">
                GAME OVER
              </h2>
              <p className="text-xs text-slate-400 mb-4">作戰失敗 // MISSION FAILED</p>

              <div className="bg-slate-900/90 border border-slate-700 p-4 rounded-xl w-full max-w-[280px] mb-4 text-left">
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>FINAL SCORE:</span>
                  <span className="font-['Press_Start_2P',monospace] text-emerald-400 text-sm">
                    {score.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-400 mb-3">
                  <span>STAGE REACHED:</span>
                  <span className="text-yellow-400 font-bold">STAGE 0{stage}</span>
                </div>

                {/* Save initials */}
                <div className="pt-2 border-t border-slate-800">
                  <label className="text-[11px] text-yellow-400 block mb-1">留下王牌代號 (3 LETTERS):</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={3}
                      value={playerInitials}
                      onChange={(e) => setPlayerInitials(e.target.value.toUpperCase())}
                      className="w-20 bg-black border border-yellow-500/50 text-center font-['Press_Start_2P',monospace] text-yellow-400 text-sm py-1 rounded"
                    />
                    <button
                      onClick={handleSaveScore}
                      className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold rounded transition-colors"
                    >
                      紀錄戰績
                    </button>
                  </div>
                </div>
              </div>

              <button
                onClick={handleStartGame}
                className="py-3 px-6 bg-gradient-to-r from-red-600 to-yellow-500 text-black font-extrabold text-sm rounded-lg shadow-[0_0_20px_rgba(239,68,68,0.5)] hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>再次出擊 (RETRY MISSION)</span>
              </button>
            </div>
          )}

          {/* VICTORY OVERLAY */}
          {gameState === 'VICTORY' && (
            <div className="absolute inset-0 z-30 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
              <h2 className="text-2xl sm:text-3xl font-['Press_Start_2P',monospace] text-yellow-400 mb-2 drop-shadow-[0_0_20px_rgba(234,179,8,0.7)]">
                MISSION COMPLETE
              </h2>
              <p className="text-xs text-cyan-400 mb-4 tracking-widest">
                ★ ALL ENEMY STRONGHOLDS ANNIHILATED ★
              </p>

              <div className="bg-slate-900/90 border border-yellow-500/50 p-4 rounded-xl w-full max-w-[280px] mb-4 text-left">
                <div className="text-xs text-yellow-400 font-bold mb-2">王牌評級: S 級大空戰王</div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>最終戰果:</span>
                  <span className="font-['Press_Start_2P',monospace] text-emerald-400">
                    {score.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-300 mb-3">
                  <span>所用戰機:</span>
                  <span>{currentPlane.name}</span>
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <label className="text-[11px] text-yellow-400 block mb-1">登錄名人堂代號:</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={3}
                      value={playerInitials}
                      onChange={(e) => setPlayerInitials(e.target.value.toUpperCase())}
                      className="w-20 bg-black border border-yellow-500/50 text-center font-['Press_Start_2P',monospace] text-yellow-400 text-sm py-1 rounded"
                    />
                    <button
                      onClick={handleSaveScore}
                      className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold rounded transition-colors"
                    >
                      紀錄功勳
                    </button>
                  </div>
                </div>
              </div>

              <button
                onClick={handleStartGame}
                className="py-3 px-6 bg-gradient-to-r from-yellow-400 to-amber-500 text-black font-extrabold text-sm rounded-lg shadow-[0_0_20px_rgba(234,179,8,0.5)] hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>再次挑戰 (PLAY AGAIN)</span>
              </button>
            </div>
          )}

          {/* Modals */}
          {showHangar && (
            <HangarModal
              selectedPlaneId={selectedPlaneId}
              onSelectPlane={(id) => setSelectedPlaneId(id)}
              onClose={() => setShowHangar(false)}
              onLaunch={() => {
                setShowHangar(false);
                handleStartGame();
              }}
            />
          )}

          {showLeaderboard && (
            <LeaderboardModal
              entries={leaderboard}
              onClose={() => setShowLeaderboard(false)}
              onClear={handleClearLeaderboard}
            />
          )}

          {showSettings && (
            <SettingsModal
              difficulty={difficulty}
              onSetDifficulty={setDifficulty}
              crtFilter={crtFilter}
              onToggleCrt={setCrtFilter}
              autofire={autofire}
              onToggleAutofire={setAutofire}
              bgmVolume={bgmVolume}
              onSetBgmVolume={handleSetBgm}
              sfxVolume={sfxVolume}
              onSetSfxVolume={handleSetSfx}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              onClose={() => setShowSettings(false)}
            />
          )}
        </div>

        {/* Bottom Arcade Cabinet Status & Coin Slot */}
        <div className="bg-[#121620] border-t border-[#2b3547] px-3 py-1.5 flex items-center justify-between text-xs z-10">
          {/* Player Lives & Bombs Indicators */}
          <div className="flex items-center gap-3">
            {/* Lives */}
            <div className="flex items-center gap-1" title="殘機 Lives">
              <span className="text-[10px] text-slate-400 font-bold">1P:</span>
              <div className="flex gap-1">
                {Array.from({ length: Math.max(0, lives) }).map((_, idx) => (
                  <Plane key={idx} className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400/40" />
                ))}
              </div>
            </div>

            {/* Bombs */}
            <div className="flex items-center gap-1" title="大絕招炸彈 Bombs">
              <span className="text-[10px] text-slate-400 font-bold">B:</span>
              <div className="flex gap-1">
                {Array.from({ length: Math.max(0, bombs) }).map((_, idx) => (
                  <span
                    key={idx}
                    className="w-3.5 h-3.5 bg-blue-600 border border-blue-300 text-white text-[9px] font-black rounded-sm flex items-center justify-center leading-none"
                  >
                    B
                  </span>
                ))}
              </div>
            </div>

            {/* Power level */}
            <div className="hidden sm:flex items-center gap-1 text-[10px] text-slate-400">
              <span>PWR:</span>
              <div className="flex gap-0.5">
                {[1, 2, 3].map((lv) => (
                  <div
                    key={lv}
                    className={`w-2 h-2 rounded-sm ${
                      lv <= power ? 'bg-red-500 shadow-[0_0_4px_#ef4444]' : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Arcade Coin Slot */}
          <button
            onClick={handleInsertCoin}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-amber-600/40 to-yellow-600/40 hover:from-amber-600/60 hover:to-yellow-600/60 border border-yellow-500/50 rounded text-yellow-300 text-[11px] font-bold active:scale-95 transition-transform cursor-pointer"
            title="點擊投幣"
          >
            <Coins className="w-3.5 h-3.5 text-yellow-400 animate-spin" style={{ animationDuration: '4s' }} />
            <span>INSERT COIN ({credits})</span>
          </button>
        </div>

        {/* Arcade Instructions Strip Marquee (Desktop) */}
        <div className="hidden sm:flex bg-[#0b0e14] px-3 py-1 border-t border-slate-800/80 items-center justify-between text-[10px] text-slate-400">
          <div className="flex items-center gap-2">
            <Info className="w-3 h-3 text-yellow-500/80" />
            <span>[WASD/方向鍵] 移動 ｜ [J/空白] 射擊·長按蓄力 ｜ [K/B] 轟炸機大招 ｜ [C] 連發 ｜ [P] 暫停</span>
          </div>
          <div className="text-yellow-400/80 font-bold">
            {autofire ? 'AUTO: ON' : 'AUTO: OFF'}
          </div>
        </div>
      </div>
    </div>
  );
};
