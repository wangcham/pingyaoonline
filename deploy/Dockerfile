# Build from the unpacked online release, with its precomputed tile manifest.
FROM node:24-bookworm-slim
WORKDIR /opt/pingyao
COPY --chmod=0644 package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund --fetch-retries=1 && npm cache clean --force
COPY server/ ./server/
COPY dist/ ./dist/
COPY .mobile-cache/index.json .mobile-cache/far-v6.json .mobile-cache/*.gz ./.mobile-cache/
COPY tests/ ./tests/
COPY deploy/compose.yaml deploy/Caddyfile.docker deploy/init-db.sql deploy/README.md ./deploy/
RUN install -d -m 0700 -o node -g node /var/lib/pingyao
ENV NODE_ENV=production LOCAL_ACCOUNTS=1 DATA_DIR=/var/lib/pingyao PORT=4188
USER node
HEALTHCHECK --interval=15s --timeout=4s --start-period=10s --retries=3 \
  CMD ["node","-e","require('node:http').get({host:'127.0.0.1',port:process.env.PORT,path:'/healthz',headers:{host:new URL(process.env.PUBLIC_ORIGIN).host,'x-forwarded-for':'127.0.0.1','x-forwarded-proto':'https'}},r=>process.exit(r.statusCode===200?0:1))"]
CMD ["node","server/main.mjs"]
