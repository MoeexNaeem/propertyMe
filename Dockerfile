FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

# Only set NODE_ENV
ENV NODE_ENV=production

# CEA agent verification — bundled at dataset/CEA.csv (see src/lib/cea/ceaDatasetPath.ts)
ENV CEA_DATASET_PATH=/app/dataset/CEA.csv
ENV AUTO_APPROVE_LISTINGS=true

# Build app (NO secrets here)
RUN npm run build

EXPOSE 8080

CMD ["npm", "run", "start:prod"]