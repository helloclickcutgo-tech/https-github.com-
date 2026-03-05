const serverless = require('serverless-http');
const app = require('../../server'); // Import our Express server

// Export the wrapped app as a Netlify serverless function
module.exports.handler = serverless(app);
