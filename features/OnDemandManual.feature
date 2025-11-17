Feature: Remote endpoint calling with multiple agents

  Scenario Outline: Multiple agents processing customers via Remote Endpoint
    When I login with credentials from CSV row <row>
    Then I should be redirected to the dashboard
    When I click on remote endpoint button
    Then I should be in ready state-Remote
    When I dial numbers from csv remote on demand
    Examples:
      | row |
      | 0   |
      