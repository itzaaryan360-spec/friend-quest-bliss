import { useRef, useEffect, useState, useCallback } from "react";
import rewardFieldImg from "@/assets/reward-field.jpg";

type GameState = "start" | "playing" | "won" | "video" | "loading_reward" | "final_reward" | "lost";

interface Entity {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  vx: number;
  facingRight?: boolean;
  lastShot?: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  width: number;
  height: number;
  active: boolean;
}

interface Monster {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  alive: boolean;
}

interface Coin {
  x: number;
  y: number;
  collected: boolean;
}

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
}

const GRAVITY = 0.6;
const JUMP_FORCE = -16;
const MOVE_SPEED = 4;
const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
const CANVAS_W = isMobile ? window.innerWidth : 1066;
const CANVAS_H = isMobile ? window.innerHeight - 120 : 600;
const GROUND_Y = isMobile ? CANVAS_H - 100 : 500;
const LEVEL_WIDTH = 6000;

const PLATFORMS: Platform[] = [
  { x: 0, y: GROUND_Y, w: LEVEL_WIDTH, h: 100 },
  { x: 300, y: GROUND_Y - 120, w: 120, h: 20 },
  { x: 550, y: GROUND_Y - 180, w: 120, h: 20 },
  { x: 800, y: GROUND_Y - 140, w: 150, h: 20 },
  { x: 1100, y: GROUND_Y - 200, w: 120, h: 20 },
  { x: 1400, y: GROUND_Y - 150, w: 100, h: 20 },
  { x: 1650, y: GROUND_Y - 220, w: 130, h: 20 },
  { x: 1950, y: GROUND_Y - 160, w: 120, h: 20 },
  { x: 2200, y: GROUND_Y - 200, w: 140, h: 20 },
  { x: 2500, y: GROUND_Y - 240, w: 100, h: 20 },
  { x: 2800, y: GROUND_Y - 180, w: 130, h: 20 },
  { x: 3100, y: GROUND_Y - 220, w: 120, h: 20 },
  { x: 3400, y: GROUND_Y - 150, w: 150, h: 20 },
  { x: 3700, y: GROUND_Y - 250, w: 120, h: 20 },
  { x: 4000, y: GROUND_Y - 320, w: 120, h: 20 }, // Higher jump needed here!
  { x: 4300, y: GROUND_Y - 200, w: 100, h: 20 },
  { x: 4600, y: GROUND_Y - 280, w: 140, h: 20 },
  { x: 4900, y: GROUND_Y - 350, w: 120, h: 20 }, // Very high up!
  { x: 5200, y: GROUND_Y - 250, w: 150, h: 20 },
  { x: 5500, y: GROUND_Y - 300, w: 120, h: 20 },
];

const INITIAL_MONSTERS: Omit<Monster, "alive">[] = [
  { x: 500, y: GROUND_Y - 35, w: 35, h: 35, vx: -1.5 },
  { x: 900, y: GROUND_Y - 35, w: 35, h: 35, vx: 1.2 },
  { x: 1300, y: GROUND_Y - 35, w: 35, h: 35, vx: -1.8 },
  { x: 1700, y: GROUND_Y - 35, w: 35, h: 35, vx: 1 },
  { x: 2100, y: GROUND_Y - 35, w: 35, h: 35, vx: -1.5 },
  { x: 2600, y: GROUND_Y - 35, w: 35, h: 35, vx: 1.3 },
  { x: 3000, y: GROUND_Y - 35, w: 35, h: 35, vx: -1.6 },
  { x: 3500, y: GROUND_Y - 35, w: 35, h: 35, vx: 1.5 },
  { x: 3900, y: GROUND_Y - 35, w: 35, h: 35, vx: -1.8 },
  { x: 4400, y: GROUND_Y - 35, w: 35, h: 35, vx: 1.2 },
  { x: 4800, y: GROUND_Y - 35, w: 35, h: 35, vx: -2.0 }, // faster
  { x: 5300, y: GROUND_Y - 35, w: 35, h: 35, vx: 1.4 },
];

const INITIAL_COINS: Omit<Coin, "collected">[] = [
  { x: 340, y: GROUND_Y - 160 }, { x: 380, y: GROUND_Y - 160 },
  { x: 590, y: GROUND_Y - 220 }, { x: 630, y: GROUND_Y - 220 },
  { x: 850, y: GROUND_Y - 180 }, { x: 890, y: GROUND_Y - 180 },
  { x: 1150, y: GROUND_Y - 240 }, { x: 1190, y: GROUND_Y - 240 },
  { x: 1700, y: GROUND_Y - 260 }, { x: 1740, y: GROUND_Y - 260 },
  { x: 2250, y: GROUND_Y - 240 }, { x: 2290, y: GROUND_Y - 240 },
  { x: 2850, y: GROUND_Y - 220 }, { x: 2890, y: GROUND_Y - 220 },
  { x: 3150, y: GROUND_Y - 260 }, { x: 3190, y: GROUND_Y - 260 },
  { x: 3740, y: GROUND_Y - 290 }, { x: 3780, y: GROUND_Y - 290 },
  { x: 4040, y: GROUND_Y - 360 }, { x: 4080, y: GROUND_Y - 360 },
  { x: 4340, y: GROUND_Y - 240 }, { x: 4380, y: GROUND_Y - 240 },
  { x: 4640, y: GROUND_Y - 320 }, { x: 4680, y: GROUND_Y - 320 },
  { x: 4940, y: GROUND_Y - 390 }, { x: 4980, y: GROUND_Y - 390 },
  { x: 5240, y: GROUND_Y - 290 }, { x: 5280, y: GROUND_Y - 290 },
];

