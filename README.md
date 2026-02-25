<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

# 📝 Todolist API - NestJS

API RESTful para gerenciamento de tarefas (todolist) desenvolvida com **NestJS**, **TypeORM** (MySQL) e **Mongoose** (MongoDB).

## 📋 Sumário

- [Visão Geral](#-visão-geral)
- [Tecnologias](#-tecnologias)
- [Arquitetura](#-arquitetura)
- [Estrutura do Projeto](#-estrutura-do-projeto)
- [Instalação](#-instalação)
- [Configuração](#-configuração)
- [Executando o Projeto](#-executando-o-projeto)
- [Endpoints da API](#-endpoints-da-api)
- [Autenticação](#-autenticação)
- [Documentação da API (Postman)](#-documentação-da-api-postman)
- [Testes](#-testes)
- [Padrões e Convenções](#-padrões-e-convenções)

---

## 🎯 Visão Geral

Esta API foi desenvolvida para servir um frontend Angular, fornecendo funcionalidades completas para:

- **Autenticação de usuários** com JWT (registro, login, logout, refresh token)
- **Gerenciamento de tarefas** (CRUD completo com soft delete)
- **Registro de atividades** (activity logs) para auditoria

### Principais Funcionalidades

✅ Autenticação JWT com blacklist de tokens  
✅ CRUD completo de tarefas  
✅ Soft delete de tarefas  
✅ Paginação offset-based para tarefas  
✅ Paginação cursor-based para logs de atividade  
✅ Logs de atividade armazenados no MongoDB  
✅ Filtros por status e data  
✅ Validação global de dados  
✅ Tratamento padronizado de erros  

---

## 🛠 Tecnologias

| Tecnologia | Versão | Uso |
|------------|--------|-----|
| Node.js | LTS | Runtime |
| NestJS | ^11.0 | Framework principal |
| TypeScript | ^5.7 | Linguagem |
| TypeORM | ^0.3 | ORM para MySQL |
| MySQL | 8.x | Banco relacional (Users, Tasks) |
| Mongoose | ^9.2 | ODM para MongoDB |
| MongoDB | 6.x+ | Banco NoSQL (Activity Logs) |
| Passport | ^0.7 | Autenticação |
| JWT | - | Token de autenticação |
| class-validator | ^0.14 | Validação de DTOs |
| class-transformer | ^0.5 | Transformação de dados |
| bcrypt | ^6.0 | Hash de senhas |

---

## 🏗 Arquitetura

O projeto segue a **arquitetura modular do NestJS**, respeitando os princípios de separação de responsabilidades:

```
┌─────────────────────────────────────────────────────────────────┐
│                         Controllers                              │
│              (Orquestram requisições HTTP)                      │
└─────────────────────┬───────────────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────────────┐
│                          Services                                │
│              (Contêm regras de negócio)                         │
└─────────────────────┬───────────────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────────────┐
│                        Repositories                              │
│              (Isolam acesso ao banco)                           │
└─────────────────────┬───────────────────────────────────────────┘
                      │
          ┌───────────┴───────────┐
          ▼                       ▼
    ┌──────────┐            ┌──────────┐
    │  MySQL   │            │ MongoDB  │
    │ (TypeORM)│            │(Mongoose)│
    └──────────┘            └──────────┘
```

### Princípios Seguidos

- **Controllers**: Apenas orquestram requisições, não contêm lógica de negócio
- **Services**: Contêm toda a regra de negócio
- **Repositories**: Isolam o acesso ao banco de dados
- **DTOs**: Validação e tipagem de entrada/saída
- **Entities/Schemas**: Representam estrutura de persistência
- **Guards**: Proteção de rotas
- **Filters**: Tratamento global de exceções
- **Interceptors**: Lógica transversal (logging)

---

## 📁 Estrutura do Projeto

```
src/
├── main.ts                          # Bootstrap da aplicação
├── app.module.ts                    # Módulo raiz
├── app.controller.ts                # Controller raiz
├── app.service.ts                   # Service raiz
│
├── config/                          # Configurações
│   ├── app.config.ts                # Configurações da aplicação
│   ├── database.config.ts           # Configuração MySQL/TypeORM
│   ├── mongo.config.ts              # Configuração MongoDB
│   └── jwt.config.ts                # Configuração JWT
│
├── common/                          # Recursos compartilhados
│   ├── constants/
│   │   └── error-codes.constant.ts  # Códigos de erro
│   ├── decorators/
│   │   ├── current-user.decorator.ts # Decorator para usuário atual
│   │   └── public.decorator.ts       # Decorator para rotas públicas
│   ├── dto/
│   │   ├── paginated-response.dto.ts       # DTO paginação offset
│   │   └── cursor-paginated-response.dto.ts # DTO paginação cursor
│   ├── filters/
│   │   └── global-exception.filter.ts # Filtro global de exceções
│   ├── interceptors/
│   │   └── logging.interceptor.ts    # Interceptor de logging
│   └── interfaces/
│       └── request-metadata.interface.ts # Interface de metadata
│
├── database/
│   └── migrations/                  # Migrations TypeORM
│
└── modules/
    ├── auth/                        # Módulo de autenticação
    │   ├── auth.module.ts
    │   ├── controllers/
    │   │   └── auth.controller.ts
    │   ├── services/
    │   │   └── auth.service.ts
    │   ├── strategies/
    │   │   └── jwt.strategy.ts
    │   ├── guards/
    │   │   └── jwt-auth.guard.ts
    │   └── dto/
    │       ├── login.dto.ts
    │       ├── register.dto.ts
    │       ├── auth-response.dto.ts
    │       └── token-response.dto.ts
    │
    ├── users/                       # Módulo de usuários
    │   ├── users.module.ts
    │   ├── services/
    │   │   └── users.service.ts
    │   ├── repositories/
    │   │   └── users.repository.ts
    │   ├── entities/
    │   │   └── user.entity.ts
    │   └── dto/
    │       └── user-response.dto.ts
    │
    ├── tasks/                       # Módulo de tarefas
    │   ├── tasks.module.ts
    │   ├── controllers/
    │   │   └── tasks.controller.ts
    │   ├── services/
    │   │   └── tasks.service.ts
    │   ├── repositories/
    │   │   └── tasks.repository.ts
    │   ├── entities/
    │   │   └── task.entity.ts
    │   └── dto/
    │       ├── create-task.dto.ts
    │       ├── update-task.dto.ts
    │       ├── task-query.dto.ts
    │       └── task-response.dto.ts
    │
    └── activity-logs/               # Módulo de logs (MongoDB)
        ├── activity-logs.module.ts
        ├── controllers/
        │   └── activity-logs.controller.ts
        ├── services/
        │   └── activity-logs.service.ts
        ├── repositories/
        │   └── activity-logs.repository.ts
        ├── schemas/
        │   └── activity-log.schema.ts
        └── dto/
            ├── activity-log-query.dto.ts
            └── activity-log-response.dto.ts
```

---

## 📦 Instalação

### Pré-requisitos

- Node.js LTS (v18.x ou superior)
- MySQL 8.x
- MongoDB 6.x+
- npm ou yarn

### Passos

1. **Clone o repositório**

```bash
git clone <repository-url>
cd todolist-nest
```

2. **Instale as dependências**

```bash
npm install
```

3. **Configure as variáveis de ambiente**

```bash
cp .env.example .env
```

4. **Edite o arquivo `.env` com suas configurações**

---

## ⚙️ Configuração

### Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto baseado no `.env.example`:

```env
# Application
APP_PORT=3000
APP_ENV=development

# MySQL Database
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=sua_senha
DB_DATABASE=todolist

# MongoDB
MONGO_URI=mongodb://localhost:27017/todolist_logs

# JWT
JWT_SECRET=sua-chave-secreta-muito-segura
JWT_EXPIRES_IN=3600
```

### Banco de Dados

#### MySQL

Crie o banco de dados MySQL:

```sql
CREATE DATABASE todolist CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### MongoDB

O MongoDB criará automaticamente o banco `todolist_logs` quando o primeiro documento for inserido.

---

## 🚀 Executando o Projeto

### Desenvolvimento

```bash
npm run start:dev
```

### Produção

```bash
npm run build
npm run start:prod
```

### Modo Debug

```bash
npm run start:debug
```

A API estará disponível em: `http://localhost:3000/api/v1`

---

## 📡 Endpoints da API

### Base URL

```
http://localhost:3000/api/v1
```

### Autenticação

| Método | Endpoint | Descrição | Autenticação |
|--------|----------|-----------|--------------|
| POST | `/register` | Registrar novo usuário | Público |
| POST | `/login` | Fazer login | Público |
| POST | `/refresh` | Renovar token | Autenticado |
| POST | `/logout` | Fazer logout | Autenticado |
| GET | `/me` | Dados do usuário atual | Autenticado |

### Tarefas

| Método | Endpoint | Descrição | Autenticação |
|--------|----------|-----------|--------------|
| GET | `/tasks` | Listar tarefas (paginado) | Autenticado |
| POST | `/tasks` | Criar tarefa | Autenticado |
| GET | `/tasks/:id` | Buscar tarefa por ID | Autenticado |
| PUT | `/tasks/:id` | Atualizar tarefa | Autenticado |
| DELETE | `/tasks/:id` | Deletar tarefa (soft delete) | Autenticado |

### Logs de Atividade

| Método | Endpoint | Descrição | Autenticação |
|--------|----------|-----------|--------------|
| GET | `/tasks/:id/activity-log` | Listar logs de uma tarefa | Autenticado |

### Query Parameters

#### GET /tasks

- `status`: Filtrar por status (`pending` ou `completed`)
- `page`: Número da página (padrão: 1)

#### GET /tasks/:id/activity-log

- `start_date`: Data inicial (formato: `Y-m-d`)
- `end_date`: Data final (formato: `Y-m-d`)
- `cursor`: Cursor para paginação

---

## 🔐 Autenticação

A API utiliza **JWT (JSON Web Token)** para autenticação.

### Fluxo de Autenticação

1. **Registro**: `POST /api/v1/register`
2. **Login**: `POST /api/v1/login` → Retorna token JWT
3. **Uso**: Incluir header `Authorization: Bearer <token>` nas requisições
4. **Refresh**: `POST /api/v1/refresh` → Renova o token
5. **Logout**: `POST /api/v1/logout` → Invalida o token

### Headers Obrigatórios (rotas autenticadas)

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

### Expiração do Token

O token expira em **3600 segundos (1 hora)**. Use o endpoint `/refresh` para obter um novo token antes da expiração.

---

## 📚 Documentação da API (Postman)

A documentação completa da API está disponível no arquivo Postman Collection:

📄 **`Todolist API v1.postman_collection.json`**

### Como usar

1. Importe o arquivo no Postman
2. Configure a variável de ambiente `base_url` para `http://localhost:3000/api/v1`
3. Configure a variável `token` com o JWT obtido após login

### Variáveis do Postman

| Variável | Valor |
|----------|-------|
| `base_url` | `http://localhost:3000/api/v1` |
| `token` | JWT obtido no login |

---

## 🧪 Testes

### Testes Unitários

```bash
npm run test
```

### Testes com Watch

```bash
npm run test:watch
```

### Testes E2E

```bash
npm run test:e2e
```

### Cobertura de Testes

```bash
npm run test:cov
```

---

## 📐 Padrões e Convenções

### Nomenclatura de Campos (API)

Todos os campos da API utilizam **snake_case** para compatibilidade com o frontend:

```json
{
  "user_id": 1,
  "created_at": "2026-02-25T16:21:15.000000Z",
  "updated_at": "2026-02-25T16:21:15.000000Z"
}
```

### Formato de Data

Todas as datas seguem o padrão **ISO8601** com microsegundos:

```
2026-02-25T16:21:15.000000Z
```

### Respostas de Erro Padronizadas

#### Erro de Validação (422)

```json
{
  "message": "Validation failed.",
  "errors": {
    "email": ["The email field is required."]
  }
}
```

#### Não Autenticado (401)

```json
{
  "message": "Unauthenticated."
}
```

#### Recurso Não Encontrado (404)

```json
{
  "message": "Resource not found."
}
```

### Status das Tarefas

- `pending`: Tarefa pendente
- `completed`: Tarefa concluída

### Paginação

#### Offset-based (Tarefas)

```json
{
  "data": [],
  "links": {
    "first": "...",
    "last": "...",
    "prev": null,
    "next": "..."
  },
  "meta": {
    "current_page": 1,
    "per_page": 15,
    "total": 100,
    "last_page": 7
  }
}
```

#### Cursor-based (Activity Logs)

```json
{
  "data": [],
  "links": {
    "prev": null,
    "next": "..."
  },
  "meta": {
    "per_page": 15,
    "next_cursor": "abc123",
    "prev_cursor": null
  }
}
```

---

## 🔧 Scripts Disponíveis

| Script | Descrição |
|--------|-----------|
| `npm run build` | Compila o projeto |
| `npm run start` | Inicia a aplicação |
| `npm run start:dev` | Inicia em modo desenvolvimento (watch) |
| `npm run start:debug` | Inicia em modo debug |
| `npm run start:prod` | Inicia em modo produção |
| `npm run lint` | Executa o linter |
| `npm run format` | Formata o código |
| `npm run test` | Executa testes unitários |
| `npm run test:watch` | Testes em modo watch |
| `npm run test:cov` | Testes com cobertura |
| `npm run test:e2e` | Testes end-to-end |

---

## 🤝 CORS

A API está configurada para aceitar requisições do frontend Angular:

- **Origin**: `http://localhost:4200`
- **Credentials**: `true`
- **Methods**: `GET, POST, PUT, DELETE, OPTIONS`
- **Headers**: `Content-Type, Authorization, Accept`

---

## 📄 Licença

Este projeto está sob a licença UNLICENSED.

---

## ✨ Desenvolvido com

- [NestJS](https://nestjs.com/) - Framework Node.js
- [TypeORM](https://typeorm.io/) - ORM para TypeScript
- [Mongoose](https://mongoosejs.com/) - ODM para MongoDB
- [Passport](http://www.passportjs.org/) - Autenticação

---

**Versão da API:** v1  
**Base URL:** `/api/v1`
