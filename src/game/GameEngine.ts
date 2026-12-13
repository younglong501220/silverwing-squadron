import { Difficulty, FloatingText, HighScoreEntry, PlaneConfig, PlaneId } from '../types/game';
import { soundEngine } from '../utils/audio';
import { getPlaneById } from '../utils/planes';

export interface GameEngineCallbacks {
  onScoreUpdate: (score: number) => void;
  onLivesUpdate: (lives: number) => void;
  onBombsUpdate: (bombs: number) => void;
  onPowerUpdate: (power: number) => void;
  onBossHpUpdate: (ratio: number | null, name: string | null) => void;
  onGameOver: (finalScore: number) => void;
  onVictory: (finalScore: number) => void;
  onStageChange: (stage: number) => void;
  onFloatingText: (text: FloatingText) => void;
}

export class Bullet {
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  public isPlayer: boolean;
  public damage: number;
  public type: 'normal' | 'missile' | 'charge_rocket' | 'slash' | 'drone_laser' | 'enemy_bullet' | 'enemy_sniper' | 'enemy_beam';
  public width: number;
  public height: number;
  public life: number;
  public maxLife: number;
  public homingTarget: Enemy | null = null;
  public color: string;

  constructor(
    x: number,
    y: number,
    vx: number,
    vy: number,
    isPlayer: boolean,
    damage: number = 1,
    type: Bullet['type'] = 'normal',
    color: string = '#ffe044'
  ) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.isPlayer = isPlayer;
    this.damage = damage;
    this.type = type;
    this.color = color;
    this.width = 4;
    this.height = 14;
    this.life = 160;
    this.maxLife = 160;

