# Multi-arch Node image (works on Raspberry Pi)
FROM node:20-alpine

# App root
WORKDIR /app

# Copy backend package files
COPY BACKEND/package*.json ./BACKEND/

# Install dependencies
WORKDIR /app/BACKEND
RUN npm ci --omit=dev

# Copy full project
WORKDIR /app
COPY BACKEND ./BACKEND
COPY FRONTEND ./FRONTEND

# Expose backend port
EXPOSE 3000

# Start server
CMD ["node", "BACKEND/server.js"]