use std::mem;
use windows_sys::Win32::System::SystemInformation::GetTickCount;
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO};

pub struct Win32InputMonitor {
    last_idle_state: bool,
    idle_threshold_seconds: u64,
}

impl Win32InputMonitor {
    pub fn new(idle_threshold_seconds: u64) -> Self {
        Self {
            last_idle_state: false,
            idle_threshold_seconds,
        }
    }

    /// Returns the number of seconds the system has been idle, or None on Win32 failure.
    pub fn get_idle_time_seconds(&self) -> Option<u64> {
        let mut info: LASTINPUTINFO = unsafe { mem::zeroed() };
        info.cbSize = mem::size_of::<LASTINPUTINFO>() as u32;

        let success = unsafe { GetLastInputInfo(&mut info) };
        if success != 0 {
            let tick_count = unsafe { GetTickCount() };
            // Handle wrapping subtraction for safety
            let idle_ms = tick_count.wrapping_sub(info.dwTime);
            Some((idle_ms / 1000) as u64)
        } else {
            None
        }
    }

    /// Checks if the idle state has changed and returns the appropriate event
    /// to trigger (e.g. UserIdle or UserActive).
    pub fn check_idle_transition(&mut self) -> Option<crate::events::Event> {
        if let Some(idle_secs) = self.get_idle_time_seconds() {
            let currently_idle = idle_secs >= self.idle_threshold_seconds;
            if currently_idle != self.last_idle_state {
                self.last_idle_state = currently_idle;
                if currently_idle {
                    Some(crate::events::Event::UserIdle { seconds: idle_secs })
                } else {
                    Some(crate::events::Event::UserActive)
                }
            } else if currently_idle {
                // If already idle, keep emitting periodically to update memory
                Some(crate::events::Event::UserIdle { seconds: idle_secs })
            } else {
                None
            }
        } else {
            None
        }
    }
}
