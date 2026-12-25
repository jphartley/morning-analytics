## Purpose

Define automatic analysis behavior when pasted journal content reaches the configured word-count threshold.

## Requirements

### Requirement: Auto-trigger analysis on paste of 300+ words

The system SHALL automatically submit the journal entry through the effective Test-view run mode and contextual-memory setting (or default single-analysis path outside Test view) when a paste event results in the journal input containing 300 or more words.

#### Scenario: Paste triggers No memory mode
- **WHEN** a Test-view administrator selects Single analysis with contextual memory toggled off and pastes text that brings the editor content to 300 or more words
- **THEN** the system SHALL automatically produce one analysis without contextual-memory selection or injection

#### Scenario: Paste triggers Use memory mode
- **WHEN** a Test-view administrator selects Single analysis with contextual memory toggled on and pastes text that brings the editor content to 300 or more words
- **THEN** the system SHALL automatically produce one memory-enabled analysis

#### Scenario: Paste triggers Blind comparison mode
- **WHEN** a Test-view administrator selects Blind memory comparison and pastes text that brings the editor content to 300 or more words
- **THEN** the system SHALL automatically produce the two-result blind memory comparison
- **AND** it SHALL NOT first produce or save a separate single analysis

#### Scenario: Paste triggers Blind 4-model comparison
- **WHEN** a Test-view administrator selects Blind 4-model comparison and pastes text that brings the editor content to 300 or more words
- **THEN** the system SHALL automatically launch the ephemeral four-model comparison using the active contextual-memory toggle setting
- **AND** it SHALL NOT generate images, produce a separate single analysis, or save to history

#### Scenario: Paste triggers outside Test view
- **WHEN** a Quiet- or Insight-view user pastes text that brings the editor content to 300 or more words
- **THEN** the system SHALL automatically produce one single analysis using that role's effective memory behavior

#### Scenario: Paste results in fewer than 300 total words
- **WHEN** the user pastes text into the journal input
- **AND** the total word count of the editor content after the paste is fewer than 300
- **THEN** the system SHALL NOT auto-trigger analysis
- **AND** the Analyze button SHALL remain available for manual use

#### Scenario: Typing crosses 300 words without paste
- **WHEN** the user types text into the journal input without a paste event
- **AND** the total word count exceeds 300
- **THEN** the system SHALL NOT auto-trigger analysis

#### Scenario: Analysis is already in progress
- **WHEN** the user pastes text while the editor is disabled
- **THEN** the system SHALL NOT trigger a second analysis

### Requirement: Scroll to top when analysis starts

The system SHALL scroll the page to the top when analysis is triggered, whether by auto-paste or manual button click.

#### Scenario: Auto-triggered analysis scrolls to top
- **WHEN** analysis is auto-triggered by a paste event
- **THEN** the page SHALL smoothly scroll to the top so the loading state is visible

#### Scenario: Manual analysis scrolls to top
- **WHEN** user clicks the "Analyze" button manually
- **THEN** the page SHALL smoothly scroll to the top

### Requirement: Manual analyze button remains functional

The "Analyze" button SHALL continue to work as before for all input methods and word counts.

#### Scenario: Manual analyze with fewer than 300 words
- **WHEN** user has typed or pasted fewer than 300 words
- **AND** user clicks the "Analyze" button
- **THEN** the system SHALL trigger analysis normally
