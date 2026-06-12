# Usa a imagem oficial do Node.js versão 18
FROM node:18

# Define a pasta de trabalho dentro do container
WORKDIR /app

# Copia os arquivos de dependências primeiro
COPY package*.json ./

# Instala as dependências do projeto
RUN npm install

# Copia o restante dos arquivos do projeto
COPY . .

# Expõe a porta que a API vai usar
EXPOSE 3000

# Comando para iniciar a aplicação
CMD ["node", "index.js"]
