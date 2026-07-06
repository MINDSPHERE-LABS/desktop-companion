// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod events;
mod window_manager;
mod movement;
mod perception;
mod emotion;
mod behavior;
mod memory;
mod scheduler;
mod commands;

use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use tokio::sync::RwLock;

use tauri::{Emitter, Manager, WindowEvent};
use crate::events::{Event, EventBus};
use crate::window_manager::WindowManager;
use crate::movement::MovementController;
use crate::perception::PerceptionSystem;
use crate::emotion::EmotionEngine;
use crate::behavior::BehaviorEngine;
use crate::memory::MemoryEngine;
use crate::scheduler::start_scheduler;
use crate::commands::{AppMemoryState, EventBusState, get_pet_memory, trigger_click, start_drag, end_drag};

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            // Retrieve main window
            let window = app.get_webview_window("main").ok_or_else(|| {
                tauri::Error::AssetNotFound("Main window not found".to_string())
            })?;

            // Initialize Event Bus
            let event_bus = EventBus::new(100);
            app.manage(EventBusState(event_bus.clone()));

            // Initialize Memory Engine (saved in project root to avoid triggering Tauri hot-reload rebuild loops)
            let memory_engine = MemoryEngine::new("../pet_memory.json");
            let memory_shared = Arc::new(RwLock::new(memory_engine));
            app.manage(AppMemoryState(memory_shared.clone()));

            // Drag state tracking
            let is_dragged = Arc::new(AtomicBool::new(false));
            let is_dragged_clone = is_dragged.clone();

            // Set up Window Event listener to catch Drag / Drop endings
            let window_clone_events = window.clone();
            let event_bus_clone_events = event_bus.clone();
            window.on_window_event(move |event| {
                if let WindowEvent::DragDrop(_) = event {
                    is_dragged_clone.store(false, Ordering::Relaxed);
                    let _ = window_clone_events.set_ignore_cursor_events(true);
                    event_bus_clone_events.publish(Event::PetDragEnd);
                }
            });

            // Spawn Coordinator Loop
            let window_clone = window.clone();
            let event_bus_coordinator = event_bus.clone();
            let memory_coordinator = memory_shared.clone();
            let is_dragged_coordinator = is_dragged.clone();

            tauri::async_runtime::spawn(async move {
                let mut rx = event_bus_coordinator.subscribe();
                let window_mgr = WindowManager::new(window_clone.clone());
                let mut movement_controller = MovementController::new(window_mgr.clone(), event_bus_coordinator.clone());
                let mut perception_system = PerceptionSystem::new(30); // 30s user inactivity threshold
                let mut emotion_engine = EmotionEngine::new();
                let mut behavior_engine = BehaviorEngine::new();

                while let Ok(event) = rx.recv().await {
                    // Update behavior engine perception
                    behavior_engine.handle_event(&event);

                    // Update memory state
                    {
                        let mut mem = memory_coordinator.write().await;
                        mem.handle_event(&event);
                    }

                    // Feed to Emotion Engine
                    if let Some(emo_evt) = emotion_engine.handle_event(&event) {
                        event_bus_coordinator.publish(emo_evt);
                    }

                    // Handle event routing
                    match event {
                        Event::TickMovement { dt } => {
                            if movement_controller.is_moving() {
                                movement_controller.update_physics(dt as f64);
                            }
                        }
                        Event::TickCursor => {
                            perception_system.tick_cursor(&window_mgr, &event_bus_coordinator);
                        }
                        Event::TickInput => {
                            perception_system.tick_input(&event_bus_coordinator);
                        }
                        Event::TickBehavior => {
                            let emotions = emotion_engine.get_state();
                            behavior_engine.tick_behavior(&emotions, &window_mgr, &event_bus_coordinator);
                        }
                        Event::TickSave => {
                            let mem = memory_coordinator.read().await;
                            let _ = mem.persist();
                        }
                        Event::MoveCommand { tx, ty, speed } => {
                            movement_controller.start_move(tx, ty, speed);
                        }
                        Event::MouseMoved { x, y, rx, ry } => {
                            // Forward look inputs to frontend
                            let _ = window_clone.emit("look_direction", serde_json::json!({ "rx": rx, "ry": ry }));

                            // Dynamic Click-through calculation
                            if !is_dragged_coordinator.load(Ordering::Relaxed) {
                                if let Ok((wx, wy)) = window_mgr.get_position() {
                                    // Window center relative calculations (Window is 200x200)
                                    let cx = wx + 100;
                                    let cy = wy + 100;
                                    let dx = x - cx;
                                    let dy = y - cy;
                                    let dist = ((dx * dx + dy * dy) as f64).sqrt();

                                    // If hover is within 70px from pet center, enable clicks, else ignore
                                    if dist <= 70.0 {
                                        let _ = window_mgr.set_click_through(false);
                                    } else {
                                        let _ = window_mgr.set_click_through(true);
                                    }
                                }
                            }
                        }
                        Event::AnimationStateChanged { name, value } => {
                            let _ = window_clone.emit("animation_state", serde_json::json!({ "name": name, "value": value }));
                        }
                        Event::EmotionUpdated { happiness, energy, boredom } => {
                            let _ = window_clone.emit("emotion_updated", serde_json::json!({ "happiness": happiness, "energy": energy, "boredom": boredom }));
                        }
                        Event::PetDragStart => {
                            is_dragged_coordinator.store(true, Ordering::Relaxed);
                            let _ = window_mgr.set_click_through(false);
                            let _ = window_clone.emit("animation_state", serde_json::json!({ "name": "is_dragged", "value": true }));
                        }
                        Event::PetDragEnd => {
                            is_dragged_coordinator.store(false, Ordering::Relaxed);
                            let _ = window_mgr.set_click_through(true);
                            let _ = window_clone.emit("animation_state", serde_json::json!({ "name": "is_dragged", "value": false }));
                        }
                        _ => {}
                    }
                }
            });

            // Start background scheduler ticks
            start_scheduler(event_bus);

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_pet_memory,
            trigger_click,
            start_drag,
            end_drag
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
