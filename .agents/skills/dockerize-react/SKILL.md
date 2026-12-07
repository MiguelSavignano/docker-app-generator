---
name: dockerize-react
description: Build Docker files for a static React frontend, including Create React App or Vite, served by Nginx or an existing Node server. Use for SPA routing, frontend build configuration, or a frontend paired with an API.
---

# Dockerize a static React frontend

Read `package.json`, the package manager and lockfile, runtime version files, build tool configuration and existing server or deployment files. Confirm the build is static. For SSR, follow the framework's Node runtime deployment path. Run the existing build script and use its configured artifact directory. Create React App usually emits `build/` and Vite usually emits `dist/`.

- Build with the project's Node version and lockfile. Use `npm ci`, Yarn Classic's `yarn install --frozen-lockfile`, or modern Yarn's `yarn install --immutable` as applicable. Keep build dependencies in the builder. For private dependencies, mount the npm config or package manager token only for the install step using [BuildKit secrets](https://docs.docker.com/build/building/secrets/).
- With Nginx, copy the static artifacts into its web root in a final stage. For history-based client routing, use `try_files $uri $uri/ /index.html;` on the application location. Match the app's base path. Give static asset and API routes their own matching behavior so missing assets and API errors do not return the SPA shell.
- If the repo has a Node static server, inspect its own manifest, lockfile, start script and expected static directory. Build the frontend separately, copy artifacts to that directory, and start the Node server in a Node runtime. For a separate API, use separate services when needed. Point any Nginx proxy at the API's actual service name and port, and choose whether to preserve the incoming path prefix to match the upstream.
- Derive the container port from the actual server config and map the requested host port to it. When a runtime Nginx port is needed, use the image's template mechanism and preserve Nginx variables such as `$uri`. For local Compose, use `build: .` or nest `context` under `build`.
- Frontend build-time configuration is public and baked into the bundle. Keep secrets out of it. Use an explicit runtime config mechanism if the same image must serve different public settings across deployments. Exclude host dependencies, rebuilt artifacts and credentials from the build context.
- When asked to deploy to GitHub Pages, treat the static output as the deployable artifact. Derive the public base path from the site's URL, use the actual package manager and build output, and account for Pages' handling of direct navigation to client routes.

Build and start the image, then check the index, a real static asset, a direct client route if applicable, and any configured API proxy. Check Compose with `docker compose config -q` when included. Report any checks that could not run.
