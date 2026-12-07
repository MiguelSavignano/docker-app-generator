---
name: dockerize-phoenix
description: Create or adapt Docker files for Elixir Phoenix apps, including Mix releases, esbuild and Tailwind, legacy npm or Yarn assets, Ecto, and optional Compose dependencies.
---

# Dockerize a Phoenix app

Read `mix.exs`, `mix.lock`, tool version files, `config/runtime.exs`, release overlays, CI and asset manifests. Match Elixir and OTP together. For a production release on a Phoenix version that supports it, use the repo's existing release Dockerfile or start from its version-matched [Phoenix release generator](https://hexdocs.pm/phoenix/Mix.Tasks.Phx.Gen.Release.html). Inspect existing release files before generating into a workspace.

- Build with `MIX_ENV=prod`: install Hex and Rebar, cache locked production dependencies, compile them with the relevant build-time configuration, copy the app, deploy assets and run `mix release`. Copy the actual named release from `_build/prod/rel/` into a non-root runtime image with compatible system libraries and libc. Match builder and runtime distribution families and versions as needed by the release and native dependencies.
- For the built-in esbuild and Tailwind wrappers, follow the project's `assets.deploy` alias. For older apps or projects with JS dependencies, inspect `assets/package.json` and its lockfile. Install with the repo's Node version and frozen package manager command and run its actual assets build and digest steps. Include Node and Yarn only in stages that need them. Mount any private package credentials during install using [BuildKit secrets](https://docs.docker.com/build/building/secrets/).
- Start with the generated `bin/server` overlay when available, or the release executable and endpoint settings the repo expects. Read `runtime.exs` for `PHX_SERVER`, `PHX_HOST`, `PORT`, `SECRET_KEY_BASE` and `DATABASE_URL` requirements. Check that the endpoint listens on the container interface. Supply real runtime credentials through the deployment environment.
- When Ecto needs a local database, match the repo's adapter and use the database service name in the URL. Give the database a persistent volume and check readiness before exercising the app. Run production migrations separately using the release's migration entry point if present. For development, use a dev stage with the needed deps and add a watcher or OS tooling such as `inotify-tools` when the app's live-reload setup requires it.
- Keep host `_build`, `deps`, `assets/node_modules`, local credentials and generated files that are rebuilt in the image out of the build context. Preserve release overlays and required static inputs.

Build the requested image and check startup and an actual endpoint with local test configuration when possible. Check `docker compose config -q` if Compose is included. Report any checks that could not run.
