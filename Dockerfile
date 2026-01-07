# Multi-arch Node image (works on Raspberry Pi)
FROM node:20-alpine

# App root
WORKDIR /app

# Copy backend package files
COPY backend/package*.json ./backend/

# Install dependencies
WORKDIR /app/backend
RUN npm ci --omit=dev

# Copy full project
WORKDIR /app
COPY backend ./backend
COPY frontend ./frontend

# Expose backend port
EXPOSE 3000

# Start server
CMD ["node", "backend/server.js"]