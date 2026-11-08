/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Volume2, VolumeX, Download, Trophy, Flame, Zap, Award, Hand, Heart } from 'lucide-react';
import { audio } from '../utils/audio';
import { motion, AnimatePresence } from 'motion/react';

// Game constants
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;
const GRAVITY = 0.6;
const JUMP_FORCE = -12;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
}

interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'bear' | 'rug' | 'candle' | 'boss' | 'platform';
  label: string;
  passed: boolean;
  protectedHit?: boolean;
  bornFrame?: number;
}

interface Collectible {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'coin' | 'meme' | 'upgrade';
  label: string;
  collected: boolean;
  pulseOffset: number;
  upgradeId?: ArcadeUpgrade;
}

interface MiniGameProps {
  onGameOver?: (score: number, coins: number, level: number, playerName: string) => void;
}

interface ArcadeLevel {
  id: number;
  name: string;
  theme: string;
  accent: string;
  background: string;
  hazards: Array<{ type: 'bear' | 'rug' | 'candle'; label: string }>;
  collectibles: [string, string];
  boss: string;
  bossAt: number;
  unlockConviction: number;
  unlockCoins: number;
}

interface ArcadeProfile {
  lifetimeConviction: number;
  coins: number;
  lifetimeCoins: number;
  unlockedLevel: number;
  supercycleUnlocked: boolean;
}

type ArcadeUpgrade =
  | 'shield'
  | 'laserEyes'
  | 'magnet'
  | 'coinMultiplier2x'
  | 'coinMultiplier4x'
  | 'coinMultiplier8x'
  | 'energyBoost'
  | 'jetpack'
  | 'speedBoost';
type ActivePowerup = { id: ArcadeUpgrade; name: string; expiresAt: number; remainingSeconds: number };

const PROFILE_KEY = 'theblackbull_arcade_profile';
const PLAYER_NAME_KEY = 'theblackbull_player_name';
const COIN_VALUE = 1000;
const UPGRADE_OPTIONS: Array<{ id: ArcadeUpgrade; name: string; label: string; duration: number }> = [
  { id: 'shield', name: 'SHIELD', label: 'SHIELD', duration: 20 },
  { id: 'laserEyes', name: 'Laser Eyes', label: 'LASER EYES', duration: 10 },
  { id: 'magnet', name: 'Coin Magnet', label: 'MAGNET', duration: 30 },
  { id: 'coinMultiplier2x', name: '2X Coin Multiplier', label: '2X COINS', duration: 20 },
  { id: 'coinMultiplier4x', name: '4X Coin Multiplier', label: '4X COINS', duration: 20 },
  { id: 'coinMultiplier8x', name: '8X Coin Multiplier', label: '8X COINS', duration: 20 },
  { id: 'energyBoost', name: 'Energy Boost', label: 'ENERGY', duration: 0 },
  { id: 'jetpack', name: 'Jetpack', label: 'JETPACK', duration: 15 },
  { id: 'speedBoost', name: 'Speed Boost', label: 'SPEED', duration: 10 },
];

