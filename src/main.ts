import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { AnimationController } from './animation_controller';
import { AssetManager } from './asset_manager';

(async () => {
  // 1. Initialize and load asset configuration
  const assetManager = new AssetManager();
  await assetManager.loadManifest();

  // 2. Initialize the AnimationController with the AssetManager
  const controller = new AnimationController('pet-canvas', assetManager);

  // 3. Listen to looking direction events from the backend
  listen<{ rx: number; ry: number }>('look_direction', (event) => {
    const { rx, ry } = event.payload;
    controller.updateLook(rx, ry);
  });

  // 4. Listen to animation state updates
  listen<{ name: string; value: any }>('animation_state', (event) => {
    const { name, value } = event.payload;
    controller.updateState(name, value);
  });

  // 5. Listen to emotion updates
  listen<{ happiness: number; energy: number; boredom: number }>('emotion_updated', (event) => {
    const { happiness, energy, boredom } = event.payload;
    controller.updateEmotions(happiness, energy, boredom);
  });

  // 6. Handle mouse interactions (dragging vs clicking)
  const canvas = document.getElementById('pet-canvas');
  if (canvas) {
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let isMouseDown = false;

    canvas.addEventListener('mousedown', async (e) => {
      if (e.button === 0) { // Left click
        isMouseDown = true;
        startX = e.screenX;
        startY = e.screenY;
        startTime = Date.now();

        // Trigger drag in the backend
        try {
          await invoke('start_drag');
        } catch (err) {
          console.error('Failed to start drag:', err);
        }
      }
    });

    window.addEventListener('mouseup', async (e) => {
      if (isMouseDown) {
        isMouseDown = false;
        const duration = Date.now() - startTime;
        const distance = Math.sqrt(
          Math.pow(e.screenX - startX, 2) + Math.pow(e.screenY - startY, 2)
        );

        // Tell backend dragging finished
        try {
          await invoke('end_drag');
        } catch (err) {
          console.error('Failed to end drag:', err);
        }

        // Differentiate between click and drag
        // A click is quick (<250ms) and has very little movement (<5px)
        if (duration < 250 && distance < 5) {
          controller.trigger('click');
          try {
            await invoke('trigger_click', { button: 'left' });
          } catch (err) {
            console.error('Failed to trigger click:', err);
          }
        }
      }
    });
  }

  // Log initial memory load on startup
  try {
    const memory = await invoke('get_pet_memory');
    console.log('[App] Pet Memory loaded:', memory);
  } catch (err) {
    console.error('[App] Failed to get pet memory:', err);
  }
})();
