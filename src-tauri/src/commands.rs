use tauri::{State, Window};
use crate::events::{Event, EventBus};
use crate::memory::{MemoryEngine, PetMemory};
use std::sync::Arc;
use tokio::sync::RwLock;

// State wrapper for the shared MemoryEngine
pub struct AppMemoryState(pub Arc<RwLock<MemoryEngine>>);
pub struct EventBusState(pub EventBus);

#[tauri::command]
pub async fn get_pet_memory(state: State<'_, AppMemoryState>) -> Result<PetMemory, String> {
    let memory_engine = state.0.read().await;
    Ok(memory_engine.get_memory())
}

#[tauri::command]
pub async fn trigger_click(
    button: String,
    event_bus_state: State<'_, EventBusState>,
) -> Result<(), String> {
    event_bus_state.0.publish(Event::PetClicked { button });
    Ok(())
}

#[tauri::command]
pub async fn start_drag(
    window: Window,
    event_bus_state: State<'_, EventBusState>,
) -> Result<(), String> {
    event_bus_state.0.publish(Event::PetDragStart);
    // Start native tauri window dragging
    let _ = window.start_dragging();
    Ok(())
}

#[tauri::command]
pub async fn end_drag(event_bus_state: State<'_, EventBusState>) -> Result<(), String> {
    event_bus_state.0.publish(Event::PetDragEnd);
    Ok(())
}