function drawPowerupIcon(
  ctx: CanvasRenderingContext2D,
  upgrade: ArcadeUpgrade,
  centerX: number,
  centerY: number,
) {
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (upgrade === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(8, -6);
    ctx.lineTo(7, 3);
    ctx.quadraticCurveTo(5, 8, 0, 10);
    ctx.quadraticCurveTo(-5, 8, -7, 3);
    ctx.lineTo(-8, -6);
    ctx.closePath();
    ctx.stroke();
  } else if (upgrade === 'energyBoost') {
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-3, 6, -9, 2, -9, -3);
    ctx.bezierCurveTo(-9, -9, -2, -10, 0, -5);
    ctx.bezierCurveTo(2, -10, 9, -9, 9, -3);
    ctx.bezierCurveTo(9, 2, 3, 6, 0, 9);
    ctx.stroke();
  } else if (upgrade === 'laserEyes') {
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.quadraticCurveTo(-4, -6, 0, 0);
    ctx.quadraticCurveTo(-4, 6, -9, 0);
    ctx.moveTo(1, 0);
    ctx.quadraticCurveTo(6, -6, 10, 0);
    ctx.quadraticCurveTo(6, 6, 1, 0);
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(-4, 0, 1.8, 0, Math.PI * 2);
    ctx.arc(6, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fecdd3';
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(15, -5);
    ctx.moveTo(10, 2);
    ctx.lineTo(15, 5);
    ctx.stroke();
  } else if (upgrade === 'magnet') {
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.lineTo(-7, 3);
    ctx.arc(0, 3, 7, Math.PI, 0, true);
    ctx.lineTo(7, -8);
    ctx.stroke();
    ctx.fillRect(-9, -9, 5, 4);
    ctx.fillRect(4, -9, 5, 4);
  } else if (upgrade.startsWith('coinMultiplier')) {
    const multiplier = upgrade.slice('coinMultiplier'.length);
    ctx.beginPath();
    ctx.arc(-4, 0, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '900 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(multiplier, 7, 0);
  } else if (upgrade === 'jetpack') {
    ctx.beginPath();
    ctx.roundRect(-5, -8, 10, 14, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(-9, -4);
    ctx.lineTo(-9, 3);
    ctx.lineTo(-5, 3);
    ctx.moveTo(5, -4);
    ctx.lineTo(9, -4);
    ctx.lineTo(9, 3);
    ctx.lineTo(5, 3);
    ctx.moveTo(-3, 7);
    ctx.lineTo(-4, 11);
    ctx.lineTo(-1, 9);
    ctx.moveTo(3, 7);
    ctx.lineTo(4, 11);
    ctx.lineTo(1, 9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(1, -10);
    ctx.lineTo(-6, 1);
    ctx.lineTo(-1, 1);
    ctx.lineTo(-3, 10);
    ctx.lineTo(7, -3);
    ctx.lineTo(2, -3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
const LEVELS: ArcadeLevel[] = [
  {
    id: 1,
    name: 'The Trenches',
    theme: 'Launchpad Alley',
    accent: '#f59e0b',
    background: '#09090b',
    hazards: [{ type: 'rug', label: 'RUG PULL' }, { type: 'bear', label: 'JEET' }, { type: 'candle', label: 'SELL ALL' }],
    collectibles: ['ANSEM', 'CONVICTION'],
    boss: 'THE DEV WHO SNEEZED',
    bossAt: 700,
    unlockConviction: 0,
    unlockCoins: 0,
  },
  {
    id: 2,
    name: 'CT Coliseum',
    theme: 'Crypto Twitter Stadium',
    accent: '#38bdf8',
    background: '#07111f',
    hazards: [{ type: 'candle', label: 'FUD WALL' }, { type: 'bear', label: 'FAKE ALPHA' }, { type: 'rug', label: 'ENGAGEMENT BAIT' }],
    collectibles: ['ANSEM', 'RETWEET'],
    boss: 'THE ENGAGEMENT BAITER',
    bossAt: 900,
    unlockConviction: 1500,
    unlockCoins: 5000,
  },
  {
    id: 3,
    name: 'DexScreener Depth',
    theme: 'Candlestick Caverns',
    accent: '#34d399',
    background: '#07140f',
    hazards: [{ type: 'candle', label: 'LIQUIDATION' }, { type: 'bear', label: 'MEV BOT' }, { type: 'rug', label: 'SANDWICH' }],
    collectibles: ['ANSEM', 'GREEN CANDLE'],
    boss: 'THE SANDWICH BOT',
    bossAt: 1800,
    unlockConviction: 4000,
    unlockCoins: 20000,
  },
  {
    id: 4,
    name: 'CEX Citadel',
    theme: 'The Exchange Fortress',
    accent: '#a78bfa',
    background: '#100b1b',
    hazards: [{ type: 'candle', label: 'SECURITY LASER' }, { type: 'bear', label: 'INSIDER' }, { type: 'rug', label: 'LIQUIDITY TRAP' }],
    collectibles: ['ANSEM', 'LISTING STAMP'],
    boss: 'THE MARKET MANIPULATOR',
    bossAt: 3500,
    unlockConviction: 9000,
    unlockCoins: 50000,
  },
  {
    id: 5,
    name: 'Liquidity Layer',
    theme: 'The Moon',
    accent: '#fb7185',
    background: '#100817',
    hazards: [{ type: 'candle', label: 'LIQUIDATION VOID' }, { type: 'bear', label: 'SHORT SELLER' }, { type: 'rug', label: 'ORBITAL DEBRIS' }],
    collectibles: ['ANSEM', 'LP FEE'],
    boss: 'THE SHORT-SQUEEZE SWARM',
    bossAt: 6000,
    unlockConviction: 20000,
    unlockCoins: 150000,
  },
  {
    id: 6,
    name: 'Supercycle',
    theme: 'CT Follows the Flywheel',
    accent: '#fb7185',
    background: '#100817',
    hazards: [{ type: 'candle', label: 'LIQUIDATION VOID' }, { type: 'bear', label: 'SHORT SELLER' }, { type: 'rug', label: 'ORBITAL DEBRIS' }],
    collectibles: ['ANSEM', 'LP FEE'],
    boss: 'ENDLESS RUN',
    bossAt: Number.POSITIVE_INFINITY,
    unlockConviction: 0,
    unlockCoins: 0,
  },
];

const EMPTY_PROFILE: ArcadeProfile = {
  lifetimeConviction: 0,
  coins: 0,
  lifetimeCoins: 0,
  unlockedLevel: 1,
  supercycleUnlocked: false,
};

function getRunLevel(conviction: number, earnedCoins: number): number {
  return LEVELS.slice(0, 5).reduce((unlocked, candidate) => {
    if (
      candidate.id === unlocked + 1 &&
      conviction >= candidate.unlockConviction &&
      earnedCoins >= candidate.unlockCoins
    ) {
      return candidate.id;
    }
    return unlocked;
  }, 1);
}

export default function MiniGame({ onGameOver }: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bullHeadImageRef = useRef<HTMLImageElement | null>(null);

  // UI States
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [score, setScore] = useState(0);
  const [coinsCollected, setCoinsCollected] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [highScore, setHighScore] = useState(0);
  const [musicOn, setMusicOn] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [playerName, setPlayerName] = useState('');
  const [playerNameLocked, setPlayerNameLocked] = useState(false);
  const [profile, setProfile] = useState<ArcadeProfile>(EMPTY_PROFILE);
  const [achievementPopup, setAchievementPopup] = useState('');
  const [activePowerups, setActivePowerups] = useState<ActivePowerup[]>([]);
  const finishedRef = useRef(false);
  const newHighScoreNotifiedRef = useRef(false);
  const popupTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const image = new Image();
    image.src = '/black-bull-emblem.png';
    bullHeadImageRef.current = image;
  }, []);

  const showAchievementPopup = (message: string) => {
    setAchievementPopup(message);
    if (popupTimeoutRef.current !== null) window.clearTimeout(popupTimeoutRef.current);
    popupTimeoutRef.current = window.setTimeout(() => setAchievementPopup(''), 2600);
  };

  // Load High Score
  useEffect(() => {
    const savedPlayerName = localStorage.getItem(PLAYER_NAME_KEY)?.trim();
    if (savedPlayerName) {
      setPlayerName(savedPlayerName);
      setPlayerNameLocked(true);
    }

    const saved = localStorage.getItem('theblackbull_highscore');
    if (saved) {
      setHighScore(parseInt(saved, 10));
    }
    const savedProfile = localStorage.getItem(PROFILE_KEY);
    if (savedProfile) {
      try {
        const parsed = JSON.parse(savedProfile) as Partial<ArcadeProfile>;
        const loadedProfile: ArcadeProfile = {
          ...EMPTY_PROFILE,
          lifetimeConviction: Math.max(0, Number(parsed.lifetimeConviction) || 0),
          coins: Math.max(0, Number(parsed.coins) || 0),
          lifetimeCoins: Math.max(0, Number(parsed.lifetimeCoins) || 0),
          supercycleUnlocked: Boolean(parsed.supercycleUnlocked),
        };
        loadedProfile.unlockedLevel = Math.max(
          1,
          Math.min(loadedProfile.supercycleUnlocked ? 6 : 5, Number(parsed.unlockedLevel) || 1),
        );
        setProfile(loadedProfile);
        localStorage.setItem(PROFILE_KEY, JSON.stringify(loadedProfile));
      } catch (error) {
        console.error('Failed to parse arcade progression data', error);
      }
    }
  }, []);

  useEffect(() => () => {
    if (popupTimeoutRef.current !== null) window.clearTimeout(popupTimeoutRef.current);
  }, []);

  useEffect(() => {
    if (gameState !== 'playing') {
      setActivePowerups([]);
      return;
    }

    const timer = window.setInterval(() => {
      const now = Date.now();
      const run = gameRef.current;
      setActivePowerups(UPGRADE_OPTIONS.flatMap((upgrade) => {
        const expiresAt = run.activeUpgrades[upgrade.id] ?? 0;
        if (expiresAt <= now) return [];
        return [{
          id: upgrade.id,
          name: upgrade.name,
          expiresAt,
          remainingSeconds: Math.ceil((expiresAt - now) / 1000),
        }];
      }));
    }, 250);
    return () => window.clearInterval(timer);
  }, [gameState]);

  // Sync music button with utility
  const toggleMusic = () => {
    const state = audio.toggleBgm();
    setMusicOn(state);
  };

  // Game ref states for high-frequency engine variables
  const gameRef = useRef({
    playerY: CANVAS_HEIGHT - 80,
    playerVelocityY: 0,
    isJumping: false,
    doubleJumpsLeft: 2,
    score: 0,
    coins: 0,
    level: 1,
    speed: 5,
    obstacles: [] as Obstacle[],
    collectibles: [] as Collectible[],
    particles: [] as Particle[],
    bgOffset: 0,
    frameCount: 0,
    lastSpawnTime: 0,
    levelStartScore: 0,
    gravityFlipUntil: 0,
    lives: 3,
    invulnerableUntil: 0,
    activeUpgrades: {} as Partial<Record<ArcadeUpgrade, number>>,
    godBullMode: false,
    trail: [] as { y: number; opacity: number }[],
    stageBossSpawned: false,
    bossDefeated: false,
    laserCooldown: 0,
  });

  const jump = () => {
    const r = gameRef.current;
    const baseJumpForce = r.level === 4 && r.frameCount < r.gravityFlipUntil
      ? -JUMP_FORCE
      : JUMP_FORCE;
    const jetpackActive = (r.activeUpgrades.jetpack ?? 0) > Date.now();
    const jumpForce = baseJumpForce * (jetpackActive ? 1.3 : 1);
    if (!r.isJumping) {
      r.playerVelocityY = jumpForce;
      r.isJumping = true;
      r.doubleJumpsLeft = 1;
      if (soundOn) audio.playJump();
    } else if (r.doubleJumpsLeft > 0) {
      r.playerVelocityY = jumpForce * 0.9;
      r.doubleJumpsLeft = 0;
      if (soundOn) audio.playJump();
    }
  };

  // Global key and tap listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (gameState === 'playing') {
          jump();
        } else if (gameState === 'idle') {
          startGame();
        } else if (gameState === 'gameover') {
          startGame();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, soundOn]);

  const startGame = () => {
    const savedPlayerName = localStorage.getItem(PLAYER_NAME_KEY)?.trim();
    const lifetimePlayerName = savedPlayerName || playerName.trim();
    if (!lifetimePlayerName) return;
    if (!savedPlayerName) localStorage.setItem(PLAYER_NAME_KEY, lifetimePlayerName);
    setPlayerName(lifetimePlayerName);
    setPlayerNameLocked(true);

    finishedRef.current = false;
    newHighScoreNotifiedRef.current = false;
    setGameState('playing');
    setScore(0);
    setCoinsCollected(0);
    setLives(3);
    setLevel(1);
    setActivePowerups([]);

    // Initialize/Reset engine refs
    gameRef.current = {
      playerY: CANVAS_HEIGHT - 80,
      playerVelocityY: 0,
      isJumping: false,
      doubleJumpsLeft: 2,
      score: 0,
      coins: 0,
      level: 1,
      speed: 5.5,
      obstacles: [],
      collectibles: [],
      particles: [],
      bgOffset: 0,
      frameCount: 0,
      lastSpawnTime: 0,
      levelStartScore: 0,
      gravityFlipUntil: 0,
      lives: 3,
      invulnerableUntil: 0,
      activeUpgrades: {},
      godBullMode: false,
      trail: [],
      stageBossSpawned: false,
      bossDefeated: false,
      laserCooldown: 0,
    };

    if (musicOn) {
      audio.stopBgm();
      audio.startBgm();
    }
  };

  const finishRun = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setGameState('gameover');
    if (soundOn) audio.playCrash();

    const currentScore = gameRef.current.score;
    const finalCoins = gameRef.current.coins;
    const finalLevel = gameRef.current.level;
    const coinReward = finalCoins * COIN_VALUE;
    const nextProfile: ArcadeProfile = {
      ...profile,
      lifetimeConviction: profile.lifetimeConviction + currentScore,
      coins: profile.coins + coinReward,
      lifetimeCoins: profile.lifetimeCoins + coinReward,
      unlockedLevel: Math.max(profile.unlockedLevel, finalLevel),
    };
    setProfile(nextProfile);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
    setLives(0);
    setLevel(1);

    if (currentScore > highScore) {
      setHighScore(currentScore);
      localStorage.setItem('theblackbull_highscore', currentScore.toString());
    }

    if (onGameOver) {
      onGameOver(currentScore, finalCoins, finalLevel, playerName);
    }
  };

  const unlockSupercycle = () => {
    const unlockedProfile: ArcadeProfile = {
      ...profile,
      unlockedLevel: 6,
      supercycleUnlocked: true,
    };
    setProfile(unlockedProfile);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(unlockedProfile));
  };

  // Main Canvas Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      const r = gameRef.current;
      const now = Date.now();

      if (gameState === 'playing') {
        r.frameCount++;
        r.score += r.godBullMode ? 2 : 1;
        for (const upgrade of UPGRADE_OPTIONS) {
          const expiresAt = r.activeUpgrades[upgrade.id] ?? 0;
          if (expiresAt > 0 && expiresAt <= now) {
            delete r.activeUpgrades[upgrade.id];
          }
        }
        const reachedLevel = getRunLevel(r.score, r.coins * COIN_VALUE);
        if (reachedLevel > r.level) {
          r.level = reachedLevel;
          r.levelStartScore = r.score;
          r.stageBossSpawned = false;
          setLevel(reachedLevel);
          showAchievementPopup(`LEVEL ${reachedLevel} REACHED · ${LEVELS[reachedLevel - 1].name}`);
        }
        if (r.score > highScore && !newHighScoreNotifiedRef.current) {
          newHighScoreNotifiedRef.current = true;
          showAchievementPopup('NEW ALL-TIME HIGH SCORE');
        }
        setScore(r.score);
      }

      const zone = LEVELS[r.level - 1];
      const zoneAccent = zone.accent;
      ctx.fillStyle = zone.background;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Scrolling arena grid, recolored for the current zone.
      r.bgOffset = (r.bgOffset - r.speed * 0.3) % 80;
      
      ctx.strokeStyle = `${zoneAccent}12`;
      ctx.lineWidth = 1;
      for (let x = r.bgOffset; x < CANVAS_WIDTH; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
      }

      ctx.strokeStyle = `${zoneAccent}24`;
      for (let y = CANVAS_HEIGHT - 60; y < CANVAS_HEIGHT; y += 15) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_WIDTH, y);
        ctx.stroke();
      }

      const grad = ctx.createLinearGradient(0, CANVAS_HEIGHT - 120, 0, CANVAS_HEIGHT - 60);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `${zoneAccent}20`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, CANVAS_HEIGHT - 120, CANVAS_WIDTH, 60);

      if (r.level === 2) {
        ctx.fillStyle = `${zoneAccent}18`;
        for (let x = r.bgOffset; x < CANVAS_WIDTH; x += 150) {
          ctx.fillRect(x, 35, 3, 110);
          ctx.fillRect(x + 24, 55, 2, 80);
        }
        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = `${zoneAccent}99`;
        ctx.fillText('LIVE FEED  •  NOISE ≠ SIGNAL  •  $ANSEM', 18, 24);
      } else if (r.level === 3) {
        for (let x = (r.bgOffset * 1.5) % 90; x < CANVAS_WIDTH; x += 90) {
          const candleHeight = 24 + ((Math.floor(x) * 7) % 56);
          ctx.strokeStyle = `${Math.floor(x) % 2 ? '#34d399' : '#fb7185'}55`;
          ctx.strokeRect(x, CANVAS_HEIGHT - 68 - candleHeight, 12, candleHeight);
          ctx.fillStyle = `${Math.floor(x) % 2 ? '#34d399' : '#fb7185'}55`;
          ctx.fillRect(x + 4, CANVAS_HEIGHT - 74 - candleHeight, 4, candleHeight + 10);
        }
      } else if (r.level === 4) {
        ctx.strokeStyle = `${zoneAccent}20`;
        for (let x = r.bgOffset; x < CANVAS_WIDTH; x += 125) {
          const buildingHeight = 48 + ((Math.floor(x) * 13) % 90);
          ctx.strokeRect(x, CANVAS_HEIGHT - 60 - buildingHeight, 48, buildingHeight);
          for (let y = CANVAS_HEIGHT - 48 - buildingHeight; y < CANVAS_HEIGHT - 68; y += 18) {
            ctx.fillStyle = `${zoneAccent}35`;
            ctx.fillRect(x + 10, y, 4, 4);
            ctx.fillRect(x + 29, y, 4, 4);
          }
        }
      } else if (r.level >= 5) {
        ctx.fillStyle = '#ffffff88';
        for (let i = 0; i < 36; i++) {
          const x = (i * 97 + r.bgOffset * (0.25 + (i % 3) * 0.1) + CANVAS_WIDTH) % CANVAS_WIDTH;
          const y = 22 + ((i * 43) % 230);
          ctx.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
        }
        const planet = ctx.createRadialGradient(690, 92, 3, 690, 92, 52);
        planet.addColorStop(0, '#fda4af88');
        planet.addColorStop(1, '#fb718500');
        ctx.fillStyle = planet;
        ctx.beginPath();
        ctx.arc(690, 92, 52, 0, Math.PI * 2);
        ctx.fill();
        if (r.level === 6) {
          ctx.fillStyle = `${zoneAccent}18`;
          for (let x = r.bgOffset; x < CANVAS_WIDTH; x += 150) {
            ctx.fillRect(x, 35, 3, 110);
          }
        }
        ctx.save();
        ctx.shadowColor = zoneAccent;
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = zoneAccent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(665, 252, 76, 52, 9);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(703, 278, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = zoneAccent;
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LP VAULT', 703, 320);
        ctx.restore();
      }

      ctx.strokeStyle = zoneAccent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_HEIGHT - 60);
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT - 60);
      ctx.stroke();

      if (gameState === 'playing') {
        r.godBullMode = r.level >= 5;
        const baseSpeed = 6.5 + (r.level - 1) * 1.5 + (r.level >= 5 ? 1.5 : 0) +
          Math.min(1.5, r.coins * 0.02) +
          (r.level === 6 ? Math.floor(r.frameCount / 1000) * 0.25 : 0);
        r.speed = Math.min(
          26,
          baseSpeed * ((r.activeUpgrades.speedBoost ?? 0) > now ? 1.8 : 1),
        );

        // Apply Player Physics
        const gravityFlipped = r.level === 4 && r.frameCount < r.gravityFlipUntil;
        r.playerY += r.playerVelocityY;
        const jetpackGravity = (r.activeUpgrades.jetpack ?? 0) > now && r.isJumping
          ? 0.7
          : 1;
        r.playerVelocityY += (gravityFlipped ? -GRAVITY : GRAVITY) * jetpackGravity;

        // Ground constraint
        const groundY = CANVAS_HEIGHT - 110; // offset for player height (50px)
        if (gravityFlipped && r.playerY <= 45) {
          r.playerY = 45;
          r.playerVelocityY = 0;
          r.isJumping = false;
          r.doubleJumpsLeft = 2;
        } else if (!gravityFlipped && r.playerY >= groundY) {
          r.playerY = groundY;
          r.playerVelocityY = 0;
          r.isJumping = false;
          r.doubleJumpsLeft = 2;
        }

        // Maintain God Bull Trail
        if (r.godBullMode) {
          r.trail.push({ y: r.playerY, opacity: 1.0 });
          if (r.trail.length > 8) r.trail.shift();
        } else {
          r.trail = [];
        }

        // Spawning obstacles & collectibles
        if (
          !r.stageBossSpawned &&
          r.score - r.levelStartScore >= zone.bossAt &&
          r.obstacles.length === 0
        ) {
          r.stageBossSpawned = true;
          if (r.level === 4) r.gravityFlipUntil = r.frameCount + 150;
          r.obstacles.push({
            x: CANVAS_WIDTH + 50,
            y: CANVAS_HEIGHT - 98,
            width: 48,
            height: 34,
            type: 'boss',
            label: zone.boss,
            passed: false,
          });
        } else if (
          (r.score - r.levelStartScore < zone.bossAt ||
            (r.stageBossSpawned && !r.obstacles.some((obstacle) => obstacle.type === 'boss'))) &&
          r.frameCount - r.lastSpawnTime > Math.max(52, 118 - r.speed * 5)
        ) {
          const rand = Math.random();
          const hazardChance = Math.min(0.55, 0.38 + (r.level - 1) * 0.035);
          if (rand < hazardChance) {
            const hazard = zone.hazards[Math.floor(Math.random() * zone.hazards.length)];
            r.obstacles.push({
              x: CANVAS_WIDTH + 50,
              y: hazard.type === 'candle' ? CANVAS_HEIGHT - 120 : CANVAS_HEIGHT - 95,
              width: hazard.type === 'candle' ? 30 : 40,
              height: hazard.type === 'candle' ? 60 : 35,
              type: hazard.type,
              label: hazard.label,
              passed: false,
            });
          } else if (r.level === 3 && rand < hazardChance + 0.12) {
            r.obstacles.push({
              x: CANVAS_WIDTH + 50,
              y: CANVAS_HEIGHT - 180 - Math.random() * 65,
              width: 76,
              height: 12,
              type: 'platform',
              label: 'GREEN CANDLE',
              passed: false,
              bornFrame: r.frameCount,
            });
          } else {
            const upgradeDrop = Math.random() < 0.18;
            if (upgradeDrop) {
              const availableUpgrades = UPGRADE_OPTIONS.filter(
                (upgrade) => upgrade.id !== 'energyBoost' || r.lives < 3,
              );
              const upgrade = availableUpgrades[Math.floor(Math.random() * availableUpgrades.length)];
              r.collectibles.push({
                x: CANVAS_WIDTH + 50,
                y: CANVAS_HEIGHT - 110 - Math.random() * 110,
                width: 34,
                height: 34,
                type: 'upgrade',
                label: upgrade.label,
                collected: false,
                pulseOffset: Math.random() * Math.PI * 2,
                upgradeId: upgrade.id,
              });
            } else {
              const collectType = Math.random() > 0.01 ? 'coin' : 'meme';
              const coinY = CANVAS_HEIGHT - 110 - Math.random() * 110;
              const coinCount = collectType === 'coin'
                ? 7 + Math.floor((r.level - 1) / 2)
                : 1;
              const formation = Math.floor(Math.random() * 4);
              for (let coin = 0; coin < coinCount; coin++) {
                const progress = coin / Math.max(1, coinCount - 1);
                const offsetY = formation === 0
                  ? 0
                  : formation === 1
                    ? Math.sin(coin * 0.9) * 20
                    : formation === 2
                      ? -Math.sin(progress * Math.PI) * 42
                      : (progress - 0.5) * 44;
                r.collectibles.push({
                  x: CANVAS_WIDTH + 50 + coin * 30,
                  y: coinY + offsetY,
                  width: 25,
                  height: 25,
                  type: collectType,
                  label: collectType === 'coin'
                    ? zone.collectibles[0]
                    : zone.collectibles[1],
                  collected: false,
                  pulseOffset: Math.random() * Math.PI * 2,
                });
              }
            }
          }
          r.lastSpawnTime = r.frameCount;
        }

        if (r.laserCooldown > 0) r.laserCooldown--;
        if ((r.activeUpgrades.laserEyes ?? 0) > now && r.laserCooldown === 0) {
          const target = r.obstacles.find((obstacle) =>
            obstacle.type !== 'boss' && obstacle.x > 145 && obstacle.x < 520,
          );
          if (target) {
            ctx.save();
            ctx.strokeStyle = '#67e8f9';
            ctx.shadowColor = '#67e8f9';
            ctx.shadowBlur = 18;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(145, r.playerY + 25);
            ctx.lineTo(target.x + target.width / 2, target.y + target.height / 2);
            ctx.stroke();
            ctx.restore();
            target.x = -100;
            r.laserCooldown = 120;
          }
        }

        // Update & Render Obstacles
        for (let i = r.obstacles.length - 1; i >= 0; i--) {
          const obs = r.obstacles[i];
          obs.x -= r.speed;

          // Draw Obstacle
          ctx.save();
          if (obs.type === 'platform') {
            const candleIsRed = r.frameCount - (obs.bornFrame ?? r.frameCount) > 105;
            ctx.shadowColor = candleIsRed ? '#fb7185' : '#34d399';
            ctx.shadowBlur = 10;
            ctx.fillStyle = candleIsRed ? '#fb7185' : '#34d399';
            ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
            ctx.shadowBlur = 0;
            ctx.fillStyle = candleIsRed ? '#881337' : '#064e3b';
            ctx.fillRect(obs.x + 4, obs.y + 3, obs.width - 8, 3);
          } else if (obs.type === 'boss') {
            const pulse = 0.65 + Math.sin(r.frameCount * 0.12) * 0.25;
            ctx.shadowColor = '#fb7185';
            ctx.shadowBlur = 10;
            ctx.fillStyle = `rgba(127, 29, 29, ${pulse})`;
            ctx.beginPath();
            ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 9);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#f87171';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#fee2e2';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('FUD', obs.x + obs.width / 2, obs.y + 15);
            ctx.font = 'bold 6px monospace';
            ctx.fillStyle = '#fda4af';
            ctx.fillText('RUG PULL', obs.x + obs.width / 2, obs.y + 26);
          } else if (obs.type === 'bear') {
            // Draw Bear face (Red savage look)
            ctx.fillStyle = '#ef4444'; // Red-500
            ctx.beginPath();
            ctx.arc(obs.x + obs.width / 2, obs.y + obs.height / 2, obs.width / 2, 0, Math.PI * 2);
            ctx.fill();

            // Bear ears
            ctx.beginPath();
            ctx.arc(obs.x + 8, obs.y + 6, 8, 0, Math.PI * 2);
            ctx.arc(obs.x + obs.width - 8, obs.y + 6, 8, 0, Math.PI * 2);
            ctx.fill();

            // Bear Eyes (Angry)
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(obs.x + 10, obs.y + 12, 4, 4);
            ctx.fillRect(obs.x + obs.width - 14, obs.y + 12, 4, 4);

            // Red glow outline
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
            ctx.lineWidth = 2;
            ctx.stroke();
          } else if (obs.type === 'rug') {
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 8;
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.moveTo(obs.x + obs.width / 2, obs.y);
            ctx.lineTo(obs.x + obs.width - 5, obs.y + obs.height - 9);
            ctx.lineTo(obs.x + obs.width / 2, obs.y + obs.height - 15);
            ctx.lineTo(obs.x + 5, obs.y + obs.height - 9);
            ctx.closePath();
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(obs.x + obs.width / 2 - 2, obs.y + obs.height - 12, 4, 10);
            ctx.fillRect(obs.x + obs.width / 2 - 7, obs.y + obs.height - 4, 14, 3);
          } else {
            // RED CANDLE candlestick
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            // Wick
            ctx.beginPath();
            ctx.moveTo(obs.x + obs.width / 2, obs.y);
            ctx.lineTo(obs.x + obs.width / 2, obs.y + obs.height);
            ctx.stroke();
            // Candle Body
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(obs.x + 4, obs.y + 10, obs.width - 8, obs.height - 20);
          }

          // Render Label (Hype meme fonts)
          ctx.fillStyle = obs.type === 'boss' ? '#fecaca' : '#ffffff';
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(obs.label, obs.x + obs.width / 2, obs.y - 6);
          ctx.restore();

          // Collision check: Player box = x: 100, y: r.playerY, w: 50, h: 50
          const px = 100;
          const py = r.playerY;
          const pw = 50;
          const ph = 50;

          if (
            obs.type === 'platform' &&
            r.frameCount - (obs.bornFrame ?? r.frameCount) <= 105 &&
            r.playerVelocityY >= 0 &&
            px + pw > obs.x &&
            px < obs.x + obs.width &&
            py + ph <= obs.y + 8 &&
            py + ph + r.playerVelocityY >= obs.y
          ) {
            r.playerY = obs.y - ph;
            r.playerVelocityY = 0;
            r.isJumping = false;
            r.doubleJumpsLeft = 2;
          }

          if (
            obs.type !== 'platform' &&
            px < obs.x + obs.width &&
            px + pw > obs.x &&
            py < obs.y + obs.height &&
            py + ph > obs.y &&
            r.frameCount >= r.invulnerableUntil &&
            !obs.protectedHit
          ) {
            obs.protectedHit = true;
            r.invulnerableUntil = r.frameCount + 90;
            if ((r.activeUpgrades.shield ?? 0) > now) {
              r.activeUpgrades.shield = now;
              setActivePowerups((current) => current.filter((powerup) => powerup.id !== 'shield'));
              for (let particle = 0; particle < 12; particle++) {
                r.particles.push({
                  x: px + pw / 2,
                  y: py + ph / 2,
                  vx: (Math.random() - 0.5) * 8,
                  vy: (Math.random() - 0.5) * 8,
                  size: 3 + Math.random() * 3,
                  color: '#67e8f9',
                  alpha: 1,
                  decay: 0.04,
                });
              }
            } else {
              r.lives--;
              setLives(r.lives);
              r.playerY = CANVAS_HEIGHT - 110;
              r.playerVelocityY = 0;
              r.isJumping = false;
              r.doubleJumpsLeft = 2;
              if (r.lives <= 0) {
                finishRun();
                return;
              }
            }
          }

          if (obs.x + obs.width < px && !obs.passed) {
            obs.passed = true;
            r.score += obs.type === 'boss' ? 250 : 50;
            setScore(r.score);
            if (obs.type === 'boss') {
              if (r.level === 5) {
                r.bossDefeated = true;
                r.level = 6;
                r.levelStartScore = r.score;
                r.stageBossSpawned = true;
                setLevel(6);
                unlockSupercycle();
                showAchievementPopup('SUPERCYCLE UNLOCKED · CT RUNS WITH ANSEM & THE BULL');
              }
            }
          }

          // Remove offscreen
          if (obs.x < -80) {
            r.obstacles.splice(i, 1);
          }
        }

        // Update & Render Collectibles
        for (let i = r.collectibles.length - 1; i >= 0; i--) {
          const col = r.collectibles[i];
          col.x -= r.speed;

          // Float animation
          const pulseY = Math.sin(r.frameCount * 0.1 + col.pulseOffset) * 4;
          if (col.type === 'coin' && (r.activeUpgrades.magnet ?? 0) > now) {
            const targetX = 125;
            const targetY = r.playerY + 25;
            const dx = targetX - (col.x + col.width / 2);
            const dy = targetY - (col.y + col.height / 2);
            const magnetRange = 190;
            if (Math.hypot(dx, dy) < magnetRange) {
              const pull = 0.12;
              col.x += dx * pull;
              col.y += dy * pull;
            }
          }

          // Draw Collectible
          ctx.save();
          if (col.type === 'coin') {
            const coinX = col.x + col.width / 2;
            const coinY = col.y + col.height / 2 + pulseY;
            const coinRadius = col.width / 2;
            const spin = Math.max(0.22, Math.abs(Math.cos(r.frameCount * 0.12 + col.pulseOffset)));
            const coinGradient = ctx.createLinearGradient(
              col.x,
              coinY - coinRadius,
              col.x + col.width,
              coinY + coinRadius,
            );
            coinGradient.addColorStop(0, '#fff3a3');
            coinGradient.addColorStop(0.32, '#facc15');
            coinGradient.addColorStop(0.68, '#e99a08');
            coinGradient.addColorStop(1, '#fff0a0');
            ctx.fillStyle = coinGradient;
            ctx.strokeStyle = '#fff3bd';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(coinX, coinY, coinRadius * spin, coinRadius, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = '#a16207';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(coinX, coinY, coinRadius * 0.63 * spin, coinRadius * 0.63, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#fff8d6';
            ctx.beginPath();
            ctx.ellipse(
              coinX - coinRadius * 0.28 * spin,
              coinY - coinRadius * 0.3,
              Math.max(1, coinRadius * 0.12 * spin),
              coinRadius * 0.32,
              0,
              0,
              Math.PI * 2,
            );
            ctx.fill();
          } else if (col.type === 'upgrade') {
            const glow = 0.65 + Math.sin(r.frameCount * 0.14 + col.pulseOffset) * 0.2;
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 8 + glow * 8;
            if (col.upgradeId) {
              drawPowerupIcon(ctx, col.upgradeId, col.x + col.width / 2, col.y + col.height / 2 + pulseY);
            }
            ctx.shadowBlur = 0;
          } else {
            // Meme item (WIF pink hat on a green frog look)
            ctx.fillStyle = '#22c55e'; // Pepe Green
            ctx.beginPath();
            ctx.arc(col.x + col.width / 2, col.y + col.height / 2 + pulseY, col.width / 2.5, 0, Math.PI * 2);
            ctx.fill();

            // Pink Beanie Hat
            ctx.fillStyle = '#ec4899'; // Pink-500
            ctx.fillRect(col.x + 2, col.y - 1 + pulseY, col.width - 4, 6);
            ctx.beginPath();
            ctx.arc(col.x + col.width / 2, col.y - 1 + pulseY, 6, Math.PI, 0);
            ctx.fill();
          }
          if (col.type !== 'coin') {
            ctx.save();
            ctx.fillStyle = col.type === 'upgrade' ? '#f5d0fe' : '#fbcfe8';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(col.label, col.x + col.width / 2, col.y - 5 + pulseY);
            ctx.restore();
          }
          ctx.restore();

          // Collision check
          const px = 100;
          const py = r.playerY;
          const pw = 50;
          const ph = 50;

          if (
            px < col.x + col.width &&
            px + pw > col.x &&
            py < col.y + col.height &&
            py + ph > col.y
          ) {
            // Collect!
            if (soundOn) audio.playCoin();
            if (col.type === 'upgrade' && col.upgradeId) {
              const upgrade = UPGRADE_OPTIONS.find((option) => option.id === col.upgradeId);
              if (upgrade) {
                if (upgrade.id === 'energyBoost') {
                  r.lives = Math.min(3, r.lives + 1);
                  setLives(r.lives);
                  showAchievementPopup(`ENERGY RESTORED · ${r.lives} ${r.lives === 1 ? 'LIFE' : 'LIVES'}`);
                } else {
                  const expiresAt = Date.now() + upgrade.duration * 1000;
                  const isCoinMultiplier = upgrade.id.startsWith('coinMultiplier');
                  if (isCoinMultiplier) {
                    for (const multiplierId of [
                      'coinMultiplier2x',
                      'coinMultiplier4x',
                      'coinMultiplier8x',
                    ] as const) {
                      delete r.activeUpgrades[multiplierId];
                    }
                  }
                  r.activeUpgrades[upgrade.id] = expiresAt;
                  setActivePowerups((current) => [
                    ...current.filter((active) => active.id !== upgrade.id && (
                      !isCoinMultiplier || !active.id.startsWith('coinMultiplier')
                    )),
                    {
                      id: upgrade.id,
                      name: upgrade.name,
                      expiresAt,
                      remainingSeconds: upgrade.duration,
                    },
                  ]);
                  showAchievementPopup(`${upgrade.name.toUpperCase()} · ${upgrade.duration}s`);
                }
              }
            } else if (col.type === 'coin') {
              const coinMultiplier = ([
                ['coinMultiplier8x', 8],
                ['coinMultiplier4x', 4],
                ['coinMultiplier2x', 2],
              ] as const).find(([upgradeId]) => (r.activeUpgrades[upgradeId] ?? 0) > Date.now())?.[1] ?? 1;
              r.coins += coinMultiplier;
            }
            r.score += r.godBullMode ? 500 : 250;
            setCoinsCollected(r.coins);

            // Spawn Particles
            for (let p = 0; p < 8; p++) {
              r.particles.push({
                x: col.x + col.width / 2,
                y: col.y + col.height / 2,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                size: Math.random() * 3 + 2,
                color: col.type === 'coin' ? '#fbbf24' : '#ec4899',
                alpha: 1.0,
                decay: 0.03 + Math.random() * 0.02,
              });
            }

            r.collectibles.splice(i, 1);
          } else if (col.x < -40) {
            r.collectibles.splice(i, 1);
          }
        }

        // Update & Render Particles
        for (let i = r.particles.length - 1; i >= 0; i--) {
          const p = r.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= p.decay;

          if (p.alpha <= 0) {
            r.particles.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // --- Render Player (The Athletic Man & Spirit Bull Spirit Guide) ---
      const px = 100;
      const py = r.playerY;

      if (gameState === 'playing' && (r.activeUpgrades.shield ?? 0) > now) {
        ctx.save();
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.9)';
        ctx.fillStyle = 'rgba(34, 211, 238, 0.09)';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + 64, py + 23, 78, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      if (gameState === 'playing' && r.frameCount < r.invulnerableUntil) {
        ctx.globalAlpha = Math.floor(r.frameCount / 6) % 2 === 0 ? 0.2 : 1;
      }

      if (gameState === 'playing' && r.level === 6) {
        const crowdColors = [
          { skin: '#9a6245', shirt: '#2563eb', pants: '#172554', hair: '#171717' },
          { skin: '#e0ac83', shirt: '#16a34a', pants: '#292524', hair: '#422006' },
          { skin: '#75452f', shirt: '#9333ea', pants: '#1e293b', hair: '#09090b' },
          { skin: '#c98e69', shirt: '#ea580c', pants: '#334155', hair: '#292524' },
          { skin: '#a66b4b', shirt: '#0891b2', pants: '#27272a', hair: '#18181b' },
        ];
        for (let follower = 0; follower < crowdColors.length; follower++) {
          const x = 14 + follower * 18;
          const y = py + 25 + Math.sin(r.frameCount * 0.45 + follower * 0.25) * (r.isJumping ? 1 : 1.5);
          const stride = Math.sin(r.frameCount * 0.22 + follower * 0.35);
          const person = crowdColors[follower];
          ctx.save();
          ctx.globalAlpha = 0.82;
          ctx.translate(x, y);
          ctx.scale(0.72, 0.72);
          ctx.lineCap = 'round';

          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.ellipse(0, 20, 9, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = person.pants;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-2, 5);
          ctx.lineTo(-3 + stride * 4, 15);
          ctx.lineTo(-5 + stride * 5, 19);
          ctx.moveTo(2, 5);
          ctx.lineTo(3 - stride * 4, 15);
          ctx.lineTo(5 - stride * 5, 19);
          ctx.stroke();

          ctx.strokeStyle = person.shirt;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-4, -5);
          ctx.lineTo(-7 - stride * 3, 1);
          ctx.lineTo(-5 - stride * 4, 5);
          ctx.moveTo(4, -5);
          ctx.lineTo(7 + stride * 3, 1);
          ctx.lineTo(5 + stride * 4, 5);
          ctx.stroke();

          ctx.fillStyle = person.shirt;
          ctx.beginPath();
          ctx.roundRect(-5, -8, 10, 15, 3);
          ctx.fill();
          ctx.fillStyle = `${person.skin}`;
          ctx.beginPath();
          ctx.arc(0, -14, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = person.hair;
          ctx.beginPath();
          ctx.arc(-1, -17, 4.5, Math.PI, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(1, -15, 1.5, 1);
          ctx.fillStyle = '#111827';
          ctx.fillRect(2, -15, 0.8, 1);

          ctx.fillStyle = 'rgba(9, 9, 11, 0.9)';
          ctx.strokeStyle = person.shirt;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(-9, -29, 18, 9, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 7px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('CT', 0, -24.5);

          ctx.fillStyle = person.shirt;
          ctx.beginPath();
          ctx.arc(-6 - stride * 3, 2, 1.5, 0, Math.PI * 2);
          ctx.arc(6 + stride * 3, 2, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw God Mode Trail Effects
      if (r.godBullMode) {
        r.trail.forEach((tState, index) => {
          const alpha = (index / r.trail.length) * 0.25;
          ctx.save();
          ctx.globalAlpha = alpha;
          // Soft golden-red silhouette behind
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(px + 10 - (r.trail.length - index) * 4, tState.y + 5, 30, 45);
          ctx.restore();
        });
      }

      // Animate running cycle (arm pump, leg scissor swing)
      const runCycle = r.frameCount * 0.22;
      const legSwing = Math.sin(runCycle);
      const armSwing = Math.cos(runCycle);

      // --- 1. Draw Athletic Black Man Character ---
      ctx.save();
      
      // Slight bounce on ground or tilt when jumping
      let angle = 0;
      let bounceY = 0;
      if (gameState === 'playing' && !r.isJumping) {
        bounceY = Math.sin(r.frameCount * 0.45) * 2.5;
      } else if (r.isJumping) {
        angle = Math.min(Math.PI / 10, r.playerVelocityY * 0.04);
      }

      ctx.translate(px + 20, py + 25 + bounceY);
      ctx.rotate(angle);

      // Helper for glowing fire trail spots
      const drawFireTrailDot = (fx: number, fy: number, size: number) => {
        const gradient = ctx.createRadialGradient(fx, fy, 0, fx, fy, size);
        gradient.addColorStop(0, 'rgba(239, 68, 68, 0.95)');  // red-500
        gradient.addColorStop(0.4, 'rgba(245, 158, 11, 0.8)'); // orange-500
        gradient.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(fx, fy, size, 0, Math.PI * 2);
        ctx.fill();
      };

      // Spawn persistent ambient flame trail particles into the engine particle list
      if (gameState === 'playing' && r.frameCount % 2 === 0) {
        // Back of shoes
        const shoeOffsetLeg = legSwing > 0 ? 1 : 2;
        r.particles.push({
          x: px + 20 + (legSwing * 6),
          y: py + 45 + (r.isJumping ? 4 : 0),
          vx: -r.speed * 0.4 - Math.random() * 2,
          vy: (Math.random() - 0.5) * 1.5,
          size: Math.random() * 5 + 3,
          color: Math.random() > 0.4 ? '#ef4444' : '#f59e0b',
          alpha: 0.85,
          decay: 0.04 + Math.random() * 0.02
        });
      }

      // ARM BACK (Arm 2)
      ctx.save();
      ctx.translate(-2, -6);
      ctx.rotate(-armSwing * 0.6);
      // Darker sleeve (back arm)
      ctx.fillStyle = '#111113'; 
      ctx.fillRect(-2.5, 0, 5, 10);
      // Darker forearm
      ctx.fillStyle = '#4a2c11';
      ctx.fillRect(-2, 8, 4, 6);
      // Glow on back wrist
      drawFireTrailDot(0, 10, 5);
      ctx.restore();

      // LEG BACK (Leg 2)
      ctx.save();
      ctx.translate(0, 8);
      ctx.rotate(-legSwing * 0.7);
      // Darker black cargo pants leg
      ctx.fillStyle = '#111113';
      ctx.fillRect(-3.5, 0, 7, 11);
      // Darker calf
      ctx.fillRect(-2.5, 10, 5, 7);
      // Dark red sneaker
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(-2.5, 15, 7, 4);
      ctx.fillStyle = '#94a3b8'; // Grey sole
      ctx.fillRect(-2.5, 18, 8, 1.5);
      // Small foot spark
      drawFireTrailDot(0, 17, 5);
      ctx.restore();

      // TORSO / HOODIE (Athletic black & red streetwear hoodie)
      ctx.fillStyle = '#18181b'; // Black hoodie base
      ctx.fillRect(-8, -10, 16, 20);
      
      // Red hood rim (rolled back/resting)
      ctx.fillStyle = '#ef4444'; 
      ctx.beginPath();
      ctx.arc(-3, -10, 5, 0, Math.PI * 2);
      ctx.arc(3, -10, 5, 0, Math.PI * 2);
      ctx.fill();

      // Red central stripe / athletic zip details
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-1.5, -6, 3, 14);

      // Hoodie drawstring cords (dangling/swinging)
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-3, -5);
      ctx.lineTo(-3 + Math.sin(runCycle) * 1.5, 3);
      ctx.moveTo(3, -5);
      ctx.lineTo(3 + Math.cos(runCycle) * 1.5, 3);
      ctx.stroke();

      // Cartoon Ansem head
      ctx.save();
      const headBob = Math.sin(runCycle * 2) * 0.45;
      ctx.translate(0, headBob);

      const faceGradient = ctx.createLinearGradient(-7, -27, 7, -12);
      faceGradient.addColorStop(0, '#a66f51');
      faceGradient.addColorStop(0.42, '#87543b');
      faceGradient.addColorStop(0.8, '#68402e');
      faceGradient.addColorStop(1, '#472b21');
      ctx.fillStyle = faceGradient;
      ctx.strokeStyle = '#241711';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-7.1, -24);
      ctx.quadraticCurveTo(-7.6, -27, -5.8, -29);
      ctx.quadraticCurveTo(-3.2, -30.4, 0, -30.2);
      ctx.quadraticCurveTo(4.4, -30.4, 6.2, -28.2);
      ctx.quadraticCurveTo(7.8, -26, 7.1, -23);
      ctx.lineTo(6.6, -17.5);
      ctx.quadraticCurveTo(5.8, -12.4, 0, -11.5);
      ctx.quadraticCurveTo(-5.8, -12.4, -6.6, -17.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ears and warm cheek highlights
      ctx.fillStyle = '#75442f';
      ctx.beginPath();
      ctx.ellipse(-7.1, -19.5, 1.8, 2.8, -0.08, 0, Math.PI * 2);
      ctx.ellipse(7.1, -19.5, 1.8, 2.8, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#aa7357';
      ctx.beginPath();
      ctx.ellipse(-7, -19.5, 0.7, 1.5, 0, 0, Math.PI * 2);
      ctx.ellipse(7, -19.5, 0.7, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // High curly top and close faded sides from the reference
      ctx.fillStyle = '#100f11';
      ctx.strokeStyle = '#09090a';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(-7.1, -22.5);
      ctx.lineTo(-7.4, -27.8);
      ctx.quadraticCurveTo(-8.2, -29.1, -7.2, -30.1);
      ctx.lineTo(-7.1, -32.1);
      ctx.quadraticCurveTo(-6.8, -34, -4.8, -34);
      ctx.quadraticCurveTo(-3.8, -35, -2.4, -34.5);
      ctx.quadraticCurveTo(-0.7, -35.2, 0.6, -34.6);
      ctx.quadraticCurveTo(2.5, -35.1, 3.5, -34);
      ctx.quadraticCurveTo(6.4, -34.3, 6.9, -32.3);
      ctx.lineTo(7.2, -29.5);
      ctx.quadraticCurveTo(8.1, -27.6, 7.1, -25.7);
      ctx.lineTo(6.8, -22.5);
      ctx.quadraticCurveTo(5.9, -23.8, 5.2, -24.2);
      ctx.quadraticCurveTo(0, -22.7, -5.1, -24.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#29252b';
      for (const curl of [
        [-5.7, -32.1, 0.65], [-3.5, -33, 0.65], [-1.4, -33, 0.65],
        [0.8, -33, 0.65], [3, -32.7, 0.65], [5.1, -31.6, 0.65],
        [-5.6, -28.3, 0.55], [-3.2, -27.4, 0.5], [0, -27.2, 0.55],
        [3.2, -27.5, 0.5], [5.6, -28.4, 0.55],
      ]) {
        ctx.beginPath();
        ctx.arc(curl[0], curl[1], curl[2], 0, Math.PI * 2);
        ctx.fill();
      }

      // Brow ridge and detailed eyes
      ctx.strokeStyle = '#3a241c';
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5.3, -21.4);
      ctx.quadraticCurveTo(-3.8, -22.3, -2.1, -21.5);
      ctx.moveTo(2.1, -21.5);
      ctx.quadraticCurveTo(3.8, -22.3, 5.3, -21.4);
      ctx.stroke();
      ctx.fillStyle = '#d9b392';
      ctx.beginPath();
      ctx.ellipse(-3.7, -20.1, 1.45, 1, 0, 0, Math.PI * 2);
      ctx.ellipse(3.7, -20.1, 1.45, 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f1dfca';
      ctx.beginPath();
      ctx.ellipse(-3.7, -20.1, 1.05, 0.62, 0, 0, Math.PI * 2);
      ctx.ellipse(3.7, -20.1, 1.05, 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#241a17';
      ctx.beginPath();
      ctx.arc(-3.45, -20.1, 0.5, 0, Math.PI * 2);
      ctx.arc(3.95, -20.1, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3.25, -20.32, 0.18, 0, Math.PI * 2);
      ctx.arc(4.15, -20.32, 0.18, 0, Math.PI * 2);
      ctx.fill();

      // Nose bridge, tip, and nostrils
      ctx.strokeStyle = '#553222';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(0.1, -19.2);
      ctx.quadraticCurveTo(-0.1, -17.5, -0.9, -16.5);
      ctx.quadraticCurveTo(-0.9, -15.9, 0, -15.9);
      ctx.quadraticCurveTo(1.1, -15.8, 1.5, -16.3);
      ctx.stroke();
      ctx.fillStyle = '#482b20';
      ctx.beginPath();
      ctx.ellipse(-0.35, -16.1, 0.45, 0.22, 0, 0, Math.PI * 2);
      ctx.ellipse(1.05, -16.1, 0.4, 0.22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fine moustache, lips, and shaped chin goatee
      ctx.fillStyle = '#21191a';
      ctx.beginPath();
      ctx.moveTo(-3.3, -14.7);
      ctx.quadraticCurveTo(-1.6, -15.8, -0.2, -14.8);
      ctx.quadraticCurveTo(1.5, -15.8, 3.2, -14.7);
      ctx.quadraticCurveTo(2.8, -13.9, 1.3, -14.2);
      ctx.lineTo(0, -14.5);
      ctx.lineTo(-1.4, -14.2);
      ctx.fill();
      ctx.strokeStyle = '#3f2521';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(-1.6, -13.6);
      ctx.quadraticCurveTo(0, -13.1, 1.7, -13.6);
      ctx.stroke();
      ctx.fillStyle = '#1a1517';
      ctx.beginPath();
      ctx.moveTo(-2.2, -13);
      ctx.quadraticCurveTo(-1.3, -13.9, 0, -13.1);
      ctx.quadraticCurveTo(1.3, -13.9, 2.2, -13);
      ctx.lineTo(1.3, -11.8);
      ctx.quadraticCurveTo(0, -10.9, -1.3, -11.8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(222, 171, 130, 0.55)';
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      ctx.moveTo(-4.8, -16.2);
      ctx.lineTo(-4.2, -15.7);
      ctx.moveTo(4.8, -16.2);
      ctx.lineTo(4.2, -15.7);
      ctx.moveTo(-4.2, -12.8);
      ctx.quadraticCurveTo(0, -11.2, 4.2, -12.8);
      ctx.stroke();
      ctx.restore();

      // LEG FRONT (Leg 1 - detailed cargo pants with straps & cool red sneakers)
      ctx.save();
      ctx.translate(0, 8);
      ctx.rotate(legSwing * 0.7);
      // Black cargo pant leg
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-4, 0, 8, 11);
      // Red pocket/strap details
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-4.5, 3, 9, 2);
      // Lower calf
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-3, 10, 6, 7);
      // Hype red sneaker
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-3, 15, 8, 4.5);
      ctx.fillStyle = '#ffffff'; // crisp white sneaker sole
      ctx.fillRect(-3, 18.5, 9, 2);
      // Big fire burst under feet
      if (r.isJumping) {
        drawFireTrailDot(0, 19, 13);
      } else {
        drawFireTrailDot(0, 18, 7);
      }
      ctx.restore();

      // ARM FRONT (Arm 1 - streetwear hoodie sleeve with hand)
      ctx.save();
      ctx.translate(2, -6);
      ctx.rotate(armSwing * 0.6);
      // Sleeve
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-3, 0, 6, 10);
      // Red sleeve cuff
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-3, 8, 6, 2);
      // Athletic hand/fist
      ctx.fillStyle = '#5c3a21';
      ctx.beginPath();
      ctx.arc(0, 12, 3, 0, Math.PI * 2);
      ctx.fill();
      // Arm fire spark
      drawFireTrailDot(0, 11, 7);
      ctx.restore();

      ctx.restore();


      // --- 2. Draw Majestic Fiery Spirit Black Bull running ahead ---
      ctx.save();
      
      // Spirit bull floats slightly, breathing fire power forward
      const spiritFloatY = Math.sin(r.frameCount * 0.12) * 3 - 6;
      ctx.translate(px + 78, py + 14 + spiritFloatY);
      
      const bullScale = 1.15; // Slightly larger majestic build
      ctx.scale(bullScale, bullScale);

      // Spirit bull flame aura plumes trailing backwards
      for (let f = 0; f < 3; f++) {
        const flameX = -22 - f * 7;
        const flameY = Math.sin(r.frameCount * 0.25 + f) * 5;
        const fSize = 16 - f * 3;
        
        const fGrad = ctx.createRadialGradient(flameX, flameY, 0, flameX, flameY, fSize);
        fGrad.addColorStop(0, 'rgba(239, 68, 68, 0.85)'); // Red core
        fGrad.addColorStop(0.4, 'rgba(245, 158, 11, 0.7)'); // Orange mid
        fGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(flameX, flameY, fSize, 0, Math.PI * 2);
        ctx.fill();
      }

      // Spirit Bull Body / Muscular Torso & Flanks
      ctx.fillStyle = '#09090b'; // Powerful midnight black silhouette
      
      // Powerful back shoulder
      ctx.beginPath();
      ctx.arc(-14, 1, 9, 0, Math.PI * 2);
      // Giant powerful front chest hump
      ctx.arc(4, -3, 14, 0, Math.PI * 2);
      ctx.fill();

      // Smooth connective muscle tissue silhouette
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.quadraticCurveTo(0, -14, 15, -18);
      ctx.lineTo(24, -4);
      ctx.lineTo(10, 8);
      ctx.lineTo(-14, 8);
      ctx.closePath();
      ctx.fill();

      const bullHeadImage = bullHeadImageRef.current;
      if (bullHeadImage?.complete && bullHeadImage.naturalWidth > 0) {
        ctx.drawImage(bullHeadImage, 80, 110, 330, 300, -5, -44, 44, 40);
      }

      // Heavy charging hooves (galloping scissor movement)
      const bullLegSwing = Math.sin(r.frameCount * 0.24);

      // FRONT LEGS
      ctx.fillStyle = '#09090b';
      ctx.save();
      ctx.translate(8, 6);
      ctx.rotate(bullLegSwing * 0.45);
      ctx.fillRect(-2.5, 0, 5, 11);
      // Golden glowing hoof
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-2.5, 9, 5, 2.5);
      ctx.restore();

      ctx.save();
      ctx.translate(3, 6);
      ctx.rotate(-bullLegSwing * 0.45);
      ctx.fillStyle = '#040405'; // far side darker
      ctx.fillRect(-2, 0, 4, 10.5);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-2, 8.5, 4, 2.5);
      ctx.restore();

      // BACK LEGS
      ctx.save();
      ctx.translate(-10, 6);
      ctx.rotate(-bullLegSwing * 0.35);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-2.5, 0, 5, 11);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-2.5, 9, 5, 2.5);
      ctx.restore();

      ctx.save();
      ctx.translate(-13, 6);
      ctx.rotate(bullLegSwing * 0.35);
      ctx.fillStyle = '#040405';
      ctx.fillRect(-2, 0, 4, 10.5);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-2, 8.5, 4, 2.5);
      ctx.restore();

      ctx.restore();

      ctx.restore();

      // --- Draw Overhead Tags for Ansem & Black Bull ---
      if (gameState === 'playing') {
        // 1. Tag for Ansem
        ctx.save();
        ctx.fillStyle = 'rgba(9, 9, 11, 0.85)';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.2;
        ctx.font = '900 8px "JetBrains Mono", monospace';
        const tagText = 'ANSEM';
        const tagW = ctx.measureText(tagText).width + 8;
        const tagH = 13;
        const tagX = px + 20 - tagW / 2;
        const tagY = py - 30;
        
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(tagX, tagY, tagW, tagH, 3);
        } else {
          ctx.rect(tagX, tagY, tagW, tagH);
        }
        ctx.fill();
        ctx.stroke();
        
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tagText, px + 20, tagY + tagH / 2 + 0.5);
        ctx.restore();

        // 2. Tag for Black Bull
        ctx.save();
        ctx.fillStyle = 'rgba(9, 9, 11, 0.85)';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.2;
        ctx.font = '900 8px "JetBrains Mono", monospace';
        const bullTagText = 'THE BLACK BULL';
        const bullTagW = ctx.measureText(bullTagText).width + 8;
        const bullTagH = 13;
        const bullTagX = px + 78 - bullTagW / 2;
        const bullTagY = py + 14 + spiritFloatY - 78;

        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(bullTagX, bullTagY, bullTagW, bullTagH, 3);
        } else {
          ctx.rect(bullTagX, bullTagY, bullTagW, bullTagH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fbbf24';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bullTagText, px + 78, bullTagY + bullTagH / 2 + 0.5);
        ctx.restore();
      }

      // --- Draw God Bull Overlay Indicators ---
      if (gameState === 'playing' && r.godBullMode) {
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, CANVAS_WIDTH - 8, CANVAS_HEIGHT - 8);
        ctx.restore();
      }

      // Loop
      if (gameState === 'playing') {
        animId = requestAnimationFrame(render);
      }
    };

    if (gameState === 'playing') {
      animId = requestAnimationFrame(render);
    } else {
      // Idle/Over screen static drawing
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.15)';
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 20);

      // Draw stylized Man and Bull side-by-side in center of menu
      ctx.save();
      ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 25);

      // Back glow backing
      const centerGlow = ctx.createRadialGradient(0, -10, 20, 0, -10, 150);
      centerGlow.addColorStop(0, 'rgba(239, 68, 68, 0.15)'); // red-500
      centerGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)'); // orange-500
      centerGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = centerGlow;
      ctx.beginPath();
      ctx.arc(0, -10, 160, 0, Math.PI * 2);
      ctx.fill();

      // --- 1. Draw Stand-by Athletic Black Man (on the Left, x: -45) ---
      ctx.save();
      ctx.translate(-45, 0);
      ctx.scale(1.2, 1.2);

      // Torso / Hoodie
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-8, -10, 16, 20);
      // Red hoodie hood up
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -12, 7, Math.PI, 0);
      ctx.fill();
      // Red zipper trim
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-1.5, -6, 3, 14);

      // Head
      ctx.fillStyle = '#5c3a21'; // rich skin tone
      ctx.beginPath();
      ctx.arc(0, -18, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // Hair (Afro)
      ctx.fillStyle = '#050505';
      ctx.beginPath();
      ctx.arc(-5, -23, 4, 0, Math.PI * 2);
      ctx.arc(0, -25, 5, 0, Math.PI * 2);
      ctx.arc(5, -23, 4, 0, Math.PI * 2);
      ctx.arc(-2, -21, 4, 0, Math.PI * 2);
      ctx.arc(2, -21, 4, 0, Math.PI * 2);
      ctx.fill();

      // Beard
      ctx.beginPath();
      ctx.arc(2.5, -14, 2.5, 0, Math.PI * 2);
      ctx.arc(0, -13, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1.5, -19, 1.5, 1);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(2.5, -19, 0.8, 1);

      // Arms resting at side
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-11, -8, 3, 15); // arm left
      ctx.fillRect(8, -8, 3, 15);  // arm right
      // Hands
      ctx.fillStyle = '#5c3a21';
      ctx.beginPath();
      ctx.arc(-9.5, 8, 2, 0, Math.PI * 2);
      ctx.arc(9.5, 8, 2, 0, Math.PI * 2);
      ctx.fill();

      // Legs standing straight
      ctx.fillStyle = '#18181b'; // black cargo pants
      ctx.fillRect(-6, 10, 5, 14);
      ctx.fillRect(1, 10, 5, 14);
      // Red sneakers
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-7.5, 24, 6, 4);
      ctx.fillRect(1.5, 24, 6, 4);
      ctx.fillStyle = '#ffffff'; // white soles
      ctx.fillRect(-7.5, 27, 6.5, 1);
      ctx.fillRect(1.5, 27, 6.5, 1);

      ctx.restore();


      // --- 2. Draw Stand-by Fiery Spirit Black Bull (on the Right, x: 40) ---
      ctx.save();
      ctx.translate(40, -5);
      ctx.scale(1.3, 1.3);

      // Flame backing on bull
      const fGradStatic = ctx.createRadialGradient(-15, -5, 0, -15, -5, 25);
      fGradStatic.addColorStop(0, 'rgba(239, 68, 68, 0.8)');
      fGradStatic.addColorStop(0.5, 'rgba(245, 158, 11, 0.4)');
      fGradStatic.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fGradStatic;
      ctx.beginPath();
      ctx.arc(-15, -5, 25, 0, Math.PI * 2);
      ctx.fill();

      // Powerful shoulder and head
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(-12, 4, 8, 0, Math.PI * 2);
      ctx.arc(4, 0, 13, 0, Math.PI * 2);
      ctx.arc(15, -10, 9, 0, Math.PI * 2);
      ctx.fill();

      // Body connective tissue
      ctx.beginPath();
      ctx.moveTo(-12, -4);
      ctx.quadraticCurveTo(0, -10, 12, -14);
      ctx.lineTo(21, -2);
      ctx.lineTo(8, 9);
      ctx.lineTo(-12, 9);
      ctx.closePath();
      ctx.fill();

      // Snout
      ctx.fillStyle = '#020203';
      ctx.beginPath();
      ctx.ellipse(18, -8, 5, 4, Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      // Glowing Eyes
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(11, -12);
      ctx.lineTo(17, -10);
      ctx.lineTo(13, -8);
      ctx.closePath();
      ctx.fill();

      // Majestic Golden Horns
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(10, -16);
      ctx.quadraticCurveTo(7, -27, 1, -32);
      ctx.quadraticCurveTo(9, -24, 15, -17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Far horn
      ctx.save();
      ctx.translate(-2, -1);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(10, -16);
      ctx.quadraticCurveTo(7, -27, 1, -32);
      ctx.quadraticCurveTo(9, -24, 15, -17);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Legs standing straight
      ctx.fillStyle = '#09090b';
      ctx.fillRect(5, 8, 4, 12);
      ctx.fillRect(-10, 8, 4, 12);
      // Gold Hooves
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(5, 18, 4, 2);
      ctx.fillRect(-10, 18, 4, 2);

      ctx.restore();

      // --- Standby Name Tags ---
      // 1. Tag for Standby Ansem
      ctx.save();
      ctx.fillStyle = 'rgba(9, 9, 11, 0.85)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.2;
      ctx.font = '900 8.5px "JetBrains Mono", monospace';
      const standbyAnsemText = 'ANSEM';
      const sAnsemW = ctx.measureText(standbyAnsemText).width + 8;
      const sAnsemH = 13;
      const sAnsemX = -45 - sAnsemW / 2;
      const sAnsemY = -38;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(sAnsemX, sAnsemY, sAnsemW, sAnsemH, 3);
      } else {
        ctx.rect(sAnsemX, sAnsemY, sAnsemW, sAnsemH);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(standbyAnsemText, -45, sAnsemY + sAnsemH / 2 + 0.5);
      ctx.restore();

      // 2. Tag for Standby Black Bull
      ctx.save();
      ctx.fillStyle = 'rgba(9, 9, 11, 0.85)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.2;
      ctx.font = '900 8.5px "JetBrains Mono", monospace';
      const standbyBullText = 'THE BLACK BULL';
      const sBullW = ctx.measureText(standbyBullText).width + 8;
      const sBullH = 13;
      const sBullX = 40 - sBullW / 2;
      const sBullY = -52;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(sBullX, sBullY, sBullW, sBullH, 3);
      } else {
        ctx.rect(sBullX, sBullY, sBullW, sBullH);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(standbyBullText, 40, sBullY + sBullH / 2 + 0.5);
      ctx.restore();

      ctx.restore();
    }

    return () => cancelAnimationFrame(animId);
  }, [gameState, soundOn, profile, highScore]);

  // Export shareable PNG card
  const handleExportPNG = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background Gradient (Premium Hype Cyberpunk)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 630);
    bgGrad.addColorStop(0, '#09090b');
    bgGrad.addColorStop(1, '#020205');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 630);

    // Grid lines for game feel
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 1200; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 630);
      ctx.stroke();
    }
    for (let y = 0; y < 630; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1200, y);
      ctx.stroke();
    }

    // Border
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 12;
    ctx.strokeRect(15, 15, 1170, 600);

    // Inner glowing lines
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.strokeRect(25, 25, 1150, 580);

    // --- Header Branding ---
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SAVING THE TRENCHES', 60, 80);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px "Space Grotesk", sans-serif';
    ctx.fillText('ANSEM & THE BULL', 60, 140);

    // Support text
    ctx.fillStyle = '#a1a1aa';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText('COMMUNITY SCORECARD | @blknoiz06 $ANSEM', 60, 185);

    // --- Stats Rows ---
    // Player Name
    ctx.fillStyle = '#71717a';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('CHALLENGER:', 60, 260);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px "Space Grotesk", sans-serif';
    ctx.fillText(playerName.toUpperCase(), 60, 305);

    // Score Card
    ctx.fillStyle = '#71717a';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('FINAL SCORE:', 60, 370);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 80px "Space Grotesk", sans-serif';
    ctx.fillText(score.toString(), 60, 450);

    // Max Level
    ctx.fillStyle = '#71717a';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('MAX LEVEL ACHIEVED:', 60, 510);
    
    let levelText = 'LEVEL 1 (NORMAL)';
    if (level === 2) levelText = 'LEVEL 2 (HYPE MODE)';
    if (level === 3) levelText = 'LEVEL 3 (GOD BULL MODE)';
    ctx.fillStyle = level === 3 ? '#fbbf24' : '#e4e4e7';
    ctx.font = 'bold 28px "Space Grotesk", sans-serif';
    ctx.fillText(levelText, 60, 555);

    // --- Draw the supplied Black Bull emblem on the right ---
    ctx.save();
    ctx.translate(920, 315);

    const glow = ctx.createRadialGradient(0, 0, 40, 0, 0, 210);
    glow.addColorStop(0, 'rgba(34,197,94,0.2)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 250, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 170, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const downloadScorecard = () => {
      const link = document.createElement('a');
      link.download = `theblackbull_${score}_pts.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    const bullImage = new Image();
    bullImage.onload = () => {
      ctx.drawImage(bullImage, 750, 145, 340, 340);
      downloadScorecard();
    };
    bullImage.onerror = () => {
      console.error('Failed to load the Black Bull scorecard emblem.');
    };
    bullImage.src = '/black-bull-emblem.png';
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-8 px-4" id="minigame-container">
      <div className="text-center mb-6">
        <h2 className="text-3xl md:text-4xl font-display font-extrabold text-white tracking-tight">
          Ansem Saving the Trenches
        </h2>

        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-[11px] font-mono text-amber-400">
          <Hand className="w-3.5 h-3.5" />
          <span>Click to jump on PC or Tap the game secreen to jump on your phone</span>
        </div>
      </div>

      <div className="bg-zinc-950/80 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl" ref={containerRef}>
        {/* Game Stats Bar */}
        <div className="bg-zinc-900 px-6 py-4 flex flex-wrap items-center justify-between border-b border-zinc-800 gap-4">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-mono text-zinc-400">High Score:</span>
              <span className="text-sm font-mono font-bold text-white">{highScore}</span>
            </div>
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500 animate-pulse" />
              <span className="text-xs font-mono text-zinc-400">Coins:</span>
              <span className="text-sm font-mono font-bold text-amber-400">{coinsCollected}</span>
            </div>
            <div className="flex items-center gap-2 border-l border-zinc-850 pl-4">
              <span className="text-xs font-mono text-zinc-400">Conviction:</span>
              <span className="text-sm font-mono font-extrabold text-white">{score}</span>
            </div>
            <div className="flex items-center gap-2 border-l border-zinc-850 pl-4">
              <span className="text-xs font-mono text-zinc-400">Level:</span>
              <span className="text-sm font-mono font-bold" style={{ color: LEVELS[level - 1].accent }}>
                {level} · {LEVELS[level - 1].name}
              </span>
            </div>
            {gameState === 'playing' && (
              <div className="flex items-center gap-1.5 border-l border-zinc-850 pl-4" aria-label={`${lives} lives remaining`}>
                <span className="mr-1 text-[10px] font-mono text-zinc-400">LIVES</span>
                {[0, 1, 2].map((life) => (
                  <Heart
                    key={life}
                    className={`h-4 w-4 ${life < lives ? 'fill-rose-500 text-rose-500' : 'text-zinc-700'}`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundOn(!soundOn)}
              className="p-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors"
              title={soundOn ? 'Mute Sounds' : 'Unmute Sounds'}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={toggleMusic}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-colors flex items-center gap-1.5 ${
                musicOn ? 'bg-amber-500 text-black' : 'bg-zinc-800 text-white hover:bg-zinc-700'
              }`}
            >
              Music: {musicOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Canvas & Overlay Stage */}
        <div className="relative w-full aspect-[2/1] min-h-[220px] bg-black select-none sm:min-h-0">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onPointerDown={gameState === 'playing' ? (event) => {
              event.preventDefault();
              jump();
            } : undefined}
            className="w-full h-full block cursor-pointer touch-none"
            aria-label="Black Bull arcade. Tap or click to jump while playing."
          />

          {gameState === 'playing' && achievementPopup && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 rounded-xl border border-amber-300/60 bg-black/85 px-5 py-3 text-center font-mono text-xs font-black text-amber-200 shadow-[0_0_30px_rgba(251,191,36,0.3)] sm:top-8 sm:px-8 sm:py-4 sm:text-base"
            >
              {achievementPopup}
            </div>
          )}

          {/* Idle screen overlay */}
          {gameState === 'idle' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 p-3 text-center backdrop-blur-sm sm:p-6">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full max-w-md space-y-3 sm:space-y-5"
              >
                <h3 className="font-display text-xl font-black text-white sm:text-2xl">READY TO RUN?</h3>
                <p className="font-mono text-[10px] text-zinc-300 sm:text-xs">
                  Input your username and Click Play to Start The Trenches. <br/>Build Conviction and collect arcade $ANSEM to level-up <br/>You have three lives, when the third crash the run is over.
                  Tap or click to jump, tap or click again in the air for a double jump.
                </p>
                <div className="flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3">
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value.substring(0, 16))}
                    disabled={playerNameLocked}
                    placeholder="Enter Bull Tag"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-center font-mono text-sm text-white outline-none focus:border-amber-500/50 sm:w-auto"
                  />
                  <button
                    onClick={startGame}
                    disabled={!playerName.trim() && !playerNameLocked}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-black text-black shadow-[0_4px_15px_rgba(245,158,11,0.25)] transition-all hover:bg-amber-400 sm:w-auto"
                  >
                    <Play className="w-4 h-4 fill-black" />
                    PLAY NOW
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {/* Game Over screen overlay */}
          {gameState === 'gameover' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 p-3 text-center sm:p-6">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="max-w-md space-y-3 sm:space-y-5"
                role="status"
                aria-live="polite"
              >
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-amber-400 sm:text-xs">
                    RUN OVER · BAGGED {coinsCollected * COIN_VALUE} ARCADE $ANSEM
                  </p>
                  <h2 className="text-[clamp(1.7rem,6vw,3.25rem)] font-display font-black uppercase leading-[0.95] tracking-tight text-white">
                    You crashed.
                  </h2>
                  <p className="text-sm font-semibold leading-relaxed text-amber-300 sm:text-lg">
                    Ansem and Black Bull survived
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
                  <button
                    onClick={startGame}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-7 py-3 text-sm font-black text-black shadow-[0_4px_20px_rgba(245,158,11,0.3)] transition hover:scale-[1.02] hover:bg-amber-400 sm:w-auto"
                  >
                    <Play className="w-4 h-4 fill-black" />
                    RUN IT BACK
                  </button>
                </div>
              </motion.div>
            </div>
          )}

        </div>
        {gameState === 'playing' && activePowerups.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-zinc-800 bg-zinc-950/90 px-3 py-2">
            {activePowerups.map((powerup) => (
              <span
                key={powerup.id}
                className="rounded-full border border-fuchsia-400/40 bg-fuchsia-400/10 px-3 py-1 font-mono text-[10px] font-bold text-fuchsia-200"
              >
                {powerup.name.toUpperCase()} · {powerup.remainingSeconds}s
              </span>
            ))}
          </div>
        )}
        {gameState === 'playing' && (
          <div className="border-t border-zinc-800 bg-zinc-900/80 p-3 sm:hidden">
            <button
              type="button"
              onPointerDown={(event) => {
                event.preventDefault();
                jump();
              }}
              className="flex min-h-14 w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-amber-500 text-base font-black text-black active:scale-[0.98] active:bg-amber-400"
              aria-label="Jump"
            >
              <Hand className="h-5 w-5" />
              TAP TO JUMP
            </button>
            <p className="mt-2 text-center font-mono text-[10px] text-zinc-500">Tap again in the air to double jump</p>
          </div>
        )}
        {gameState !== 'playing' && (
          <div className="flex flex-col gap-3 border-t border-zinc-800 bg-zinc-950/90 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="font-mono text-[10px] text-zinc-400">
              Wallet: <span className="font-bold text-amber-300">{profile.coins.toLocaleString()}</span> in-game $ANSEM
              <span className="ml-2 text-zinc-600">· no token value</span>
            </div>
            <p className="font-mono text-[10px] text-zinc-500">Collect glowing upgrade drops during a run to activate temporary boosts.</p>
          </div>
        )}
      </div>
    </div>
  );
}
