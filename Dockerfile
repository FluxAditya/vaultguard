FROM node:22-slim
WORKDIR /app
COPY demo ./demo
ENV HOST=0.0.0.0
EXPOSE 4190
CMD ["node", "demo/server.cjs"]
