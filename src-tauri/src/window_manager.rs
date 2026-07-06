use tauri::{LogicalPosition, LogicalSize, Position, Size, WebviewWindow};

#[derive(Clone)]
pub struct WindowManager {
    window: WebviewWindow,
}

impl WindowManager {
    pub fn new(window: WebviewWindow) -> Self {
        Self { window }
    }

    pub fn set_position(&self, x: i32, y: i32) -> Result<(), String> {
        self.window
            .set_position(Position::Logical(LogicalPosition::new(x as f64, y as f64)))
            .map_err(|e| e.to_string())
    }

    pub fn get_position(&self) -> Result<(i32, i32), String> {
        let pos = self.window
            .outer_position()
            .map_err(|e| e.to_string())?;
        
        // Convert physical position to logical using scale factor
        let factor = self.window.scale_factor().unwrap_or(1.0);
        let logical_pos = pos.to_logical::<f64>(factor);
        Ok((logical_pos.x as i32, logical_pos.y as i32))
    }

    pub fn set_size(&self, width: u32, height: u32) -> Result<(), String> {
        self.window
            .set_size(Size::Logical(LogicalSize::new(width as f64, height as f64)))
            .map_err(|e| e.to_string())
    }

    pub fn set_click_through(&self, ignore: bool) -> Result<(), String> {
        self.window
            .set_ignore_cursor_events(ignore)
            .map_err(|e| e.to_string())
    }

    pub fn set_always_on_top(&self, on_top: bool) -> Result<(), String> {
        self.window
            .set_always_on_top(on_top)
            .map_err(|e| e.to_string())
    }

    pub fn get_screen_size(&self) -> Result<(u32, u32), String> {
        if let Some(monitor) = self.window.primary_monitor().map_err(|e| e.to_string())? {
            let size = monitor.size();
            let factor = monitor.scale_factor();
            let logical_size = size.to_logical::<f64>(factor);
            Ok((logical_size.width as u32, logical_size.height as u32))
        } else {
            // Fallback screen resolution if monitor query fails
            Ok((1920, 1080))
        }
    }
}
