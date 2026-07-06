use serde::{Deserialize, Serialize};
use tokio::sync::broadcast;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload")]
pub enum Event {
    // Inputs (Perception)
    GlobalMouseMoved { x: i32, y: i32 },
    MouseMoved { x: i32, y: i32, rx: f32, ry: f32 }, // rx, ry: normalized relative coordinates (-1.0 to 1.0)
    KeyboardActivity,
    UserIdle { seconds: u64 },
    UserActive,
    ActiveAppChanged { title: String, process: String },

    // Window Interactions
    PetClicked { button: String },
    PetDragStart,
    PetDragEnd,
    WindowMoved { x: i32, y: i32 },

    // Engine States
    EmotionUpdated { happiness: f32, energy: f32, boredom: f32 },
    GoalSelected { goal_id: String },
    MoveCommand { tx: i32, ty: i32, speed: f32 },
    MoveFinished,

    // Animation States for Frontend
    AnimationStateChanged { name: String, value: serde_json::Value },
    SystemShutdown,

    // Scheduler Tick Events
    TickMovement { dt: f32 },
    TickCursor,
    TickInput,
    TickBehavior,
    TickSave,
}

#[derive(Clone)]
pub struct EventBus {
    sender: broadcast::Sender<Event>,
}

impl EventBus {
    pub fn new(capacity: usize) -> Self {
        let (sender, _) = broadcast::channel(capacity);
        Self { sender }
    }

    pub fn publish(&self, event: Event) {
        // If there are no active receivers, send will return an error, which we ignore
        let _ = self.sender.send(event);
    }

    pub fn subscribe(&self) -> broadcast::Receiver<Event> {
        self.sender.subscribe()
    }
}
