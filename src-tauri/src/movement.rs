use crate::events::{Event, EventBus};
use crate::window_manager::WindowManager;

pub struct MovementController {
    current_pos: (f64, f64),
    target_pos: Option<(i32, i32)>,
    speed: f32,
    window_mgr: WindowManager,
    event_bus: EventBus,
}

impl MovementController {
    pub fn new(window_mgr: WindowManager, event_bus: EventBus) -> Self {
        // Get initial window position
        let initial_pos = window_mgr.get_position().unwrap_or((100, 100));
        Self {
            current_pos: (initial_pos.0 as f64, initial_pos.1 as f64),
            target_pos: None,
            speed: 100.0, // pixels per second
            window_mgr,
            event_bus,
        }
    }

    pub fn start_move(&mut self, tx: i32, ty: i32, speed: f32) {
        // Sync current position with the window manager first to avoid jumps
        if let Ok(pos) = self.window_mgr.get_position() {
            self.current_pos = (pos.0 as f64, pos.1 as f64);
        }
        self.target_pos = Some((tx, ty));
        self.speed = speed;
    }

    pub fn is_moving(&self) -> bool {
        self.target_pos.is_some()
    }

    pub fn update_physics(&mut self, dt: f64) {
        let target = match self.target_pos {
            Some(t) => t,
            None => return,
        };

        let tx = target.0 as f64;
        let ty = target.1 as f64;

        let dx = tx - self.current_pos.0;
        let dy = ty - self.current_pos.1;

        let distance = (dx * dx + dy * dy).sqrt();

        // If close enough, snap to target and finish
        if distance < 2.0 {
            self.current_pos = (tx, ty);
            let _ = self.window_mgr.set_position(tx as i32, ty as i32);
            self.target_pos = None;
            self.event_bus.publish(Event::MoveFinished);
            return;
        }

        // Calculate step size
        let step = self.speed as f64 * dt;

        if step >= distance {
            self.current_pos = (tx, ty);
            let _ = self.window_mgr.set_position(tx as i32, ty as i32);
            self.target_pos = None;
            self.event_bus.publish(Event::MoveFinished);
        } else {
            // Move along the direction vector
            let ux = dx / distance;
            let uy = dy / distance;
            self.current_pos.0 += ux * step;
            self.current_pos.1 += uy * step;
            let _ = self.window_mgr.set_position(
                self.current_pos.0 as i32,
                self.current_pos.1 as i32,
            );
        }
    }
}
