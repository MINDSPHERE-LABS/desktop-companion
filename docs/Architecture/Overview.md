# PET Architecture Overview

This document describes the core system architecture and data flows for the PET desktop companion.

## 1. System Topology

PET is designed around a strictly decoupled, **Event-Driven Architecture (EDA)**. Independent modules do not access each other's internals. Instead, they communicate by broadcasting and subscribing to a central thread-safe **Event Bus** on the Rust backend.

```
                  ┌──────────────────────┐
                  │   Perception System  │ (Mouse, Keyboard, Inactivity)
                  └──────────┬───────────┘
                             │ (Emits events)
                             ▼
 ┌──────────┐     ┌──────────────────────┐     ┌──────────────────┐
 │ Memory   │◄────┤      Event Bus       ├────►│  Emotion Engine  │
 └──────────┘     └──────────▲───────────┘     └────────┬─────────┘
   (Save)                    │                          │ (Emits emotions)
                             │                          ▼
 ┌──────────┐                │                 ┌──────────────────┐
 │ Window   │◄───────────────┼─────────────────┤  Behavior Engine │ (Utility AI)
 │ Manager  │                │                 └────────┬─────────┘
 └────▲─────┘                │ (Move commands)          │ (Animation states)
      │                      │                          ▼
 ┌────┴─────┐     ┌──────────┴───────────┐     ┌──────────────────┐
 │ Movement │◄────┤  Animation Controller│◄────┤  Tauri IPC Event │ (To Frontend)
 │ Controller│    └──────────────────────┘     └──────────────────┘
 └──────────┘
```

## 2. Core Modules

### 2.1 Event Bus (`events.rs`)
Manages all async communication. By routing messages through channels, we avoid locks, race conditions, and circular dependencies.

### 2.2 Task Scheduler (`scheduler.rs`)
Ticks various watchers at optimized rates to maintain CPU usage **below 2%**:
- **16ms (60 FPS)**: Physics and movement (ticks *only* when movement is active).
- **100ms (10 Hz)**: Global cursor watcher (ticks *only* when eye tracking is active).
- **1s (1 Hz)**: Win32 User inactivity scanner.
- **2s (0.5 Hz)**: Behavior AI Utility engine.
- **30s (0.033 Hz)**: Auto-save task.

### 2.3 Perception System (`perception/`)
Converts raw Windows OS polling inputs (like global mouse coordinates and Win32 `GetLastInputInfo` ticks) into semantic event bus payloads (`UserIdle`, `UserActive`, `MouseMoved`).

### 2.4 Emotion Engine (`emotion.rs`)
Tracks variables (`happiness`, `energy`, `boredom`) representing the companion's inner emotional state. Reactions are mapped using interaction events.

### 2.5 Behavior Engine (`behavior/`)
Utilizes a **Utility AI** coordinator mapping emotions and user states to score candidate goals (Idle, Sleep, Walk, WatchMouse). The goal with the highest score is active.

### 2.6 Movement Controller (`movement.rs`)
Uses easing algorithms (ease-in/out lerp) to calculate the window coordinates and moves the physical Tauri window smoothly across the screen.

### 2.7 Window Manager (`window_manager.rs`)
Exposes thin wrapper APIs to set positioning, sizes, and toggle click-through ignore boundaries on the `tauri::WebviewWindow` struct. It has no physics or logic code.

### 2.8 Memory Engine (`memory.rs`)
Caches friendship levels and click counts, saving them locally to a JSON file.
