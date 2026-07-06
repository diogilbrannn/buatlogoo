# Use an official Python runtime as a parent image
FROM python:3.10-slim

# Install system dependencies, including Node.js and npm
RUN apt-get update && apt-get install -y \
    curl \
    gnupg \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Set the working directory
WORKDIR /app

# Copy root package.json and install dependencies
COPY package*.json ./
RUN npm install

# Copy server package.json and install dependencies
COPY server/package*.json ./server/
RUN cd server && npm install

# Copy the rest of the application code
COPY . .

# Build the frontend static files
RUN npm run build

# Install python dependencies for RunPod
RUN pip install --no-cache-dir runpod requests

# Expose ports (Express backend default is 3001, Vite frontend default is 5173)
EXPOSE 3001
EXPOSE 5173

# Set the entrypoint to the RunPod handler
CMD [ "python", "-u", "rp_handler.py" ]
