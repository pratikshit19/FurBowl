
FROM node:22-alpine

WORKDIR /app

# Prisma requires OpenSSL on Alpine Linux
RUN apk add --no-cache openssl

# Copy package files
COPY package.json package-lock.json ./

# IMPORTANT: Copy Prisma schema before npm ci
# because npm ci triggers the postinstall script
COPY prisma ./prisma

# Install dependencies and generate Prisma client
RUN npm ci

# Copy backend application
COPY src ./src
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

# Normalize Windows line endings, prepare persistent uploads dir, and set permissions
RUN mkdir -p /app/uploads \
  && sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh \
  && chmod +x /usr/local/bin/docker-entrypoint.sh \
  && chown -R node:node /app

USER node

EXPOSE 5000

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
