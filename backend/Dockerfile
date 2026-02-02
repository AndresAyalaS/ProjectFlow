FROM node:20-alpine

WORKDIR /app

# Instalar dependencias
COPY package*.json ./
RUN npm install

# Copiar código fuente
COPY . .

# Puerto de la aplicación
EXPOSE 3000

# Comando de inicio
CMD ["npm", "run", "dev"]
