FROM node:22-slim AS deps
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY apps/field/package.json apps/field/package.json
COPY apps/mail-edge/package.json apps/mail-edge/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/emails/package.json packages/emails/package.json
COPY packages/tokens/package.json packages/tokens/package.json
RUN pnpm install --frozen-lockfile --filter "@cellscribe/web..."

FROM deps AS build
ARG NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE=live
ENV NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE=${NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE} \
    CELLSCRIBE_STANDALONE=1 \
    NEXT_TELEMETRY_DISABLED=1
COPY packages ./packages
COPY apps/web ./apps/web
WORKDIR /repo/apps/web
RUN pnpm run build

FROM node:22-slim AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3100
RUN groupadd --system --gid 10001 cellscribe \
    && useradd --system --uid 10001 --gid cellscribe --no-create-home --shell /usr/sbin/nologin cellscribe
WORKDIR /srv
COPY --from=build --chown=10001:10001 /repo/apps/web/.next/standalone ./
COPY --from=build --chown=10001:10001 /repo/apps/web/.next/static ./apps/web/.next/static
USER cellscribe:cellscribe
WORKDIR /srv/apps/web
EXPOSE 3100
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:3100/sign-in').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server.js"]
# The web app as a Next.js standalone build, run as a non-root user on port 3100.
