const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  // Proxy any request starting with /StockApiRest to the integradores host
  app.use(
    '/StockApiRest',
    createProxyMiddleware({
        target: process.env.REACT_APP_API_URL || null,
        changeOrigin: true,
        secure: false,
        logLevel: 'debug',
    })
  );
};