const FLAG_X = 5700;

export default function PragnaGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>("start");
  const [score, setScore] = useState(0);
  const keysRef = useRef<Set<string>>(new Set());
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<Entity>({ x: 60, y: GROUND_Y - 50, w: 36, h: 48, vy: 0, vx: 0, facingRight: true, lastShot: 0 });
  const monstersRef = useRef<Monster[]>([]);
  const coinsRef = useRef<Coin[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const cameraRef = useRef(0);
  const frameRef = useRef(0);
  const scoreRef = useRef(0);
  const gameStateRef = useRef<GameState>("start");
  const winAudioRef = useRef<HTMLAudioElement | null>(null);
  const deathAudioRef = useRef<HTMLAudioElement | null>(null);
  const finalAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const killAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    winAudioRef.current = new Audio("/win-sound.mp3");
    deathAudioRef.current = new Audio("/death-sound.mp3");
    finalAudioRef.current = new Audio("/final-sound.mp3");
    bgmAudioRef.current = new Audio("/bgm.mp3");
    bgmAudioRef.current.loop = true;
    killAudioRef.current = new Audio("/kill-sound.mp3");
  }, []);

  const resetGame = useCallback(() => {
    playerRef.current = { x: 60, y: GROUND_Y - 50, w: 36, h: 48, vy: 0, vx: 0, facingRight: true, lastShot: 0 };
    monstersRef.current = INITIAL_MONSTERS.map(m => ({ ...m, alive: true }));
    projectilesRef.current = [];
    coinsRef.current = INITIAL_COINS.map(c => ({ ...c, collected: false }));
    cameraRef.current = 0;
    scoreRef.current = 0;
    setScore(0);
    if (winAudioRef.current) {
      winAudioRef.current.pause();
      winAudioRef.current.currentTime = 0;
    }
    if (finalAudioRef.current) {
      finalAudioRef.current.pause();
      finalAudioRef.current.currentTime = 0;
    }
    if (bgmAudioRef.current) {
      bgmAudioRef.current.pause();
      bgmAudioRef.current.currentTime = 0;
    }
  }, []);

  const startGame = useCallback(() => {
    resetGame();
    setGameState("playing");
    gameStateRef.current = "playing";
    if (bgmAudioRef.current) {
      bgmAudioRef.current.currentTime = 0;
      bgmAudioRef.current.play().catch(e => console.log("Audio play error:", e));
    }
  }, [resetGame]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    if (gameState === "loading_reward" && !document.getElementById("tenor-embed-script")) {
      const script = document.createElement("script");
      script.id = "tenor-embed-script";
      script.src = "https://tenor.com/embed.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, [gameState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.key);
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let animId: number;

    const collides = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
      a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

    const drawPixelChar = (x: number, y: number, frame: number) => {
      const cx = x - cameraRef.current;
      
      // Hair (Back volume)
      ctx.fillStyle = "#1a1a1a";
      ctx.fillRect(cx + 2, y, 32, 28);
      
      // Head (Skin)
      ctx.fillStyle = "#f8c291";
      ctx.fillRect(cx + 8, y + 4, 20, 16);
      
      // Eyes (Big brown anime eyes)
      ctx.fillStyle = "#4a2311";
      ctx.fillRect(cx + 10, y + 10, 6, 6);
      ctx.fillRect(cx + 20, y + 10, 6, 6);
      
      // Eye highlights
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx + 12, y + 10, 2, 2);
      ctx.fillRect(cx + 22, y + 10, 2, 2);
      ctx.fillRect(cx + 14, y + 14, 2, 2); // Bottom sparkle
      ctx.fillRect(cx + 24, y + 14, 2, 2);
      
      // Smile
      ctx.fillStyle = "#e67e22";
      ctx.fillRect(cx + 16, y + 17, 4, 1);
      
      // Hair (Front layers / Bangs)
      ctx.fillStyle = "#151515"; 
      ctx.fillRect(cx + 4, y + 2, 6, 24); // Left side
      ctx.fillRect(cx + 26, y + 2, 6, 24); // Right side
      ctx.fillRect(cx + 8, y + 2, 20, 4);  // Top/Bangs

      // Body (Black T-shirt)
      ctx.fillStyle = "#2c3e50";
      ctx.fillRect(cx + 6, y + 20, 24, 14);
      
      // T-shirt text / logo ("PRAGNA" mock with white pixels)
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx + 8, y + 24, 20, 4);
      ctx.fillStyle = "#2c3e50";
      // Cut outs to make it look like text
      ctx.fillRect(cx + 10, y + 24, 2, 4);
      ctx.fillRect(cx + 14, y + 24, 2, 4);
      ctx.fillRect(cx + 18, y + 24, 2, 4);
      ctx.fillRect(cx + 22, y + 24, 2, 4);
      
      // Hands (in pockets)
      ctx.fillStyle = "#f8c291";
      ctx.fillRect(cx + 4, y + 30, 4, 4);
      ctx.fillRect(cx + 28, y + 30, 4, 4);

      // Legs / Baggy Cargo Pants
      ctx.fillStyle = "#1a252f";
      const legOffset = Math.floor(frame / 8) % 2 === 0 ? 0 : 3;
      
      // Left leg
      ctx.fillRect(cx + 6, y + 34, 10, 10 - legOffset);
      // Cargo pocket left
      ctx.fillStyle = "#2c3e50";
      ctx.fillRect(cx + 4, y + 36, 4, 6 - legOffset);
      
      // Right leg
      ctx.fillStyle = "#1a252f"; 
      ctx.fillRect(cx + 20, y + 34, 10, 10 - (3 - legOffset));
      // Cargo pocket right
      ctx.fillStyle = "#2c3e50";
      ctx.fillRect(cx + 28, y + 36, 4, 6 - (3 - legOffset));

      // Shoes (Converse style)
      // Left shoe
      ctx.fillStyle = "#1e1e1e"; // Black canvas
      ctx.fillRect(cx + 4, y + 44 - legOffset, 12, 2);
      ctx.fillStyle = "#fdfefe"; // White sole
      ctx.fillRect(cx + 4, y + 46 - legOffset, 12, 2);
      ctx.fillRect(cx + 2, y + 46 - legOffset, 2, 2); // White toe cap
      
      // Right shoe
      ctx.fillStyle = "#1e1e1e";
      ctx.fillRect(cx + 20, y + 44 - (3 - legOffset), 12, 2);
      ctx.fillStyle = "#fdfefe";
      ctx.fillRect(cx + 20, y + 46 - (3 - legOffset), 12, 2);
      ctx.fillRect(cx + 32, y + 46 - (3 - legOffset), 2, 2); // White toe cap
    };

    const drawProjectile = (p: Projectile) => {
      const cx = p.x - cameraRef.current;
      if (cx < -50 || cx > CANVAS_W + 50) return;
      ctx.fillStyle = "#e74c3c"; // Fireball red
      ctx.fillRect(cx, p.y, p.width, p.height);
      ctx.fillStyle = "#f1c40f"; // Yellow core
      ctx.fillRect(cx + 2, p.y + 1, p.width - 4, p.height - 2);
      
      // Magic particles
      const particleOffset = Math.sin(frameRef.current * 0.5) * 4;
      ctx.fillStyle = "#f39c12";
      ctx.fillRect(cx - (p.vx > 0 ? 4 : -p.width-2), p.y + p.height/2 + particleOffset, 2, 2);
    };

    const drawMonster = (m: Monster) => {
      if (!m.alive) return;
      const cx = m.x - cameraRef.current;
      if (cx < -50 || cx > CANVAS_W + 50) return;
      // Body - dark shadow monster
      ctx.fillStyle = "#111111"; // almost black
      ctx.fillRect(cx + 4, y(m), m.w - 8, m.h);
      ctx.fillRect(cx, y(m) + 8, m.w, m.h - 8);
      // Eyes - Glowing red
      ctx.fillStyle = "#ff3333";
      ctx.fillRect(cx + 8, y(m) + 10, 6, 6);
      ctx.fillRect(cx + 20, y(m) + 10, 6, 6);
      // Pupils - Bright yellow/white center for glow effect
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx + 10, y(m) + 12, 2, 2);
      ctx.fillRect(cx + 22, y(m) + 12, 2, 2);
      // Spikes - Dark grey
      ctx.fillStyle = "#333333";
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(cx + 6 + i * 10, y(m) - 4, 6, 6);
      }
    };
    const y = (m: Monster) => m.y;

    const drawCoin = (c: Coin) => {
      if (c.collected) return;
      const cx = c.x - cameraRef.current;
      if (cx < -20 || cx > CANVAS_W + 20) return;
      const bob = Math.sin(frameRef.current * 0.08 + c.x) * 3;
      ctx.fillStyle = "#f1c40f";
      ctx.beginPath();
      ctx.arc(cx, c.y + bob, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f39c12";
      ctx.beginPath();
      ctx.arc(cx, c.y + bob, 6, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawBackground = () => {
      // 1. Rich Sky Gradient
      const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      grad.addColorStop(0, "#4A90E2"); // Deep sky blue
      grad.addColorStop(0.5, "#90CAF9"); // Soft blue
      grad.addColorStop(1, "#E3F2FD"); // Very light horizon
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, GROUND_Y);

      // 2. Sun with Glow
      ctx.fillStyle = "rgba(255, 235, 150, 0.2)";
      ctx.beginPath();
      ctx.arc(CANVAS_W - 200, 150, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 235, 150, 0.4)";
      ctx.beginPath();
      ctx.arc(CANVAS_W - 200, 150, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 245, 180, 0.9)";
      ctx.beginPath();
      ctx.arc(CANVAS_W - 200, 150, 40, 0, Math.PI * 2);
      ctx.fill();

      // 3. Clouds (Slowest Parallax)
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      for (let i = 0; i < 12; i++) {
        const cx = (i * 300 + 50) - cameraRef.current * 0.05;
        const wrapped = ((cx % (CANVAS_W + 400)) + CANVAS_W + 400) % (CANVAS_W + 400) - 200;
        const cy = 60 + (i % 4) * 35;
        ctx.beginPath();
        ctx.arc(wrapped, cy, 35, 0, Math.PI * 2);
        ctx.arc(wrapped + 30, cy - 10, 30, 0, Math.PI * 2);
        ctx.arc(wrapped + 60, cy, 35, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Distant Birds (Larger and more visible flock)
      ctx.fillStyle = "#111111"; // darker birds
      for (let i = 0; i < 12; i++) {
        const bx = (i * 180 + (frameRef.current * 0.8)) - cameraRef.current * 0.1;
        const wrappedBx = ((bx % (CANVAS_W + 300)) + CANVAS_W + 300) % (CANVAS_W + 300) - 150;
        const by = 80 + (i % 5) * 25 + Math.sin(frameRef.current * 0.03 + i) * 20;
        
        // Wing flapping animation
        const flap = Math.sin(frameRef.current * 0.15 + i) > 0 ? -4 : 4;
        
        // Larger bird shape
        ctx.fillRect(wrappedBx, by, 4, 3); // bird body
        ctx.fillRect(wrappedBx - 4, by + flap, 4, 3); // left inner wing
        ctx.fillRect(wrappedBx + 4, by + flap, 4, 3); // right inner wing
        ctx.fillRect(wrappedBx - 8, by + flap * 1.5, 4, 3); // left outer wing
        ctx.fillRect(wrappedBx + 8, by + flap * 1.5, 4, 3); // right outer wing
      }

      // 5. Distant Mountains (Slow Parallax)
      ctx.fillStyle = "#7FB3D5"; // Light misty blue mountains
      for (let i = 0; i < 8; i++) {
        const mx = i * 300 - cameraRef.current * 0.15;
        const wrapped = ((mx % (CANVAS_W + 600)) + CANVAS_W + 600) % (CANVAS_W + 600) - 300;
        ctx.beginPath();
        ctx.moveTo(wrapped, GROUND_Y);
        ctx.lineTo(wrapped + 150, GROUND_Y - 250 - (i % 2) * 50);
        ctx.lineTo(wrapped + 300, GROUND_Y);
        ctx.fill();
      }

      // 6. Midground Silhouetted Forest/Hills (Medium Parallax)
      ctx.fillStyle = "#5499C7"; // darker blueish green
      for (let i = 0; i < 10; i++) {
        const mx = i * 250 - cameraRef.current * 0.3;
        const wrapped = ((mx % (CANVAS_W + 500)) + CANVAS_W + 500) % (CANVAS_W + 500) - 250;
        ctx.beginPath();
        ctx.moveTo(wrapped, GROUND_Y);
        ctx.quadraticCurveTo(wrapped + 125, GROUND_Y - 180 + (i % 3) * 20, wrapped + 250, GROUND_Y);
        ctx.fill();
      }

      // 7. Foreground Near Hills & Pine Trees (Fast Parallax)
      for (let i = 0; i < 12; i++) {
        const hx = i * 200 - cameraRef.current * 0.5;
        const wrapped = ((hx % (CANVAS_W + 400)) + CANVAS_W + 400) % (CANVAS_W + 400) - 200;
        
        // Pine trees in the back of near hills
        if (i % 2 === 0 || i % 3 === 0) {
          ctx.fillStyle = "#1E8449"; // Dark forest green
          ctx.beginPath();
          ctx.moveTo(wrapped + 100, GROUND_Y - 110 + (i % 4) * 15);
          ctx.lineTo(wrapped + 60, GROUND_Y);
          ctx.lineTo(wrapped + 140, GROUND_Y);
          ctx.fill();
        }

        // Hill base
        ctx.fillStyle = "#27AE60"; // brighter green
        ctx.beginPath();
        ctx.arc(wrapped + 100, GROUND_Y + 20, 100 - (i % 3) * 10, 0, Math.PI, true);
        ctx.fill();
        
        // Hill highlight (gives it volume)
        ctx.fillStyle = "#2ECC71";
        ctx.beginPath();
        ctx.arc(wrapped + 90, GROUND_Y + 30, 80 - (i % 3) * 10, 0, Math.PI, true);
        ctx.fill();
      }

      // 8. Ground details
      ctx.fillStyle = "#5D4037"; // base dirt
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 100);
      
      // Dirt speckles for texture
      ctx.fillStyle = "#4E342E"; 
      for (let i = 0; i < CANVAS_W; i += 20) {
        const offset = Math.abs(Math.sin((i - cameraRef.current) * 0.1)) * 40;
        // Don't draw dirt over the entire 100px uniformly, keep it natural
        ctx.fillRect(- (cameraRef.current % 20) + i, GROUND_Y + 25 + (i % 60) + offset, 8, 4);
      }

      // Worms and Skeletons hidden in the dirt
      const startX = Math.floor(cameraRef.current);
      const endX = startX + CANVAS_W;
      
      for (let x = startX - (startX % 150); x < endX + 150; x += 150) {
        const screenX = x - cameraRef.current;
        // Pseudo-random deterministic value based on world x-coordinate
        const seed = Math.abs(Math.sin(x * 123.456));
        
        if (seed < 0.25) {
          // Draw Skull (Large)
          const depth = 35 + Math.floor((seed * 1000) % 40); // 35 to 75
          ctx.fillStyle = "#D7CCC8"; // Bone color
          ctx.fillRect(screenX, GROUND_Y + depth, 20, 16); // Skull top
          ctx.fillRect(screenX + 4, GROUND_Y + depth + 16, 12, 4); // Skull jaw
          ctx.fillStyle = "#4E342E"; // Dirt color (eye sockets)
          ctx.fillRect(screenX + 4, GROUND_Y + depth + 4, 4, 4); // Left eye
          ctx.fillRect(screenX + 12, GROUND_Y + depth + 4, 4, 4); // Right eye
        } else if (seed < 0.5) {
          // Draw Bone (Large)
          const depth = 40 + Math.floor((seed * 2000) % 40);
          ctx.fillStyle = "#EFEBE9";
          ctx.fillRect(screenX, GROUND_Y + depth, 28, 6); // Bone shaft
          ctx.fillRect(screenX - 4, GROUND_Y + depth - 4, 8, 14); // Left joint
          ctx.fillRect(screenX + 24, GROUND_Y + depth - 4, 8, 14); // Right joint
        } else if (seed < 0.8) {
          // Draw Worm (Large, with bigger wiggle)
          const depth = 25 + Math.floor((seed * 3000) % 50);
          const wiggle = Math.sin(frameRef.current * 0.1 + x) * 4;
          ctx.fillStyle = "#E57373"; // Pinkish worm
          ctx.fillRect(screenX, GROUND_Y + depth + wiggle, 8, 8); // Head
          ctx.fillRect(screenX - 8, GROUND_Y + depth + wiggle + 4, 12, 6); // Body
          ctx.fillRect(screenX - 16, GROUND_Y + depth + wiggle + 8, 12, 6); // Body 2
          ctx.fillRect(screenX - 20, GROUND_Y + depth + wiggle + 12, 8, 4); // Tail
        }
      }

      // 9. Grass Top edge with 3D blades
      ctx.fillStyle = "#2ECC71"; // bright grass
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 14);
      
      // Pixelated grass blades sticking out of the ground
      ctx.fillStyle = "#27AE60";
      for (let i = 0; i < CANVAS_W; i += 8) {
        // Use camera modulo so grass pans smoothly
        const bladeX = - (cameraRef.current % 8) + i;
        const bladeHeight = 4 + (i % 5) * 2;
        ctx.fillRect(bladeX, GROUND_Y - bladeHeight, 2, bladeHeight + 5);
      }
    };

    const drawPlatform = (p: Platform) => {
      if (p.y === GROUND_Y) return; // ground drawn in background
      const cx = p.x - cameraRef.current;
      if (cx + p.w < -10 || cx > CANVAS_W + 10) return;
      ctx.fillStyle = "#784212";
      ctx.fillRect(cx, p.y, p.w, p.h);
      ctx.fillStyle = "#27ae60";
      ctx.fillRect(cx, p.y, p.w, 5);
      // Brick pattern
      ctx.strokeStyle = "#5b3a1a";
      ctx.lineWidth = 1;
      for (let bx = cx; bx < cx + p.w; bx += 20) {
        ctx.strokeRect(bx, p.y + 5, 20, p.h - 5);
      }
    };

    const drawFlag = () => {
      const fx = FLAG_X - cameraRef.current;
      // Pole
      ctx.fillStyle = "#bdc3c7";
      ctx.fillRect(fx, GROUND_Y - 160, 6, 160);
      // Flag
      ctx.fillStyle = "#2ecc71";
      ctx.fillRect(fx + 6, GROUND_Y - 160, 40, 30);
      // Star on flag
      ctx.fillStyle = "#f1c40f";
      ctx.font = "16px 'Press Start 2P'";
      ctx.fillText("★", fx + 14, GROUND_Y - 138);
      // "GOAL" text
      ctx.fillStyle = "#f1c40f";
      ctx.font = "8px 'Press Start 2P'";
      ctx.fillText("GOAL", fx - 4, GROUND_Y - 170);
    };

    const drawHUD = () => {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(10, 10, 200, 40);
      ctx.fillStyle = "#f1c40f";
      ctx.font = "12px 'Press Start 2P'";
      ctx.fillText(`★ ${scoreRef.current}`, 20, 36);
      ctx.fillStyle = "#e74c3c";
      ctx.fillText(`PRAGNA`, 100, 36);
    };

    const loop = () => {
      frameRef.current++;
      const p = playerRef.current;
      const keys = keysRef.current;

      if (gameStateRef.current === "playing") {
        // Input
        if (keys.has("ArrowLeft") || keys.has("a")) {
          p.vx = -MOVE_SPEED;
          p.facingRight = false;
        } else if (keys.has("ArrowRight") || keys.has("d")) {
          p.vx = MOVE_SPEED;
          p.facingRight = true;
        } else {
          p.vx = 0;
        }

        if (keys.has("Shift") || keys.has("x")) {
          if (frameRef.current - (p.lastShot || 0) > 15) {
            projectilesRef.current.push({
              x: p.facingRight ? p.x + p.w : p.x - 10,
              y: p.y + 20,
              vx: p.facingRight ? 12 : -12,
              width: 12,
              height: 6,
              active: true
            });
            p.lastShot = frameRef.current;
          }
        }

        if ((keys.has("ArrowUp") || keys.has("w") || keys.has(" ")) && p.vy === 0) {
          // Check on ground/platform
          let onGround = false;
          for (const plat of PLATFORMS) {
            if (p.x + p.w > plat.x && p.x < plat.x + plat.w &&
                Math.abs((p.y + p.h) - plat.y) < 4) {
              onGround = true;
              break;
            }
          }
          if (onGround) p.vy = JUMP_FORCE;
        }

        // Physics
        p.vy += GRAVITY;
        p.x += p.vx;
        p.y += p.vy;

        // Clamp left
        if (p.x < 0) p.x = 0;

        // Platform collision
        for (const plat of PLATFORMS) {
          if (collides(p, plat)) {
            // Landing on top
            if (p.vy > 0 && p.y + p.h - p.vy <= plat.y + 4) {
              p.y = plat.y - p.h;
              p.vy = 0;
            }
            // Hitting from below
            else if (p.vy < 0 && p.y - p.vy >= plat.y + plat.h - 4) {
              p.y = plat.y + plat.h;
              p.vy = 0;
            }
            // Side collision
            else if (p.vx > 0) {
              p.x = plat.x - p.w;
            } else if (p.vx < 0) {
              p.x = plat.x + plat.w;
            }
          }
        }

        // Fell off
        if (p.y > CANVAS_H + 50) {
          if (deathAudioRef.current) {
            deathAudioRef.current.currentTime = 0;
            deathAudioRef.current.play().catch(e => console.log("Audio play error:", e));
          }
          if (bgmAudioRef.current) bgmAudioRef.current.pause();
          setGameState("lost");
          gameStateRef.current = "lost";
        }

        // Monsters
        for (const m of monstersRef.current) {
          if (!m.alive) continue;
          m.x += m.vx;
          // Bounce off level bounds
          if (m.x < 50 || m.x > LEVEL_WIDTH - 50) m.vx *= -1;

          if (collides(p, m)) {
            // Stomp from above
            if (p.vy > 0 && p.y + p.h < m.y + m.h * 0.6) {
              m.alive = false;
              p.vy = JUMP_FORCE * 0.6;
              scoreRef.current += 100;
              setScore(scoreRef.current);
              if (killAudioRef.current) {
                killAudioRef.current.currentTime = 0;
                killAudioRef.current.play().catch(e => console.log("Audio play error:", e));
              }
            } else {
              // Hit from side - game over
              if (deathAudioRef.current) {
                deathAudioRef.current.currentTime = 0;
                deathAudioRef.current.play().catch(e => console.log("Audio play error:", e));
              }
              if (bgmAudioRef.current) bgmAudioRef.current.pause();
              setGameState("lost");
              gameStateRef.current = "lost";
            }
          }
        }

        // Projectiles Loop
        projectilesRef.current = projectilesRef.current.filter(proj => {
          if (!proj.active) return false;
          proj.x += proj.vx;
          
          if (proj.x < cameraRef.current - 100 || proj.x > cameraRef.current + CANVAS_W + 100) {
             return false;
          }
          
          let hit = false;
          for (const m of monstersRef.current) {
            if (!m.alive) continue;
            if (proj.x < m.x + m.w && proj.x + proj.width > m.x && proj.y < m.y + m.h && proj.y + proj.height > m.y) {
               m.alive = false;
               hit = true;
               scoreRef.current += 100;
               setScore(scoreRef.current);
               if (killAudioRef.current) {
                 killAudioRef.current.currentTime = 0;
                 killAudioRef.current.play().catch(e => console.log("Audio play error:", e));
               }
               break;
            }
          }
          return !hit;
        });

        // Coins
        for (const c of coinsRef.current) {
          if (c.collected) continue;
          const dist = Math.hypot(p.x + p.w / 2 - c.x, p.y + p.h / 2 - c.y);
          if (dist < 25) {
            c.collected = true;
            scoreRef.current += 50;
            setScore(scoreRef.current);
          }
        }

        // Reach flag
        if (p.x + p.w > FLAG_X) {
          if (winAudioRef.current) {
            winAudioRef.current.currentTime = 0;
            winAudioRef.current.play().catch(e => console.log("Audio play error:", e));
          }
          if (bgmAudioRef.current) bgmAudioRef.current.pause();
          setGameState("won");
          gameStateRef.current = "won";
        }

        // Camera
        const targetCam = p.x - CANVAS_W / 3;
        cameraRef.current += (targetCam - cameraRef.current) * 0.1;
        if (cameraRef.current < 0) cameraRef.current = 0;
        if (cameraRef.current > LEVEL_WIDTH - CANVAS_W) cameraRef.current = LEVEL_WIDTH - CANVAS_W;
      }

      // Draw
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      drawBackground();
      PLATFORMS.forEach(drawPlatform);
      coinsRef.current.forEach(drawCoin);
      monstersRef.current.forEach(drawMonster);
      projectilesRef.current.forEach(drawProjectile);
      drawFlag();
      drawPixelChar(p.x, p.y, frameRef.current);
      drawHUD();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Touch controls for mobile
  const handleTouch = (dir: string, pressed: boolean) => {
    if (pressed) keysRef.current.add(dir);
    else keysRef.current.delete(dir);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background relative overflow-hidden">
      {gameState === "start" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-background">
          <h1 className="pixel-text text-[#f1c40f] drop-shadow-[0_0_15px_rgba(241,196,15,0.6)] text-3xl sm:text-4xl md:text-6xl mb-6 animate-float flex items-center justify-center gap-3 md:gap-6 px-4 w-full">
            <span>🍪</span>
            <div className="flex flex-col md:flex-row items-center justify-center md:gap-5 leading-tight">
              <span>Cookie</span>
              <span className="mt-2 md:mt-0">Hunt</span>
            </div>
            <span>🍪</span>
          </h1>
          <p className="pixel-text text-foreground text-xs md:text-sm mb-2 text-center px-4 w-full">
            Happy Birthday Pragna! 🎂
          </p>
          <p className="pixel-text text-muted-foreground text-[8px] md:text-[10px] mb-8 max-w-md text-center leading-relaxed px-4 w-full mx-auto">
            Run, jump & stomp monsters to reach the magical reward!
          </p>
          <button
            onClick={startGame}
            className="pixel-text bg-primary text-primary-foreground px-8 py-4 rounded-lg text-sm hover:scale-105 transition-transform animate-bounce-slow"
          >
            ▶ START GAME
          </button>
          <div className="pixel-text text-muted-foreground text-[8px] mt-6 text-center px-4 w-full flex flex-col md:flex-row items-center justify-center gap-2 md:gap-0">
            <span>Arrow keys / WASD to move</span>
            <span className="hidden md:inline mx-2">•</span>
            <span>Space to jump</span>
            <span className="hidden md:inline mx-2">•</span>
            <span>Shift / X to Shoot</span>
          </div>
        </div>
      )}

      {gameState === "won" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-end pb-12">
          <img
            src="/pragna-win.jpg"
            alt="Pragna victory"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-black/95 via-black/60 to-transparent" />
          <div className="relative z-10 flex flex-col items-center text-center px-4 w-full">
            <h1 className="pixel-text text-2xl md:text-4xl mb-4 text-[#f1c40f] drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] flex flex-col items-center gap-2 w-full uppercase">
              <span>🎉 Yo BITCH</span>
              <span>I DID it 🎉</span>
            </h1>
            <p className="pixel-text text-sm md:text-lg mb-8 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
              Happy Birthday! 🎂🌿
            </p>
            <button
              onClick={() => {
                if (winAudioRef.current) {
                  winAudioRef.current.pause();
                  winAudioRef.current.currentTime = 0;
                }
                setGameState("video");
              }}
              className="pixel-text bg-secondary text-secondary-foreground px-8 py-4 rounded-xl text-sm hover:scale-105 transition-transform animate-bounce-slow uppercase"
            >
              ▶ SWAG WALK
            </button>
          </div>
        </div>
      )}

      {gameState === "video" && (
        <div className="absolute inset-0 z-20 bg-black flex flex-col items-center justify-center">
          <div className="w-full max-w-4xl px-0 md:px-4 relative mb-24 flex justify-center shadow-[0_0_50px_rgba(0,0,0,0.8)]">
            <video
              ref={videoRef}
              src="/swag-walk.mp4"
              autoPlay
              playsInline
              className="w-full h-auto max-h-[70vh] object-contain border-y border-zinc-800 md:border md:rounded-sm"
            />
          </div>
          <div className="absolute bottom-12 z-30 flex justify-center gap-4 w-full px-4">
            <button 
              onClick={() => {
                if (videoRef.current) {
                  videoRef.current.currentTime = 0;
                  videoRef.current.play();
                }
              }}
              className="pixel-text bg-secondary text-secondary-foreground px-4 md:px-8 py-4 rounded-xl text-xs md:text-sm border border-white/20 hover:scale-105 transition-transform"
            >
              🔄 WALK AGAIN
            </button>
            <button 
              onClick={() => {
                setGameState("loading_reward");
                setTimeout(() => {
                  setGameState("final_reward");
                  if (finalAudioRef.current) {
                    finalAudioRef.current.currentTime = 0;
                    finalAudioRef.current.play().catch(e => console.log("Audio play error:", e));
                  }
                }, 5000);
              }}
              className="pixel-text bg-primary text-primary-foreground px-4 md:px-8 py-4 rounded-xl text-xs md:text-sm border border-white/20 hover:scale-105 transition-transform animate-bounce-slow"
            >
              ▶ LOAD REWARD
            </button>
          </div>
        </div>
      )}

      {gameState === "loading_reward" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950 pb-16">
          <div className="w-full px-0 mt-8 flex justify-center relative pointer-events-none md:max-w-xl md:px-4">
            <div 
              className="tenor-gif-embed w-full m-0 p-0" 
              data-postid="11746048481081543601" 
              data-share-method="host" 
              data-aspect-ratio="3" 
              data-width="100%"
            >
            </div>
          </div>
        </div>
      )}

      {gameState === "final_reward" && (
        <div 
          className="absolute inset-0 z-20 cursor-pointer"
          onClick={startGame}
        >
          <img
            src={rewardFieldImg}
            alt="Magical reward field"
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
      )}

      {gameState === "lost" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-end pb-10">
          <img
            src="/pragna-death.jpg"
            alt="Pragna game over"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-black/95 via-black/50 to-transparent" />
          <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 w-full pb-2">
            <h1 className="pixel-text text-destructive text-xl md:text-3xl mb-4 drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] flex flex-col items-center gap-2 w-full">
              <span>💀 OH NO! 💀</span>
              <span>PRAGNA DIED!</span>
            </h1>
            <p className="pixel-text text-xs mb-2 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">Score: {score} ★</p>
            <p className="pixel-text text-[10px] mb-4 text-white/90 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
              Don't give up Pragna! Try again! 💪
            </p>
            <button
              onClick={startGame}
              className="pixel-text bg-destructive text-destructive-foreground px-8 py-4 rounded-lg text-sm hover:scale-105 transition-transform"
            >
              ▶ TRY AGAIN
            </button>
          </div>
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="border-2 border-border rounded-lg max-w-full"
        style={{ imageRendering: "pixelated" }}
      />

      {/* Mobile controls */}
      <div className="md:hidden flex gap-4 mt-4">
        <button
          className="pixel-text bg-muted text-foreground px-6 py-4 rounded-lg text-lg active:bg-accent"
          onTouchStart={() => handleTouch("ArrowLeft", true)}
          onTouchEnd={() => handleTouch("ArrowLeft", false)}
        >
          ◀
        </button>
        <button
          className="pixel-text bg-primary text-primary-foreground px-6 py-4 rounded-lg text-lg active:scale-95"
          onTouchStart={() => handleTouch(" ", true)}
          onTouchEnd={() => handleTouch(" ", false)}
        >
          JUMP
        </button>
        <button
          className="pixel-text bg-muted text-foreground px-6 py-4 rounded-lg text-lg active:bg-accent"
          onTouchStart={() => handleTouch("ArrowRight", true)}
          onTouchEnd={() => handleTouch("ArrowRight", false)}
        >
          ▶
        </button>
        <button
          className="pixel-text bg-destructive text-destructive-foreground px-6 py-4 rounded-lg text-lg active:scale-95"
          onTouchStart={() => handleTouch("x", true)}
          onTouchEnd={() => handleTouch("x", false)}
        >
          SHOOT
        </button>
      </div>
    </div>
  );
}
