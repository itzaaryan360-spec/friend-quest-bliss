import { useRef, useEffect, useState, useCallback } from "react";
import rewardFieldImg from "@/assets/reward-field.jpg";

type GameState = "start" | "playing" | "won" | "lost";

interface Entity {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  vx: number;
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
const JUMP_FORCE = -12;
const MOVE_SPEED = 4;
const CANVAS_W = 1066;
const CANVAS_H = 600;
const GROUND_Y = 500;
const LEVEL_WIDTH = 4000;

const PLATFORMS: Platform[] = [
  { x: 0, y: GROUND_Y, w: LEVEL_WIDTH, h: 100 },
  { x: 300, y: 380, w: 120, h: 20 },
  { x: 550, y: 320, w: 120, h: 20 },
  { x: 800, y: 360, w: 150, h: 20 },
  { x: 1100, y: 300, w: 120, h: 20 },
  { x: 1400, y: 350, w: 100, h: 20 },
  { x: 1650, y: 280, w: 130, h: 20 },
  { x: 1950, y: 340, w: 120, h: 20 },
  { x: 2200, y: 300, w: 140, h: 20 },
  { x: 2500, y: 260, w: 100, h: 20 },
  { x: 2800, y: 320, w: 130, h: 20 },
  { x: 3100, y: 280, w: 120, h: 20 },
  { x: 3400, y: 350, w: 150, h: 20 },
];

const INITIAL_MONSTERS: Omit<Monster, "alive">[] = [
  { x: 500, y: GROUND_Y - 35, w: 35, h: 35, vx: -1.5 },
  { x: 900, y: GROUND_Y - 35, w: 35, h: 35, vx: 1.2 },
  { x: 1300, y: GROUND_Y - 35, w: 35, h: 35, vx: -1.8 },
  { x: 1700, y: GROUND_Y - 35, w: 35, h: 35, vx: 1 },
  { x: 2100, y: GROUND_Y - 35, w: 35, h: 35, vx: -1.5 },
  { x: 2600, y: GROUND_Y - 35, w: 35, h: 35, vx: 1.3 },
  { x: 3000, y: GROUND_Y - 35, w: 35, h: 35, vx: -1.6 },
];

const INITIAL_COINS: Omit<Coin, "collected">[] = [
  { x: 340, y: 340 }, { x: 380, y: 340 },
  { x: 590, y: 280 }, { x: 630, y: 280 },
  { x: 850, y: 320 }, { x: 890, y: 320 },
  { x: 1150, y: 260 }, { x: 1190, y: 260 },
  { x: 1700, y: 240 }, { x: 1740, y: 240 },
  { x: 2250, y: 260 }, { x: 2290, y: 260 },
  { x: 2850, y: 280 }, { x: 2890, y: 280 },
  { x: 3150, y: 240 }, { x: 3190, y: 240 },
];

const FLAG_X = 3700;

export default function PragnaGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>("start");
  const [score, setScore] = useState(0);
  const keysRef = useRef<Set<string>>(new Set());
  const playerRef = useRef<Entity>({ x: 60, y: GROUND_Y - 50, w: 36, h: 48, vy: 0, vx: 0 });
  const monstersRef = useRef<Monster[]>([]);
  const coinsRef = useRef<Coin[]>([]);
  const cameraRef = useRef(0);
  const frameRef = useRef(0);
  const scoreRef = useRef(0);
  const gameStateRef = useRef<GameState>("start");

  const resetGame = useCallback(() => {
    playerRef.current = { x: 60, y: GROUND_Y - 50, w: 36, h: 48, vy: 0, vx: 0 };
    monstersRef.current = INITIAL_MONSTERS.map(m => ({ ...m, alive: true }));
    coinsRef.current = INITIAL_COINS.map(c => ({ ...c, collected: false }));
    cameraRef.current = 0;
    scoreRef.current = 0;
    setScore(0);
  }, []);

  const startGame = useCallback(() => {
    resetGame();
    setGameState("playing");
    gameStateRef.current = "playing";
  }, [resetGame]);

