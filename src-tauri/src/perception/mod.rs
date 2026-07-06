pub mod input_win;
pub mod cursor_tracker;

use crate::events::EventBus;
use crate::window_manager::WindowManager;
use self::input_win::Win32InputMonitor;
use self::cursor_tracker::CursorTracker;

pub struct PerceptionSystem {
    input_monitor: Win32InputMonitor,
    cursor_tracker: CursorTracker,
}

impl PerceptionSystem {
    pub fn new(idle_threshold_seconds: u64) -> Self {
        Self {
            input_monitor: Win32InputMonitor::new(idle_threshold_seconds),
            cursor_tracker: CursorTracker::new(),
        }
    }

    /// Ticks input monitoring and publishes events to the Event Bus.
    pub fn tick_input(&mut self, event_bus: &EventBus) {
        if let Some(event) = self.input_monitor.check_idle_transition() {
            event_bus.publish(event);
        }
    }

    /// Ticks cursor monitoring and publishes events to the Event Bus.
    pub fn tick_cursor(&mut self, window_mgr: &WindowManager, event_bus: &EventBus) {
        if let Some(event) = self.cursor_tracker.track_cursor(window_mgr) {
            event_bus.publish(event);
        }
    }
}
