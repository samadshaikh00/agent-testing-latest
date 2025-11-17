const { Then } = require("@cucumber/cucumber");
const path = require("path");




Then('I make preview calling', async function(){

	const previewButtonLocator = this.page.locator('.switchToPreview').first();
	previewButtonLocator.waitFor({timeout : 5000});




});							