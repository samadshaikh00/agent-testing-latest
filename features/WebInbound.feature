Feature: Web Inbound calling

  Scenario Outline: Web inbound calling
    When I login with credentials from CSV row <row>
    Then I should be redirected to the dashboard
    When I click on the web endpoint button
    And I handle microphone permission popup
    Then I should be in ready state-web
    Then I receive inbound calls-web
    Examples:
      | row |
      | 0   |
      