#!/bin/bash

echo "🚀 Setting up Rift Marketplace Backend for Development..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Create environment file if it doesn't exist
if [ ! -f .env ]; then
    echo "🔧 Creating .env file from template..."
    cp env.example .env
    echo "⚠️  Please edit .env file with your configuration"
else
    echo "✅ .env file already exists"
fi

# Check if Docker is available
if command -v docker &> /dev/null; then
    echo "🐳 Docker is available. You can start the database with:"
    echo "   docker compose up -d postgres"
else
    echo "⚠️  Docker not found. You'll need to set up PostgreSQL manually or install Docker."
fi

# Build the project
echo "🔨 Building the project..."
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    echo ""
    echo "🎉 Setup complete! You can now:"
    echo "   1. Start the database (if using Docker): docker compose up -d postgres"
    echo "   2. Start the development server: npm run start:dev"
    echo "   3. Run tests: npm test"
    echo "   4. View API docs: API_DOCS.md"
else
    echo "❌ Build failed. Please check the errors above."
    exit 1
fi
