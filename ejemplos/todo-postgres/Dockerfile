# La aplicación de ejemplo de Docker, con soporte para PostgreSQL. Parte de la
# imagen todo-app, que se construye antes (ver README.md).
FROM todo-app
RUN npm install pg@8.23.1
COPY index.js postgres.js ./src/persistence/
