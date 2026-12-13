Feature: My Timesheets submitted week verification

  Background:
    Given the user is logged in and is on the My Timesheets page

  @TS_Timesheet_01 @TC_Timesheet_01
  Scenario: Verify the selected week and submission status
    Then the selected week should be 07 Dec 2026 to 13 Dec 2026 with Submitted status

  @TS_Timesheet_01 @TC_Timesheet_02
  Scenario: Verify project and activity details
    Then the timesheet should show the expected project and activity

  @TS_Timesheet_01 @TC_Timesheet_03
  Scenario: Verify daily hours and weekly total
    Then the daily hours and weekly total should match the timesheet data

  @TS_Timesheet_01 @TC_Timesheet_04
  Scenario: Verify weekend indicators and hours
    Then Saturday and Sunday should be marked as weekends with zero hours

  @TS_Timesheet_01 @TC_Timesheet_05
  Scenario: Verify the timesheet submission audit history
    Then the submission audit history should show the expected performer and date
