import { PetStates, PetRenderer } from './renderer_interface';
import { CanvasRenderer } from './canvas_renderer';
import { ParticleSystem } from './particle_system';
import { AssetManager } from './asset_manager';

export class AnimationController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  
  // Renderers and particle systems
  private renderer: PetRenderer;
  private particles: ParticleSystem;
  
  // Decoupled active states
  private states: PetStates = {
    isWalking: false,
    isSleeping: false,
    isDragged: false,
    lookX: 0,
    lookY: 0,
    happiness: 0.8,
    boredom: 0.0,
    energy: 1.0,
    activeState: 'idle',
    walkSpeed: 100,
  };

  // Performance timer
  private lastTime: number = 0;

  constructor(canvasId: string, _assetManager: AssetManager) {
    this.canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d');

    // Instantiate modular systems
    this.particles = new ParticleSystem();
    this.renderer = new CanvasRenderer(this.particles);
    this.renderer.initialize(this.canvas);

    // Start render loop
    this.lastTime = performance.now();
    this.startLoop();
  }

  // ==========================================
  // RENDER INTERFACE APIS (Future-Proof Rive)
  // ==========================================

  public setLookDirection(rx: number, ry: number) {
    this.states.lookX = rx;
    this.states.lookY = ry;
  }

  public setEmotion(happy: number, energy: number, boredom: number) {
    this.states.happiness = happy;
    this.states.energy = energy;
    this.states.boredom = boredom;

    // Transition state based on emotion scales
    if (this.states.isSleeping) return; // Keep sleep state

    if (happy > 0.85) {
      this.states.activeState = 'happy';
    } else if (boredom > 0.6) {
      this.states.activeState = 'sad';
    } else {
      this.states.activeState = 'idle';
    }
  }

  public playState(state: string) {
    this.states.activeState = state;
    if (state === 'walk') this.states.isWalking = true;
    if (state === 'sleep') this.states.isSleeping = true;
    if (state === 'idle') {
      this.states.isWalking = false;
      this.states.isSleeping = false;
    }
  }

  public trigger(event: string) {
    if (event === 'jump') {
      // Spawn jump dust puff at ground contact
      this.particles.spawnDust(100, 170, 8);
    } else if (event === 'celebrate') {
      // Spawn colored confetti burst
      this.particles.spawnConfetti(100, 100, 20);
    } else if (event === 'click') {
      this.particles.spawnSparkles(100, 100, 6);
      this.trigger('jump');
    }
  }

  public setWalkSpeed(speed: number) {
    this.states.walkSpeed = speed;
  }

  // ==========================================
  // COMPATIBILITY IPC API WRAPPERS
  // ==========================================

  public updateState(name: string, value: any) {
    if (name === 'is_walking') {
      this.states.isWalking = !!value;
      this.states.activeState = value ? 'walk' : 'idle';
    } else if (name === 'is_sleeping') {
      this.states.isSleeping = !!value;
      this.states.activeState = value ? 'sleep' : 'idle';
      if (!value) {
        // Trigger waking state when sleep ends
        this.playState('wake');
      }
    } else if (name === 'is_dragged') {
      this.states.isDragged = !!value;
      if (value) {
        this.states.activeState = 'drag';
      } else {
        this.states.activeState = 'idle';
      }
    }
  }

  public updateLook(rx: number, ry: number) {
    this.setLookDirection(rx, ry);
  }

  public updateEmotions(happiness: number, energy: number, boredom: number) {
    this.setEmotion(happiness, energy, boredom);
  }

  // ==========================================
  // 60 FPS ZERO-ALLOCATION RENDER LOOP
  // ==========================================

  private startLoop() {
    const frame = (timestamp: number) => {
      // Calculate delta time
      const dt = (timestamp - this.lastTime) / 1000;
      this.lastTime = timestamp;

      // Cap dt to prevent massive physics jumps on lag spikes
      const cappedDt = Math.min(dt, 0.1);

      if (this.ctx) {
        // 1. Update particle coordinates
        this.particles.update(cappedDt);

        // 2. Update character transform tickers
        this.renderer.update(cappedDt, this.states);

        // 3. Render body parts (underlying system draws)
        this.renderer.render(this.ctx, this.states);

        // 4. Render overlay particles
        this.particles.render(this.ctx);
      }

      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
