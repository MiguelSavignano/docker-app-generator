import { evaluateDockerfile } from './evaluateDockerfile';

test('handles continuations, heredocs, internal stages and inherited configuration', () => {
  const source = [
    '# syntax=docker/dockerfile:1',
    'FROM registry.example:5000/node:22 AS builder',
    'WORKDIR /app',
    'RUN apt-get update && \\',
    '  apt-get install -y curl',
    'RUN <<EOF',
    'FROM node:latest',
    'USER root',
    'EOF',
    'USER node',
    'FROM builder AS runtime',
    'WORKDIR dist',
    'COPY --from=nginx:stable /etc/nginx/nginx.conf .',
    'CMD ["node", "server.js"]',
  ].join('\n');

  expect(evaluateDockerfile(source)).toEqual([]);
});

test('flags actual issues with source lines without exposing a credential value', () => {
  const result = evaluateDockerfile([
    'FROM node',
    'ARG NPM_TOKEN=private-value',
    'RUN apt-get install -y curl',
    'FROM node:22 AS runtime',
    'COPY --from=runtime /app /app',
    'USER 0:0',
    "CMD ['node', 'server.js']",
  ].join('\n'));

  expect(result.map(({ severity, line }) => [severity, line])).toEqual([
    ['warning', 1], ['warning', 2], ['warning', 3], ['error', 5], ['warning', 7], ['warning', 6],
  ]);
  expect(JSON.stringify(result)).not.toContain('private-value');
});
