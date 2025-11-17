# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source files
COPY . .

# Build TypeScript bundle
RUN npm run build:bundle

# Production stage
FROM nginx:1.24.0-alpine

# Copy built files and static assets
COPY --from=builder /app/dist/bundle.js /usr/share/nginx/html/dist/bundle.js
COPY --from=builder /app/css /usr/share/nginx/html/css
COPY --from=builder /app/static /usr/share/nginx/html/static
COPY --from=builder /app/index.html /usr/share/nginx/html/index.html
COPY --from=builder /app/*.png /usr/share/nginx/html/
COPY --from=builder /app/*.ico /usr/share/nginx/html/
COPY --from=builder /app/robots.txt /usr/share/nginx/html/

CMD ["nginx", "-g", "daemon off;"]
