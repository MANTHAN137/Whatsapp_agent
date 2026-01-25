# Use Node.js 20 LTS
FROM node:20-slim

# Set working directory
WORKDIR /app

# Copy package files first (for better caching)
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy all source files
COPY . .

# Create logs directory
RUN mkdir -p logs

# Expose port for admin panel
EXPOSE 8080

# Start both bot and admin panel
CMD ["node", "start.js"]