    if (type === 'charge_rocket') {
      this.width = 8;
      this.height = 24;
      this.damage = 9;
    } else if (type === 'slash') {
      this.width = 70;
      this.height = 24;
      this.damage = 18;
      this.life = 35;
      this.maxLife = 35;
    } else if (type === 'drone_laser') {
      this.width = 16;
      this.height = 16;
      this.damage = 5;
    }
  }

  update(enemies: Enemy[], _boss: Boss | null) {
    this.life--;
    if (this.type === 'missile' && enemies.length > 0) {
      if (!this.homingTarget || this.homingTarget.hp <= 0) {
        let minDist = Infinity;
        for (const e of enemies) {
          const d = Math.hypot(e.x - this.x, e.y - this.y);
          if (d < minDist) {
            minDist = d;
            this.homingTarget = e;
          }
        }
      }
      if (this.homingTarget && this.homingTarget.hp > 0) {
        const angle = Math.atan2(this.homingTarget.y - this.y, this.homingTarget.x - this.x);
        this.vx += Math.cos(angle) * 0.45;
        this.vy += Math.sin(angle) * 0.45;
        const curSpeed = Math.hypot(this.vx, this.vy);
        const maxSpeed = 10;
        this.vx = (this.vx / curSpeed) * maxSpeed;
        this.vy = (this.vy / curSpeed) * maxSpeed;
      }
    }

    this.x += this.vx;
    this.y += this.vy;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    if (this.isPlayer) {
      if (this.type === 'slash') {
        // Shinden Samurai Sword Beam Slash
        ctx.fillStyle = '#fce253';
        ctx.shadowColor = '#00f6ff';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, this.width / 2, this.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, this.width * 0.35, this.height * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.type === 'charge_rocket') {
        // Heavy Charge Rocket with fiery smoke trail
        ctx.fillStyle = '#ff9900';
        ctx.shadowColor = '#ff3300';
        ctx.shadowBlur = 10;
        ctx.fillRect(this.x - 4, this.y - 12, 8, 24);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(this.x - 2, this.y - 8, 4, 16);
      } else if (this.type === 'missile') {
        ctx.fillStyle = '#00e5ff';
        ctx.shadowColor = '#00aaff';
        ctx.shadowBlur = 6;
        ctx.fillRect(this.x - 2, this.y - 6, 4, 12);
      } else {
        // Standard rapid machinegun tracers
        ctx.fillStyle = this.color;
        ctx.shadowColor = '#ff9900';
        ctx.shadowBlur = 5;
        ctx.fillRect(this.x - 2, this.y - 8, 4, 16);
      }
    } else {
      // Enemy bullets - classic arcade high-visibility glowing spheres & needles
      if (this.type === 'enemy_sniper') {
        // Fast needle sniper bullet
        ctx.fillStyle = '#00ffff';
        ctx.shadowColor = '#0088ff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Classic arcade bright magenta / crimson bullet
        ctx.fillStyle = '#ff2255';
        ctx.shadowColor = '#ff0033';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

export class Enemy {
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  public hp: number;
  public maxHp: number;
  public type: 'small_recon' | 'zero_escort' | 'bomber' | 'heavy_cruiser';
  public width: number;
  public height: number;
  public scoreVal: number;
  public shootTimer: number = 0;
  public patternTimer: number = 0;
  public frame: number = 0;

  constructor(x: number, y: number, type: Enemy['type']) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.frame = 0;

    if (type === 'small_recon') {
      this.hp = 3;
      this.maxHp = 3;
      this.width = 28;
      this.height = 24;
      this.scoreVal = 200;
      this.vx = (Math.random() - 0.5) * 1.8;
      this.vy = 2.4;
    } else if (type === 'zero_escort') {
      this.hp = 8;
      this.maxHp = 8;
      this.width = 34;
      this.height = 30;
      this.scoreVal = 500;
      this.vx = (Math.random() - 0.5) * 2.2;
      this.vy = 2.1;
    } else if (type === 'bomber') {
      this.hp = 35;
      this.maxHp = 35;
      this.width = 62;
      this.height = 50;
      this.scoreVal = 1500;
      this.vx = (x > 240 ? -0.8 : 0.8);
      this.vy = 1.1;
    } else {
      // Heavy cruiser boat / gunship
      this.hp = 65;
      this.maxHp = 65;
      this.width = 74;
      this.height = 64;
      this.scoreVal = 3000;
      this.vx = 0;
      this.vy = 0.7;
    }
  }

  update(playerX: number, playerY: number, bullets: Bullet[], difficulty: Difficulty) {
    this.frame++;
    this.shootTimer++;
    this.patternTimer++;
    this.x += this.vx;
    this.y += this.vy;

    // Movement behavior
    if (this.type === 'small_recon' && this.patternTimer > 40 && this.patternTimer < 70) {
      this.vx += (this.x < playerX ? 0.08 : -0.08);
    }

    // Shooting behaviors
    const speedMult = difficulty === 'INSANE' ? 1.3 : difficulty === 'HARD' ? 1.15 : 1.0;
    const cooldownMult = difficulty === 'INSANE' ? 0.75 : difficulty === 'HARD' ? 0.85 : 1.0;

    if (this.type === 'small_recon') {
      if (this.shootTimer >= Math.floor(45 * cooldownMult) && this.y < playerY - 80) {
        this.shootTimer = -100; // fire once
        const angle = Math.atan2(playerY - this.y, playerX - this.x);
        bullets.push(new Bullet(this.x, this.y + 10, Math.cos(angle) * 4.2 * speedMult, Math.sin(angle) * 4.2 * speedMult, false, 1, 'enemy_sniper'));
        soundEngine.playEnemyShoot();
      }
    } else if (this.type === 'zero_escort') {
      if (this.shootTimer % Math.floor(60 * cooldownMult) === 0 && this.y < playerY - 60) {
        // Twin direct shot
        const angle = Math.atan2(playerY - this.y, playerX - this.x);
        bullets.push(new Bullet(this.x - 6, this.y + 8, Math.cos(angle) * 4.0 * speedMult, Math.sin(angle) * 4.0 * speedMult, false));
        bullets.push(new Bullet(this.x + 6, this.y + 8, Math.cos(angle) * 4.0 * speedMult, Math.sin(angle) * 4.0 * speedMult, false));
        soundEngine.playEnemyShoot();
      }
    } else if (this.type === 'bomber') {
      if (this.shootTimer % Math.floor(55 * cooldownMult) === 0 && this.y < playerY - 50) {
        // 3-way spread fan
        const baseAngle = Math.atan2(playerY - this.y, playerX - this.x);
        for (const off of [-0.32, 0, 0.32]) {
          const a = baseAngle + off;
          bullets.push(new Bullet(this.x, this.y + 16, Math.cos(a) * 3.8 * speedMult, Math.sin(a) * 3.8 * speedMult, false));
        }
        soundEngine.playEnemyShoot();
      }
    } else if (this.type === 'heavy_cruiser') {
      if (this.shootTimer % Math.floor(45 * cooldownMult) === 0 && this.y < playerY) {
        // Alternating spiral volley
        const a1 = (this.patternTimer * 0.2);
        const a2 = a1 + Math.PI;
        bullets.push(new Bullet(this.x - 18, this.y + 20, Math.cos(a1) * 3.6 * speedMult, Math.sin(a1) * 3.6 * speedMult, false));
        bullets.push(new Bullet(this.x + 18, this.y + 20, Math.cos(a2) * 3.6 * speedMult, Math.sin(a2) * 3.6 * speedMult, false));
        soundEngine.playEnemyShoot();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.type === 'small_recon') {
      // Dark green Imperial army scout fighter
      ctx.fillStyle = '#2c5936';
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(13, -7);
      ctx.lineTo(0, -13);
      ctx.lineTo(-13, -7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1d3e25';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Wing roundels
      ctx.fillStyle = '#d32f2f';
      ctx.beginPath();
      ctx.arc(-8, -2, 2.5, 0, Math.PI * 2);
      ctx.arc(8, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'zero_escort') {
      // Medium fighter with silver-gray armor and yellow wing tips
      ctx.fillStyle = '#59695b';
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(18, -4);
      ctx.lineTo(0, -15);
      ctx.lineTo(-18, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbc02d';
      ctx.fillRect(-18, -4, 4, 3);
      ctx.fillRect(14, -4, 4, 3);
    } else if (this.type === 'bomber') {
      // Heavy twin-engine camouflage bomber
      ctx.fillStyle = '#3e483e';
      ctx.fillRect(-8, -24, 16, 48); // Fuselage
      ctx.fillStyle = '#313a31';
      ctx.fillRect(-32, -8, 64, 16); // Wings
      // Dual engines
      ctx.fillStyle = '#616161';
      ctx.fillRect(-22, -14, 8, 20);
      ctx.fillRect(14, -14, 8, 20);
      // Spinning props
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(-24, -16, 12, 2);
      ctx.fillRect(12, -16, 12, 2);
    } else {
      // Heavy Gunboat / Cruiser Fortress
      ctx.fillStyle = '#263238';
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.lineTo(36, 12);
      ctx.lineTo(32, -30);
      ctx.lineTo(-32, -30);
      ctx.lineTo(-36, 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#37474f';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Turrets
      ctx.fillStyle = '#78909c';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5722';
      ctx.fillRect(-2, 10, 4, 12);
    }

    // Health bar for heavier units
    if (this.hp < this.maxHp && this.maxHp > 5) {
      const barW = this.width;
      const barH = 3;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-barW / 2, -this.height / 2 - 8, barW, barH);
      ctx.fillStyle = '#00e676';
      ctx.fillRect(-barW / 2, -this.height / 2 - 8, barW * (this.hp / this.maxHp), barH);
    }

    ctx.restore();
  }
}

export class Boss {
  public x: number;
  public y: number;
  public targetY: number = 110;
  public hp: number;
  public maxHp: number;
  public stage: number;
  public phase: 1 | 2 = 1;
  public timer: number = 0;
  public width: number;
  public height: number;
  public name: string;
  public isDefeated: boolean = false;
  public laserCharge: number = 0;

  constructor(stage: number = 1) {
    this.stage = stage;
    this.timer = 0;
    this.hp = stage === 2 ? 680 : 480;
    this.maxHp = this.hp;
    this.width = stage === 2 ? 160 : 140;
    this.height = stage === 2 ? 90 : 80;
    this.x = 240;
    this.y = -120;
    this.name = stage === 2 ? '超弩級機關戰艦「雷龍」' : '重型空中要塞「鐵槌」';
  }

  update(playerX: number, playerY: number, bullets: Bullet[], difficulty: Difficulty) {
    this.timer++;

    // Entrance descent
    if (this.y < this.targetY) {
      this.y += 1.2;
      return;
    }

    // Phase transition check at 45% HP! (Classic arcade armor eject / mech reveal)
    if (this.phase === 1 && this.hp <= this.maxHp * 0.45) {
      this.phase = 2;
      this.name = this.stage === 2 ? '古代機關巨龍神兵「雷龍二式」' : '蒸氣魔改陸空巨神「鐵槌・極」';
      soundEngine.speak('WARNING! BOSS MORPHING DETECTED!');
      soundEngine.playExplosion('boss');
    }

    // Boss movement pattern
    const hoverRange = this.phase === 2 ? 130 : 90;
    const hoverSpeed = this.phase === 2 ? 0.04 : 0.025;
    this.x = 240 + Math.sin(this.timer * hoverSpeed) * hoverRange;

    const speedMult = difficulty === 'INSANE' ? 1.25 : difficulty === 'HARD' ? 1.1 : 1.0;

    if (this.phase === 1) {
      // Phase 1: Heavy Warship / Fortress Artillery Barrage
      if (this.timer % 65 === 0) {
        // Aimed 5-way spread fan
        const baseAngle = Math.atan2(playerY - this.y, playerX - this.x);
        for (let a = -0.55; a <= 0.55; a += 0.22) {
          bullets.push(new Bullet(this.x, this.y + 35, Math.cos(baseAngle + a) * 3.8 * speedMult, Math.sin(baseAngle + a) * 3.8 * speedMult, false));
        }
        soundEngine.playEnemyShoot();
      }

      if (this.timer % 120 === 0) {
        // Flank turret sniper needles
        for (const offset of [-45, 45]) {
          const a = Math.atan2(playerY - (this.y + 20), playerX - (this.x + offset));
          bullets.push(new Bullet(this.x + offset, this.y + 20, Math.cos(a) * 4.6 * speedMult, Math.sin(a) * 4.6 * speedMult, false, 1, 'enemy_sniper'));
        }
        soundEngine.playEnemyShoot();
      }
    } else {
      // Phase 2: Transformed arcade Mech / Laser Spiral Curtain!
      // Continuous rapid spiraling needle curtain
      if (this.timer % 6 === 0 && (this.timer % 110) < 65) {
        const spiralAngle = this.timer * 0.38;
        bullets.push(new Bullet(this.x - 30, this.y + 25, Math.cos(spiralAngle) * 4.2 * speedMult, Math.sin(spiralAngle) * 4.2 * speedMult, false, 1, 'enemy_bullet'));
        bullets.push(new Bullet(this.x + 30, this.y + 25, Math.cos(spiralAngle + Math.PI) * 4.2 * speedMult, Math.sin(spiralAngle + Math.PI) * 4.2 * speedMult, false, 1, 'enemy_bullet'));
        soundEngine.playEnemyShoot();
      }

      // Charged Death Ray burst from central core
      this.laserCharge = (this.timer % 150);
      if (this.laserCharge === 130) {
        const baseAngle = Math.atan2(playerY - this.y, playerX - this.x);
        for (let i = -3; i <= 3; i++) {
          bullets.push(new Bullet(this.x, this.y + 30, Math.cos(baseAngle + i * 0.12) * 5.2 * speedMult, Math.sin(baseAngle + i * 0.12) * 5.2 * speedMult, false, 1, 'enemy_sniper'));
        }
        soundEngine.playBomb();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.phase === 1) {
      // Massive steel flying warship
      ctx.fillStyle = '#37474f';
      ctx.beginPath();
      ctx.moveTo(0, 48);
      ctx.lineTo(65, 14);
      ctx.lineTo(75, -28);
      ctx.lineTo(-75, -28);
      ctx.lineTo(-65, 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#212121';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Armor plating highlights
      ctx.fillStyle = '#546e7a';
      ctx.fillRect(-50, -18, 100, 16);

      // 4 heavy engine thrusters
      for (const p of [-52, -26, 26, 52]) {
        ctx.fillStyle = '#ff6d00';
        ctx.fillRect(p - 5, -34, 10, 8);
        ctx.fillStyle = '#fff';
        ctx.fillRect(p - 2, -32, 4, 4);
      }

      // Main core glowing cyan
      ctx.fillStyle = '#00e5ff';
      ctx.shadowColor = '#00b0ff';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(0, 10, 14, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Transformed Mecha Walking / Hovering God of War!
      // Exposed steam pipes and jagged mech armor
      ctx.fillStyle = '#263238';
      ctx.beginPath();
      ctx.moveTo(0, 52);
      ctx.lineTo(45, 30);
      ctx.lineTo(55, -15);
      ctx.lineTo(25, -35);
      ctx.lineTo(-25, -35);
      ctx.lineTo(-55, -15);
      ctx.lineTo(-45, 30);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b71c1c';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Dual mech shoulder cannons
      ctx.fillStyle = '#cfd8dc';
      ctx.fillRect(-38, -25, 12, 38);
      ctx.fillRect(26, -25, 12, 38);

      // Warning pulsating core
      const pulse = Math.abs(Math.sin(this.timer * 0.15));
      ctx.fillStyle = pulse > 0.4 ? '#ff1744' : '#ffea00';
      ctx.shadowColor = '#ff1744';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(0, 12, 16, 0, Math.PI * 2);
      ctx.fill();

      // Core interior iris
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 12, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export class Item {
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  public type: 'P' | 'B' | 'Gold';
  public frame: number = 0;
  public isTwinkling: boolean = false;

  constructor(x: number, y: number, type: 'P' | 'B' | 'Gold') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.vx = (Math.random() - 0.5) * 1.6;
    this.vy = 1.25;
  }

  update(width: number) {
    this.frame++;
    this.x += this.vx;
    this.y += this.vy;
    if (this.x < 24 || this.x > width - 24) {
      this.vx *= -1;
    }

    if (this.type === 'Gold') {
      // arcade Gold Medal twinkle cycle: 60-frame loop.
      // Between frames 48 and 56, the medal catches the sun gleam!
      const cycle = this.frame % 60;
      this.isTwinkling = cycle >= 48 && cycle <= 56;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.type === 'P') {
      // Power Up Box
      ctx.fillStyle = '#d50000';
      ctx.shadowColor = '#ff5252';
      ctx.shadowBlur = 8;
      ctx.fillRect(-10, -10, 20, 20);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-10, -10, 20, 20);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 13px "Share Tech Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P', 0, 1);
    } else if (this.type === 'B') {
      // Bomb Box
      ctx.fillStyle = '#0091ea';
      ctx.shadowColor = '#40c4ff';
      ctx.shadowBlur = 8;
      ctx.fillRect(-10, -10, 20, 20);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-10, -10, 20, 20);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 13px "Share Tech Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('B', 0, 1);
    } else if (this.type === 'Gold') {
      // 3D Rotating Gold Ingot / Medal
      const scaleX = Math.cos(this.frame * 0.1);
      ctx.scale(Math.abs(scaleX) + 0.05, 1);

      ctx.fillStyle = '#ffd700';
      ctx.shadowColor = this.isTwinkling ? '#ffffff' : '#ffa000';
      ctx.shadowBlur = this.isTwinkling ? 16 : 4;
      ctx.strokeStyle = '#b78103';
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.roundRect(-8, -12, 16, 24, 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -7, 6, 4);

      // arcade signature 4-point twinkle sparkle when facing flat!
      if (this.isTwinkling) {
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 12;
        const sparkSize = 8;
        ctx.beginPath();
        ctx.moveTo(0, -14 - sparkSize);
        ctx.lineTo(sparkSize * 0.3, -14);
        ctx.lineTo(sparkSize, -14 + sparkSize * 0.3);
        ctx.lineTo(sparkSize * 0.3, -14 + sparkSize);
        ctx.lineTo(0, -14 + sparkSize * 1.5);
        ctx.lineTo(-sparkSize * 0.3, -14 + sparkSize);
        ctx.lineTo(-sparkSize, -14 + sparkSize * 0.3);
        ctx.lineTo(-sparkSize * 0.3, -14);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

export class BombStrike {
  public x: number;
  public y: number;
  public vy: number = -6.5;
  public timer: number = 0;
  public planeType: PlaneId;

  constructor(x: number, y: number, planeType: PlaneId) {
    this.x = x;
    this.y = y;
    this.planeType = planeType;
  }

  update() {
    this.y += this.vy;
    this.timer++;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.planeType === 'p38') {
      // Giant B-17 Flying Fortress Bomber Silhouette
      ctx.fillStyle = 'rgba(38, 50, 56, 0.95)';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 10;
      ctx.fillRect(-45, -16, 90, 32); // Main wing
      ctx.fillRect(-12, -45, 24, 90); // Fuselage
      // 4 Heavy props
      for (const p of [-32, -16, 16, 32]) {
        ctx.fillStyle = '#cfd8dc';
        ctx.fillRect(p - 3, -22, 6, 14);
      }
    } else if (this.planeType === 'shinden') {
      // Supersonic jet flame blast
      ctx.fillStyle = 'rgba(255, 110, 0, 0.85)';
      ctx.shadowColor = '#ff3d00';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.moveTo(0, -60);
      ctx.lineTo(25, 40);
      ctx.lineTo(-25, 40);
      ctx.closePath();
      ctx.fill();
    } else {
      // Heavy bomber / V-1 rocket strike silhouette
      ctx.fillStyle = 'rgba(55, 71, 79, 0.95)';
      ctx.fillRect(-35, -14, 70, 28);
      ctx.fillRect(-9, -35, 18, 70);
    }
    ctx.restore();
  }
}

export class Particle {
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  public size: number;
  public color: string;
  public life: number;
  public maxLife: number;

  constructor(x: number, y: number, color: string = '#ff9900', size: number = 4, maxLife: number = 25) {
    this.x = x;
    this.y = y;
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4 + 0.8;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.color = color;
    this.size = size;
    this.life = maxLife;
    this.maxLife = maxLife;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life--;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    const ratio = this.life / this.maxLife;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, Math.max(0.5, this.size * ratio), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: GameEngineCallbacks;

  public width: number = 480;
  public height: number = 640;

  // Game States
  public isRunning: boolean = false;
  public isPaused: boolean = false;
  public stage: number = 1;
  public score: number = 0;
  public hiScore: number = 100000;
  public stageTime: number = 0;
  public difficulty: Difficulty = 'NORMAL';

  // Selected aircraft
  public plane: PlaneConfig;

  // Player state
  public playerX: number = 240;
  public playerY: number = 540;
  public playerLives: number = 3;
  public playerBombs: number = 2;
  public playerPower: number = 1;
  public invulnerableTimer: number = 120;
  public chargeTimer: number = 0;
  public maxCharge: number = 42;
  public shootCooldown: number = 0;
  public bankRoll: number = 0; // -1 to 1 banking tilt
  public autofire: boolean = false;

  // Entities
  public bullets: Bullet[] = [];
  public enemies: Enemy[] = [];
  public items: Item[] = [];
  public particles: Particle[] = [];
  public bombStrikes: BombStrike[] = [];
  public floatingTexts: FloatingText[] = [];
  public boss: Boss | null = null;

  // Camera / screen shake
  public screenShake: number = 0;

  // Input states
  public keys: Record<string, boolean> = {};
  public touchMove: { active: boolean; targetX: number; targetY: number } = { active: false, targetX: 240, targetY: 540 };
  public touchFire: boolean = false;
  public touchBomb: boolean = false;

  // Parallax environment
  private bgOffset: number = 0;
  private islands: { x: number; y: number; r: number; color: string }[] = [];
  private clouds: { x: number; y: number; scale: number; speed: number }[] = [];

  private animFrameId: number | null = null;
  private lastTime: number = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: GameEngineCallbacks, initialPlaneId: PlaneId = 'p38') {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.callbacks = callbacks;
    this.plane = getPlaneById(initialPlaneId);
    this.initBackground();

    const storedHi = (localStorage.getItem('silverwing_hiscore') ?? localStorage.getItem('strikers1945_hiscore'));
    if (storedHi) {
      this.hiScore = parseInt(storedHi, 10);
    }
  }

  public setPlane(planeId: PlaneId) {
    this.plane = getPlaneById(planeId);
  }

  public setDifficulty(diff: Difficulty) {
    this.difficulty = diff;
  }

  public setAutofire(enabled: boolean) {
    this.autofire = enabled;
  }

  private initBackground() {
    this.islands = [
      { x: 90, y: -80, r: 55, color: '#1b4d3e' },
      { x: 380, y: -260, r: 75, color: '#245946' },
      { x: 190, y: -480, r: 65, color: '#1b4d3e' },
      { x: 320, y: -720, r: 80, color: '#2e6b54' },
    ];
    this.clouds = Array.from({ length: 7 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      scale: 0.7 + Math.random() * 0.9,
      speed: 0.9 + Math.random() * 0.8,
    }));
  }

  public resetGame(startStage: number = 1) {
    this.stage = startStage;
    this.score = 0;
    this.stageTime = 0;
    this.playerLives = 3;
    this.playerBombs = 2;
    this.playerPower = 1;
    this.playerX = this.width / 2;
    this.playerY = this.height - 100;
    this.invulnerableTimer = 140;
    this.chargeTimer = 0;
    this.shootCooldown = 0;
    this.bullets = [];
    this.enemies = [];
    this.items = [];
    this.particles = [];
    this.bombStrikes = [];
    this.floatingTexts = [];
    this.boss = null;
    this.screenShake = 0;

    this.callbacks.onScoreUpdate(this.score);
    this.callbacks.onLivesUpdate(this.playerLives);
    this.callbacks.onBombsUpdate(this.playerBombs);
    this.callbacks.onPowerUpdate(this.playerPower);
    this.callbacks.onBossHpUpdate(null, null);
    this.callbacks.onStageChange(this.stage);

    soundEngine.speak('MISSION START! ALL FIGHTERS LAUNCH!');
    soundEngine.startBgm(this.stage);
  }

  public start() {
    if (!this.isRunning) {
      this.isRunning = true;
      this.isPaused = false;
      this.lastTime = performance.now();
      this.loop(this.lastTime);
    }
  }

  public pause() {
    this.isPaused = true;
    soundEngine.stopBgm();
  }

  public resume() {
    this.isPaused = false;
    this.lastTime = performance.now();
    soundEngine.startBgm(this.stage);
  }

  public stop() {
    this.isRunning = false;
    soundEngine.stopBgm();
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  private loop = (currentTime: number) => {
    if (!this.isRunning) return;
    this.animFrameId = requestAnimationFrame(this.loop);

    if (this.isPaused) return;

    this.update();
    this.draw();
  };

  private addScore(amount: number) {
    this.score += amount;
    this.callbacks.onScoreUpdate(this.score);
    if (this.score > this.hiScore) {
      this.hiScore = this.score;
      localStorage.setItem('silverwing_hiscore', this.hiScore.toString());
    }
  }

  public addFloatingText(x: number, y: number, text: string, color: string = '#ffd700', fontSize: number = 14) {
    const ft: FloatingText = {
      id: Math.random(),
      x,
      y,
      text,
      color,
      fontSize,
      life: 45,
      maxLife: 45,
      vy: -1.2,
    };
    this.floatingTexts.push(ft);
    this.callbacks.onFloatingText(ft);
  }

  // --- Trigger Super Bomb ---
  public triggerBomb() {
    if (this.playerBombs <= 0) return;
    this.playerBombs--;
    this.callbacks.onBombsUpdate(this.playerBombs);
    soundEngine.playBomb();
    soundEngine.speak(this.plane.bombName);
    this.screenShake = 25;
    this.invulnerableTimer = 160;

    // Erase all enemy bullets on screen!
    for (const b of this.bullets) {
      if (!b.isPlayer) {
        for (let i = 0; i < 3; i++) {
          this.particles.push(new Particle(b.x, b.y, '#00e5ff', 3, 15));
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.isPlayer);

    // Spawn 3 wave bombers
    for (let i = 0; i < 3; i++) {
      this.bombStrikes.push(new BombStrike(80 + i * 160, this.height + 90 + i * 50, this.plane.id));
    }
  }

  private update() {
    this.stageTime++;
    this.bgOffset = (this.bgOffset + (this.stage === 2 ? 1.6 : 1.2)) % this.height;
    if (this.screenShake > 0) this.screenShake *= 0.9;

    // 1. Player Movement
    let dx = 0;
    let dy = 0;

    if (this.keys['KeyW'] || this.keys['ArrowUp']) dy -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) dy += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) dx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) dx += 1;

    // Touch absolute or relative drag
    if (this.touchMove.active) {
      const touchDistX = this.touchMove.targetX - this.playerX;
      const touchDistY = this.touchMove.targetY - this.playerY;
      if (Math.abs(touchDistX) > 2) dx = Math.sign(touchDistX);
      if (Math.abs(touchDistY) > 2) dy = Math.sign(touchDistY);
      // Smooth lerp for touch
      this.playerX += touchDistX * 0.22;
      this.playerY += touchDistY * 0.22;
    } else {
      if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
      }
      this.playerX += dx * this.plane.speed;
      this.playerY += dy * this.plane.speed;
    }

    // Aircraft Banking Tilt effect
    if (dx < 0) {
      this.bankRoll = Math.max(-1, this.bankRoll - 0.15);
    } else if (dx > 0) {
      this.bankRoll = Math.min(1, this.bankRoll + 0.15);
    } else {
      this.bankRoll *= 0.75;
    }

    // Boundaries
    this.playerX = Math.max(22, Math.min(this.width - 22, this.playerX));
    this.playerY = Math.max(35, Math.min(this.height - 35, this.playerY));

    if (this.invulnerableTimer > 0) this.invulnerableTimer--;

    // 2. Shooting & arcade Charge Logic
    const firePressed = this.keys['KeyJ'] || this.keys['KeyZ'] || this.keys['Space'] || this.touchFire || this.autofire;

    if (firePressed) {
      this.chargeTimer++;
      if (this.chargeTimer === 12) {
        soundEngine.startCharging();
      }

      if (this.shootCooldown <= 0) {
        this.shootCooldown = 6;
        soundEngine.playShoot(this.plane.id);
        this.firePlayerBullets();
      }
    } else {
      // Release key: check if charge shot is ready!
      if (this.chargeTimer >= this.maxCharge) {
        this.fireChargeAttack();
      } else {
        soundEngine.stopCharging();
      }
      this.chargeTimer = 0;
    }
    if (this.shootCooldown > 0) this.shootCooldown--;

    // Bomb trigger
    const bombPressed = this.keys['KeyK'] || this.keys['KeyX'] || this.keys['KeyB'] || this.touchBomb;
    if (bombPressed && !this.keys['_bombLocked']) {
      this.keys['_bombLocked'] = true;
      this.triggerBomb();
    }
    if (!bombPressed) {
      this.keys['_bombLocked'] = false;
    }

    // 3. Enemy Spawn Wave Progression
    if (!this.boss) {
      // Stage 1 vs Stage 2 pacing
      const spawnInterval = this.stage === 2 ? 40 : 50;
      if (this.stageTime % spawnInterval === 0 && this.stageTime < 1300) {
        const startX = 35 + Math.random() * (this.width - 70);
        const type = Math.random() > 0.4 ? 'small_recon' : 'zero_escort';
        this.enemies.push(new Enemy(startX, -30, type));
      }
      if (this.stageTime % 180 === 0 && this.stageTime < 1300) {
        const startX = 60 + Math.random() * (this.width - 120);
        this.enemies.push(new Enemy(startX, -45, 'bomber'));
      }
      if (this.stageTime % 360 === 0 && this.stageTime < 1300) {
        const startX = 80 + Math.random() * (this.width - 160);
        this.enemies.push(new Enemy(startX, -60, 'heavy_cruiser'));
      }

      // Boss arrival at stageTime > 1350
      if (this.stageTime > 1350 && !this.boss) {
        this.boss = new Boss(this.stage);
        soundEngine.playWarning();
        soundEngine.speak('WARNING! A HUGE BATTLESHIP IS APPROACHING FAST!');
        this.addFloatingText(this.width / 2, 180, 'WARNING!! BOSS APPROACHING', '#ff1744', 18);
      }
    }

    // 4. Update Bullets & Bullet Collision
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.update(this.enemies, this.boss);

      if (b.y < -30 || b.y > this.height + 30 || b.x < -30 || b.x > this.width + 30 || b.life <= 0) {
        this.bullets.splice(i, 1);
        continue;
      }

      if (!b.isPlayer) {
        // Graze Detection (Passing close without hitting)
        const dist = Math.hypot(b.x - this.playerX, b.y - this.playerY);
        if (dist > this.plane.hitboxRadius && dist < 18 && this.invulnerableTimer <= 0) {
          if (this.stageTime % 6 === 0) {
            this.addScore(100);
            soundEngine.playGraze();
            this.particles.push(new Particle(b.x, b.y, '#00e5ff', 2, 12));
          }
        }

        // Hit player core
        if (this.invulnerableTimer <= 0 && dist < this.plane.hitboxRadius) {
          this.bullets.splice(i, 1);
          this.playerHit();
          continue;
        }
      }
    }

    // 5. Update Enemies & Player bullet collision
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.update(this.playerX, this.playerY, this.bullets, this.difficulty);

      // Hit by player bullets
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (!b.isPlayer) continue;

        if (Math.hypot(b.x - e.x, b.y - e.y) < (e.width / 2 + b.width / 2)) {
          e.hp -= b.damage;
          soundEngine.playHit();
          if (b.type !== 'slash') {
            this.bullets.splice(j, 1);
          }

          if (e.hp <= 0) {
            this.createExplosion(e.x, e.y, e.width > 50 ? 'medium' : 'small');
            this.addScore(e.scoreVal);

            // Item drop odds
            const rand = Math.random();
            if (rand < 0.14) {
              this.items.push(new Item(e.x, e.y, 'P'));
            } else if (rand < 0.22) {
              this.items.push(new Item(e.x, e.y, 'B'));
            } else if (rand < 0.70) {
              this.items.push(new Item(e.x, e.y, 'Gold'));
            }

            this.enemies.splice(i, 1);
            break;
          }
        }
      }

      // Enemy crash into player
      if (this.invulnerableTimer <= 0 && Math.hypot(e.x - this.playerX, e.y - this.playerY) < (e.width / 2 + 10)) {
        this.playerHit();
      }

      if (e.y > this.height + 60) {
        this.enemies.splice(i, 1);
      }
    }

    // 6. Update Boss
    if (this.boss) {
      this.boss.update(this.playerX, this.playerY, this.bullets, this.difficulty);
      this.callbacks.onBossHpUpdate(Math.max(0, this.boss.hp / this.boss.maxHp), this.boss.name);

      // Player bullet hit boss
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (!b.isPlayer) continue;

        if (Math.hypot(b.x - this.boss.x, b.y - (this.boss.y + 10)) < 55) {
          this.boss.hp -= b.damage;
          soundEngine.playHit();
          if (b.type !== 'slash') {
            this.bullets.splice(j, 1);
          }

          if (this.boss.hp <= 0 && !this.boss.isDefeated) {
            this.boss.isDefeated = true;
            this.onBossDestroyed();
            break;
          }
        }
      }
    }

    // 7. Update Bomb Strikes
    for (let i = this.bombStrikes.length - 1; i >= 0; i--) {
      const bs = this.bombStrikes[i];
      bs.update();

      if (bs.timer % 4 === 0) {
        const expX = bs.x + (Math.random() - 0.5) * 110;
        const expY = bs.y + (Math.random() - 0.5) * 60;
        this.createExplosion(expX, expY, 'small');
        this.screenShake = 12;

        // Damage enemies
        for (const e of this.enemies) {
          e.hp -= 5;
        }
        if (this.boss) {
          this.boss.hp -= 2.2;
        }
      }

      if (bs.y < -120) {
        this.bombStrikes.splice(i, 1);
      }
    }

    // 8. Update Items & arcade Gold Medal Twinkle Pickup
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.update(this.width);

      if (Math.hypot(item.x - this.playerX, item.y - this.playerY) < 28) {
        if (item.type === 'P') {
          soundEngine.playItem();
          if (this.playerPower < 3) {
            this.playerPower++;
            this.callbacks.onPowerUpdate(this.playerPower);
            this.addFloatingText(this.playerX, this.playerY - 20, 'POWER UP!', '#ff1744', 15);
          } else {
            this.addScore(1000);
            this.addFloatingText(this.playerX, this.playerY - 20, '+1000 MAX', '#ffd700', 14);
          }
        } else if (item.type === 'B') {
          soundEngine.playItem();
          this.playerBombs++;
          this.callbacks.onBombsUpdate(this.playerBombs);
          this.addFloatingText(this.playerX, this.playerY - 20, '+1 BOMB', '#00b0ff', 15);
        } else if (item.type === 'Gold') {
          // arcade signature twinkle check!
          if (item.isTwinkling) {
            soundEngine.playGold(true);
            this.addScore(4000);
            this.addFloatingText(this.playerX, this.playerY - 25, '+4000 MAXIMUM!!', '#00e5ff', 16);
          } else {
            soundEngine.playGold(false);
            this.addScore(1000);
            this.addFloatingText(this.playerX, this.playerY - 20, '+1000', '#ffd700', 13);
          }
        }
        this.items.splice(i, 1);
        continue;
      }

      if (item.y > this.height + 40) {
        this.items.splice(i, 1);
      }
    }

    // 9. Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.update();
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // 10. Update Floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy;
      ft.life--;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private firePlayerBullets() {
    const px = this.playerX;
    const py = this.playerY;

    if (this.plane.id === 'p38') {
      // P-38 Lightning: Twin concentrated cannons + micro missiles
      if (this.playerPower === 1) {
        this.bullets.push(new Bullet(px - 7, py - 16, 0, -12, true, 1.2, 'normal', '#ffea55'));
        this.bullets.push(new Bullet(px + 7, py - 16, 0, -12, true, 1.2, 'normal', '#ffea55'));
      } else if (this.playerPower === 2) {
        this.bullets.push(new Bullet(px - 9, py - 15, -0.4, -12, true, 1.2, 'normal', '#ffea55'));
        this.bullets.push(new Bullet(px - 3, py - 18, 0, -12, true, 1.4, 'normal', '#ffffff'));
        this.bullets.push(new Bullet(px + 3, py - 18, 0, -12, true, 1.4, 'normal', '#ffffff'));
        this.bullets.push(new Bullet(px + 9, py - 15, 0.4, -12, true, 1.2, 'normal', '#ffea55'));
        // 1 Homing micro missile
        this.bullets.push(new Bullet(px, py - 10, (Math.random() - 0.5) * 2, -7, true, 1.5, 'missile'));
      } else {
        this.bullets.push(new Bullet(px - 14, py - 12, -0.8, -12, true, 1.2, 'normal', '#ffea55'));
        this.bullets.push(new Bullet(px - 5, py - 18, -0.2, -12, true, 1.5, 'normal', '#ffffff'));
        this.bullets.push(new Bullet(px + 5, py - 18, 0.2, -12, true, 1.5, 'normal', '#ffffff'));
        this.bullets.push(new Bullet(px + 14, py - 12, 0.8, -12, true, 1.2, 'normal', '#ffea55'));
        // 2 Homing missiles
        this.bullets.push(new Bullet(px - 22, py - 5, -2, -6, true, 1.6, 'missile'));
        this.bullets.push(new Bullet(px + 22, py - 5, 2, -6, true, 1.6, 'missile'));
      }
    } else if (this.plane.id === 'zero') {
      // Zero Fighter: Wide green fan spread
      const angles = this.playerPower === 1 ? [-0.15, 0.15] : this.playerPower === 2 ? [-0.3, -0.1, 0.1, 0.3] : [-0.45, -0.22, 0, 0.22, 0.45];
      for (const a of angles) {
        this.bullets.push(new Bullet(px, py - 14, Math.sin(a) * 11, -Math.cos(a) * 11, true, 1.1, 'normal', '#00e676'));
      }
    } else if (this.plane.id === 'shinden') {
      // Shinden: Heavy piercing 30mm golden beams
      const shots = this.playerPower === 1 ? 2 : this.playerPower === 2 ? 3 : 4;
      for (let i = 0; i < shots; i++) {
        const offset = (i - (shots - 1) / 2) * 8;
        this.bullets.push(new Bullet(px + offset, py - 16, 0, -13, true, 2.0, 'normal', '#ffd700'));
      }
    } else if (this.plane.id === 'spitfire') {
      // Spitfire: Rapid autocannon + twin missiles
      this.bullets.push(new Bullet(px - 8, py - 16, -0.2, -12, true, 1.2, 'normal', '#40c4ff'));
      this.bullets.push(new Bullet(px + 8, py - 16, 0.2, -12, true, 1.2, 'normal', '#40c4ff'));
      if (this.playerPower >= 2) {
        this.bullets.push(new Bullet(px - 18, py - 10, -1.2, -8, true, 1.5, 'missile'));
        this.bullets.push(new Bullet(px + 18, py - 10, 1.2, -8, true, 1.5, 'missile'));
      }
    } else if (this.plane.id === 'bf109') {
      // Bf-109: High velocity AP shells
      this.bullets.push(new Bullet(px - 6, py - 16, 0, -13, true, 1.5, 'normal', '#ff9800'));
      this.bullets.push(new Bullet(px + 6, py - 16, 0, -13, true, 1.5, 'normal', '#ff9800'));
      if (this.playerPower >= 2) {
        this.bullets.push(new Bullet(px - 14, py - 12, -0.3, -12.5, true, 1.4, 'normal', '#ffeb3b'));
        this.bullets.push(new Bullet(px + 14, py - 12, 0.3, -12.5, true, 1.4, 'normal', '#ffeb3b'));
      }
    } else {
      // Pancake: Wide plasma rings
      const spread = this.playerPower === 1 ? [-0.1, 0.1] : [-0.3, -0.1, 0.1, 0.3];
      for (const s of spread) {
        this.bullets.push(new Bullet(px, py - 14, s * 6, -11, true, 1.3, 'normal', '#00e5ff'));
      }
    }
  }

  private fireChargeAttack() {
    soundEngine.playChargeRelease(this.plane.id);
    const px = this.playerX;
    const py = this.playerY;

    if (this.plane.id === 'shinden') {
      // Samurai Sword Blade Slash (Huge energy arc slicing up)
      this.bullets.push(new Bullet(px, py - 30, 0, -12, true, 25, 'slash', '#fce253'));
      this.addFloatingText(px, py - 40, '雷切居合斬!!', '#ffd700', 16);
    } else if (this.plane.id === 'zero') {
      // Spinning shadow clone blade
      for (let i = -2; i <= 2; i++) {
        this.bullets.push(new Bullet(px + i * 14, py - 20, i * 1.5, -9, true, 12, 'charge_rocket', '#00e676'));
      }
      this.addFloatingText(px, py - 35, '旋風櫻花分身!!', '#00e676', 16);
    } else {
      // 5-rocket heavy squadron barrage
      for (let i = -2; i <= 2; i++) {
        this.bullets.push(new Bullet(px + i * 12, py - 20, i * 0.9, -8.5, true, 10, 'charge_rocket', '#ff9900'));
      }
      this.addFloatingText(px, py - 35, this.plane.chargeName, '#ffaa00', 15);
    }
  }

  private createExplosion(x: number, y: number, size: 'small' | 'medium' | 'boss' = 'small') {
    soundEngine.playExplosion(size);
    const count = size === 'boss' ? 36 : size === 'medium' ? 22 : 14;
    const colors = ['#ff3d00', '#ff9100', '#ffea00', '#ffffff'];
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, colors[Math.floor(Math.random() * colors.length)], Math.random() * 5 + 2, 25 + Math.random() * 15));
    }
  }

  private playerHit() {
    this.createExplosion(this.playerX, this.playerY, 'medium');
    this.screenShake = 16;
    this.playerLives--;
    this.callbacks.onLivesUpdate(this.playerLives);

    if (this.playerPower > 1) {
      this.playerPower--;
      this.callbacks.onPowerUpdate(this.playerPower);
    }

    if (this.playerLives < 0) {
      this.isRunning = false;
      soundEngine.stopBgm();
      soundEngine.speak('GAME OVER');
      this.callbacks.onGameOver(this.score);
    } else {
      // Respawn with invulnerability
      this.playerX = this.width / 2;
      this.playerY = this.height - 90;
      this.invulnerableTimer = 150;
      this.chargeTimer = 0;
    }
  }

  private onBossDestroyed() {
    soundEngine.stopBgm();
    soundEngine.speak('BOSS DESTROYED! MISSION ACCOMPLISHED!');
    this.addScore(25000);
    this.screenShake = 30;

    // Boss cascading explosions
    for (let k = 0; k < 12; k++) {
      setTimeout(() => {
        if (!this.boss) return;
        const offX = (Math.random() - 0.5) * 140;
        const offY = (Math.random() - 0.5) * 80;
        this.createExplosion(this.boss.x + offX, this.boss.y + offY, 'boss');
      }, k * 110);
    }

    setTimeout(() => {
      this.boss = null;
      this.callbacks.onBossHpUpdate(null, null);

      if (this.stage === 1) {
        // Progress to Stage 2 (Snow Alpine Base)
        this.stage = 2;
        this.stageTime = 0;
        this.callbacks.onStageChange(this.stage);
        soundEngine.speak('STAGE 1 CLEAR! PROCEED TO STAGE 2!');
        soundEngine.startBgm(this.stage);
      } else {
        // Complete Victory!
        this.isRunning = false;
        soundEngine.speak('ALL MISSIONS COMPLETE! YOU ARE AN ACE PILOT!');
        this.callbacks.onVictory(this.score);
      }
    }, 1800);
  }

  // --- Rendering ---
  public draw() {
    const ctx = this.ctx;
    ctx.save();

    // Camera Shake
    if (this.screenShake > 0.5) {
      const shakeX = (Math.random() - 0.5) * this.screenShake;
      const shakeY = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(shakeX, shakeY);
    }

    // 1. Draw Background
    this.drawBackground(ctx);

    // 2. Draw Entities
    for (const item of this.items) item.draw(ctx);
    for (const e of this.enemies) e.draw(ctx);
    if (this.boss) this.boss.draw(ctx);
    for (const b of this.bullets) b.draw(ctx);
    for (const bs of this.bombStrikes) bs.draw(ctx);
    for (const p of this.particles) p.draw(ctx);

    // 3. Draw Player Aircraft & Option Drones
    if (this.playerLives >= 0) {
      this.drawPlayer(ctx);
    }

    // 4. Draw Floating Texts
    for (const ft of this.floatingTexts) {
      ctx.save();
      const alpha = ft.life / ft.maxLife;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = ft.color;
      ctx.font = `bold ${ft.fontSize}px "Share Tech Mono", sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 4;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D) {
    if (this.stage === 1) {
      // Stage 1: Pacific Ocean & Green Atolls
      ctx.fillStyle = '#0a2342';
      ctx.fillRect(0, 0, this.width, this.height);

      // Sea current ripples
      ctx.fillStyle = '#0d2d53';
      for (let y = (this.bgOffset % 40) - 40; y < this.height; y += 40) {
        ctx.fillRect(0, y, this.width, 2);
      }

      // Tropical Coral Islands
      for (const isl of this.islands) {
        const curY = ((isl.y + this.bgOffset * 0.4) % (this.height + 300)) - 100;
        // Sand beach perimeter
        ctx.fillStyle = '#cfb53b';
        ctx.beginPath();
        ctx.arc(isl.x, curY, isl.r + 6, 0, Math.PI * 2);
        ctx.fill();
        // Lush jungle center
        ctx.fillStyle = isl.color;
        ctx.beginPath();
        ctx.arc(isl.x, curY, isl.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Stage 2: Snow-capped Alpine Mountain Base
      ctx.fillStyle = '#1c2833';
      ctx.fillRect(0, 0, this.width, this.height);

      // Snow ridges
      for (const isl of this.islands) {
        const curY = ((isl.y + this.bgOffset * 0.6) % (this.height + 300)) - 100;
        ctx.fillStyle = '#2c3e50';
        ctx.beginPath();
        ctx.arc(isl.x, curY, isl.r + 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ecf0f1';
        ctx.beginPath();
        ctx.arc(isl.x - 10, curY - 10, isl.r * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Parallax Layer: Floating Fluffy Clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    for (const c of this.clouds) {
      c.y = (c.y + c.speed) % (this.height + 120);
      ctx.beginPath();
      ctx.arc(c.x, c.y - 60, 24 * c.scale, 0, Math.PI * 2);
      ctx.arc(c.x + 22, c.y - 60, 34 * c.scale, 0, Math.PI * 2);
      ctx.arc(c.x + 48, c.y - 60, 22 * c.scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer / 4) % 2 === 0) {
      // Invulnerability blink
      return;
    }

    const x = this.playerX;
    const y = this.playerY;
    const roll = this.bankRoll;

    ctx.save();
    ctx.translate(x, y);

    // Option Drones (Auxiliary Wingmen)
    if (this.playerPower >= 2) {
      this.drawOptionDrone(ctx, -24, 10, this.chargeTimer > 0);
    }
    if (this.playerPower >= 3) {
      this.drawOptionDrone(ctx, 24, 10, this.chargeTimer > 0);
    }

    // Aircraft Body Vector Rendering
    ctx.scale(1 - Math.abs(roll) * 0.18, 1);
    ctx.rotate(roll * 0.12);

    if (this.plane.id === 'p38') {
      // P-38 Lightning: Twin booms + center pod
      ctx.fillStyle = '#b0bec5';
      ctx.strokeStyle = '#37474f';
      ctx.lineWidth = 1.5;

      // Left engine boom
      ctx.fillRect(-15, -20, 6, 38);
      // Right engine boom
      ctx.fillRect(9, -20, 6, 38);
      // Center cockpit fuselage
      ctx.fillRect(-5, -16, 10, 28);
      // Wings
      ctx.fillRect(-26, -5, 52, 9);
      // Tail stabilizer
      ctx.fillRect(-15, 14, 30, 4);

      // Glass canopy
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(-3, -11, 6, 12);

      // Dual rotating props
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(-18, -22, 12, 2);
      ctx.fillRect(6, -22, 12, 2);

      // Jet afterburner flame
      ctx.fillStyle = '#ff9100';
      ctx.fillRect(-14, 18, 4, 4 + Math.random() * 5);
      ctx.fillRect(10, 18, 4, 4 + Math.random() * 5);
    } else if (this.plane.id === 'zero') {
      // Zero Fighter A6M: Sleek imperial green + red roundels
      ctx.fillStyle = '#2e5c38';
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(24, 4);
      ctx.lineTo(8, 18);
      ctx.lineTo(-8, 18);
      ctx.lineTo(-24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1b3822';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Yellow wing leading edges
      ctx.fillStyle = '#ffeb3b';
      ctx.fillRect(-24, 2, 8, 3);
      ctx.fillRect(16, 2, 8, 3);

      // Red Hinomaru
      ctx.fillStyle = '#d50000';
      ctx.beginPath();
      ctx.arc(-14, 6, 3.5, 0, Math.PI * 2);
      ctx.arc(14, 6, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Canopy
      ctx.fillStyle = '#80deea';
      ctx.fillRect(-3, -12, 6, 10);
    } else if (this.plane.id === 'shinden') {
      // Shinden J7W: Rear pusher prop + canards
      ctx.fillStyle = '#3a4b41';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(5, -12);
      ctx.lineTo(26, 8);
      ctx.lineTo(16, 16);
      ctx.lineTo(-16, 16);
      ctx.lineTo(-26, 8);
      ctx.lineTo(-5, -12);
      ctx.closePath();
      ctx.fill();

      // Front canards
      ctx.fillStyle = '#4e6255';
      ctx.fillRect(-12, -18, 24, 4);

      // Rear pusher propeller!
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect(-12, 17, 24, 2);

      // Gold Katana emblem
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-1, -6, 2, 14);
    } else {
      // General sleek fighter
      ctx.fillStyle = this.plane.primaryColor;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(22, 6);
      ctx.lineTo(0, 18);
      ctx.lineTo(-22, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#222';
      ctx.stroke();
    }

    // Hitbox visualization dot (for bullet-hell precision)
    ctx.fillStyle = '#00ffff';
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(0, 0, this.plane.hitboxRadius, 0, Math.PI * 2);
    ctx.fill();

    // arcade Charge Bar Gauge
    if (this.chargeTimer > 0) {
      const ratio = Math.min(1, this.chargeTimer / this.maxCharge);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-22, 28, 44, 6);
      ctx.fillStyle = ratio >= 1 ? '#00e5ff' : '#ff9100';
      ctx.shadowColor = ratio >= 1 ? '#00ffff' : '#ff3d00';
      ctx.shadowBlur = 8;
      ctx.fillRect(-22, 28, 44 * ratio, 6);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.strokeRect(-22, 28, 44, 6);
    }

    ctx.restore();
  }

  private drawOptionDrone(ctx: CanvasRenderingContext2D, offsetX: number, offsetY: number, isCharging: boolean) {
    ctx.save();
    ctx.translate(offsetX, offsetY);

    ctx.fillStyle = isCharging ? '#00e5ff' : '#78909c';
    ctx.shadowColor = isCharging ? '#00ffff' : 'transparent';
    ctx.shadowBlur = isCharging ? 10 : 0;

    // Small escort drone craft
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, 4);
    ctx.lineTo(-7, 4);
    ctx.closePath();
    ctx.fill();

    // Thruster
    ctx.fillStyle = '#ffab00';
    ctx.fillRect(-2, 4, 4, 3);
    ctx.restore();
  }
}
