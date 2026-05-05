/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let countdown = 10;
    let frameCount = 0;
    let nextObstacleFrame = 0;
    let nextNodeFrame = 0;
    
    let width = canvas.width;
    let height = canvas.height;
    
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    window.addEventListener('resize', resize);
    resize();

    const groundY = height * 0.75;
    
    const player = {
      x: Math.min(width * 0.15, 150),
      y: groundY,
      width: 40,
      height: 40,
      vy: 0,
      gravity: 0.6,
      jumpStrength: -22,
      isGrounded: true,
    };

    const obstacles: any[] = [];
    const nodes: any[] = [];
    const particles: any[] = [];
    const fluidSwarm: any[] = [];

    let isGameOver = false;
    let isGameWon = false;
    let winFrameCount = 0;

    const handleJump = () => {
      if (countdown > 7) {
        // Linear/rigid jump
        if (player.isGrounded) {
          player.vy = player.jumpStrength * 0.8;
          player.isGrounded = false;
        }
      } else if (countdown > 3) {
        // Normal jump with trail
        if (player.isGrounded) {
          player.vy = player.jumpStrength;
          player.isGrounded = false;
          // Spawn jump particles
          for(let i = 0; i < 15; i++) {
            particles.push({
              x: player.x + Math.random() * player.width,
              y: player.y + player.height,
              vx: (Math.random() - 0.5) * 4,
              vy: Math.random() * 2,
              life: 1,
              color: `hsl(${(frameCount * 2) % 360}, 80%, 60%)`
            });
          }
        }
      } else {
        // Fluid burst jump
        if (player.isGrounded || player.vy > 0) { // allows slightly more leniency/double jump feel
          player.vy = player.jumpStrength;
          player.isGrounded = false;
          player.gravity = 0.4; // floatier
          
          for(let i = 0; i < 30; i++) {
            fluidSwarm.push({
              x: player.x + player.width/2,
              y: player.y + player.height,
              vx: (Math.random() - 0.5) * 6,
              vy: Math.random() * 4,
              life: 1,
              size: Math.random() * 8 + 4,
              hue: (frameCount * 2) % 360
            });
          }
        }
      }
    };

    const handleInput = (e: KeyboardEvent | TouchEvent) => {
      if (e.type === 'keydown' && (e as KeyboardEvent).code === 'Space') {
        e.preventDefault();
        if (!isGameOver && !isGameWon) handleJump();
      } else if (e.type === 'keydown' && (e as KeyboardEvent).code === 'Enter') {
        // debug shortcut to instantly win
        if (!isGameWon) {
          countdown = 0;
          isGameWon = true;
          obstacles.length = 0;
          nodes.length = 0;
          for(let p = 0; p < 150; p++) {
            fluidSwarm.push({
               x: player.x + player.width/2,
               y: player.y + player.height/2,
               vx: (Math.random() - 0.5) * 20,
               vy: (Math.random() - 0.5) * 20,
               life: 2,
               size: Math.random() * 10 + 5,
               hue: Math.random() * 360
            });
          }
        }
      } else if (e.type === 'touchstart') {
        // Ignore touch on button, handled by click
        if ((e.target as HTMLElement).id === 'restartBtn') return;
        if (!isGameOver && !isGameWon) handleJump();
      }
    };

    window.addEventListener('keydown', handleInput, { passive: false });
    window.addEventListener('touchstart', handleInput, { passive: false });

    const restartBtnClicked = () => {
       if (isGameOver || isGameWon) resetGame();
    };

    const resetGame = () => {
      countdown = 10;
      player.y = groundY;
      player.vy = 0;
      player.isGrounded = true;
      player.gravity = 0.6;
      obstacles.length = 0;
      nodes.length = 0;
      particles.length = 0;
      fluidSwarm.length = 0;
      isGameOver = false;
      isGameWon = false;
      winFrameCount = 0;
      frameCount = 0;

      const btn = document.getElementById('restartBtn');
      if (btn) btn.classList.add('hidden');

      nodes.push({
        x: Math.max(width * 0.5, 400),
        y: groundY - 75,
        radius: 15,
        vx: -4,
        angle: 0
      });

      obstacles.push({
        x: Math.max(width * 0.8, 600),
        y: groundY - 40,
        width: 30,
        height: 40,
        vx: -5
      });

      nextNodeFrame = 60;
      nextObstacleFrame = 50;
    };

    const update = () => {
      if (isGameWon) {
        winFrameCount++;
        // Keep particles moving for celebration
        for(let i = particles.length - 1; i >= 0; i--) {
          particles[i].x += particles[i].vx;
          particles[i].y += particles[i].vy;
          particles[i].life -= 0.02;
          if(particles[i].life <= 0) particles.splice(i, 1);
        }
        for(let i = fluidSwarm.length - 1; i >= 0; i--) {
          fluidSwarm[i].x += fluidSwarm[i].vx;
          fluidSwarm[i].y += fluidSwarm[i].vy;
          fluidSwarm[i].life -= 0.01;
          fluidSwarm[i].size *= 0.98;
          // attract fluid to center
          const dx = width/2 - fluidSwarm[i].x;
          const dy = height/2 - fluidSwarm[i].y;
          fluidSwarm[i].vx += dx * 0.001;
          fluidSwarm[i].vy += dy * 0.001;
          if(fluidSwarm[i].life <= 0) fluidSwarm.splice(i, 1);
        }
        if (winFrameCount % 5 === 0) {
           fluidSwarm.push({
             x: width/2 + (Math.random()-0.5)*width,
             y: height/2 + (Math.random()-0.5)*height,
             vx: (Math.random() - 0.5) * 4,
             vy: (Math.random() - 0.5) * 4,
             life: 1.5,
             size: Math.random() * 8 + 3,
             hue: (winFrameCount * 2) % 360
           });
        }
        return;
      }
      if (isGameOver) {
        const btn = document.getElementById('restartBtn');
        if (btn) btn.classList.remove('hidden');
        return;
      }
      frameCount++;

      const stageSpeed = countdown <= 3 ? 1.8 : countdown <= 7 ? 1.3 : 1.0;
      
      // Rigid gravity in stage 1, normal in 2, floaty in 3
      if (countdown > 7) {
        player.vy += player.gravity * 1.5; 
      } else {
        player.vy += player.gravity;
      }
      
      player.y += player.vy;

      if (player.y > groundY - player.height) {
        player.y = groundY - player.height;
        player.vy = 0;
        player.isGrounded = true;
      }

      // Start spawning obstacles
      if (frameCount >= nextObstacleFrame) {
        const minFrames = countdown <= 3 ? 100 : (countdown <= 7 ? 80 : 90);
        const maxFrames = countdown <= 3 ? 150 : (countdown <= 7 ? 120 : 140);
        nextObstacleFrame = frameCount + minFrames + Math.random() * (maxFrames - minFrames);

        obstacles.push({
          x: width,
          y: groundY - 40,
          width: 30,
          height: 40,
          vx: -5 * stageSpeed
        });
      }

      // Nodes - want them frequently enough to progress
      if (frameCount >= nextNodeFrame) {
        const nodeMin = countdown <= 3 ? 90 : 100;
        const nodeMax = countdown <= 3 ? 130 : 150;
        nextNodeFrame = frameCount + nodeMin + Math.random() * (nodeMax - nodeMin);
        
        const nodeYOffset = countdown > 7 
          ? 70 + Math.random() * 40 // Lower for the first phase specifically
          : 80 + Math.random() * 80;

        nodes.push({
          x: width,
          y: groundY - nodeYOffset,
          radius: 15,
          vx: -4 * stageSpeed,
          angle: 0
        });
      }

      for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x += obstacles[i].vx;
        
        // Collsion bounds slightly forgiving
        const hitMargin = 10;
        if (
          player.x + hitMargin < obstacles[i].x + obstacles[i].width &&
          player.x + player.width - hitMargin > obstacles[i].x &&
          player.y + hitMargin < obstacles[i].y + obstacles[i].height &&
          player.y + player.height - hitMargin > obstacles[i].y
        ) {
          isGameOver = true;
        }

        if (obstacles[i].x + obstacles[i].width < 0) {
          obstacles.splice(i, 1);
        }
      }

      for (let i = nodes.length - 1; i >= 0; i--) {
        nodes[i].x += nodes[i].vx;
        nodes[i].angle += 0.05;
        // Bobbing motion for nodes
        if (countdown <= 7) {
          nodes[i].y += Math.sin(nodes[i].angle) * 1.5;
        }

        const dx = player.x + player.width/2 - nodes[i].x;
        const dy = player.y + player.height/2 - nodes[i].y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        const collisionThreshold = countdown <= 3 ? nodes[i].radius + player.width : nodes[i].radius + player.width/2;

        if (dist < collisionThreshold) {
          nodes.splice(i, 1);
          
          if (countdown > 0) {
            countdown--;
            
            if (countdown === 0) {
              isGameWon = true;
              obstacles.length = 0;
              nodes.length = 0;
              for(let p = 0; p < 150; p++) {
                fluidSwarm.push({
                   x: player.x + player.width/2,
                   y: player.y + player.height/2,
                   vx: (Math.random() - 0.5) * 20,
                   vy: (Math.random() - 0.5) * 20,
                   life: 2,
                   size: Math.random() * 10 + 5,
                   hue: Math.random() * 360
                });
              }
            } else {
              for(let p = 0; p < 25; p++) {
                particles.push({
                  x: player.x + player.width/2,
                  y: player.y + player.height/2,
                  vx: (Math.random() - 0.5) * 10,
                  vy: (Math.random() - 0.5) * 10,
                  life: 1,
                  color: countdown <= 3 ? `hsl(${(frameCount * 2) % 360}, 100%, 75%)` : '#fff'
                });
              }
            }
          }
        } else if (nodes[i].x + nodes[i].radius < 0) {
          nodes.splice(i, 1);
        }
      }

      for(let i = particles.length - 1; i >= 0; i--) {
        particles[i].x += particles[i].vx;
        particles[i].y += particles[i].vy;
        particles[i].life -= 0.02;
        if(particles[i].life <= 0) particles.splice(i, 1);
      }

      if (countdown <= 7 && !player.isGrounded) {
         if (frameCount % 3 === 0) {
             particles.push({
               x: player.x,
               y: player.y + player.height,
               vx: -2 + Math.random(),
               vy: Math.random() - 0.5,
               life: 0.8,
               color: `hsl(${(frameCount) % 360}, 80%, 60%)`
             });
         }
      }

      if (countdown <= 3) {
        fluidSwarm.push({
          x: player.x + player.width/2 + (Math.random()-0.5)*player.width,
          y: player.y + player.height/2 + (Math.random()-0.5)*player.height,
          vx: -stageSpeed * 2 + (Math.random() - 0.5) * 2,
          vy: (Math.random() - 0.5) * 2,
          life: 1,
          size: Math.random() * 8 + 4,
          hue: (frameCount * 1.5) % 360
        });

        for(let i = fluidSwarm.length - 1; i >= 0; i--) {
          fluidSwarm[i].x += fluidSwarm[i].vx;
          fluidSwarm[i].y += fluidSwarm[i].vy;
          fluidSwarm[i].life -= 0.015;
          fluidSwarm[i].size *= 0.96;
          if(fluidSwarm[i].life <= 0) fluidSwarm.splice(i, 1);
        }
      } else {
        fluidSwarm.length = 0; 
      }
    };

    const drawDino = (px: number, py: number, fillStyle: string, isRunning: boolean, frame: number) => {
      const dinoPixels = [
        [0,0,0,0,0,0,1,1,1,1,0],
        [0,0,0,0,0,0,1,0,1,1,1],
        [0,0,0,0,0,0,1,1,1,1,1],
        [0,0,0,0,0,0,1,1,1,0,0],
        [1,0,0,0,1,1,1,1,0,0,0],
        [1,1,0,1,1,1,1,1,0,0,0],
        [1,1,1,1,1,1,1,0,0,0,0],
        [0,1,1,1,1,1,1,0,0,0,0],
        [0,0,1,1,1,1,0,0,0,0,0],
        [0,0,0,1,1,1,0,0,0,0,0],
        [0,0,0,1,0,1,0,0,0,0,0],
        [0,0,0,1,0,1,0,0,0,0,0]
      ];

      if (isRunning) {
        if (Math.floor(frame / 6) % 2 === 0) {
          dinoPixels[10][5] = 0;
          dinoPixels[11][5] = 0;
        } else {
          dinoPixels[10][3] = 0;
          dinoPixels[11][3] = 0;
        }
      }

      const pSize = player.width / 11;
      ctx.save();
      ctx.translate(px, py + player.height - (dinoPixels.length * pSize));
      ctx.fillStyle = fillStyle;
      for (let r = 0; r < dinoPixels.length; r++) {
        for (let c = 0; c < dinoPixels[r].length; c++) {
          if (dinoPixels[r][c] === 1) {
            ctx.fillRect(c * pSize, r * pSize, pSize, pSize);
          }
        }
      }
      ctx.restore();
    };

    const drawGoogleIcon = (px: number, py: number, size: number) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(size / 24, size / 24);
      
      const p1 = new Path2D("M22.56,12.25 C22.56,11.47 22.49,10.72 22.36,10 H12 V14.26 H17.92 C17.66,15.63 16.88,16.79 15.71,17.57 V20.34 H19.28 C21.36,18.42 22.56,15.6 22.56,12.25 Z"); // Blue
      const p2 = new Path2D("M12,23 C14.97,23 17.46,22.02 19.28,20.34 L15.71,17.57 C14.73,18.23 13.48,18.63 12,18.63 C9.14,18.63 6.71,16.7 5.84,14.1 H2.27 V16.87 C4.08,20.47 7.76,23 12,23 Z"); // Green
      const p3 = new Path2D("M5.84,14.1 C5.62,13.44 5.49,12.74 5.49,12 C5.49,11.26 5.62,10.56 5.84,9.9 V7.13 H2.27 C1.52,8.61 1.1,10.26 1.1,12 C1.1,13.74 1.52,15.39 2.27,16.87 L5.84,14.1 Z"); // Yellow
      const p4 = new Path2D("M12,5.38 C13.62,5.38 15.06,5.94 16.21,7.02 L19.36,3.87 C17.46,2.09 14.97,1.1 12,1.1 C7.76,1.1 4.08,3.53 2.27,7.13 L5.84,9.9 C6.71,7.3 9.14,5.38 12,5.38 Z"); // Red

      ctx.fillStyle = '#4285F4'; ctx.fill(p1);
      ctx.fillStyle = '#34A853'; ctx.fill(p2);
      ctx.fillStyle = '#FBBC05'; ctx.fill(p3);
      ctx.fillStyle = '#EA4335'; ctx.fill(p4);
      
      ctx.restore();
    };

    const drawGeminiIcon = (px: number, py: number, size: number, frame: number) => {
      ctx.save();
      const scaleBreathe = 1 + Math.sin(frame*0.1)*0.05;
      ctx.translate(px + size/2, py + size/2);
      ctx.scale((size / 24) * scaleBreathe, (size / 24) * scaleBreathe);
      ctx.translate(-12, -12);

      const geminiPath = new Path2D("M12,2 C12,7.52 7.52,12 2,12 C7.52,12 12,16.48 12,22 C12,16.48 16.48,12 22,12 C16.48,12 12,7.52 12,2 Z");
      
      const hue = (frame * 3) % 360;
      const grad = ctx.createLinearGradient(0, 0, 24, 24);
      grad.addColorStop(0, `hsl(${hue}, 100%, 75%)`);
      grad.addColorStop(1, `hsl(${(hue + 60) % 360}, 100%, 65%)`);
      
      ctx.fillStyle = grad;
      ctx.fill(geminiPath);
      ctx.restore();
    };

    const drawIOLogo = (px: number, py: number, scaleFactor: number, alpha: number, frame: number) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(scaleFactor, scaleFactor);
      ctx.globalAlpha = alpha;

      // 1. Google I/O Header
      ctx.save();
      ctx.font = 'bold 40px "Product Sans", "Inter", sans-serif'; 
      const textWidth = ctx.measureText('Google').width;
      const gap = 16;
      const miniIoScale = 0.28;
      const miniIoWidth = 285 * miniIoScale; 
      const totalHeaderWidth = textWidth + gap + miniIoWidth;
      const headerStartX = -totalHeaderWidth / 2;

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Google', headerStartX, -135);
      
      // Mini I/O block 
      ctx.translate(headerStartX + textWidth + gap, -135); 
      ctx.scale(miniIoScale, miniIoScale);
      ctx.fillStyle = '#fff';
      
      // Mini "I"
      ctx.fillRect(0, -70, 45, 140);
      
      // Mini "/"
      ctx.beginPath();
      ctx.moveTo(65, 80);
      ctx.lineTo(85, 80);
      ctx.lineTo(125, -80);
      ctx.lineTo(105, -80);
      ctx.closePath();
      ctx.fill();

      // Mini "O" 
      ctx.beginPath();
      ctx.arc(210, 0, 75, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = '#000000'; // match dark bg
      ctx.beginPath();
      ctx.arc(210, 0, 30, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();

      // 2. Big I/O Logo
      ctx.save();
      ctx.translate(-35, 0); // Center the 330px wide logo perfectly

      // Big "I"
      ctx.save();
      ctx.beginPath();
      ctx.rect(-130, -70, 70, 140);
      ctx.clip();
      ctx.fillStyle = '#4285F4'; ctx.fill();
      
      const ox1 = Math.sin(frame * 0.03) * 30;
      const oy1 = Math.cos(frame * 0.04) * 30;
      const r1 = ctx.createRadialGradient(-130 + ox1, -70 + oy1, 0, -130 + ox1, -70 + oy1, 140 + Math.sin(frame*0.02)*20);
      r1.addColorStop(0, '#34A853'); r1.addColorStop(1, 'rgba(52, 168, 83, 0)');
      ctx.fillStyle = r1; ctx.fill();

      const ox2 = Math.sin(frame * 0.05 + 2) * 20;
      const oy2 = Math.cos(frame * 0.03 + 1) * 20;
      const r2 = ctx.createRadialGradient(-130 + ox2, 70 + oy2, 0, -130 + ox2, 70 + oy2, 120 + Math.cos(frame*0.03)*15);
      r2.addColorStop(0, '#FBBC05'); r2.addColorStop(1, 'rgba(251, 188, 5, 0)');
      ctx.fillStyle = r2; ctx.fill();

      const ox3 = Math.sin(frame * 0.04 + 4) * 25;
      const oy3 = Math.cos(frame * 0.05 + 3) * 25;
      const r3 = ctx.createRadialGradient(-60 + ox3, 70 + oy3, 0, -60 + ox3, 70 + oy3, 120 + Math.sin(frame*0.04)*20);
      r3.addColorStop(0, '#EA4335'); r3.addColorStop(1, 'rgba(234, 67, 53, 0)');
      ctx.fillStyle = r3; ctx.fill();
      ctx.restore();

      // Big "/"
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(-35, 80);
      ctx.lineTo(-15, 80);
      ctx.lineTo(25, -80);
      ctx.lineTo(5, -80);
      ctx.closePath();
      ctx.fill();

      // Big "O"
      ctx.save();
      ctx.beginPath();
      ctx.arc(125, 0, 75, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#4285F4'; ctx.fill();

      const ox4 = Math.sin(frame * 0.03 + 1) * 30;
      const oy4 = Math.cos(frame * 0.04 + 2) * 30;
      const r4 = ctx.createRadialGradient(65 + ox4, -60 + oy4, 0, 65 + ox4, -60 + oy4, 140 + Math.sin(frame*0.03)*20);
      r4.addColorStop(0, '#34A853'); r4.addColorStop(1, 'rgba(52, 168, 83, 0)');
      ctx.fillStyle = r4; ctx.fill();

      const ox5 = Math.sin(frame * 0.05 + 3) * 25;
      const oy5 = Math.cos(frame * 0.03 + 4) * 25;
      const r5 = ctx.createRadialGradient(200 + ox5, 0 + oy5, 0, 200 + ox5, 0 + oy5, 120 + Math.cos(frame*0.04)*15);
      r5.addColorStop(0, '#FBBC05'); r5.addColorStop(1, 'rgba(251, 188, 5, 0)');
      ctx.fillStyle = r5; ctx.fill();

      const ox6 = Math.sin(frame * 0.04 + 5) * 30;
      const oy6 = Math.cos(frame * 0.05 + 6) * 30;
      const r6 = ctx.createRadialGradient(125 + ox6, 75 + oy6, 0, 125 + ox6, 75 + oy6, 120 + Math.sin(frame*0.02)*20);
      r6.addColorStop(0, '#EA4335'); r6.addColorStop(1, 'rgba(234, 67, 53, 0)');
      ctx.fillStyle = r6; ctx.fill();
      ctx.restore();
      
      ctx.restore(); // Restore from -35 translation

      // 3. Bottom text
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '24px "Product Sans", "Inter", sans-serif';
      ctx.fillText('May 19–20, 2026', 0, 110);
      ctx.font = 'bold 24px "Product Sans", "Inter", sans-serif';
      ctx.fillText('io.google', 0, 145);

      ctx.restore();
    };

    const draw = () => {
      // Draw Theme Background
      if (countdown <= 3) {
        ctx.fillStyle = `rgba(10, 15, 30, ${isGameOver ? 1 : 0.8})`; 
      } else if (countdown <= 7) {
        ctx.fillStyle = `rgba(30, 30, 40, ${isGameOver ? 1 : 0.6})`;
      } else {
        ctx.fillStyle = `rgba(240, 240, 245, ${isGameOver ? 1 : 1})`; // Glides in monochrome
      }
      ctx.fillRect(0, 0, width, height);

      // Central Countdown Number (Frosted/Massive)
      if (countdown > 0) {
        ctx.save();
        ctx.translate(width / 2, height / 2);
        ctx.font = 'bold 50vmin "Inter", "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const numStr = countdown.toString();
        if (countdown <= 3) {
          const hue = (frameCount * 0.5) % 360;
          ctx.fillStyle = `hsla(${hue}, 80%, 70%, 0.15)`;
          ctx.shadowColor = `hsla(${hue}, 100%, 60%, 0.5)`;
          ctx.strokeStyle = `hsla(${hue}, 80%, 70%, 0.3)`;
          ctx.shadowBlur = 40;
        } else if (countdown <= 7) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.shadowColor = 'rgba(255, 255, 255, 0.2)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
          ctx.shadowBlur = 20;
        } else {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.03)';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.05)';
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
          ctx.shadowBlur = 15;
        }
        
        ctx.fillText(numStr, 0, 0);
        ctx.lineWidth = 4;
        ctx.strokeText(numStr, 0, 0);
        ctx.restore();
      }

      // Ground Line
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(width, groundY);
      if (countdown <= 3) {
        ctx.strokeStyle = `hsla(${(frameCount) % 360}, 100%, 50%, 0.5)`;
        ctx.lineWidth = 3;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 15;
      } else if (countdown <= 7) {
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 0;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Draw standard particles
      for(let p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, countdown > 7 ? 3 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Draw fluid swarm
      if (countdown <= 3) {
        ctx.globalCompositeOperation = 'screen';
        for(let p of fluidSwarm) {
          ctx.fillStyle = `hsla(${p.hue}, 100%, 65%, ${p.life})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      // Draw Character
      if (!isGameWon) {
        if (countdown > 7) {
          // Monochrome static pixel dinosaur
          drawDino(player.x, player.y, '#222', player.isGrounded && !isGameOver, frameCount);
        } else if (countdown > 3) {
          // Google Icon
          const hue = (frameCount * 2) % 360;
          ctx.shadowColor = `hsl(${hue}, 80%, 60%)`;
          ctx.shadowBlur = 10;
          drawGoogleIcon(player.x, player.y, player.width);
          ctx.shadowBlur = 0;
        } else {
          // Gemini Icon (with fluid qualities)
          ctx.shadowColor = '#fff';
          ctx.shadowBlur = 25;
          drawGeminiIcon(player.x, player.y, player.width, frameCount);
          ctx.shadowBlur = 0;
        }
      }

      // Draw Obstacles
      for (let obs of obstacles) {
        if (countdown > 7) {
          ctx.fillStyle = '#111';
          ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        } else if (countdown > 3) {
          ctx.fillStyle = '#222';
          ctx.strokeStyle = '#444';
          ctx.lineWidth = 2;
          ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
          ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
        } else {
          ctx.shadowColor = `hsl(${(frameCount) % 360}, 100%, 30%)`;
          ctx.shadowBlur = 15;
          ctx.fillStyle = '#050510';
          ctx.strokeStyle = `hsl(${(frameCount) % 360}, 100%, 50%)`;
          ctx.lineWidth = 2;
          // Futuristic pillar
          ctx.beginPath();
          ctx.moveTo(obs.x, obs.y + obs.height);
          ctx.lineTo(obs.x + 5, obs.y);
          ctx.lineTo(obs.x + obs.width - 5, obs.y);
          ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }

      // Draw Nodes
      for (let node of nodes) {
        ctx.save();
        if (countdown > 7) {
          // Draw as a small book
          const w = node.radius * 2;
          const h = node.radius * 1.4;
          // Book Cover
          ctx.fillStyle = '#333';
          ctx.fillRect(node.x - w/2, node.y - h/2, w, h);
          // Book Pages
          ctx.fillStyle = '#ccc';
          ctx.fillRect(node.x - w/2 + 2, node.y - h/2 + 2, w - 4, h - 4);
          // Book Spine/Binding
          ctx.fillStyle = '#111';
          ctx.fillRect(node.x - 3, node.y - h/2, 6, h);
          // Small spine details
          ctx.fillStyle = '#fff';
          ctx.fillRect(node.x - 2, node.y - h/2 + 4, 4, 2);
          ctx.fillRect(node.x - 2, node.y + h/2 - 6, 4, 2);
        } else if (countdown > 3) {
          // Mouse Cursor pointer for Search Engine Era
          ctx.translate(node.x - 6, node.y - 9);
          ctx.scale(1.2, 1.2);
          ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
          ctx.shadowBlur = 10 + Math.sin(frameCount * 0.1) * 5;
          ctx.fillStyle = '#fff';
          ctx.strokeStyle = '#222';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(12, 12);
          ctx.lineTo(7, 12);
          ctx.lineTo(10, 18);
          ctx.lineTo(6.5, 19.5);
          ctx.lineTo(3.5, 13.5);
          ctx.lineTo(0, 17);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Neural Synapse Core for AI Era
          ctx.translate(node.x, node.y);
          ctx.rotate((frameCount * 0.05 + node.angle) % (Math.PI * 2));
          
          const hue = (frameCount * 5 - node.x) % 360;
          ctx.shadowColor = `hsl(${hue}, 100%, 70%)`;
          ctx.shadowBlur = 15;
          
          ctx.strokeStyle = `hsl(${(hue + 60) % 360}, 80%, 60%)`;
          ctx.lineWidth = 1.5;
          const branches = 6;
          for(let b = 0; b < branches; b++) {
            const angle = (b / branches) * Math.PI * 2;
            const reach = node.radius * 1.3 + Math.sin(frameCount * 0.1 + b) * node.radius * 0.5;
            const xE = Math.cos(angle) * reach;
            const yE = Math.sin(angle) * reach;
            
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(Math.cos(angle + 0.5) * reach * 0.5, Math.sin(angle + 0.5) * reach * 0.5, xE, yE);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.arc(xE, yE, 2.5, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
          }
          
          ctx.beginPath();
          ctx.arc(0, 0, node.radius * 0.7 + Math.sin(frameCount * 0.2) * 2, 0, Math.PI*2);
          ctx.fillStyle = `hsl(${hue}, 100%, 80%)`;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, node.radius * 0.3, 0, Math.PI*2);
          ctx.fillStyle = '#fff';
          ctx.fill();
        }
        ctx.restore();
      }

      // Game Over Screen
      if (isGameOver) {
        ctx.fillStyle = countdown <= 3 ? 'rgba(0, 0, 0, 0.85)' : 'rgba(255, 255, 255, 0.85)';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = countdown <= 3 ? '#fff' : '#000';
        ctx.font = 'bold 40px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('EVOLUTION HALTED', width / 2, height / 2 - 20);
      }

      // Game Won Screen
      if (isGameWon) {
        const btn = document.getElementById('restartBtn');
        if (btn) btn.classList.remove('hidden');

        const winAlpha = Math.min(winFrameCount / 60, 1);
        ctx.fillStyle = `rgba(0, 0, 0, ${winAlpha * 0.95})`;
        ctx.fillRect(0, 0, width, height);

        const logoScaleMultiplier = Math.min(Math.max((winFrameCount - 30) / 40, 0), 1);
        const easeScale = 1 - Math.pow(1 - logoScaleMultiplier, 3);
        const logoScale = 0.5 + 0.8 * easeScale;

        drawIOLogo(width / 2, height / 2 - 40, logoScale, winAlpha, winFrameCount);

        ctx.fillStyle = `rgba(255, 255, 255, ${winAlpha})`;
        ctx.font = 'bold 30px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('EVOLUTION COMPLETE', width / 2, height / 2 - 200 * logoScale - 40);
      }
    };

    const loop = () => {
      update();
      draw();
      animationFrameId = requestAnimationFrame(loop);
    };
    const btn = document.getElementById('restartBtn');
    if (btn) {
      // Remove any old listeners to prevent duplicates during hot reload
      btn.removeEventListener('click', restartBtnClicked);
      btn.addEventListener('click', restartBtnClicked);
    }
    
    resetGame();
    loop();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', handleInput);
      window.removeEventListener('touchstart', handleInput);
      
      const btn = document.getElementById('restartBtn');
      if (btn) btn.removeEventListener('click', restartBtnClicked);

      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  useEffect(() => {
     const btn = document.getElementById('restartBtn');
     const resetHandler = () => {
         // This is a bit hacky since we want to call the inner resetGame
         // but that's handled by adding the listener directly in the first effect.
     };
     // Actually attach inside the main effect
  }, []);

  return (
    <div className="w-full h-screen overflow-hidden bg-black relative m-0 p-0 font-sans select-none">
      <canvas ref={canvasRef} className="block w-full h-full touchscreen-none" style={{ touchAction: 'none' }} />
      
      <button 
        id="restartBtn"
        className="absolute hidden px-8 py-3 font-mono text-base tracking-widest text-[#050510] bg-white rounded-full hover:bg-gray-200 hover:scale-105 active:scale-95 transition-all pointer-events-auto shadow-[0_0_20px_rgba(255,255,255,0.3)] z-50 font-bold"
        style={{ left: '50%', top: '75%', transform: 'translate(-50%, -50%)' }}
      >
        RESTART
      </button>

      {/* UI Elements */}
      <div className="absolute top-6 left-6 flex flex-col gap-1 pointer-events-none mix-blend-difference text-white opacity-60">
        <h1 className="text-sm font-mono tracking-[0.2em] uppercase font-bold text-gray-400">
          The Evolution of Knowing
        </h1>
        <p className="text-xs font-mono tracking-widest text-gray-500">
          The Freedom of Knowledge Acquisition
        </p>
      </div>

      <div className="absolute bottom-6 left-6 text-xs font-mono tracking-widest text-gray-400 pointer-events-none mix-blend-difference opacity-50 space-y-1">
        <p>Press SPACE or TAP to ascend</p>
      </div>
    </div>
  );
}