  useEffect(() => {
    gameStateRef.current = gameState;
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
      // Body
      ctx.fillStyle = "#e74c3c";
      ctx.fillRect(cx + 6, y + 14, 24, 18);
      // Head
      ctx.fillStyle = "#f5cba7";
      ctx.fillRect(cx + 8, y, 20, 16);
      // Hair
      ctx.fillStyle = "#5b2c6f";
      ctx.fillRect(cx + 6, y - 2, 24, 8);
      ctx.fillRect(cx + 4, y + 2, 6, 8);
      ctx.fillRect(cx + 26, y + 2, 6, 8);
      // Eyes
      ctx.fillStyle = "#2c3e50";
      ctx.fillRect(cx + 12, y + 6, 4, 4);
      ctx.fillRect(cx + 20, y + 6, 4, 4);
      // Smile
      ctx.fillStyle = "#e74c3c";
      ctx.fillRect(cx + 14, y + 12, 8, 2);
      // Legs
      ctx.fillStyle = "#2980b9";
      const legOffset = Math.floor(frame / 8) % 2 === 0 ? 0 : 3;
      ctx.fillRect(cx + 8, y + 32, 8, 16 - legOffset);
      ctx.fillRect(cx + 20, y + 32, 8, 16 - (3 - legOffset));
      // Shoes
      ctx.fillStyle = "#784212";
      ctx.fillRect(cx + 6, y + 44, 12, 4);
      ctx.fillRect(cx + 18, y + 44, 12, 4);
    };

    const drawMonster = (m: Monster) => {
      if (!m.alive) return;
      const cx = m.x - cameraRef.current;
      if (cx < -50 || cx > CANVAS_W + 50) return;
      // Body - spiky green slime
      ctx.fillStyle = "#27ae60";
      ctx.fillRect(cx + 4, y(m), m.w - 8, m.h);
      ctx.fillRect(cx, y(m) + 8, m.w, m.h - 8);
      // Eyes
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(cx + 8, y(m) + 10, 6, 6);
      ctx.fillRect(cx + 20, y(m) + 10, 6, 6);
      // Pupils
      ctx.fillStyle = "#000";
      ctx.fillRect(cx + 10, y(m) + 12, 3, 3);
      ctx.fillRect(cx + 22, y(m) + 12, 3, 3);
      // Spikes
      ctx.fillStyle = "#1e8449";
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
      // Sky gradient
      const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      grad.addColorStop(0, "#5dade2");
      grad.addColorStop(1, "#aed6f1");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, GROUND_Y);

      // Clouds (parallax)
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      for (let i = 0; i < 8; i++) {
        const cx = (i * 500 + 100) - cameraRef.current * 0.3;
        const wrapped = ((cx % (CANVAS_W + 400)) + CANVAS_W + 400) % (CANVAS_W + 400) - 200;
        ctx.beginPath();
        ctx.arc(wrapped, 80 + (i % 3) * 40, 30, 0, Math.PI * 2);
        ctx.arc(wrapped + 25, 70 + (i % 3) * 40, 25, 0, Math.PI * 2);
        ctx.arc(wrapped + 50, 80 + (i % 3) * 40, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mountains (parallax)
      ctx.fillStyle = "#1a5276";
      for (let i = 0; i < 6; i++) {
        const mx = i * 350 - cameraRef.current * 0.15;
        const wrapped = ((mx % (CANVAS_W + 700)) + CANVAS_W + 700) % (CANVAS_W + 700) - 350;
        ctx.beginPath();
        ctx.moveTo(wrapped, GROUND_Y);
        ctx.lineTo(wrapped + 100, GROUND_Y - 200 - (i % 2) * 50);
        ctx.lineTo(wrapped + 200, GROUND_Y);
        ctx.fill();
      }

      // Ground
      ctx.fillStyle = "#6b4226";
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 100);
      // Grass
      ctx.fillStyle = "#27ae60";
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 8);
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
        if (keys.has("ArrowLeft") || keys.has("a")) p.vx = -MOVE_SPEED;
        else if (keys.has("ArrowRight") || keys.has("d")) p.vx = MOVE_SPEED;
        else p.vx = 0;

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
            } else {
              // Hit from side - game over
              setGameState("lost");
              gameStateRef.current = "lost";
            }
          }
        }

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
          <h1 className="pixel-text text-secondary text-2xl md:text-4xl mb-4 animate-float">
            🌿 Pragna's Adventure 🌿
          </h1>
          <p className="pixel-text text-foreground text-xs md:text-sm mb-2">
            Happy Birthday Pragna! 🎂
          </p>
          <p className="pixel-text text-muted-foreground text-[8px] md:text-[10px] mb-8 max-w-md text-center leading-relaxed">
            Run, jump & stomp monsters to reach the magical reward!
          </p>
          <button
            onClick={startGame}
            className="pixel-text bg-primary text-primary-foreground px-8 py-4 rounded-lg text-sm hover:scale-105 transition-transform animate-bounce-slow"
          >
            ▶ START GAME
          </button>
          <p className="pixel-text text-muted-foreground text-[8px] mt-6">
            Arrow keys / WASD to move • Space to jump
          </p>
        </div>
      )}

      {gameState === "won" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center">
          <img
            src={rewardFieldImg}
            alt="Magical reward field"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/30" />
          <div className="relative z-10 flex flex-col items-center text-center px-4">
            <h1 className="pixel-text text-2xl md:text-4xl mb-4 text-[#f1c40f] drop-shadow-lg">
              🎉 YOU DID IT PRAGNA! 🎉
            </h1>
            <p className="pixel-text text-sm md:text-lg mb-2 text-white drop-shadow-md">
              Happy Birthday! 🎂🌿
            </p>
            <p className="pixel-text text-[10px] md:text-xs mb-4 text-white/90 drop-shadow-md max-w-lg leading-relaxed">
              Welcome to your magical field! You earned it, warrior! ✨
            </p>
            <p className="pixel-text text-secondary text-lg mb-6">
              Score: {score} ★
            </p>
            <button
              onClick={startGame}
              className="pixel-text bg-primary text-primary-foreground px-6 py-3 rounded-lg text-xs hover:scale-105 transition-transform"
            >
              ▶ PLAY AGAIN
            </button>
          </div>
        </div>
      )}

      {gameState === "lost" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-background/95">
          <h1 className="pixel-text text-destructive text-2xl md:text-3xl mb-4">
            💀 GAME OVER 💀
          </h1>
          <p className="pixel-text text-foreground text-xs mb-2">Score: {score}</p>
          <p className="pixel-text text-muted-foreground text-[8px] mb-6">
            Don't give up Pragna! Try again! 💪
          </p>
          <button
            onClick={startGame}
            className="pixel-text bg-destructive text-destructive-foreground px-6 py-3 rounded-lg text-xs hover:scale-105 transition-transform"
          >
            ▶ TRY AGAIN
          </button>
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
      </div>
    </div>
  );
}
