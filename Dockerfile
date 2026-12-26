FROM node:20-alpine

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=5178 \
    TZ=Asia/Shanghai \
    VRADAR_TRUST_PROXY=0

WORKDIR /app

COPY package.json ./
COPY server.mjs ./
COPY scripts ./scripts
COPY data ./data
COPY web ./web
COPY dist ./dist

RUN chown -R node:node /app
USER node

EXPOSE 5178

HEALTHCHECK --interval=60s --timeout=8s --start-period=40s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:5178/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.mjs"]
