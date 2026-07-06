# ==========================================
# STAGE 1: Build the optimized React App
# ==========================================
FROM node:20-alpine AS builder
WORKDIR /app

# Install build dependencies
COPY package*.json ./
RUN npm ci

# Copy source code and config files
COPY . .

# Build the production React app
RUN npm run build

# ==========================================
# STAGE 2: Secure Nginx Static Server
# ==========================================
FROM nginx:1.25-alpine

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose standard production port
EXPOSE 3000

# Start server
CMD ["nginx", "-g", "daemon off;"]
