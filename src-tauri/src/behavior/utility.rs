use crate::emotion::EmotionalState;

#[derive(Debug, Clone, PartialEq)]
pub enum GoalId {
    Idle,
    WatchMouse,
    Walk,
    Sleep,
}

impl GoalId {
    pub fn as_str(&self) -> &'static str {
        match self {
            GoalId::Idle => "Idle",
            GoalId::WatchMouse => "WatchMouse",
            GoalId::Walk => "Walk",
            GoalId::Sleep => "Sleep",
        }
    }
}

pub struct UtilityAI;

impl UtilityAI {
    pub fn evaluate_goals(
        emotions: &EmotionalState,
        idle_seconds: u64,
        mouse_active: bool,
    ) -> (GoalId, f32) {
        let mut best_goal = GoalId::Idle;
        let mut best_score = 0.15; // Baseline utility for Idle

        // 1. Evaluate Sleep Goal
        // Utility increases as energy drops. Also increases if user is idle for a long time.
        let sleep_score = {
            let energy_factor = (1.0 - emotions.energy).powi(2) * 0.9;
            let user_idle_factor = if idle_seconds > 60 {
                // Scale from 0.0 to 0.8 based on idle time (maxes out at 5 mins / 300s)
                ((idle_seconds - 60) as f32 / 240.0).min(1.0) * 0.8
            } else {
                0.0
            };
            (energy_factor + user_idle_factor).clamp(0.0, 1.0)
        };
        if sleep_score > best_score {
            best_score = sleep_score;
            best_goal = GoalId::Sleep;
        }

        // 2. Evaluate Walk Goal
        // Utility increases when boredom is high and energy is high. We don't walk if sleep is too appealing.
        let walk_score = {
            if emotions.energy > 0.3 && idle_seconds < 30 {
                (emotions.boredom * emotions.energy * 0.7).clamp(0.0, 1.0)
            } else {
                0.0
            }
        };
        if walk_score > best_score {
            best_score = walk_score;
            best_goal = GoalId::Walk;
        }

        // 3. Evaluate WatchMouse Goal
        // Utility is high when user is active, energy is good, and mouse is moving.
        let watch_mouse_score = {
            if idle_seconds < 15 && emotions.energy > 0.1 {
                let base = 0.5 * emotions.energy;
                let active_bonus = if mouse_active { 0.3 } else { 0.0 };
                (base + active_bonus).clamp(0.0, 1.0)
            } else {
                0.0
            }
        };
        if watch_mouse_score > best_score {
            best_score = watch_mouse_score;
            best_goal = GoalId::WatchMouse;
        }

        (best_goal, best_score)
    }
}
