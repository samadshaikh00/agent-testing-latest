Feature: Web end-point calling in auto mode 

  Scenario Outline: Multiple agents calling via Web Endpoint
    Given I am on the login page for agent
    When I login with credentials from CSV row <row>
    Then I should be redirected to the dashboard
    When I click on the web endpoint button
    And I handle microphone permission popup
    Then I should be in ready state-web
    Then I handle web auto calls
    Then I am logging out





    Examples:
      | row |
      | 0   |