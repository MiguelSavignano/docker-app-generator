---
name: dockerize-rails
description: Create or adapt Docker files for Rails apps with PostgreSQL or MySQL, asset precompilation or a JavaScript build, private gems or npm packages, and optional Sidekiq and Redis in Compose.
---

# Dockerize a Rails app

Read `Gemfile.lock` for Ruby, Bundler, platforms and database adapter. Check `config/database.yml`, `config/puma.rb`, asset configuration, `package.json`, CI and any framework-generated Docker files. Match the application's versions and keep an existing supported Rails Dockerfile as the starting point.

| Repository evidence | Build and runtime choice |
| --- | --- |
| `pg` and PostgreSQL config | Build with the PostgreSQL client headers if needed and retain the runtime client library. Use a PostgreSQL service and matching config when the database runs in Compose. |
| `mysql2` and MySQL config | Use the compatible MySQL or MariaDB client headers and corresponding runtime library. Use a MySQL service and matching config when the database runs in Compose. |
| Propshaft or Sprockets without a JS build step | Precompile Rails assets if the app requires it. Include a JavaScript runtime only if the app or a dependency actually needs one. |
| jsbundling, Webpacker or another Node asset build | Match the Node version, package manager and lockfile. Install frontend build dependencies before precompilation, then include the compiled assets in the runtime image. Keep Node at runtime only if the app uses it there. |

- Separate compiler and development packages from runtime libraries. Copy gem manifests before application source where possible, install with the repo's Bundler version, and copy the bundle and built app into the runtime stage. Set the intended Rails environment and run as a non-root user with the necessary writable paths.
- Use `SECRET_KEY_BASE_DUMMY=1` for build-time precompilation on Rails versions that support it. If initializers contact runtime services during compilation, inspect their configuration and decouple those calls as needed. Inject Rails credentials and database secrets at runtime. Exclude keys, dumps, logs, local dependencies and generated assets from the context where appropriate. Preserve encrypted credentials needed at runtime.
- For private gems, use a BuildKit secret during `bundle install` with Bundler's host-specific credential environment variable, or an SSH mount for SSH Git dependencies. For private JS packages, mount package manager credentials during install. Keep auth out of persisted Bundler config and image layers. [BuildKit secrets](https://docs.docker.com/build/building/secrets/).
- In local Compose, set the database hostname to the service name, match the app's adapter and credentials, and use a named volume with the image's documented data path. Reuse the web image for Sidekiq with its actual worker command and queue configuration. Include Redis when the app needs it and use the repo's Redis URL convention. Keep mail capture optional and scoped to development.
- Use dependency health checks when startup depends on readiness. Handle schema preparation through a release step or a one-off Compose command such as `docker compose run --rm web bin/rails db:prepare` when consistent with the project. Avoid running migrations concurrently from web and worker startup. Bind Puma or the configured server to the container interface and align ports. For live-reload development, use a development stage with the necessary gem groups and protect installed dependencies from source bind mounts.

Check `docker compose config -q` when applicable. Build the image, then verify web and any requested worker against disposable local dependencies when configuration is available. Report any checks that could not run.
