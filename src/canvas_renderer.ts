import { PetRenderer, PetStates } from './renderer_interface';
import { ParticleSystem } from './particle_system';

interface PartTransform {
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
}

export class CanvasRenderer implements PetRenderer {
  private particles: ParticleSystem;

  // Animation tickers
  private animTime: number = 0;
  private blinkVal: number = 0; // 0.0 (open) to 1.0 (closed)
  private blinkTimer: number = 0;
  private randomLookTimer: number = 0;
  private randomLookX: number = 0;
  private randomLookY: number = 0;

  // Transition parameters
  private wakeProgress: number = 0.0; // 0.0 to 1.0 during yawn/wake
  private isWaking: boolean = false;
  private wakeTimer: number = 0;

  constructor(particles: ParticleSystem) {
    this.particles = particles;
  }

  public initialize(_canvas: HTMLCanvasElement): void {
    // Direct context rendering, no canvas reference retention needed
  }

  public update(dt: number, states: PetStates): void {
    this.animTime += dt;

    // 1. Manage Eyelid Blinking
    this.blinkTimer += dt;
    // Random blink every 3 to 8 seconds
    const nextBlinkTime = 3.0 + (this.animTime % 5.0);
    if (this.blinkTimer > nextBlinkTime) {
      this.blinkVal = 1.0; // Close
      this.blinkTimer = 0;
    }
    // Smooth blink recovery
    if (this.blinkVal > 0.0 && !states.isSleeping && states.activeState !== 'sad') {
      this.blinkVal -= dt * 8.0; // Quick open
      if (this.blinkVal < 0.0) this.blinkVal = 0.0;
    }

    // 2. Manage Wake/Yawn transition
    if (states.activeState === 'wake') {
      if (!this.isWaking) {
        this.isWaking = true;
        this.wakeTimer = 1.5; // Yawn for 1.5 seconds
        this.particles.spawnDust(100, 170, 8); // Dust puff on waking
      }

      this.wakeTimer -= dt;
      if (this.wakeTimer <= 0) {
        this.wakeTimer = 0;
        this.isWaking = false;
        states.activeState = 'idle'; // Reset back to idle
      }
      this.wakeProgress = this.wakeTimer / 1.5; // 1.0 down to 0.0
    } else {
      this.isWaking = false;
      this.wakeProgress = 0;
    }

    // 3. Spawn Sleep particles (Z's)
    if (states.isSleeping && Math.floor(this.animTime * 1.2) % 3 === 0) {
      if (Math.random() < 0.03) {
        this.particles.spawnZ(120, 75);
      }
    }

    // 4. Spawn Happy sparkles
    if (states.activeState === 'happy' && Math.random() < 0.15) {
      this.particles.spawnSparkles(100, 100, 1);
    }

    // 5. Random Micro Look Arounds
    if (states.activeState === 'idle' && !states.isSleeping) {
      this.randomLookTimer += dt;
      if (this.randomLookTimer > 4.0) {
        if (Math.random() < 0.5) {
          this.randomLookX = (Math.random() - 0.5) * 1.5;
          this.randomLookY = (Math.random() - 0.5) * 1.0;
        } else {
          this.randomLookX = 0;
          this.randomLookY = 0;
        }
        this.randomLookTimer = 0;
      }
      states.lookX = states.lookX * 0.9 + this.randomLookX * 0.1;
      states.lookY = states.lookY * 0.9 + this.randomLookY * 0.1;
    }
  }

