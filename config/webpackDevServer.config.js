'use strict';

const fs = require('fs');
const errorOverlayMiddleware = require('react-dev-utils/errorOverlayMiddleware');
const noopServiceWorkerMiddleware = require('react-dev-utils/noopServiceWorkerMiddleware');
const redirectServedPath = require('react-dev-utils/redirectServedPathMiddleware');
const paths = require('./paths');
const getHttpsConfig = require('./getHttpsConfig');

module.exports = function(proxy, allowedHost) {
  const https = getHttpsConfig();
  const socketPath = process.env.WDS_SOCKET_PATH;
  return {
    allowedHosts: process.env.DANGEROUSLY_DISABLE_HOST_CHECK === 'true'
      ? 'all'
      : allowedHost ? [allowedHost] : 'auto',
    compress: true,
    static: {
      directory: paths.appPublic,
      publicPath: paths.publicUrlOrPath,
    },
    hot: true,
    client: {
      webSocketURL: {
        hostname: process.env.WDS_SOCKET_HOST,
        pathname: socketPath || '/ws',
        port: process.env.WDS_SOCKET_PORT,
      },
    },
    webSocketServer: {
      type: 'ws',
      options: { path: socketPath || '/ws' },
    },
    devMiddleware: {
      publicPath: paths.publicUrlOrPath,
    },
    server: https ? { type: 'https', options: https === true ? {} : https } : 'http',
    historyApiFallback: {
      disableDotRule: true,
      index: paths.publicUrlOrPath,
    },
    proxy: proxy?.map(({ context, logLevel, onProxyReq, onError, ...options }) => ({
      ...options,
      pathFilter: context,
      on: { proxyReq: onProxyReq, error: onError },
    })),
    setupMiddlewares(middlewares, devServer) {
      devServer.app.use(errorOverlayMiddleware());
      if (fs.existsSync(paths.proxySetup)) {
        require(paths.proxySetup)(devServer.app);
      }
      middlewares.push(
        redirectServedPath(paths.publicUrlOrPath),
        noopServiceWorkerMiddleware(paths.publicUrlOrPath)
      );
      return middlewares;
    },
  };
};
