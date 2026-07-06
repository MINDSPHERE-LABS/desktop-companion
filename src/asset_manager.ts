/**
 * PET Asset Manager (V1.1)
 * 
 * Manages character directories, registries, manifests, and file path mappings.
 * All files are organized by character folder, e.g. public/assets/pets/leaf/.
 * 
 * --- HOW TO PLACE YOUR EXPORTED RIVE FILE ---
 * 1. Export your asset from Rive as a raw file (ending in `.riv`).
 * 2. Rename the file to `leaf.riv`.
 * 3. Place it in the following directory:
 *    c:\Users\Vaibhav\Desktop\desktop-companion\public\assets\pets\leaf\leaf.riv
 * 
 * Other character resources for Leaf go to:
 * - Sounds: public/assets/pets/leaf/sounds/
 * - Voice: public/assets/pets/leaf/voice/
 * - Thumbnails: public/assets/pets/leaf/thumbnails/
 */

export interface PetSkin {
  id: string;
  name: string;
  rivPath: string;
  thumbnailPath?: string;
}

export interface CharacterManifest {
  id: string;
  displayName: string;
  version: string;
  species: string;
  author: string;
  mainAnimation: string; // Path to Rive asset, e.g. "assets/pets/leaf/leaf.riv"
  defaultScale: number;
  collisionRadius: number; // Pixels from center to trigger click-through ignore
  eyeTracking: boolean;
  supportsTail?: boolean;
  supportsExpressions?: boolean;
  animations: {
    idle: string;
    walk: string;
    run?: string;
    sleep: string;
    drag: string;
    blink?: string;
    [key: string]: string | undefined;
  };
  parameters: {
    lookX: string;
    lookY: string;
    happy: string;
    sleep: string;
    walk: string;
    drag: string;
    [key: string]: string;
  };
  sounds: {
    click?: string;
    sleep?: string;
    wake?: string;
    [key: string]: string | undefined;
  };
}

export interface RegistryConfig {
  activePetId: string;
  pets: Array<{
    id: string;
    manifestPath: string;
  }>;
}

export class AssetManager {
  private registryUrl: string = 'assets/pets_registry.json';
  private characterManifest: CharacterManifest | null = null;

  // Fallback Slime Lizard manifest if files are missing or fetch fails
  private defaultManifest: CharacterManifest = {
    id: 'leaf_lizard',
    displayName: 'Leaf',
    version: '1.0',
    species: 'Green Lizard',
    author: 'Vaibhav',
    mainAnimation: 'assets/pets/leaf/leaf.riv',
    defaultScale: 1.0,
    collisionRadius: 70,
    eyeTracking: true,
    supportsTail: true,
    supportsExpressions: true,
    animations: {
      idle: 'Idle',
      walk: 'Walk',
      sleep: 'Sleep',
      drag: 'Dragged',
      blink: 'Blink',
    },
    parameters: {
      lookX: 'look_x',
      lookY: 'look_y',
      happy: 'happiness',
      sleep: 'is_sleeping',
      walk: 'is_walking',
      drag: 'is_dragged',
    },
    sounds: {
      click: 'assets/pets/leaf/sounds/click.wav',
      sleep: 'assets/pets/leaf/sounds/sleep.wav',
    }
  };

  constructor() {}

  /**
   * Loads the pets registry, finds the active pet, and pulls its full character manifest.
   * Falls back to Leaf Lizard defaults if registry or manifest fetches fail.
   */
  public async loadManifest(): Promise<void> {
    try {
      const registryRes = await fetch(this.registryUrl);
      if (registryRes.ok) {
        const registry: RegistryConfig = await registryRes.json();
        const activePet = registry.pets.find(p => p.id === registry.activePetId);

        if (activePet) {
          const manifestRes = await fetch(activePet.manifestPath);
          if (manifestRes.ok) {
            this.characterManifest = await manifestRes.json();
            console.log(`[AssetManager] Character manifest loaded successfully for: ${this.characterManifest?.displayName}`);
            return;
          }
        }
      }
      console.warn('[AssetManager] Failed to load registry or active manifest. Falling back to default Leaf.');
      this.characterManifest = this.defaultManifest;
    } catch (e) {
      console.error('[AssetManager] Error loading registry/manifests, using fallbacks.', e);
      this.characterManifest = this.defaultManifest;
    }
  }

  /**
   * Retrieves the currently active character manifest metadata.
   */
  public getCharacter(): CharacterManifest {
    return this.characterManifest || this.defaultManifest;
  }

  /**
   * Retrieves the path to the main Rive `.riv` file.
   */
  public getCurrentRivePath(): string {
    return this.getCharacter().mainAnimation;
  }

  /**
   * Retrieves the collision radius of the character for click hit-testing.
   */
  public getCollisionRadius(): number {
    return this.getCharacter().collisionRadius;
  }

  /**
   * Maps a generic animation name (e.g. 'idle') to the character's specific Rive state machine state name.
   */
  public getAnimationName(key: string): string | undefined {
    return this.getCharacter().animations[key];
  }

  /**
   * Maps a generic input parameter (e.g. 'lookX') to the character's specific Rive input variable name.
   */
  public getParameterName(key: string): string | undefined {
    return this.getCharacter().parameters[key];
  }

  /**
   * Retrieves the path to a specific action audio file.
   */
  public getSoundPath(key: string): string | undefined {
    return this.getCharacter().sounds[key];
  }
}
