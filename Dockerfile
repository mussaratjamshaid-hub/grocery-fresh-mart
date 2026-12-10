# Single container: builds the React app and serves it from the Express API.
FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY server/package*.json server/
COPY client/package*.json client/
RUN npm --prefix server ci --omit=dev && npm --prefix client ci
COPY . .
RUN npm --prefix client run build && rm -rf client/node_modules
ENV NODE_ENV=production SERVE_CLIENT=true PORT=5000
EXPOSE 5000
CMD ["node", "server/src/index.js"]
