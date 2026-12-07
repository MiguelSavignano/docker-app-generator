## Docker generator

Single page application generate Dockerfile, docker-compose.yml, etc with diferents configurations

https://miguelsavignano.github.io/docker-app-generator/

## Docker image

```
docker run --rm -p 8080:80 devmasx/docker-app-generator
```

[http://localhost:8080/](http://localhost:8080/)
### Development

```
nvm use
npm ci
npm start
```

**Note**: Is require run `npm run build:templates` for every templates folder change.

### Templates available

- React create app
- Nodejs server
- Rails server

### Dockerfile evaluator

Open **Dockerfile evaluator** in the app, then upload or paste a Dockerfile. The browser checks common issues such as floating base image tags, possible credentials in build arguments, and shell-form startup commands. Findings explain the fix and link to the relevant line. Evaluation runs locally without building an image.

### Codex skills

The skills inspect the target repository and use its actual dependencies, build steps, and runtime configuration to create Docker files.

| Skill | Use it for |
| --- | --- |
| [`$dockerize-node`](.agents/skills/dockerize-node/SKILL.md) | Node servers with JavaScript or TypeScript, including private packages and optional registry CI |
| [`$dockerize-react`](.agents/skills/dockerize-react/SKILL.md) | Static React builds served by Nginx or an existing Node server |
| [`$dockerize-rails`](.agents/skills/dockerize-rails/SKILL.md) | Rails with PostgreSQL or MySQL, asset builds, and optional Sidekiq and Redis |
| [`$dockerize-phoenix`](.agents/skills/dockerize-phoenix/SKILL.md) | Phoenix releases with built-in or Node-based assets and optional Ecto dependencies |

To use these skills from a different project, copy the skill directories into your personal Codex skills directory, usually `~/.codex/skills`.

### Ejs helpers

Use `-%>` Remove all safe-to-remove whitespace, including leading and trailing whitespace.

Use includes with `<%-` Example:

```
<%- include('templates/nodejs/modulesCacheLayer.ejs'); %>
```
