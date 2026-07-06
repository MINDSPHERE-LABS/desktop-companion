# Behavior Engine & Utility AI Specification

This document details the decision-making formulas, thresholds, and transitions utilized by the PET Behavior Engine.

## 1. Utility AI Design

Instead of a finite state machine, PET uses **Utility AI** to select its active goal. Every behavior tick (2 seconds), the engine evaluates the utility score (a float between `0.0` and `1.0`) of all candidate goals. The goal with the highest utility is selected.

This system resolves the state-explosion problem as we scale characters and behaviors.

---

## 2. Goal Evaluators & Math Curves

### 2.1 Idle Goal (Baseline)
- **Utility formula**: $U_{\text{idle}} = 0.15$
- **Description**: A constant utility score acting as the baseline fallback. If all other utilities drop below `0.15`, the pet remains Idle.

### 2.2 Sleep Goal
- **Utility formula**:
  $$U_{\text{sleep}} = (1.0 - \text{energy})^2 \times 0.9 + U_{\text{user\_idle}}$$
  Where $U_{\text{user\_idle}}$ increases linearly after the user has been inactive for more than 60 seconds (1 minute):
  $$U_{\text{user\_idle}} = \min\left(1.0, \frac{\text{idle\_seconds} - 60}{240}\right) \times 0.8$$
- **Description**: As the pet's internal energy drains, the score rises quadratically. In addition, if the user leaves their computer, $U_{\text{user\_idle}}$ starts climbing (maxing out at 5 minutes / 300 seconds). This beats the Idle threshold and puts the pet to sleep.

### 2.3 Walk Goal
- **Utility formula**:
  $$U_{\text{walk}} = \text{boredom} \times \text{energy} \times 0.7$$
  *Only evaluated if $\text{energy} > 0.3$ and $\text{user\_idle\_seconds} < 30$.*
- **Description**: The pet walks when it is both bored (idle user) and has enough energy. If the pet's energy is depleted or the user is away from the desk, walking utility drops to `0.0`.

### 2.4 WatchMouse Goal (Eye-Tracking)
- **Utility formula**:
  $$U_{\text{watch}} = 0.5 \times \text{energy} + U_{\text{active\_mouse}}$$
  Where $U_{\text{active\_mouse}} = 0.3$ if the mouse has moved recently, otherwise $0.0$.
  *Only evaluated if $\text{user\_idle\_seconds} < 15$.*
- **Description**: Toggles looking coordinates. The pet is eager to track the cursor when the user is typing/clicking and the pet's energy is active.

---

## 3. Transition Flow

```
   [Event Bus Signal] ──► Updates Perception Variables
                               │
                               ▼
            (Every 2s) [TickBehavior Scheduler]
                               │
                               ▼
         Utility AI evaluates: Sleep, Walk, Watch, Idle
                               │
                               ▼
                  Highest Score Wins Goal!
                               │
                               ▼
        GoalExecutor dispatches GoalSelected & Move commands
```
