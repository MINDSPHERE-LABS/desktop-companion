use crate::events::Event;

#[derive(Debug, Clone)]
pub struct EmotionalState {
    pub happiness: f32, // 0.0 to 1.0
    pub energy: f32,    // 0.0 to 1.0
    pub boredom: f32,   // 0.0 to 1.0
}

pub struct EmotionEngine {
    state: EmotionalState,
}

impl EmotionEngine {
    pub fn new() -> Self {
        Self {
            state: EmotionalState {
                happiness: 0.8,
                energy: 1.0,
                boredom: 0.0,
            },
        }
    }

    pub fn get_state(&self) -> EmotionalState {
        self.state.clone()
    }

    /// Handles events, adjusts psychological values, and returns an EmotionUpdated event if state changes.
    pub fn handle_event(&mut self, event: &Event) -> Option<Event> {
        let prev_state = self.state.clone();

        match event {
            Event::PetClicked { .. } => {
                self.state.happiness = (self.state.happiness + 0.1).clamp(0.0, 1.0);
                self.state.boredom = (self.state.boredom - 0.2).clamp(0.0, 1.0);
                self.state.energy = (self.state.energy - 0.02).clamp(0.0, 1.0); // Clicks cost a little energy
            }
            Event::KeyboardActivity => {
                // User is working, pet feels less bored watching but uses energy
                self.state.boredom = (self.state.boredom - 0.01).clamp(0.0, 1.0);
                self.state.energy = (self.state.energy - 0.001).clamp(0.0, 1.0);
            }
            Event::UserIdle { seconds } => {
                // Pet gets more bored when user is idle, and energy drains
                self.state.boredom = (self.state.boredom + 0.02).clamp(0.0, 1.0);
                
                // If idle for a long time, energy drains faster (getting sleepy)
                let drain_factor = if *seconds > 120 { 0.01 } else { 0.002 };
                self.state.energy = (self.state.energy - drain_factor).clamp(0.0, 1.0);
            }
            Event::UserActive => {
                // User returned! Happiness goes up, boredom goes down
                self.state.boredom = 0.0;
                self.state.happiness = (self.state.happiness + 0.05).clamp(0.0, 1.0);
            }
            Event::MoveFinished => {
                // Walking uses energy and relieves boredom
                self.state.energy = (self.state.energy - 0.05).clamp(0.0, 1.0);
                self.state.boredom = (self.state.boredom - 0.1).clamp(0.0, 1.0);
            }
            _ => {}
        }

        // Check if values changed significantly (at least 0.01) to warrant broadcasting
        let diff_hap = (self.state.happiness - prev_state.happiness).abs();
        let diff_ene = (self.state.energy - prev_state.energy).abs();
        let diff_bor = (self.state.boredom - prev_state.boredom).abs();

        if diff_hap > 0.005 || diff_ene > 0.005 || diff_bor > 0.005 {
            Some(Event::EmotionUpdated {
                happiness: self.state.happiness,
                energy: self.state.energy,
                boredom: self.state.boredom,
            })
        } else {
            None
        }
    }
}
