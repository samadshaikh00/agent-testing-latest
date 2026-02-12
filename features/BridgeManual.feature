Feature: Remote endpoint calling with multiple agents

  Scenario Outline: 1000 calls using Auto process
    When I login with credentials from CSV row <row>
    Then I should be redirected to the dashboard
    When I click on remote endpoint button
    Then I dial manual calls
    
    Examples:
      | row |
      | 0   |
      | 1   |