FROM node:22-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.mjs ./
ENV NODE_ENV=production AUTH_DIR=/data/auth PORT=8080
# La session WhatsApp est gardée dans /data : montez-y un volume persistant
# (Docker : -v madewo-wa:/data ; Railway : volume monté sur /data).
EXPOSE 8080
CMD ["node", "server.mjs"]