  public render(ctx: CanvasRenderingContext2D, states: PetStates): void {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;

    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h - 75;

    let breathing = Math.sin(this.animTime * 2.0);
    let bounce = 0;
    let tilt = 0;
    let horizontalLean = 0;
    let verticalStretch = 1.0;
    let horizontalStretch = 1.0;

    if (states.isSleeping) {
      breathing = Math.sin(this.animTime * 0.8) * 0.4;
      verticalStretch = 0.90 + breathing * 0.03;
      horizontalStretch = 1.08 - breathing * 0.02;
    } else if (states.isDragged) {
      verticalStretch = 1.30;
      horizontalStretch = 0.80;
      bounce = -15;
    } else if (states.activeState === 'wake') {
      const yawnWave = Math.sin(this.wakeProgress * Math.PI);
      verticalStretch = 1.0 - yawnWave * 0.15 + Math.sin(this.animTime * 20.0) * 0.02;
      horizontalStretch = 1.0 + yawnWave * 0.15;
    } else if (states.isWalking) {
      bounce = -Math.abs(Math.sin(this.animTime * states.walkSpeed * 0.08)) * 8.0;
      tilt = Math.sin(this.animTime * states.walkSpeed * 0.08) * 0.08;
      horizontalLean = Math.sin(this.animTime * states.walkSpeed * 0.08) * 4.0;
    } else if (states.activeState === 'happy') {
      bounce = -Math.abs(Math.sin(this.animTime * 6.0)) * 22.0;
      verticalStretch = bounce < -2 ? 1.15 : 0.85;
      horizontalStretch = bounce < -2 ? 0.85 : 1.15;
    } else if (states.activeState === 'sad') {
      breathing = Math.sin(this.animTime * 1.2) * 0.2;
      verticalStretch = 0.94 + breathing * 0.01;
      tilt = 0.04;
    }

    if (!states.isSleeping && !states.isDragged) {
      horizontalLean += states.lookX * 6.0;
    }

    this.drawShadow(ctx, cx, cy + 18, states, bounce, verticalStretch, horizontalStretch);

    const bodyT: PartTransform = {
      x: cx + horizontalLean,
      y: cy + bounce + (states.isSleeping ? 6.0 : 0.0),
      rotation: tilt,
      scaleX: horizontalStretch,
      scaleY: verticalStretch,
      opacity: 1.0,
    };

    const headT: PartTransform = {
      x: bodyT.x + (states.activeState === 'sad' ? 2 : 0),
      y: bodyT.y - 35 * bodyT.scaleY + (states.activeState === 'sad' ? 6 : 0),
      rotation: tilt + (states.activeState === 'curious' ? 0.22 : 0) + (states.lookX * 0.05),
      scaleX: bodyT.scaleX,
      scaleY: bodyT.scaleY,
      opacity: 1.0,
    };

    this.drawTail(ctx, bodyT, states);
    this.drawSpikes(ctx, bodyT, headT, states);
    this.drawLegs(ctx, bodyT, states);
    this.drawBody(ctx, bodyT, states);
    this.drawBelly(ctx, bodyT, states);
    this.drawArms(ctx, bodyT, states);
    this.drawHead(ctx, headT, states);
    this.drawEyes(ctx, headT, states);
    this.drawMouth(ctx, headT, states);
  }

  // ==========================================
  // LAYER DRAWING ROUTINES
  // ==========================================

