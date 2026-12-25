# model-comparison Specification

## Purpose

Enable administrators in enabled Test/Debug view to run a blind, text-only comparison across all configured Gemini analysis models in randomized tabs with a single top-level reveal action.

## Requirements

### Requirement: Run blind multi-model comparison in Test view
The system SHALL allow an administrator in enabled Test/Debug view to run a blind comparison across all four configured Gemini text models in parallel from pasted or typed journal text using the currently selected analyst persona.

#### Scenario: Administrator submits pasted text in blind four-model mode
- **WHEN** an administrator selects Blind 4-model comparison in enabled Test/Debug view and submits non-empty journal text
- **THEN** the system SHALL start parallel text-analysis requests for all four configured models using the selected analyst persona
- **AND** it SHALL assign the four models to randomized blind tab positions labeled Model A, Model B, Model C, and Model D

#### Scenario: Empty journal input is submitted
- **WHEN** an administrator attempts to start a blind four-model comparison with empty or whitespace-only text
- **THEN** the system SHALL prevent submission and SHALL NOT invoke the Gemini API

#### Scenario: Mock mode is active during model comparison
- **WHEN** `USE_AI_MOCKS=true` is configured and an administrator runs a blind four-model comparison
- **THEN** all four blind tabs SHALL populate with mock analysis responses without requiring a Gemini API key or external network call

### Requirement: Display progressive blind model tabs
The system SHALL display four clickable blind tabs that populate independently as each model finishes, showing rendered markdown analysis and any expandable image prompt while isolating individual model failures.

#### Scenario: Models finish at different times
- **WHEN** one model finishes before the remaining models during a blind four-model comparison
- **THEN** that model's tab SHALL become readable immediately while unfinished tabs continue showing a loading indicator
- **AND** elapsed timing SHALL remain hidden while the comparison is unrevealed so faster models do not disclose their identity

#### Scenario: Administrator switches between tabs
- **WHEN** an administrator clicks any blind tab
- **THEN** the system SHALL display that tab's rendered analysis text and an expandable disclosure for its extracted image prompt when present

#### Scenario: One model fails while others succeed
- **WHEN** one of the four model requests returns an error during a blind four-model comparison
- **THEN** only that tab SHALL display a user-friendly error state
- **AND** the remaining three tabs SHALL continue loading and displaying their analyses normally

### Requirement: Reveal all model identities and timing in one action
The system SHALL provide a single top-level Reveal all models button on the main comparison header that reveals the real model name and elapsed duration for all four tabs at once.

#### Scenario: Administrator reveals all models in one click
- **WHEN** an administrator clicks the top-level Reveal all models button on the blind four-model comparison header
- **THEN** the system SHALL replace all four blind tab labels with each tab's actual model display name at once
- **AND** it SHALL display each completed model's elapsed duration alongside its revealed label

#### Scenario: Per-tab reveal controls are not required
- **WHEN** the blind four-model comparison is displayed before reveal
- **THEN** the system SHALL place the Reveal all models action on the main comparison page header rather than requiring separate reveal actions inside each tab

### Requirement: Support optional shared contextual memory for model comparison
The system SHALL respect the independent Test-view contextual-memory toggle during blind four-model comparison, skipping memory when disabled and sharing one server-verified memory selection across all four models when enabled.

#### Scenario: Contextual memory is toggled off
- **WHEN** an administrator runs a blind four-model comparison with contextual memory disabled
- **THEN** the system SHALL skip contextual-memory selection and SHALL send no memory context to any of the four models

#### Scenario: Contextual memory is toggled on
- **WHEN** an administrator runs a blind four-model comparison with contextual memory enabled
- **THEN** the system SHALL select relevant memories once from the administrator's own memory store
- **AND** it SHALL supply that same server-verified memory snapshot to all four model requests

#### Scenario: Shared memory selection fails or finds nothing relevant
- **WHEN** contextual memory is enabled for a blind four-model comparison and memory selection fails or returns no relevant memories
- **THEN** all four model requests SHALL still run without memory context
- **AND** the system SHALL display a non-blocking warning when selection failed

### Requirement: Keep model comparison ephemeral and text-only
The system SHALL treat blind four-model comparisons as ephemeral text-only experiments that never generate images, never save to analysis history, and never mutate durable contextual memory.

#### Scenario: All four comparison tabs complete
- **WHEN** a blind four-model comparison completes
- **THEN** the system SHALL NOT trigger image generation
- **AND** it SHALL NOT save any analysis row to history
- **AND** it SHALL NOT add or update durable contextual-memory records

#### Scenario: Administrator leaves the comparison view
- **WHEN** an administrator returns from the blind four-model comparison to compose or test another entry
- **THEN** the system SHALL discard the ephemeral comparison results without persisting anything

### Requirement: Restrict multi-model comparison to administrators in enabled Test view
The system SHALL restrict both the blind four-model comparison UI and its backing server operations to verified administrators when Test view is enabled.

#### Scenario: Normal user views the application or invokes comparison actions
- **WHEN** a normal user loads the application or directly invokes a multi-model comparison server action
- **THEN** the UI SHALL NOT render blind four-model comparison controls
- **AND** the server SHALL reject the request with an authorization failure before reading memories or calling Gemini

#### Scenario: Test view is disabled by configuration
- **WHEN** `NEXT_PUBLIC_TEST_VIEW_ENABLED=false` is configured
- **THEN** the UI SHALL NOT render blind four-model comparison controls for any account
- **AND** the server SHALL reject multi-model comparison actions for any account
