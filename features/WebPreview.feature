Feature: Web end-point calling with multiple agents

  Scenario Outline: Multiple agents calling via Web Endpoint
    Given I am on the login page for agent
    When I login with credentials from CSV row <row>
    Then I should be redirected to the dashboard
    When I click on the web endpoint button
    And I handle microphone permission popup
    Then I should be in ready state-web
    Then I call customers using preview bucket
    Then I am logging out

    Examples:
      | row |
      | 0   |