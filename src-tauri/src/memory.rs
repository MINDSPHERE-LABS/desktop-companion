use std::fs::File;
use std::io::{Read, Write};
use serde::{Deserialize, Serialize};
use crate::events::Event;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct PetMemory {
    pub friendship: f32,
    pub total_clicks: u32,
    pub times_ignored: u32,
}

impl Default for PetMemory {
    fn default() -> Self {
        Self {
            friendship: 0.5,
            total_clicks: 0,
            times_ignored: 0,
        }
    }
}

pub struct MemoryEngine {
    memory: PetMemory,
    file_path: String,
}

impl MemoryEngine {
    pub fn new(file_path: &str) -> Self {
        let mut engine = Self {
            memory: PetMemory::default(),
            file_path: file_path.to_string(),
        };
        engine.load();
        engine
    }

    pub fn get_memory(&self) -> PetMemory {
        self.memory.clone()
    }

    /// Feeds events into memory to update persistent counters (e.g., clicks, ignores).
    pub fn handle_event(&mut self, event: &Event) {
        match event {
            Event::PetClicked { .. } => {
                self.memory.total_clicks += 1;
                // Click increases friendship
                self.memory.friendship = (self.memory.friendship + 0.01).clamp(0.0, 1.0);
            }
            Event::UserIdle { seconds } => {
                // If idle for over 10 minutes, increment times ignored
                if *seconds == 600 {
                    self.memory.times_ignored += 1;
                    // Ignored slightly decreases friendship
                    self.memory.friendship = (self.memory.friendship - 0.005).clamp(0.0, 1.0);
                }
            }
            _ => {}
        }
    }

    pub fn load(&mut self) {
        if let Ok(mut file) = File::open(&self.file_path) {
            let mut contents = String::new();
            if file.read_to_string(&mut contents).is_ok() {
                if let Ok(parsed) = serde_json::from_str::<PetMemory>(&contents) {
                    self.memory = parsed;
                }
            }
        }
    }

    pub fn persist(&self) -> Result<(), String> {
        let serialized = serde_json::to_string_pretty(&self.memory)
            .map_err(|e| e.to_string())?;
        let mut file = File::create(&self.file_path)
            .map_err(|e| e.to_string())?;
        file.write_all(serialized.as_bytes())
            .map_err(|e| e.to_string())?;
        Ok(())
    }
}
