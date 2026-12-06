# use the official Bun image
# see all versions at https://hub.docker.com/r/oven/bun/tags
FROM oven/bun:1 AS base
WORKDIR /usr/src/app

# install workspace dependencies into a cached layer
FROM base AS install
COPY package.json bun.lock ./
COPY packages/web-components/package.json packages/web-components/
COPY packages/react-components/package.json packages/react-components/
COPY packages/angular-components/package.json packages/angular-components/
COPY packages/vue-components/package.json packages/vue-components/
RUN bun install --frozen-lockfile --ignore-scripts

# build the Stencil demo site (www/) from the core package
FROM base AS prerelease
COPY --from=install /usr/src/app/node_modules node_modules
COPY . .
ENV NODE_ENV=production
RUN bun run build:core

# copy the static site and its server into the final image
FROM base AS release
COPY --from=install /usr/src/app/node_modules node_modules
COPY --from=prerelease /usr/src/app/packages/web-components/www ./www
COPY --from=prerelease /usr/src/app/packages/web-components/serve.ts .
COPY --from=prerelease /usr/src/app/packages/web-components/package.json .

# run the static file server
USER bun
EXPOSE 3000/tcp
ENTRYPOINT [ "bun", "run", "serve.ts" ]
