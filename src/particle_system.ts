export type ParticleType = 'z' | 'sparkle' | 'confetti' | 'dust';

interface Particle {
  id: number;
  type: ParticleType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number; // 0 to 1
  decay: number;
  color: string;
  rotation: number;
  vRotation: number;
  swaySpeed?: number;
  swayAmount?: number;
  swayOffset?: number;
}

export class ParticleSystem {
  private particles: Particle[] = [];
  private nextId: number = 0;

  constructor() {}

  public spawnZ(x: number, y: number) {
    this.particles.push({
      id: this.nextId++,
      type: 'z',
      x,
      y,
      vx: (Math.random() - 0.5) * 15,
      vy: -30 - Math.random() * 20,
      size: 8 + Math.random() * 6,
      alpha: 1.0,
      life: 1.0,
      decay: 0.015 + Math.random() * 0.01,
      color: '#818cf8', // Indigo light
      rotation: (Math.random() - 0.5) * 0.5,
      vRotation: (Math.random() - 0.5) * 0.05,
      swaySpeed: 2 + Math.random() * 2,
      swayAmount: 15 + Math.random() * 10,
      swayOffset: Math.random() * Math.PI * 2,
    });
  }

  public spawnSparkles(x: number, y: number, count: number = 5) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 60;
      this.particles.push({
        id: this.nextId++,
        type: 'sparkle',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 10,
        size: 5 + Math.random() * 5,
        alpha: 1.0,
        life: 1.0,
        decay: 0.03 + Math.random() * 0.02,
        color: '#fbbf24', // Golden yellow
        rotation: Math.random() * Math.PI,
        vRotation: 0.05 + Math.random() * 0.1,
      });
    }
  }

  public spawnConfetti(x: number, y: number, count: number = 15) {
    const colors = ['#f43f5e', '#3b82f6', '#10b981', '#fbbf24', '#a855f7', '#ec4899'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * 0.6 + 0.2) * -Math.PI; // Upwards spread
      const speed = 80 + Math.random() * 80;
      this.particles.push({
        id: this.nextId++,
        type: 'confetti',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 6 + Math.random() * 6,
        alpha: 1.0,
        life: 1.0,
        decay: 0.02 + Math.random() * 0.015,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * Math.PI,
        vRotation: (Math.random() - 0.5) * 0.3,
      });
    }
  }

  public spawnDust(x: number, y: number, count: number = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        id: this.nextId++,
        type: 'dust',
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 5,
        vx: (Math.random() - 0.5) * 40,
        vy: -5 - Math.random() * 10,
        size: 6 + Math.random() * 8,
        alpha: 0.6,
        life: 1.0,
        decay: 0.04 + Math.random() * 0.03,
        color: 'rgba(209, 213, 219, 0.5)', // Light grey dust
        rotation: Math.random() * Math.PI * 2,
        vRotation: (Math.random() - 0.5) * 0.05,
      });
    }
  }

  public update(dt: number) {
    this.particles = this.particles.filter(p => {
      // Deduct life
      p.life -= p.decay;
      if (p.life <= 0) return false;

      // Update alpha
      p.alpha = Math.max(0, p.life);

      // Physics based on type
      if (p.type === 'z') {
        p.y += p.vy * dt;
        // Float side-to-side using sine wave
        if (p.swaySpeed && p.swayAmount && p.swayOffset !== undefined) {
          p.x += Math.sin(p.life * p.swaySpeed + p.swayOffset) * p.swayAmount * dt;
        }
        p.size += 2 * dt; // Grow slightly
      } else if (p.type === 'sparkle') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 50 * dt; // Gravity
      } else if (p.type === 'confetti') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt; // Heavy gravity
        p.vx *= 0.98; // Friction
      } else if (p.type === 'dust') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.90; // Slow down fast
        p.size += 10 * dt; // Dust expands as it dissolves
      }

      p.rotation += p.vRotation;
      return true;
    });
  }

  public render(ctx: CanvasRenderingContext2D) {
    ctx.save();
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.type === 'z') {
        ctx.font = `bold ${p.size}px 'Arial'`;
        ctx.fillStyle = p.color;
        ctx.fillText('Z', 0, 0);
      } else if (p.type === 'sparkle') {
        // Draw 4-point sparkle star
        ctx.beginPath();
        const r = p.size;
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r);
        ctx.closePath();
        ctx.fill();
      } else if (p.type === 'confetti') {
        // Draw rectangle confetti
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      } else if (p.type === 'dust') {
        // Soft cloud circle
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
    ctx.restore();
  }
}