  private drawShadow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    states: PetStates,
    bounce: number,
    scaleX: number,
    _scaleY: number
  ) {
    ctx.save();
    const shadowAlpha = states.isSleeping ? 0.10 : 0.15;
    
    let heightFactor = 1.0;
    if (bounce < 0) {
      heightFactor = Math.max(0.3, 1.0 - Math.abs(bounce) / 40.0);
    }

    const sw = (38 * scaleX) * heightFactor;
    const sh = 7 * heightFactor;

    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, sw, sh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBody(ctx: CanvasRenderingContext2D, t: PartTransform, _states: PetStates) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rotation);
    ctx.scale(t.scaleX, t.scaleY);

    const gradient = ctx.createRadialGradient(-5, -10, 5, 0, 0, 42);
    gradient.addColorStop(0, '#86efac');
    gradient.addColorStop(1, '#22c55e');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBelly(ctx: CanvasRenderingContext2D, t: PartTransform, _states: PetStates) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rotation);
    ctx.scale(t.scaleX, t.scaleY);

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(0, 8, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawTail(ctx: CanvasRenderingContext2D, t: PartTransform, states: PetStates) {
    ctx.save();
    ctx.translate(t.x - 22 * t.scaleX, t.y + 12 * t.scaleY);
    ctx.rotate(t.rotation);

    let tailSway = Math.sin(this.animTime * 2.0) * 0.15;
    if (states.isSleeping) {
      tailSway = Math.sin(this.animTime * 0.8) * 0.05;
    } else if (states.isWalking) {
      tailSway = Math.sin(this.animTime * states.walkSpeed * 0.08) * 0.35;
    } else if (states.activeState === 'happy') {
      tailSway = Math.sin(this.animTime * 12.0) * 0.50;
    }

    const joints = [
      { r: 16, len: -12 },
      { r: 12, len: -10 },
      { r: 8,  len: -8 },
      { r: 4,  len: -6 }
    ];

    let cx = 0;
    let cy = 0;
    let currentAngle = Math.PI - 0.2;

    for (let i = 0; i < joints.length; i++) {
      const joint = joints[i];
      currentAngle += tailSway * (1.0 - i * 0.1);

      const nextX = cx + Math.cos(currentAngle) * joint.len;
      const nextY = cy + Math.sin(currentAngle) * joint.len;

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy, joint.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = joint.r * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nextX, nextY);
      ctx.stroke();

      cx = nextX;
      cy = nextY;
    }

    ctx.restore();
  }

  private drawLegs(ctx: CanvasRenderingContext2D, t: PartTransform, states: PetStates) {
    ctx.save();
    let leftYOffset = 0;
    let rightYOffset = 0;
    let leftRot = 0;
    let rightRot = 0;

    if (states.isWalking) {
      leftYOffset = Math.sin(this.animTime * states.walkSpeed * 0.08) * 8.0;
      rightYOffset = -Math.sin(this.animTime * states.walkSpeed * 0.08) * 8.0;
      leftRot = Math.sin(this.animTime * states.walkSpeed * 0.08) * 0.3;
      rightRot = -Math.sin(this.animTime * states.walkSpeed * 0.08) * 0.3;
    } else if (states.isDragged) {
      leftRot = Math.sin(this.animTime * 4.0) * 0.2 + 0.1;
      rightRot = Math.cos(this.animTime * 4.0) * 0.2 - 0.1;
    }

    ctx.save();
    ctx.translate(t.x - 18 * t.scaleX, t.y + 24 * t.scaleY + leftYOffset);
    ctx.rotate(t.rotation + leftRot);
    ctx.scale(t.scaleX, t.scaleY);

    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.ellipse(-4, 8, 12, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(t.x + 18 * t.scaleX, t.y + 24 * t.scaleY + rightYOffset);
    ctx.rotate(t.rotation + rightRot);
    ctx.scale(t.scaleX, t.scaleY);

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.ellipse(4, 8, 12, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  private drawArms(ctx: CanvasRenderingContext2D, t: PartTransform, states: PetStates) {
    let armSwing = 0;
    let armRaiseY = 0;

    if (states.isWalking) {
      armSwing = Math.sin(this.animTime * states.walkSpeed * 0.08) * 0.3;
    } else if (states.isDragged) {
      armSwing = Math.PI - 0.5;
      armRaiseY = -12;
    }

    ctx.save();
    ctx.translate(t.x - 28 * t.scaleX, t.y - 8 * t.scaleY + armRaiseY);
    ctx.rotate(t.rotation - armSwing);
    ctx.scale(t.scaleX, t.scaleY);

    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.ellipse(-6, 4, 10, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(t.x + 28 * t.scaleX, t.y - 8 * t.scaleY + armRaiseY);
    ctx.rotate(t.rotation + armSwing);
    ctx.scale(t.scaleX, t.scaleY);

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.ellipse(6, 4, 10, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawHead(ctx: CanvasRenderingContext2D, t: PartTransform, _states: PetStates) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rotation);
    ctx.scale(t.scaleX, t.scaleY);

    const gradient = ctx.createRadialGradient(-4, -10, 4, 0, 0, 38);
    gradient.addColorStop(0, '#86efac');
    gradient.addColorStop(1, '#22c55e');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(244, 63, 94, 0.3)';
    ctx.beginPath();
    ctx.arc(-22, 10, 7, 0, Math.PI * 2);
    ctx.arc(22, 10, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawSpikes(
    ctx: CanvasRenderingContext2D,
    bodyT: PartTransform,
    headT: PartTransform,
    states: PetStates
  ) {
    ctx.save();
    ctx.fillStyle = '#fb923c';

    const spikeScale = states.activeState === 'curious' ? 1.25 : 1.0;

    const headSpikes = [
      { dx: -20, dy: -26, r: 8 },
      { dx: 0,   dy: -32, r: 9 },
      { dx: 20,  dy: -26, r: 8 }
    ];

    for (const spike of headSpikes) {
      ctx.save();
      ctx.translate(headT.x, headT.y);
      ctx.rotate(headT.rotation);
      ctx.scale(headT.scaleX, headT.scaleY);
      ctx.translate(spike.dx, spike.dy);

      ctx.beginPath();
      ctx.arc(0, 0, spike.r * spikeScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const bodySpikes = [
      { dx: -15, dy: -32, r: 8 },
      { dx: -26, dy: -20, r: 7 }
    ];

    for (const spike of bodySpikes) {
      ctx.save();
      ctx.translate(bodyT.x, bodyT.y);
      ctx.rotate(bodyT.rotation);
      ctx.scale(bodyT.scaleX, bodyT.scaleY);
      ctx.translate(spike.dx, spike.dy);

      ctx.beginPath();
      ctx.arc(0, 0, spike.r * spikeScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawEyes(ctx: CanvasRenderingContext2D, t: PartTransform, states: PetStates) {
    const eyeOffsetX = 13.0;
    const eyeOffsetY = -5.0;
    const eyeRadius = 9.5;

    const maxPupilOffset = 3.5;
    let px = states.lookX * maxPupilOffset;
    let py = states.lookY * maxPupilOffset;

    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rotation);
    ctx.scale(t.scaleX, t.scaleY);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-eyeOffsetX, eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX, eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    let pupilR = 6.0;
    if (states.isDragged) pupilR = 4.2;
    if (states.activeState === 'curious') pupilR = 6.8;

    if (!states.isSleeping) {
      ctx.beginPath();
      ctx.arc(-eyeOffsetX + px, eyeOffsetY + py, pupilR, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(eyeOffsetX + px, eyeOffsetY + py, pupilR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-eyeOffsetX + px - 2, eyeOffsetY + py - 2, 1.8, 0, Math.PI * 2);
      ctx.arc(-eyeOffsetX + px + 1.5, eyeOffsetY + py + 1.5, 0.8, 0, Math.PI * 2);
      ctx.arc(eyeOffsetX + px - 2, eyeOffsetY + py - 2, 1.8, 0, Math.PI * 2);
      ctx.arc(eyeOffsetX + px + 1.5, eyeOffsetY + py + 1.5, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#22c55e';

    let activeEyelidFactor = this.blinkVal;
    if (states.isSleeping) {
      activeEyelidFactor = 1.0;
    } else if (states.activeState === 'sad') {
      activeEyelidFactor = 0.50;
    }

    if (activeEyelidFactor > 0.05) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(-eyeOffsetX, eyeOffsetY, eyeRadius + 0.5, 0, Math.PI * 2);
      ctx.clip();

      const slideHeight = (eyeRadius * 2) * activeEyelidFactor;
      ctx.fillRect(-eyeOffsetX - eyeRadius - 1, eyeOffsetY - eyeRadius - 1, (eyeRadius * 2) + 2, slideHeight);

      if (states.isSleeping || states.activeState === 'sad') {
        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-eyeOffsetX, eyeOffsetY, eyeRadius - 1, 0.1, Math.PI - 0.1);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(eyeOffsetX, eyeOffsetY, eyeRadius + 0.5, 0, Math.PI * 2);
      ctx.clip();

      const slideHeightR = (eyeRadius * 2) * activeEyelidFactor;
      ctx.fillRect(eyeOffsetX - eyeRadius - 1, eyeOffsetY - eyeRadius - 1, (eyeRadius * 2) + 2, slideHeightR);

      if (states.isSleeping || states.activeState === 'sad') {
        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(eyeOffsetX, eyeOffsetY, eyeRadius - 1, 0.1, Math.PI - 0.1);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawMouth(ctx: CanvasRenderingContext2D, t: PartTransform, states: PetStates) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rotation);
    ctx.scale(t.scaleX, t.scaleY);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';

    if (states.isSleeping) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, 12, 3.0, 0, Math.PI * 2);
      ctx.fill();
    } else if (states.isDragged) {
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.ellipse(0, 12, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (this.isWaking) {
      const yawnExtent = Math.sin(this.wakeProgress * Math.PI) * 11.0;
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.ellipse(0, 12, 6, yawnExtent, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (states.activeState === 'happy') {
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(0, 8, 9, 0, Math.PI, false);
      ctx.fill();
      ctx.stroke();
    } else if (states.activeState === 'sad') {
      ctx.beginPath();
      ctx.arc(0, 15, 6, Math.PI + 0.3, Math.PI * 2 - 0.3, false);
      ctx.stroke();
    } else if (states.activeState === 'curious') {
      ctx.beginPath();
      ctx.arc(0, 11, 2.5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 8, 6, 0.2, Math.PI - 0.2, false);
      ctx.stroke();
    }

    ctx.restore();
  }
}
