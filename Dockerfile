FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY bin ./bin
COPY examples ./examples
COPY benchmarks ./benchmarks
ENTRYPOINT ["node", "bin/ai-eval-gate.js"]
CMD ["demo"]
