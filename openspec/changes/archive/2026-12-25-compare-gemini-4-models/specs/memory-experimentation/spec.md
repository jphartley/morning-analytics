# Spec Delta

## MODIFIED Requirements

### Requirement: Select an analysis memory mode before submission
The system SHALL let an administrator in enabled Test/Debug independently choose a run mode (`Single analysis`, `Blind memory comparison`, or `Blind 4-model comparison`) and toggle contextual memory on or off before submitting a new entry. Contextual memory SHALL apply to `Single analysis` and `Blind 4-model comparison`, while `Blind memory comparison` SHALL always test both. Quiet, Insights, and normal-user submissions SHALL retain their existing single-analysis memory behavior.

#### Scenario: Test view opens for a new entry
- **WHEN** an administrator opens a new journal entry in enabled Test/Debug
- **THEN** the system SHALL show the run-mode selector (`Single analysis`, `Blind memory comparison`, `Blind 4-model comparison`) and the independent contextual-memory toggle before the journal editor
- **AND** `Single analysis` SHALL be selected and contextual memory SHALL be enabled by default
- **AND** each run-mode option SHALL state its expected output shape

#### Scenario: User selects No memory
- **WHEN** an administrator selects `Single analysis` with contextual memory toggled off and submits a new entry
- **THEN** the system SHALL produce one analysis without selecting or injecting contextual memory

#### Scenario: User selects Use memory
- **WHEN** an administrator selects `Single analysis` with contextual memory toggled on and submits a new entry
- **THEN** the system SHALL produce one analysis through the contextual-memory selection path

#### Scenario: User selects Blind comparison
- **WHEN** an administrator selects `Blind memory comparison` in enabled Test/Debug
- **THEN** the contextual-memory toggle SHALL be disabled with explanatory text noting that both memory on and memory off are tested
- **AND** submitting a new entry SHALL produce the two-result blind memory comparison

#### Scenario: User selects Blind 4-model comparison
- **WHEN** an administrator selects `Blind 4-model comparison` in enabled Test/Debug
- **THEN** the contextual-memory toggle SHALL remain independently toggleable on or off
- **AND** submitting a new entry SHALL launch the ephemeral blind four-model comparison using that toggle setting

#### Scenario: User is outside Test view
- **WHEN** an administrator selects Quiet or Insights
- **THEN** the system SHALL hide the Test-view run-mode selector and contextual-memory toggle
- **AND** submission SHALL use the memory-enabled single-analysis path

#### Scenario: Normal user submits outside Test view
- **WHEN** a user-role account submits an entry in Quiet or Insights
- **THEN** the system SHALL hide the Test-view run-mode selector and contextual-memory toggle
- **AND** submission SHALL produce one analysis without retrieving, selecting, or injecting contextual memory

#### Scenario: Saved no-memory result contributes to future memory
- **WHEN** an administrator selects and successfully saves a single-analysis result run with contextual memory toggled off
- **THEN** the system SHALL update durable memory once from the original journal entry
- **AND** the update SHALL NOT affect the already generated no-memory analysis
