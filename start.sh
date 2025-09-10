#!/bin/bash

echo "🔄 Generating Prisma Client..."
npx prisma generate --schema=./prisma/schema.prisma

if [ $? -eq 0 ]; then
    echo "✅ Prisma Client generated successfully"
    echo "🚀 Starting application in development mode..."
    npm run start:dev
else
    echo "❌ Failed to generate Prisma Client"
    exit 1
fi
