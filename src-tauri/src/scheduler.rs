use std::time::Duration;
use crate::events::{Event, EventBus};

pub fn start_scheduler(event_bus: EventBus) {
    // 1. High-frequency movement tick (60 FPS / 16ms)
    let eb = event_bus.clone();
    tauri::async_runtime::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_millis(16));
        interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
        loop {
            interval.tick().await;
            eb.publish(Event::TickMovement { dt: 0.016 });
        }
    });

    // 2. Cursor tracking tick (10 Hz / 100ms)
    let eb = event_bus.clone();
    tauri::async_runtime::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_millis(100));
        interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
        loop {
            interval.tick().await;
            eb.publish(Event::TickCursor);
        }
    });

    // 3. User inactivity monitoring tick (1s)
    let eb = event_bus.clone();
    tauri::async_runtime::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_secs(1));
        interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
        loop {
            interval.tick().await;
            eb.publish(Event::TickInput);
        }
    });

    // 4. Behavior AI tick (2s)
    let eb = event_bus.clone();
    tauri::async_runtime::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_secs(2));
        interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
        loop {
            interval.tick().await;
            eb.publish(Event::TickBehavior);
        }
    });

    // 5. Memory save tick (30s)
    let eb = event_bus.clone();
    tauri::async_runtime::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_secs(30));
        interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
        loop {
            interval.tick().await;
            eb.publish(Event::TickSave);
        }
    });
}
