FROM node:22-alpine
WORKDIR /app

# Prisma requires OpenSSL on Alpine Linux
RUN apk add --no-cache openssl

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY src ./src
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

# Normalize line endings in case repo was edited on Windows
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh \
  && chmod +x /usr/local/bin/docker-entrypoint.sh \
  && chown -R node:node /app

USER node
EXPOSE 5000

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
