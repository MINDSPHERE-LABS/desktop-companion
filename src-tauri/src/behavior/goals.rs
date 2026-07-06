use std::time::SystemTime;
use crate::events::{Event, EventBus};
use crate::window_manager::WindowManager;
use crate::behavior::utility::GoalId;

fn get_random_in_range(min: u32, max: u32) -> u32 {
    let nanos = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos() as u64;
    // Simple LCG PRNG
    let seed = nanos.wrapping_mul(6364136223846793005).wrapping_add(1);
    let val = (seed >> 32) as u32;
    if max <= min {
        min
    } else {
        min + (val % (max - min))
    }
}

pub struct GoalExecutor;

impl GoalExecutor {
    pub fn enter_goal(
        goal: &GoalId,
        window_mgr: &WindowManager,
        event_bus: &EventBus,
    ) {
        // Broadcast selected goal ID
        event_bus.publish(Event::GoalSelected {
            goal_id: goal.as_str().to_string(),
        });

        match goal {
            GoalId::Idle => {
                // Set animation parameters to idle
                event_bus.publish(Event::AnimationStateChanged {
                    name: "is_walking".to_string(),
                    value: serde_json::Value::Bool(false),
                });
                event_bus.publish(Event::AnimationStateChanged {
                    name: "is_sleeping".to_string(),
                    value: serde_json::Value::Bool(false),
                });
            }
            GoalId::WatchMouse => {
                event_bus.publish(Event::AnimationStateChanged {
                    name: "is_walking".to_string(),
                    value: serde_json::Value::Bool(false),
                });
                event_bus.publish(Event::AnimationStateChanged {
                    name: "is_sleeping".to_string(),
                    value: serde_json::Value::Bool(false),
                });
            }
            GoalId::Walk => {
                // Query primary monitor dimensions to pick a destination
                if let Ok((width, height)) = window_mgr.get_screen_size() {
                    // Margin of 100 pixels from edges to avoid clipping
                    let margin = 100;
                    let pet_size = 200;

                    let tx = get_random_in_range(margin, width.saturating_sub(margin + pet_size)) as i32;
                    let ty = get_random_in_range(margin, height.saturating_sub(margin + pet_size)) as i32;

                    // Trigger walking animation first
                    event_bus.publish(Event::AnimationStateChanged {
                        name: "is_walking".to_string(),
                        value: serde_json::Value::Bool(true),
                    });
                    event_bus.publish(Event::AnimationStateChanged {
                        name: "is_sleeping".to_string(),
                        value: serde_json::Value::Bool(false),
                    });

                    // Emit MoveCommand to Movement Controller
                    event_bus.publish(Event::MoveCommand {
                        tx,
                        ty,
                        speed: 120.0, // pixels per second
                    });
                }
            }
            GoalId::Sleep => {
                event_bus.publish(Event::AnimationStateChanged {
                    name: "is_walking".to_string(),
                    value: serde_json::Value::Bool(false),
                });
                event_bus.publish(Event::AnimationStateChanged {
                    name: "is_sleeping".to_string(),
                    value: serde_json::Value::Bool(true),
                });
            }
        }
    }
}
