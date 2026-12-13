Feature: Bulk Assign Leave end-to-end processing

  Background:
    Given the user is logged in and is on the Bulk Assign Leave page for TS_BulkAssign_03

  @TS_BulkAssign_03 @TC_BulkAssign_13
  Scenario: Successfully assign Annual Leave to the Administration group
    When the user assigns Annual Leave to the Administration group using a fresh date
    Then all matched employees should have Leave List entries for the fresh date

  @TS_BulkAssign_03 @TC_BulkAssign_14
  Scenario: Store the optional comment on assigned Leave List entries
    When the user assigns Annual Leave with a unique comment for TC_BulkAssign_14
    Then the comment should be present on the corresponding Leave List entries

  @TS_BulkAssign_03 @TC_BulkAssign_15 @DataDrivenCsv
  Scenario: Exclude weekends and holidays using CSV date cases
    When the user loads and applies the holiday date cases from CSV
    Then the Leave List durations should match the CSV working-day expectations

  @TS_BulkAssign_03 @TC_BulkAssign_15 @DataDrivenJson
  Scenario: Exclude weekends and holidays using JSON date cases
    When the user loads and applies the holiday date cases from JSON
    Then the Leave List durations should match the JSON working-day expectations

  @TS_BulkAssign_03 @TC_BulkAssign_16
  Scenario: Warn before assigning leave to employees with insufficient balance
    When the user submits a 45-day Annual Leave assignment for the Administration group
    Then a warning should identify employees with insufficient leave balance

  @TS_BulkAssign_03 @TC_BulkAssign_17
  Scenario: Warn when the Administration group has overlapping leave
    When the user retries an Annual Leave assignment using a fresh date
    Then the overlapping leave should be flagged without confirming the batch

  @TS_BulkAssign_03 @TC_BulkAssign_18
  Scenario: Reset the Bulk Assign form after successful submission
    When the user completes a valid Annual Leave assignment for TC_BulkAssign_18
    Then the Bulk Assign form should return to its default state
