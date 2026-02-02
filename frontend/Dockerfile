FROM node:20

WORKDIR /app

# Instalar dependencias
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copiar código fuente
COPY . .

# Puerto de desarrollo de Angular
EXPOSE 4200

# Comando de inicio
CMD ["npx", "ng", "serve", "--host", "0.0.0.0", "--poll", "1000"]
