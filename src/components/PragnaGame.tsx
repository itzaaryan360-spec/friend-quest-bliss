import { drawChibi } from "./chibi";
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
const MOVE_SPEED = 5.2;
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
const REQUIRED_COOKIES = 8;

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
    keysRef.current.clear();
    frameRef.current = 0;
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
      keysRef.current.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const clearKeys = () => keysRef.current.clear();
    window.addEventListener("blur", clearKeys);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("blur", clearKeys);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let animId: number;
    let lastTick = 0;
    let accumulator = 0;
    const stepMs = 1000 / 60;

    const collides = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
      a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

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
      const x = Math.round(m.x - cameraRef.current), y = m.y;
      if (x < -50 || x > CANVAS_W + 50) return;
      const variant = Math.abs(Math.round(m.vx * 10)) % 3;
      const colors = [["#34243e","#9863ad","#d6a3e3"],["#24463f","#4b9e79","#a8e5a1"],["#613c35","#ce7855","#ffc38b"]][variant];
      const bob = Math.floor(frameRef.current / 8) % 2;
      ctx.fillStyle = colors[0];
      ctx.fillRect(x+5,y+7+bob,25,25-bob);
      ctx.fillRect(x+1,y+14+bob,33,15);
      ctx.fillRect(x+5,y+29,9,6-bob);
      ctx.fillRect(x+22,y+29,9,5+bob);
      ctx.fillStyle = colors[1];
      ctx.fillRect(x+5,y+12+bob,25,16);
      ctx.fillRect(x+9,y+5+bob,17,9);
      ctx.fillStyle = colors[2];
      ctx.fillRect(x+9,y+9+bob,12,4);
      ctx.fillStyle = "#fff3d9";
      ctx.fillRect(x+8,y+16,7,8); ctx.fillRect(x+21,y+16,7,8);
      ctx.fillStyle = colors[0];
      const look = m.vx > 0 ? 3 : 0;
      ctx.fillRect(x+9+look,y+19,3,4); ctx.fillRect(x+22+look,y+19,3,4);
      ctx.fillRect(x+15,y+27,6,2);
    };

    const drawCoin = (c: Coin) => {
      if (c.collected) return;
      const x = Math.round(c.x - cameraRef.current);
      if (x < -20 || x > CANVAS_W + 20) return;
      const y = Math.round(c.y + Math.sin(frameRef.current * .08 + c.x) * 3);
      ctx.fillStyle = "#75432f";
      ctx.fillRect(x-7,y-11,14,22); ctx.fillRect(x-11,y-7,22,14);
      ctx.fillStyle = "#d9904d";
      ctx.fillRect(x-7,y-9,14,18); ctx.fillRect(x-9,y-6,18,12);
      ctx.fillStyle = "#ffd28b"; ctx.fillRect(x-5,y-8,9,3);
      ctx.fillStyle = "#63392e";
      for (const [dx,dy] of [[-5,-4],[3,-5],[0,1],[-5,5],[5,5]]) ctx.fillRect(x+dx,y+dy,3,3);
    };

    const drawBackground = () => {
      const cam = cameraRef.current, frame = frameRef.current;
      const zone = Math.min(2, Math.floor(playerRef.current.x / 2000));
      const palettes = [
        ["#78b9d9","#fff0cf","#9bb8c5","#76a5a2","#548c78","#356d55"],
        ["#8fa8d2","#f5d7c5","#a6a0c5","#768ca9","#567e83","#385e68"],
        ["#b18fbd","#ffd0a1","#b79ab5","#927f9e","#786d83","#55566e"]
      ];
      const [sky,horizon,far,mid,near,trees] = palettes[zone];
      const g = ctx.createLinearGradient(0,0,0,GROUND_Y);
      g.addColorStop(0,sky); g.addColorStop(1,horizon);
      ctx.fillStyle=g; ctx.fillRect(0,0,CANVAS_W,CANVAS_H);
      ctx.fillStyle="#fff0c0"; ctx.beginPath(); ctx.arc(CANVAS_W*.77,GROUND_Y*.23,36,0,Math.PI*2); ctx.fill();
      const wrap=(x:number,w:number)=>((x%w)+w)%w;
      for(let i=0;i<Math.ceil(CANVAS_W/180)+2;i++){
        const x=Math.round(wrap(i*180-cam*.07+frame*.12,CANVAS_W+360)-180);
        const y=35+(i%3)*35;
        ctx.fillStyle="#e8e0dc"; ctx.fillRect(x,y+12,100,14);
        ctx.fillStyle="#fff5e7"; ctx.fillRect(x+12,y+4,72,16); ctx.fillRect(x+30,y-6,38,18);
      }
      for(const [speed,color,step,height] of [[.16,far,220,220],[.32,mid,150,145],[.52,near,110,80]] as const){
        const start=Math.floor(cam*speed/step);
        ctx.fillStyle=color;
        for(let i=start-1;i<start+CANVAS_W/step+2;i++){
          const x=Math.round(i*step-cam*speed), h=height+Math.sin(i*12.7)*height*.25;
          for(let k=0;k<step;k+=5){
            const rise=Math.round(Math.sin(Math.PI*k/step)*h/5)*5;
            ctx.fillRect(x+k,GROUND_Y-rise,5,rise);
          }
        }
      }
      const start=Math.floor(cam*.65/85);
      for(let i=start-1;i<start+CANVAS_W/85+2;i++){
        const x=Math.round(i*85-cam*.65), h=45+Math.abs(Math.sin(i*9))*65;
        ctx.fillStyle=trees; ctx.fillRect(x-3,GROUND_Y-h,6,h);
        for(let k=0;k<3;k++){
          const w=16+k*12, y=GROUND_Y-h+k*17;
          ctx.fillRect(x-w/2,y,w,17);
        }
      }
      ctx.fillStyle="#805443";ctx.fillRect(0,GROUND_Y,CANVAS_W,100);
      for(let i=Math.floor(cam/24);i<(cam+CANVAS_W)/24+1;i++){
        const x=Math.round(i*24-cam);
        ctx.fillStyle=i%2?"#a16c50":"#69463d";
        ctx.fillRect(x,GROUND_Y+24+Math.abs(Math.sin(i*19))*58,8,4);
        ctx.fillStyle="#39734d";ctx.fillRect(x,GROUND_Y-5,3,8);
        if(i%7===0){ctx.fillStyle="#fff1ae";ctx.fillRect(x-3,GROUND_Y-12,9,5);ctx.fillStyle="#eaa66b";ctx.fillRect(x,GROUND_Y-11,3,3);}
      }
      ctx.fillStyle="#477c50";ctx.fillRect(0,GROUND_Y,CANVAS_W,13);
      ctx.fillStyle="#a4ce77";ctx.fillRect(0,GROUND_Y,CANVAS_W,4);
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
      ctx.fillText(coinsRef.current.filter(c => c.collected).length >= REQUIRED_COOKIES ? "GOAL" : "NEED 8 COOKIES", fx - 40, GROUND_Y - 170);
    };

    const drawHUD = () => {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(10, 10, 200, 40);
      ctx.fillStyle = "#f1c40f";
      ctx.font = "12px 'Press Start 2P'";
      ctx.fillText(`★ ${scoreRef.current}`, 20, 36);
      ctx.fillStyle = "#e74c3c";
      ctx.fillText(`🍪 ${coinsRef.current.filter(c => c.collected).length}/${REQUIRED_COOKIES}`, 100, 36);
    };

    const loop = (now: number) => {
      animId = requestAnimationFrame(loop);
      accumulator += lastTick ? Math.min(now - lastTick, 83) : stepMs;
      lastTick = now;
      const p = playerRef.current;
      while (accumulator >= stepMs) {
      accumulator -= stepMs;
      frameRef.current++;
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
          if (!p.lastShot || frameRef.current - p.lastShot >= 10) {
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
        p.x = Math.max(0, Math.min(LEVEL_WIDTH - p.w, p.x));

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
        if (gameStateRef.current === "playing" && p.x + p.w > FLAG_X && coinsRef.current.filter(c => c.collected).length >= REQUIRED_COOKIES) {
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
        cameraRef.current += (targetCam - cameraRef.current) * 0.22;
        if (cameraRef.current < 0) cameraRef.current = 0;
        if (cameraRef.current > LEVEL_WIDTH - CANVAS_W) cameraRef.current = LEVEL_WIDTH - CANVAS_W;
      }

      }
      // Draw
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      drawBackground();
      PLATFORMS.forEach(drawPlatform);
      coinsRef.current.forEach(drawCoin);
      monstersRef.current.forEach(drawMonster);
      projectilesRef.current.forEach(drawProjectile);
      drawFlag();
      drawChibi(ctx, p.x - cameraRef.current, p.y, frameRef.current, p.vx, p.vy,
        p.facingRight !== false, !!p.lastShot && frameRef.current - p.lastShot < 7);
      drawHUD();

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
            Collect at least 8 cookies, defeat monsters and reach the magical reward!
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
        <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: "#181b13", paddingTop: "max(8px, env(safe-area-inset-top))", paddingBottom: "max(8px, env(safe-area-inset-bottom))", paddingLeft: "max(12px, env(safe-area-inset-left))", paddingRight: "max(12px, env(safe-area-inset-right))" }}>
          <div className="mx-auto grid min-h-full w-full max-w-6xl gap-3 items-center" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))" }}>
          <div className="relative flex items-center justify-center min-w-0 rounded-xl" style={{ background: "radial-gradient(ellipse at center, transparent 35%, rgba(116,87,27,.24) 100%)" }}>
          <img
            src="/pragna-win.jpg"
            alt="Pragna victory"
            className="block w-full h-auto object-contain rounded-lg" style={{ maxHeight: "min(72dvh, 760px)", filter: "drop-shadow(0 12px 24px rgba(0,0,0,.35))" }}
          />
          </div>
          <div className="relative flex flex-col items-center text-center px-3 py-4 sm:py-6 w-full max-w-xl mx-auto gap-3 rounded-2xl" style={{ background: "linear-gradient(180deg, transparent, rgba(116,87,27,.24))", border: "1px solid rgba(116,87,27,.24)" }}>
            <h1 style={{ color: "#f5d58a", fontSize: "clamp(15px, 3.4vw, 28px)", lineHeight: 1.5 }} className="pixel-text mb-1 drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] flex flex-col items-center gap-1 w-full uppercase">
              <span>🎉 Yo BITCH</span>
              <span>I DID it 🎉</span>
            </h1>
            <p className="pixel-text text-xs md:text-lg mb-2 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
              Happy Birthday! 🎂🌿
            </p>
            <p className="pixel-text text-xs text-white/90">Score: {score} ★</p>
            <p className="pixel-text text-[10px] text-white/80">Cookies: {coinsRef.current.filter(c => c.collected).length}/{REQUIRED_COOKIES}</p>
            <button
              onClick={() => {
                if (winAudioRef.current) {
                  winAudioRef.current.pause();
                  winAudioRef.current.currentTime = 0;
                }
                setGameState("video");
              }}
              style={{ background: "#e7c46d", color: "#211c12" }} className="pixel-text w-full max-w-xs px-4 py-3 min-h-[48px] rounded-xl text-xs sm:text-sm hover:brightness-110 transition uppercase"
            >
              ▶ SWAG WALK
            </button>
          </div>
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
        <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: "#21131b", paddingTop: "max(8px, env(safe-area-inset-top))", paddingBottom: "max(8px, env(safe-area-inset-bottom))", paddingLeft: "max(12px, env(safe-area-inset-left))", paddingRight: "max(12px, env(safe-area-inset-right))" }}>
          <div className="mx-auto grid min-h-full w-full max-w-6xl gap-3 items-center" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))" }}>
          <div className="relative flex items-center justify-center min-w-0 rounded-xl" style={{ background: "radial-gradient(ellipse at center, transparent 35%, rgba(112,34,57,.25) 100%)" }}>
          <img
            src="/pragna-death.jpg"
            alt="Pragna game over"
            className="block w-full h-auto object-contain rounded-lg" style={{ maxHeight: "min(72dvh, 760px)", filter: "drop-shadow(0 12px 24px rgba(0,0,0,.35))" }}
          />
          </div>
          <div className="relative flex flex-col items-center text-center px-3 py-4 sm:py-6 w-full max-w-xl mx-auto gap-3 rounded-2xl" style={{ background: "linear-gradient(180deg, transparent, rgba(112,34,57,.25))", border: "1px solid rgba(112,34,57,.25)" }}>
            <h1 style={{ color: "#ff929e", fontSize: "clamp(15px, 3.4vw, 28px)", lineHeight: 1.5 }} className="pixel-text mb-1 drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] flex flex-col items-center gap-1 w-full">
              <span>💀 OH NO! 💀</span>
              <span>PRAGNA DIED!</span>
            </h1>
            <p className="pixel-text text-xs mb-0 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">Score: {score} ★</p>
            <p className="pixel-text text-[10px] mb-1 text-white/90 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
              Don't give up Pragna! Try again! 💪
            </p>
            <p className="pixel-text text-[10px] text-white/80">Cookies: {coinsRef.current.filter(c => c.collected).length}/{REQUIRED_COOKIES}</p>
            <button
              onClick={startGame}
              style={{ background: "#b43c50", color: "#ffffff" }} className="pixel-text w-full max-w-xs px-4 py-3 min-h-[48px] rounded-xl text-xs sm:text-sm hover:brightness-110 transition uppercase"
            >
              ▶ TRY AGAIN
            </button>
          </div>
          </div>
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="border-2 border-border rounded-lg max-w-full max-h-[80dvh] object-contain"
        style={{ imageRendering: "pixelated" }}
      />

      {/* Mobile controls */}
      <div className="md:hidden flex flex-wrap justify-center gap-2 mt-4 touch-none">
        <button
          className="pixel-text bg-muted text-foreground px-3 py-4 rounded-lg text-xs active:bg-accent"
          onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); handleTouch("ArrowLeft", true); }}
          onPointerUp={() => handleTouch("ArrowLeft", false)}
          onPointerCancel={() => handleTouch("ArrowLeft", false)}
        >
          ◀
        </button>
        <button
          className="pixel-text bg-primary text-primary-foreground px-3 py-4 rounded-lg text-xs active:scale-95"
          onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); handleTouch(" ", true); }}
          onPointerUp={() => handleTouch(" ", false)}
          onPointerCancel={() => handleTouch(" ", false)}
        >
          JUMP
        </button>
        <button
          className="pixel-text bg-muted text-foreground px-3 py-4 rounded-lg text-xs active:bg-accent"
          onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); handleTouch("ArrowRight", true); }}
          onPointerUp={() => handleTouch("ArrowRight", false)}
          onPointerCancel={() => handleTouch("ArrowRight", false)}
        >
          ▶
        </button>
        <button
          className="pixel-text bg-destructive text-destructive-foreground px-3 py-4 rounded-lg text-xs active:scale-95"
          onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); handleTouch("x", true); }}
          onPointerUp={() => handleTouch("x", false)}
          onPointerCancel={() => handleTouch("x", false)}
        >
          SHOOT
        </button>
      </div>
    </div>
  );
}
