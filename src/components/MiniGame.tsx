/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Volume2, VolumeX, Download, Trophy, Flame, Zap, Award, Hand } from 'lucide-react';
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
  type: 'bear' | 'rug' | 'candle';
  label: string;
  passed: boolean;
}

interface Collectible {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'coin' | 'meme';
  label: string;
  collected: boolean;
  pulseOffset: number;
}

interface MiniGameProps {
  onGameOver?: (score: number, coins: number, level: number, playerName: string) => void;
}

export default function MiniGame({ onGameOver }: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // UI States
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [score, setScore] = useState(0);
  const [coinsCollected, setCoinsCollected] = useState(0);
  const [level, setLevel] = useState(1);
  const [highScore, setHighScore] = useState(0);
  const [musicOn, setMusicOn] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [playerName, setPlayerName] = useState('ANSEM BULL');

  // Load High Score
  useEffect(() => {
    const saved = localStorage.getItem('theblackbull_highscore');
    if (saved) {
      setHighScore(parseInt(saved, 10));
    }
  }, []);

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
    godBullMode: false,
    trail: [] as { y: number; opacity: number }[],
  });

  const jump = () => {
    const r = gameRef.current;
    if (!r.isJumping) {
      r.playerVelocityY = JUMP_FORCE;
      r.isJumping = true;
      r.doubleJumpsLeft = 1;
      if (soundOn) audio.playJump();
    } else if (r.doubleJumpsLeft > 0) {
      r.playerVelocityY = JUMP_FORCE * 0.9;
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
    setGameState('playing');
    setScore(0);
    setCoinsCollected(0);
    setLevel(1);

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
      godBullMode: false,
      trail: [],
    };

    if (musicOn) {
      audio.stopBgm();
      audio.startBgm();
    }
  };

  const handleGameOver = () => {
    setGameState('gameover');
    if (soundOn) audio.playCrash();

    const currentScore = gameRef.current.score;
    const finalCoins = gameRef.current.coins;
    const finalLevel = gameRef.current.level;

    if (currentScore > highScore) {
      setHighScore(currentScore);
      localStorage.setItem('theblackbull_highscore', currentScore.toString());
    }

    if (onGameOver) {
      onGameOver(currentScore, finalCoins, finalLevel, playerName);
    }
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

      // Clear Canvas
      ctx.fillStyle = '#09090b'; // zinc-950
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // --- Background Drawing (Cyber Trench grid & mountains) ---
      r.bgOffset = (r.bgOffset - r.speed * 0.3) % 80;
      
      // Vertical grid lines
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.04)'; // Amber soft
      ctx.lineWidth = 1;
      for (let x = r.bgOffset; x < CANVAS_WIDTH; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
      }

      // Horizontal grid lines (3D depth-like floor grid)
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.08)';
      for (let y = CANVAS_HEIGHT - 60; y < CANVAS_HEIGHT; y += 15) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_WIDTH, y);
        ctx.stroke();
      }

      // Ambient Horizon glow
      const grad = ctx.createLinearGradient(0, CANVAS_HEIGHT - 120, 0, CANVAS_HEIGHT - 60);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0.05)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, CANVAS_HEIGHT - 120, CANVAS_WIDTH, 60);

      // Floor line
      ctx.strokeStyle = '#d97706'; // Amber-600
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_HEIGHT - 60);
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT - 60);
      ctx.stroke();

      if (gameState === 'playing') {
        r.frameCount++;

        // Increase score passively
        r.score += r.godBullMode ? 2 : 1;
        setScore(r.score);

        // Calculate Level difficulty
        let targetLevel = 1;
        if (r.score >= 16000) {
          targetLevel = 3;
          r.godBullMode = true;
          r.speed = 9.0;
        } else if (r.score >= 8000) {
          targetLevel = 2;
          r.godBullMode = false;
          r.speed = 7.0;
        } else {
          targetLevel = 1;
          r.godBullMode = false;
          r.speed = 5.5;
        }

        if (targetLevel !== r.level) {
          r.level = targetLevel;
          setLevel(targetLevel);
          if (soundOn) audio.playLevelUp();
        }

        // Apply Player Physics
        r.playerY += r.playerVelocityY;
        r.playerVelocityY += GRAVITY;

        // Ground constraint
        const groundY = CANVAS_HEIGHT - 110; // offset for player height (50px)
        if (r.playerY >= groundY) {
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
        if (r.frameCount - r.lastSpawnTime > Math.max(70, 150 - r.speed * 8)) {
          const rand = Math.random();
          // Avoid spawning objects too close to each other
          if (rand < 0.45) {
            // Spawn Obstacle
            const types: ('bear' | 'rug' | 'candle')[] = ['bear', 'rug', 'candle'];
            const chosenType = types[Math.floor(Math.random() * types.length)];
            const labels = { bear: 'BEAR FUD', rug: 'RUG PULL', candle: 'RED CANDLE' };
            r.obstacles.push({
              x: CANVAS_WIDTH + 50,
              y: chosenType === 'candle' ? CANVAS_HEIGHT - 120 : CANVAS_HEIGHT - 95, // candles float slightly higher or hang
              width: chosenType === 'candle' ? 30 : 40,
              height: chosenType === 'candle' ? 60 : 35,
              type: chosenType,
              label: labels[chosenType],
              passed: false,
            });
          } else if (rand < 0.8) {
            // Spawn Collectible
            const collectType = Math.random() > 0.3 ? 'coin' : 'meme';
            r.collectibles.push({
              x: CANVAS_WIDTH + 50,
              y: CANVAS_HEIGHT - 110 - Math.random() * 110, // vertical variance for jumping coins
              width: 25,
              height: 25,
              type: collectType as 'coin' | 'meme',
              label: collectType === 'coin' ? 'COIN' : 'WIF HAT',
              collected: false,
              pulseOffset: Math.random() * Math.PI * 2,
            });
          }
          r.lastSpawnTime = r.frameCount;
        }

        // Update & Render Obstacles
        for (let i = r.obstacles.length - 1; i >= 0; i--) {
          const obs = r.obstacles[i];
          obs.x -= r.speed;

          // Draw Obstacle
          ctx.save();
          if (obs.type === 'bear') {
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
            // Draw Rolled Rug Trap
            ctx.fillStyle = '#991b1b'; // Red-800
            ctx.fillRect(obs.x, obs.y + 10, obs.width, obs.height - 10);
            
            // Rug tassels
            ctx.fillStyle = '#f59e0b'; // Gold tassels
            ctx.fillRect(obs.x, obs.y + 8, 4, 4);
            ctx.fillRect(obs.x + obs.width - 4, obs.y + 8, 4, 4);
            ctx.fillRect(obs.x + obs.width / 2 - 2, obs.y + 8, 4, 4);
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
          ctx.fillStyle = '#ffffff';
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
            px < obs.x + obs.width &&
            px + pw > obs.x &&
            py < obs.y + obs.height &&
            py + ph > obs.y
          ) {
            handleGameOver();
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

          // Draw Collectible
          ctx.save();
          if (col.type === 'coin') {
            // Arcade collectible only; it has no on-chain value.
            ctx.fillStyle = '#fbbf24'; // amber-400
            ctx.beginPath();
            ctx.arc(col.x + col.width / 2, col.y + col.height / 2 + pulseY, col.width / 2, 0, Math.PI * 2);
            ctx.fill();

            // Inner gold star border
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(col.x + col.width / 2, col.y + col.height / 2 + pulseY, col.width / 3, 0, Math.PI * 2);
            ctx.stroke();

            // Dollar / Bull symbol
            ctx.fillStyle = '#78350f'; // Dark amber
            ctx.font = 'bold 12px "Space Grotesk", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('$', col.x + col.width / 2, col.y + col.height / 2 + pulseY);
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
            r.coins += 1;
            r.score += r.godBullMode ? 500 : 250; // High score bump on collection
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

      // HEAD
      ctx.fillStyle = '#5c3a21'; // Rich brown athletic skin tone
      ctx.beginPath();
      ctx.arc(0, -19, 8, 0, Math.PI * 2);
      ctx.fill();

      // Cool short curly afro haircut
      ctx.fillStyle = '#050505';
      ctx.beginPath();
      // Curly texture overlaps
      ctx.arc(-5, -25, 4.5, 0, Math.PI * 2);
      ctx.arc(0, -27, 5.5, 0, Math.PI * 2);
      ctx.arc(5, -25, 4.5, 0, Math.PI * 2);
      ctx.arc(-2, -23, 4.5, 0, Math.PI * 2);
      ctx.arc(2, -23, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Athletic beard / goatee
      ctx.fillStyle = '#050505';
      ctx.beginPath();
      ctx.arc(3, -15, 3, 0, Math.PI * 2);
      ctx.arc(0, -14, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Focused athletic eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, -21, 2, 1.5);
      ctx.fillStyle = '#ef4444'; // glowing red/orange fire pupil/focus look
      ctx.fillRect(3.5, -21, 1, 1.5);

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
      // Head
      ctx.arc(17, -13, 10, 0, Math.PI * 2);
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

      // Snout
      ctx.fillStyle = '#020203';
      ctx.beginPath();
      ctx.ellipse(20, -10, 6, 4.5, Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      // Gold Nostrils shooting fiery sparks
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(22, -9, 1, 0, Math.PI * 2);
      ctx.fill();

      // Furious glowing red/gold eyes
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(13, -15);
      ctx.lineTo(20, -13);
      ctx.lineTo(15, -11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(16, -13, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Majestic Golden Horns curves
      ctx.fillStyle = '#fbbf24'; // Golden amber
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(11, -19);
      ctx.quadraticCurveTo(8, -32, 1, -38);
      ctx.quadraticCurveTo(10, -29, 17, -21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Far Horn (slightly darker and offset for depth)
      ctx.save();
      ctx.translate(-3, -2);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(11, -19);
      ctx.quadraticCurveTo(8, -32, 1, -38);
      ctx.quadraticCurveTo(10, -29, 17, -21);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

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
        const bullTagY = py + 14 + spiritFloatY - 32;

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
  }, [gameState, soundOn]);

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

    // --- Draw mascot emblem on the right ---
    ctx.save();
    ctx.translate(900, 315);
    
    // Large golden backing circle
    const glow = ctx.createRadialGradient(0, 0, 50, 0, 0, 200);
    glow.addColorStop(0, 'rgba(245,158,11,0.15)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 250, 0, Math.PI * 2);
    ctx.fill();

    // Golden ring
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 160, 0, Math.PI * 2);
    ctx.stroke();

    // Mascot Bull Face
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, 0, 90, 0, Math.PI * 2);
    ctx.fill();

    // Snout
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.ellipse(0, 35, 55, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gold Horns
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(-60, -60);
    ctx.quadraticCurveTo(-150, -120, -120, -180);
    ctx.quadraticCurveTo(-80, -120, -30, -70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(60, -60);
    ctx.quadraticCurveTo(150, -120, 120, -180);
    ctx.quadraticCurveTo(80, -120, 30, -70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crown
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-45, -85);
    ctx.lineTo(-65, -125);
    ctx.lineTo(-25, -105);
    ctx.lineTo(0, -140);
    ctx.lineTo(25, -105);
    ctx.lineTo(65, -125);
    ctx.lineTo(45, -85);
    ctx.closePath();
    ctx.fill();

    // Angry eyes
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-50, -35);
    ctx.lineTo(-15, -20);
    ctx.lineTo(-35, -5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(50, -35);
    ctx.lineTo(15, -20);
    ctx.lineTo(35, -5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Download PNG
    const link = document.createElement('a');
    link.download = `theblackbull_${score}_pts.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-8 px-4" id="minigame-container">
      <div className="text-center mb-6">
        <h3 className="text-xs uppercase tracking-widest text-amber-500 font-mono font-bold mb-2 flex items-center justify-center gap-1.5">
          <Zap className="w-4 h-4 text-amber-500 animate-bounce" />
          TRENCHES SURVIVAL SIMULATOR
        </h3>
        <h2 className="text-3xl md:text-4xl font-display font-extrabold text-white tracking-tight">
          Ansem Saving the Trenches
        </h2>
        <p className="text-sm text-gray-400 mt-2 max-w-lg mx-auto">
          Run the course, dodge obstacles, and collect arcade coins. Collectibles are game-only and have no token value.
        </p>
        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-[11px] font-mono text-amber-400">
          <Hand className="w-3.5 h-3.5" />
          <span>Tap the game or use the jump button on your phone</span>
        </div>
      </div>

      <div className="bg-zinc-950/80 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl" ref={containerRef}>
        {/* Game Stats Bar */}
        <div className="bg-zinc-900 px-6 py-4 flex flex-wrap items-center justify-between border-b border-zinc-800 gap-4">
          <div className="flex items-center gap-6">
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
              <span className="text-xs font-mono text-zinc-400">Conviction Score:</span>
              <span className="text-sm font-mono font-extrabold text-white">{score}</span>
            </div>
            {gameState === 'playing' && (
              <div className="flex items-center gap-2">
                <span className="inline-flex w-2 h-2 rounded-full bg-green-500 animate-ping" />
                <span className="text-xs font-mono text-zinc-400">Level:</span>
                <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                  level === 3 ? 'bg-amber-500 text-black animate-pulse' : 'bg-zinc-800 text-white'
                }`}>
                  {level === 3 ? '⚡ GOD BULL MODE' : level === 2 ? '🔥 HYPE MODE' : 'Level 1'}
                </span>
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
                  Tap or click to jump. Tap again in the air for a double jump.
                </p>
                <div className="flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3">
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value.substring(0, 16))}
                    placeholder="Enter Bull Tag"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-center font-mono text-sm text-white outline-none focus:border-amber-500/50 sm:w-auto"
                  />
                  <button
                    onClick={startGame}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-black text-black shadow-[0_4px_15px_rgba(245,158,11,0.25)] transition-all hover:bg-amber-400 sm:w-auto"
                  >
                    <Play className="w-4 h-4 fill-black" />
                    CHARGE NOW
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
                    RUN COMPLETE
                  </p>
                  <h2 className="text-[clamp(1.7rem,6vw,3.25rem)] font-display font-black uppercase leading-[0.95] tracking-tight text-white">
                    You crashed.
                  </h2>
                  <p className="text-sm font-semibold leading-relaxed text-amber-300 sm:text-lg">
                    Ansem and Black Bull survived. Keep trying.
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
      </div>
    </div>
  );
}
