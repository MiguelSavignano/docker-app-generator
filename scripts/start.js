'use strict';

process.env.BABEL_ENV = 'development';
process.env.NODE_ENV = 'development';
require('../config/env');

const webpack = require('webpack');
const WebpackDevServer = require('webpack-dev-server');
const checkRequiredFiles = require('react-dev-utils/checkRequiredFiles');
const { checkBrowsers } = require('react-dev-utils/browsersHelper');
const {
  choosePort,
  prepareProxy,
  prepareUrls,
} = require('react-dev-utils/WebpackDevServerUtils');
const openBrowser = require('react-dev-utils/openBrowser');
const paths = require('../config/paths');
const configFactory = require('../config/webpack.config');
const createDevServerConfig = require('../config/webpackDevServer.config');

async function start() {
  if (!checkRequiredFiles([paths.appHtml, paths.appIndexJs])) {
    process.exitCode = 1;
    return;
  }

  const host = process.env.HOST || '0.0.0.0';
  await checkBrowsers(paths.appPath, process.stdout.isTTY);
  const port = await choosePort(host, parseInt(process.env.PORT, 10) || 3000);
  if (port == null) {
    return;
  }

  const protocol = process.env.HTTPS === 'true' ? 'https' : 'http';
  const urls = prepareUrls(protocol, host, port, paths.publicUrlOrPath.slice(0, -1));
  const proxy = prepareProxy(
    require(paths.appPackageJson).proxy,
    paths.appPublic,
    paths.publicUrlOrPath
  );
  const compiler = webpack(configFactory('development'));
  const server = new WebpackDevServer(
    { ...createDevServerConfig(proxy, urls.lanUrlForConfig), host, port, setupExitSignals: false },
    compiler
  );
  await server.start();
  openBrowser(urls.localUrlForBrowser);

  const stop = async () => {
    await server.stop();
    process.exit();
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  if (process.stdout.isTTY || process.env.CI !== 'true') {
    process.stdin.once('end', stop);
    process.stdin.resume();
  }
}

start().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
