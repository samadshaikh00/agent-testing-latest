Feature: Bridge Preview Calling

  Scenario Outline: Remote Bridge with Calling Mode preview
    When I login with credentials from CSV row <row>
    Then I should be redirected to the dashboard
    When I click on remote endpoint button
    Then I should be in ready state-Remote
    Then I make preview calling
    Examples:
      | row |
      | 0   |
      