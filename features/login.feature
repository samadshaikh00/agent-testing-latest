Feature: Agent Login, Ready State Verification, and Manual Calling

  Scenario Outline: Multiple agents login, go ready, and make manual calls
    Given I have loaded agents from CSV
    And I am on the login page for agent from row <row>
    When I login with credentials from CSV row <row>
    Then I should be redirected to the dashboard

    Examples:
      | row |
      | 0   |
      | 1   |