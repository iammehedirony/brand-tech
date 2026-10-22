# Base image
FROM node:20-alpine

# Working directory
WORKDIR /app

# Install OpenSSL, required by Prisma on Alpine
RUN apk add --no-cache openssl

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --include=dev

# Copy source code
COPY . .

# Generate the Prisma client for the container platform
RUN DATABASE_URL="postgresql://prisma:prisma@localhost:5432/prisma" npx prisma generate

# Expose port (আপনার ব্যাকএন্ডের পোর্ট অনুযায়ী পরিবর্তন করুন, যেমন: 5000)
EXPOSE 5000

# Apply pending migrations, then start the server
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
