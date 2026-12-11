FROM mcr.microsoft.com/playwright:v1.66.0-noble
WORKDIR /app
RUN npm init -y >/dev/null && npm i playwright@1.66.0 >/dev/null && npx playwright install --with-deps chrome \
 && apt-get update -qq && apt-get install -y -qq fonts-noto-cjk ffmpeg >/dev/null && rm -rf /var/lib/apt/lists/*
COPY server.cjs /app/server.cjs
EXPOSE 8080
CMD ["node", "/app/server.cjs"]
