# 뮤직비디오 서버 제작 컨테이너: 크롬(H.264 인코딩) + 한글 글꼴 + ffmpeg(노래 AAC) + playwright-core 만.
# 층을 나눠 둔다(한 층이 크면 Cloudflare 레지스트리 올리기가 시간 초과로 끊긴다 — 2026-12-11).
FROM node:22-bookworm-slim
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends ca-certificates wget fonts-noto-cjk && rm -rf /var/lib/apt/lists/*
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/* /usr/share/doc /usr/share/man
RUN apt-get update -qq && wget -q -O /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb \
 && apt-get install -y -qq --no-install-recommends /tmp/chrome.deb && rm -f /tmp/chrome.deb && test -x /opt/google/chrome/chrome \
 && rm -rf /var/lib/apt/lists/* /usr/share/doc /usr/share/man
WORKDIR /app
RUN npm init -y >/dev/null && npm i --omit=dev playwright-core@1.66.0 >/dev/null && npm cache clean --force >/dev/null 2>&1
COPY server.cjs /app/server.cjs
EXPOSE 8080
CMD ["node", "/app/server.cjs"]
