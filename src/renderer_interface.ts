export interface PetStates {
  isWalking: boolean;
  isSleeping: boolean;
  isDragged: boolean;
  lookX: number; // -1.0 to 1.0 (pupil tracking)
  lookY: number; // -1.0 to 1.0
  happiness: number; // 0.0 to 1.0
  boredom: number; // 0.0 to 1.0
  energy: number; // 0.0 to 1.0
  activeState: string; // 'idle' | 'walk' | 'sleep' | 'sad' | 'happy' | 'curious' | 'wake'
  walkSpeed: number;
}

export interface PetRenderer {
  /**
   * Initializes the renderer, binding it to the canvas element.
   */
  initialize(canvas: HTMLCanvasElement): void;

  /**
   * Updates internal animation tickers, blending factors, and states.
   * @param dt Delta time in seconds since the last frame.
   * @param states The current active states of the pet.
   */
  update(dt: number, states: PetStates): void;

  /**
   * Performs the procedural drawing routines for each body part.
   * @param ctx The Canvas Rendering Context 2D.
   * @param states The current active states of the pet.
   */
  render(ctx: CanvasRenderingContext2D, states: PetStates): void;
}
