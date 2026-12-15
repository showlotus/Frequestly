FROM node:18

WORKDIR /app

COPY . .

# Install project deps
RUN  ./install.sh
# Build the self-contained embedded extension
RUN  ./build.sh

EXPOSE 3000

CMD ["npm", "run", "emulated-start", "--prefix", "app", "--", "--host"]
