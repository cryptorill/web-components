# use the official Bun image
# see all versions at https://hub.docker.com/r/oven/bun/tags
FROM oven/bun:1 AS base
WORKDIR /usr/src/app

# install workspace dependencies and build the Stencil demo site (www/)
#
# IMPORTANT: install and build must run in the SAME stage.
# Bun 1.3 uses the isolated linker by default, so workspace dependencies and
# their binaries are linked into `packages/<name>/node_modules/.bin` (e.g.
# `packages/web-components/node_modules/.bin/stencil`), NOT into the root
# `node_modules/.bin`. Copying only the root `node_modules` into a later stage
# therefore leaves `stencil` unavailable and `bun run build:core` fails with
# exit code 127 ("stencil: command not found").
FROM base AS build
COPY package.json bun.lock ./
COPY packages/web-components/package.json packages/web-components/
COPY packages/react-components/package.json packages/react-components/
COPY packages/angular-components/package.json packages/angular-components/
COPY packages/vue-components/package.json packages/vue-components/
RUN bun install --frozen-lockfile --ignore-scripts
COPY . .
ENV NODE_ENV=production
RUN bun run build:core

# copy the static site and its server into the final image
FROM base AS release
COPY --from=build /usr/src/app/packages/web-components/www ./www
COPY --from=build /usr/src/app/packages/web-components/serve.ts .
COPY --from=build /usr/src/app/packages/web-components/package.json .

# run the static file server
USER bun
EXPOSE 3000/tcp
ENTRYPOINT [ "bun", "run", "serve.ts" ]
