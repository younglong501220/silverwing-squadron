export type PlaneId = 'p38' | 'zero' | 'spitfire' | 'shinden' | 'bf109' | 'pancake';

export interface PlaneConfig {
  id: PlaneId;
  name: string;
  nameEn: string;
  country: string;
  flag: string;
  speed: number;
  hitboxRadius: number;
  primaryColor: string;
  accentColor: string;
  description: string;
  chargeName: string;
  chargeDesc: string;
  bombName: string;
  bombDesc: string;
  stats: {
    speed: number;   // 1 - 5
    power: number;   // 1 - 5
    range: number;   // 1 - 5
    bomb: number;    // 1 - 5
  };
}

export type GameState = 
  | 'TITLE'
  | 'HANGAR'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'GAME_OVER'
  | 'VICTORY'
  | 'LEADERBOARD';

export type Difficulty = 'NORMAL' | 'HARD' | 'INSANE';

export interface HighScoreEntry {
  id: string;
  initials: string;
  score: number;
  planeId: PlaneId;
  stage: number;
  date: string;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  fontSize: number;
  life: number;
  maxLife: number;
  vy: number;
}
