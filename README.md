# Auth Service - Micro Store

🔐 **Auth Service** es el microservicio encargado de la autenticación y autorización de usuarios en el sistema Micro Store.

## 🏗️ Arquitectura

Este servicio implementa:

- **Autenticación JWT**: Generación y validación de tokens
- **Registro de usuarios**: Creación de nuevas cuentas
- **Login de usuarios**: Autenticación con email y contraseña
- **Cifrado de contraseñas**: Usando bcrypt para seguridad
- **Comunicación vía NATS**: Patrón request-response para mensajes
- **Base de datos MongoDB**: Almacenamiento de usuarios

## 🚀 Configuración

### Variables de Entorno

```bash
PORT=3003
NATS_SERVERS=nats://nats-server:4222
DATABASE_URL="mongodb://auth-db:27017/authdb"
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=1d
BASE_URL=http://localhost:3003
```

### Base de Datos

El servicio utiliza **MongoDB** con **Prisma ORM** para el manejo de datos:

```prisma
model User {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  email     String   @unique
  name      String
  password  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

## 📡 API Endpoints

### Registro de Usuario

```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "name": "Usuario Ejemplo",
  "password": "password123"
}
```

**Respuesta:**

```json
{
  "id": "60f0c1234567890abcdef123",
  "email": "user@example.com",
  "name": "Usuario Ejemplo",
  "createdAt": "2025-09-10T10:00:00.000Z"
}
```

### Login de Usuario

```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Respuesta:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "60f0c1234567890abcdef123",
    "email": "user@example.com",
    "name": "Usuario Ejemplo"
  }
}
```

### Verificar Token

```http
POST /auth/verify
Content-Type: application/json

{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Respuesta:**

```json
{
  "user": {
    "id": "60f0c1234567890abcdef123",
    "email": "user@example.com",
    "name": "Usuario Ejemplo"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

## 🔄 Eventos NATS

### Mensajes que Escucha (Request-Response Pattern)

- **`{ cmd: 'register' }`**: Registra un nuevo usuario
- **`{ cmd: 'login' }`**: Autentica un usuario y genera token JWT
- **`{ cmd: 'verify' }`**: Verifica un token JWT y genera uno nuevo

### Respuestas que Devuelve

- **Registro**: Datos del usuario creado (sin contraseña)
- **Login**: Token JWT y datos del usuario
- **Verify**: Usuario validado y nuevo token JWT
- **Errores**: RpcException con detalles del error

> **Nota**: Este servicio utiliza el patrón **Request-Response** de NATS, no Publish-Subscribe. No emite eventos, sino que responde directamente a las peticiones recibidas.

## 🛠️ Desarrollo

### Instalación

```bash
# Instalar dependencias
npm install

# Generar cliente Prisma
npm run prisma:start
```

### Ejecutar en Desarrollo

```bash
# Modo desarrollo
npm run start:dev

# Modo desarrollo seguro (con Prisma generation)
npm run start:dev:safe
```

### Scripts Disponibles

| Comando                | Descripción                |
| ---------------------- | -------------------------- |
| `npm run build`        | Construir la aplicación    |
| `npm run start`        | Iniciar en modo producción |
| `npm run start:dev`    | Iniciar en modo desarrollo |
| `npm run start:debug`  | Iniciar con debugger       |
| `npm run prisma:start` | Generar cliente Prisma     |
| `npm run lint`         | Ejecutar linter            |
| `npm run test`         | Ejecutar tests unitarios   |
| `npm run test:e2e`     | Ejecutar tests e2e         |

## 🗄️ Base de Datos

### MongoDB con Docker

El servicio utiliza MongoDB ejecutándose en Docker con replica set habilitado:

```yaml
auth-db:
  container_name: auth-db
  build:
    context: ./services/auth
    dockerfile: dockerfile.mongo
  environment:
    MONGO_REPLICA_HOST: auth-db
    MONGO_REPLICA_PORT: 27017
  ports:
    - '27017:27017'
  healthcheck:
    test:
      [
        'CMD',
        'mongosh',
        'admin',
        '--port',
        '27017',
        '--eval',
        "db.adminCommand('ping').ok",
      ]
    interval: 10s
    timeout: 5s
    retries: 20
```

### Prisma Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  email     String   @unique
  name      String
  password  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

## 🔒 Seguridad

### JWT Tokens

- **Algoritmo**: HS256
- **Expiración**: Configurable (por defecto 1 día)
- **Payload**: Incluye userId y email del usuario

### Cifrado de Contraseñas

- **Algoritmo**: bcrypt
- **Salt rounds**: 10
- **Verificación**: Comparación segura con hash almacenado

## 🐳 Docker

### Dockerfile

```dockerfile
FROM node:18-alpine
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force
COPY . .
RUN npm run build
EXPOSE 3003
CMD ["npm", "run", "start:prod"]
```

### MongoDB Dockerfile

```dockerfile
FROM mongo:7.0
COPY ./mongodb-replica-init.sh /docker-entrypoint-initdb.d/
RUN chmod +x /docker-entrypoint-initdb.d/mongodb-replica-init.sh
```

## 📊 Monitoreo

### Health Checks

- **MongoDB**: Health check incluido en docker-compose
- **Servicio**: Endpoint de health disponible
- **NATS**: Monitoreo de conexión

### Logs

```bash
# Ver logs del servicio
docker-compose logs -f auth

# Ver logs de MongoDB
docker-compose logs -f auth-db
```

## 🧪 Testing

### Tests Unitarios

```bash
npm run test
```

### Tests E2E

```bash
npm run test:e2e
```

### Coverage

```bash
npm run test:cov
```

## 🤝 Integración con otros servicios

### Gateway

El Gateway utiliza este servicio para:

- Autenticar usuarios en endpoints protegidos
- Validar tokens JWT en requests
- Manejar registro y login de usuarios

### Orders Service

El servicio de órdenes requiere autenticación para:

- Crear órdenes asociadas a usuarios
- Consultar órdenes de usuarios específicos
- Mantener historial de órdenes por usuario

## 📚 Tecnologías Utilizadas

- **NestJS**: Framework de Node.js
- **Prisma**: ORM para MongoDB
- **MongoDB**: Base de datos NoSQL
- **JWT**: JSON Web Tokens
- **bcrypt**: Cifrado de contraseñas
- **NATS**: Message broker
- **Docker**: Containerización
- **TypeScript**: Lenguaje de programación

---

**Puerto del servicio**: 3003  
**Base de datos**: MongoDB (Puerto 27017)  
**Comunicación**: NATS (Puerto 4222)
