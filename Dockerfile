FROM node:22-slim

WORKDIR /app

COPY package.json ./
COPY server ./server
COPY public ./public
COPY themes ./themes
COPY trips/demo-island ./trips/demo-island

RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV PORT=8080
ENV TRIP_DIR=./trips/demo-island

EXPOSE 8080

CMD ["node", "--no-warnings", "server/index.js"]
