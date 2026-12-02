FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-twin-config.sh /docker-entrypoint.d/40-twin-config.sh
COPY --from=build /app/dist /usr/share/nginx/html
# адрес бэкенда меняется без пересборки: config.js пишется при старте контейнера
ENV TWIN_API_URL=http://localhost:8090
EXPOSE 80
