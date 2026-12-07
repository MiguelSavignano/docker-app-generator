---
name: dockerize-node
description: Create or adapt a Dockerfile and .dockerignore for a Node.js server, including JavaScript, compiled TypeScript, npm or Yarn, and private packages. Use for server processes, including server-rendered apps. For a static React build, use the React workflow instead.
---

# Dockerize a Node.js server

Read `package.json`, the lockfile, workspace config, runtime version files, CI, and any existing Docker or deployment files. Identify the build context, package manager and version, start command, required runtime files and port. Match the repository's supported Node version. Use a compatible Debian-based image when native dependencies need glibc. Choose Alpine when its musl compatibility is established.

| Repository evidence | Image layout |
| --- | --- |
| JavaScript or TypeScript executed directly in production | Install runtime dependencies from the lockfile and copy the source the start command actually loads. |
| Build script emits JavaScript or a framework bundle | Install build dependencies in a named builder stage, run the repo's build command, and copy the real output path to the runtime stage. Install production dependencies separately if the bundle needs them. Preserve runtime assets, package metadata and workspace links as needed. |

- With npm and a committed lockfile, use `npm ci` in the builder and `npm ci --omit=dev` for a separate production install. With Yarn Classic, use `yarn install --frozen-lockfile`. With modern Yarn, use the repo's pinned version and `yarn install --immutable`. Preserve its linker configuration and runtime artifacts. For other managers, follow the repo's frozen install and production deployment commands. Keep lockfiles, workspace manifests and package configuration in the dependency cache layer where the workspace layout permits.
- For private packages, mount a credential-bearing npm config with a [BuildKit secret](https://docs.docker.com/build/building/secrets/) on each install that needs it. For npm, one option is `RUN --mount=type=secret,id=npmrc,target=/run/secrets/npmrc,required=true npm ci --userconfig=/run/secrets/npmrc`. Pass it with `docker build --secret id=npmrc,src=/path/to/npmrc .`. For modern Yarn, use the registry authentication settings in `.yarnrc.yml` and supply the token to that install through a secret mount. Keep auth files and tokens out of layers, build arguments and logs.
- Bind the application to `0.0.0.0`, align the runtime port and any Compose mapping, and use an exec-form command that matches the real entry point. Run as a non-root user and give it access to the paths it needs.
- Exclude local dependency directories, generated output rebuilt in the image, Git data and local credentials from the build context. Keep build inputs such as migrations, workspaces, public assets and package-manager files the build needs.
- If asked for registry CI, build on the requested events and publish only from trusted events. Use the existing registry and branch policy, tag with the commit SHA, add a rolling tag only when requested, and use [BuildKit's CI cache](https://docs.docker.com/build/ci/github-actions/cache/) when appropriate. Keep cache misses from skipping the build and pass private package auth as a build secret.

Check the selected path with `docker build` and start the image with the required runtime configuration when available. Probe an actual app endpoint or verify the expected process behavior. Report any checks that could not run.
