# Spec Delta

## ADDED Requirements

### Requirement: Configure extended thinking for Gemini 4 and baseline models
The system SHALL request each active catalog model's configured thinking level through the supported `thinkingConfig` request field without enabling thought summaries.

#### Scenario: User selects Gemini 3.1 Pro Preview
- **WHEN** user submits journal text with `gemini-3.1-pro-preview` selected
- **THEN** the Gemini request includes `thinkingConfig.thinkingLevel` set to `high`
- **AND** the request does not enable thought summaries

#### Scenario: User selects Gemini Helium
- **WHEN** user submits journal text with `gemini-helium` selected
- **THEN** the Gemini request includes `thinkingConfig.thinkingLevel` set to `medium`
- **AND** the request does not enable thought summaries

#### Scenario: User selects Gemini Neon
- **WHEN** user submits journal text with `gemini-4-neon` selected
- **THEN** the Gemini request includes `thinkingConfig.thinkingLevel` set to `high`
- **AND** the request does not enable thought summaries

#### Scenario: User selects Gemini Carbon
- **WHEN** user submits journal text with `gemini-4-carbon` selected
- **THEN** the Gemini request includes `thinkingConfig.thinkingLevel` set to `medium`
- **AND** the request does not enable thought summaries

## MODIFIED Requirements

### Requirement: Display model selection options
The system SHALL display a model picker with the four current Gemini text-model options only to administrators in Insights and Test/Debug, with each option showing its display name and trade-off description. The system SHALL hide the picker in administrator Quiet while preserving and applying the selected administrator model. The system SHALL not display model selection to normal users and SHALL use Gemini 3.1 Pro Preview for their analyses.

| Display Name | Model ID | Description |
|-------------|----------|-------------|
| Gemini 3.1 Pro Preview | `gemini-3.1-pro-preview` | Current baseline; default |
| Gemini Helium | `gemini-helium` | Fast, efficient Gemini 4 workhorse |
| Gemini Neon | `gemini-4-neon` | Fast frontier Gemini 4 reasoning |
| Gemini Carbon | `gemini-4-carbon` | Deepest Gemini 4 reasoning |

#### Scenario: User views model options in insight or test mode
- **WHEN** an administrator opens the model picker dropdown while in Insights or Test/Debug
- **THEN** the system SHALL display exactly the four current Gemini model options with their display names and descriptions
- **AND** the system SHALL not display the removed `gemini-3.6-flash` or `gemini-3.5-flash-lite` options
- **AND** the model picker SHALL be positioned alongside the analyst persona picker and view-density control in the header

#### Scenario: User is in quiet mode
- **WHEN** an administrator views the page header while in Quiet
- **THEN** the system SHALL hide the model picker
- **AND** it SHALL preserve and apply the currently selected administrator model for analysis

#### Scenario: Normal user views either available mode
- **WHEN** a user-role account views Quiet or Insights
- **THEN** the model picker SHALL not render
- **AND** the next analysis SHALL use `gemini-3.1-pro-preview`

#### Scenario: Administrator views Insights or Test/Debug
- **WHEN** an administrator opens Insights or Test/Debug
- **THEN** the system SHALL display the existing supported model options alongside the analyst and view controls

#### Scenario: Administrator views Quiet
- **WHEN** an administrator selects Quiet
- **THEN** the system SHALL hide the model picker while preserving and applying the selected administrator model

### Requirement: Reject removed model IDs from the current picker catalog

The system SHALL treat removed or unknown model IDs as unsupported for new picker selections and runtime requests.

#### Scenario: Removed model is stored in localStorage
- **WHEN** localStorage contains `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-3.5-flash`, or another unknown model ID
- **THEN** system falls back to the configured default model
- **AND** system does not display the removed model as a picker option

#### Scenario: Removed model reaches the server action
- **WHEN** an analysis request supplies a removed or unknown model ID
- **THEN** system rejects or falls back without sending the removed or unknown ID to the Gemini API

## REMOVED Requirements

### Requirement: Configure extended thinking for supported models
**Reason**: Replaced by the Gemini 4 and Gemini 3.1 Pro Preview thinking-level catalog after removing `gemini-3.6-flash` and `gemini-3.5-flash-lite`.
**Migration**: Use `Configure extended thinking for Gemini 4 and baseline models` with `gemini-3.1-pro-preview` (`high`), `gemini-helium` (`medium`), `gemini-4-neon` (`high`), and `gemini-4-carbon` (`medium`).
