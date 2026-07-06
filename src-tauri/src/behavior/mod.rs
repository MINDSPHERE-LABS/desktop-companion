pub mod utility;
pub mod goals;

use crate::events::{Event, EventBus};
use crate::emotion::EmotionalState;
use crate::window_manager::WindowManager;
use self::utility::{GoalId, UtilityAI};
use self::goals::GoalExecutor;

pub struct BehaviorEngine {
    current_goal: GoalId,
    idle_seconds: u64,
    mouse_active: bool,
    mouse_active_ticks: u32, // Ticks since mouse movement was detected
}

impl BehaviorEngine {
    pub fn new() -> Self {
        Self {
            current_goal: GoalId::Idle,
            idle_seconds: 0,
            mouse_active: false,
            mouse_active_ticks: 0,
        }
    }

    /// Feeds incoming Event Bus notifications to update the Behavior Engine's perception parameters.
    pub fn handle_event(&mut self, event: &Event) {
        match event {
            Event::UserIdle { seconds } => {
                self.idle_seconds = *seconds;
                self.mouse_active = false;
            }
            Event::UserActive => {
                self.idle_seconds = 0;
            }
            Event::MouseMoved { .. } | Event::GlobalMouseMoved { .. } => {
                self.idle_seconds = 0;
                self.mouse_active = true;
                self.mouse_active_ticks = 0;
            }
            Event::MoveFinished => {
                // If we finished walking, we reset back to idle to evaluate next actions
                if self.current_goal == GoalId::Walk {
                    self.current_goal = GoalId::Idle;
                }
            }
            _ => {}
        }
    }

    /// Evaluates candidate goals and executes transitions. Runs on the Scheduler's behavior tick rate (2s).
    pub fn tick_behavior(
        &mut self,
        emotions: &EmotionalState,
        window_mgr: &WindowManager,
        event_bus: &EventBus,
    ) {
        // If we are actively walking, we let the movement finish before interrupting (unless user forces sleep/drag)
        if self.current_goal == GoalId::Walk {
            return;
        }

        // Decay mouse active flag if no movement events received for a while
        self.mouse_active_ticks += 1;
        if self.mouse_active_ticks > 3 {
            // Decays after ~6 seconds (3 behavior ticks * 2s)
            self.mouse_active = false;
        }

        let (best_goal, _score) = UtilityAI::evaluate_goals(emotions, self.idle_seconds, self.mouse_active);

        if best_goal != self.current_goal {
            self.current_goal = best_goal.clone();
            GoalExecutor::enter_goal(&best_goal, window_mgr, event_bus);
        }
    }

    pub fn get_current_goal(&self) -> GoalId {
        self.current_goal.clone()
    }
}
