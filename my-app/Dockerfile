FROM node:22-alpine AS base 
RUN apk add --no-cache libc6-compat
WORKDIR /app 

FROM base AS deps 
COPY package.json package-lock.json ./
RUN npm ci 

FROM base AS builder 
ARG USER_SERVICE_INTERNAL_URL=http://user-service:5000
ARG CHAT_SERVICE_INTERNAL_URL=http://chat-service:5002  
ARG NEXT_PUBLIC_CHAT_SOCKET_URL=http://localhost:5002
ENV NEXT_PUBLIC_CHAT_SOCKET_URL=${NEXT_PUBLIC_CHAT_SOCKET_URL}
ENV USER_SERVICE_INTERNAL_URL=${USER_SERVICE_INTERNAL_URL}
ENV CHAT_SERVICE_INTERNAL_URL=${CHAT_SERVICE_INTERNAL_URL}
ENV NEXT_TELEMETRY_DISABLED=1 
COPY --from=deps /app/node_modules ./node_modules
COPY . . 
RUN npm run build

FROM base AS runner 
ENV NODE_ENV=production  
ENV NEXT_TELEMETRY_DISABLED=1 
ENV PORT=3000 
ENV HOSTNAME=0.0.0.0 
RUN addgroup -S nextjs && adduser -S nextjs -G nextjs 
COPY --from=builder --chown=nextjs:nextjs /app/public ./public
COPY --from=builder --chown=nextjs:nextjs /app/.next/standalone ./ 
COPY --from=builder --chown=nextjs:nextjs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000 
CMD ["node","server.js"]

