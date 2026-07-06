use std::mem;
use windows_sys::Win32::Foundation::POINT;
use windows_sys::Win32::UI::WindowsAndMessaging::GetCursorPos;
use crate::events::Event;
use crate::window_manager::WindowManager;

pub struct CursorTracker {
    last_pos: Option<(i32, i32)>,
}

impl CursorTracker {
    pub fn new() -> Self {
        Self { last_pos: None }
    }

    /// Retrieves global cursor position, computes relative normalized coordinates
    /// from the pet window center, and checks if mouse moved.
    pub fn track_cursor(&mut self, window_mgr: &WindowManager) -> Option<Event> {
        let mut pt: POINT = unsafe { mem::zeroed() };
        let success = unsafe { GetCursorPos(&mut pt) };

        if success != 0 {
            let mx = pt.x;
            let my = pt.y;

            let moved = match self.last_pos {
                Some((lx, ly)) => lx != mx || ly != my,
                None => true,
            };

            if moved {
                self.last_pos = Some((mx, my));

                // Calculate relative position based on window center
                if let Ok((wx, wy)) = window_mgr.get_position() {
                    // Window size is 200x200 (hardcoded or we can fetch size)
                    let ww = 200.0;
                    let wh = 200.0;
                    
                    let cx = wx as f64 + ww / 2.0;
                    let cy = wy as f64 + wh / 2.0;

                    let dx = mx as f64 - cx;
                    let dy = my as f64 - cy;

                    // Normalize look offsets. Max look distance is e.g. 500 pixels.
                    let max_distance = 500.0;
                    let rx = (dx / max_distance).clamp(-1.0, 1.0) as f32;
                    let ry = (dy / max_distance).clamp(-1.0, 1.0) as f32;

                    return Some(Event::MouseMoved {
                        x: mx,
                        y: my,
                        rx,
                        ry,
                    });
                }

                return Some(Event::GlobalMouseMoved { x: mx, y: my });
            }
        }
        None
    }
}
