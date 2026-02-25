NestJS Architecture & Development Guidelines – Todolist API v1 (TypeORM)

Contexto do Projeto

Esta API será desenvolvida utilizando NestJS (última versão estável) com
TypeORM.

Requisitos técnicos originais: - Frontend em Angular - Backend RESTful -
MySQL para tarefas - MongoDB opcional para dados adicionais
(ActivityLogs)

Regras obrigatórias:

-   A API já possui frontend pronto (Angular).
-   O contrato da API já está definido.
-   O contrato será fornecido via arquivo: Todolist API
    v1.postman_collection.json
-   O contrato NÃO pode ser alterado.
-   A implementação deve respeitar exatamente o contrato existente.

Stack Tecnológica

Core: - Node.js LTS - NestJS - TypeScript (strict: true)

Banco Relacional: - MySQL - TypeORM - Domínios: Users e Tasks

Banco NoSQL: - MongoDB - @nestjs/mongoose - Domínio: ActivityLogs

Princípios Arquiteturais (Filosofia NestJS)

-   Arquitetura modular
-   Controllers apenas orquestram requisição
-   Services contêm regra de negócio
-   Repositories isolam acesso ao banco
-   Entities representam estrutura de persistência
-   DTOs explícitos
-   Uso adequado de Pipes, Guards, Interceptors e Filters
-   Injeção de dependência via Providers

Não usar abordagem procedural. Não misturar responsabilidade de domínio
com infraestrutura. Não acessar repositório diretamente no Controller.

Estrutura de Pastas

src/main.ts
src/app.module.ts

src/config/database.config.ts
src/config/mongo.config.ts
src/config/jwt.config.ts
src/config/app.config.ts

.env.example (variáveis de ambiente necessárias)

src/common/filters/global-exception.filter.ts
src/common/guards/jwt-auth.guard.ts
src/common/interceptors/logging.interceptor.ts
src/common/decorators/current-user.decorator.ts
src/common/constants/error-codes.constant.ts

src/modules/users/users.module.ts
src/modules/users/controllers/users.controller.ts
src/modules/users/services/users.service.ts
src/modules/users/repositories/users.repository.ts
src/modules/users/dto/create-user.dto.ts
src/modules/users/dto/update-user.dto.ts
src/modules/users/dto/user-response.dto.ts
src/modules/users/entities/user.entity.ts

src/modules/tasks/tasks.module.ts
src/modules/tasks/controllers/tasks.controller.ts
src/modules/tasks/services/tasks.service.ts
src/modules/tasks/repositories/tasks.repository.ts
src/modules/tasks/dto/create-task.dto.ts
src/modules/tasks/dto/update-task.dto.ts
src/modules/tasks/dto/task-response.dto.ts
src/modules/tasks/dto/task-query.dto.ts
src/modules/tasks/entities/task.entity.ts

src/modules/activity-logs/activity-logs.module.ts
src/modules/activity-logs/controllers/activity-logs.controller.ts
src/modules/activity-logs/services/activity-logs.service.ts
src/modules/activity-logs/repositories/activity-logs.repository.ts
src/modules/activity-logs/dto/activity-log-query.dto.ts
src/modules/activity-logs/dto/activity-log-response.dto.ts
src/modules/activity-logs/schemas/activity-log.schema.ts

src/modules/auth/auth.module.ts
src/modules/auth/controllers/auth.controller.ts
src/modules/auth/services/auth.service.ts
src/modules/auth/strategies/jwt.strategy.ts
src/modules/auth/guards/jwt-auth.guard.ts
src/modules/auth/dto/login.dto.ts
src/modules/auth/dto/register.dto.ts
src/modules/auth/dto/auth-response.dto.ts
src/modules/auth/dto/token-response.dto.ts

src/common/dto/paginated-response.dto.ts
src/common/dto/cursor-paginated-response.dto.ts
src/common/interfaces/request-metadata.interface.ts

src/database/migrations/

Banco Relacional – TypeORM (Users & Tasks)

Configuração: - Usar TypeOrmModule.forRootAsync - Config via
ConfigModule - Nunca hardcode de credenciais - Sincronização desativada
em produção - Usar migrations sempre

Entities: - Representam apenas estrutura do banco - Não conter regra de
negócio - Não conter validação

Repositories: - Usar Repository via @InjectRepository - Criar camada
customizada quando necessário - Não acessar TypeORM direto no Controller

Services: - Contêm regra de negócio - Não retornam Entity diretamente -
Mapear sempre para DTO de resposta - Lançar exceções HTTP apropriadas

Controllers: - Apenas recebem requisição - Chamam Service - Retornam
DTO - Nunca acessam banco

Banco NoSQL – MongoDB (ActivityLogs)

-   Usar @nestjs/mongoose
-   Schema separado
-   Banco isolado do MySQL

ActivityLogs deve registrar: - Criação de Task - Atualização -
Exclusão - Autenticação (se houver)

Logs não devem impactar a transação principal. Preferir uso de
EventEmitter ou Interceptor.

Versionamento da API

app.enableVersioning({ type: VersioningType.URI, });

Rotas obrigatórias: /api/v1/…

CORS

Habilitar CORS para permitir requisições do frontend Angular:
- Origin: http://localhost:4200 (desenvolvimento)
- Credentials: true
- Methods: GET, POST, PUT, DELETE, OPTIONS
- Headers: Content-Type, Authorization, Accept

Validação Global

-   ValidationPipe global
-   whitelist: true
-   forbidNonWhitelisted: true
-   transform: true

DTOs: - class-validator - class-transformer - Tipagem forte - Nunca usar
any

Tratamento de Erros

-   Criar GlobalExceptionFilter
-   Padronizar resposta de erro
-   Nunca expor erro cru do banco
-   Nunca retornar stack trace

Autenticação JWT (Obrigatório)

-   @nestjs/jwt
-   @nestjs/passport + passport-jwt
-   JwtAuthGuard global com exceções para rotas públicas
-   Token expira em 3600 segundos (1 hora)
-   Suportar refresh token
-   Invalidação de token no logout (blacklist ou estratégia similar)
-   Extrair metadata da requisição (IP, User-Agent) para logs

Escalabilidade

Projeto deve estar preparado para: - Módulos adicionais - Separação
futura em microservices - Logs assíncronos - Docker - CI/CD

Proibições

-   Não colocar regra de negócio no Controller.
-   Não acessar banco fora do repository.
-   Não misturar MySQL com Mongo no mesmo módulo.
-   Não alterar contrato do Postman.
-   Não usar any.

Objetivo Final

Construir uma API: - Modular - Escalável - Alinhada à arquitetura
oficial do NestJS - Usando TypeORM para MySQL - Usando Mongoose para
MongoDB - Compatível 100% com o contrato fornecido - Preparada para
evolução futura

---

Contrato da API (Referência Obrigatória)

Base URL: /api/v1

Convenção de Nomenclatura

IMPORTANTE: Todos os campos da API utilizam snake_case para manter
compatibilidade com o frontend Angular existente.

Campos obrigatórios em snake_case:
- user_id
- created_at
- updated_at
- deleted_at
- token_type
- expires_in
- password_confirmation
- start_date
- end_date
- next_cursor
- prev_cursor
- per_page
- current_page
- last_page

Auth Module - Endpoints

POST /register (público)
Request:
```json
{
  "name": "string (required)",
  "email": "string (required, valid email, unique)",
  "password": "string (required)",
  "password_confirmation": "string (required, must match password)"
}
```
Response 201:
```json
{
  "message": "User registered successfully.",
  "user": {
    "id": "number",
    "name": "string",
    "email": "string",
    "created_at": "ISO8601 string",
    "updated_at": "ISO8601 string"
  },
  "token": "JWT string",
  "token_type": "bearer"
}
```

POST /login (público)
Request:
```json
{
  "email": "string (required, valid email)",
  "password": "string (required)"
}
```
Response 200:
```json
{
  "token": "JWT string",
  "token_type": "bearer",
  "expires_in": 3600
}
```

POST /refresh (autenticado)
Response 200:
```json
{
  "token": "JWT string",
  "token_type": "bearer",
  "expires_in": 3600
}
```

POST /logout (autenticado)
Response 200:
```json
{
  "message": "Successfully logged out."
}
```

GET /me (autenticado)
Response 200:
```json
{
  "id": "number",
  "name": "string",
  "email": "string",
  "created_at": "ISO8601 string",
  "updated_at": "ISO8601 string"
}
```

Tasks Module - Endpoints

GET /tasks (autenticado)
Query params: status (optional: pending|completed), page (optional: number)
Response 200:
```json
{
  "data": [
    {
      "id": "number",
      "user_id": "number",
      "title": "string",
      "description": "string|null",
      "status": "pending|completed",
      "created_at": "ISO8601 string",
      "updated_at": "ISO8601 string",
      "deleted_at": "ISO8601 string|null"
    }
  ],
  "links": {
    "first": "string|null",
    "last": "string|null",
    "prev": "string|null",
    "next": "string|null"
  },
  "meta": {
    "current_page": "number",
    "from": "number|null",
    "last_page": "number",
    "links": [
      {
        "url": "string|null",
        "label": "string",
        "page": "number|null",
        "active": "boolean"
      }
    ],
    "path": "string",
    "per_page": 15,
    "to": "number|null",
    "total": "number"
  }
}
```

POST /tasks (autenticado)
Request:
```json
{
  "title": "string (required)",
  "description": "string (optional)",
  "status": "pending|completed (required)"
}
```
Response 201:
```json
{
  "data": {
    "id": "number",
    "user_id": "number",
    "title": "string",
    "description": "string|null",
    "status": "pending|completed",
    "created_at": "ISO8601 string",
    "updated_at": "ISO8601 string",
    "deleted_at": null
  }
}
```

GET /tasks/:id (autenticado)
Response 200:
```json
{
  "data": {
    "id": "number",
    "user_id": "number",
    "title": "string",
    "description": "string|null",
    "status": "pending|completed",
    "created_at": "ISO8601 string",
    "updated_at": "ISO8601 string",
    "deleted_at": "ISO8601 string|null"
  }
}
```

PUT /tasks/:id (autenticado)
Request:
```json
{
  "title": "string (optional)",
  "description": "string (optional)",
  "status": "pending|completed (optional)"
}
```
Response 200: mesmo formato do GET /tasks/:id

DELETE /tasks/:id (autenticado)
Response 200:
```json
{
  "message": "Task deleted successfully."
}
```

Activity Logs Module - Endpoints

GET /tasks/:id/activity-log (autenticado)
Query params: 
- start_date (optional: Y-m-d format)
- end_date (optional: Y-m-d format, must be >= start_date)
- cursor (optional: pagination cursor)

Response 200:
```json
{
  "data": [
    {
      "id": "MongoDB ObjectId string",
      "task_id": "number",
      "user_id": "number",
      "action": "created|updated|deleted",
      "before": "object|null",
      "after": "object|null",
      "timestamp": "ISO8601 string",
      "metadata": {
        "ip": "string",
        "user_agent": "string"
      }
    }
  ],
  "links": {
    "first": null,
    "last": null,
    "prev": "string|null",
    "next": "string|null"
  },
  "meta": {
    "path": "string",
    "per_page": 15,
    "next_cursor": "string|null",
    "prev_cursor": "string|null"
  }
}
```

Padrão de Respostas de Erro

Validação (422):
```json
{
  "message": "Validation failed.",
  "errors": {
    "field_name": ["Error message 1", "Error message 2"]
  }
}
```

Não Autenticado (401):
```json
{
  "message": "Unauthenticated."
}
```

Recurso Não Encontrado (404):
```json
{
  "message": "Resource not found."
}
```

Regras de Negócio Importantes

Tasks:
- Cada task pertence a um user (user_id)
- Status válidos: "pending" ou "completed"
- Soft delete: usar deleted_at ao invés de exclusão física
- Paginação padrão: 15 itens por página
- Filtro por status é opcional

Activity Logs:
- Armazenados no MongoDB (separado do MySQL)
- Registrar: criação, atualização e exclusão de tasks
- Guardar estado anterior (before) e posterior (after)
- Registrar metadata: IP e User-Agent da requisição
- Usar cursor pagination (não offset)
- Filtros opcionais por data (start_date, end_date)

Autenticação:
- JWT Bearer Token
- Token expira em 3600 segundos (1 hora)
- Suportar refresh token
- Endpoints públicos: /register, /login
- Demais endpoints requerem autenticação

User:
- Email deve ser único
- Password confirmation obrigatório no registro
- Não expor password nas respostas

Formato de Data

Todas as datas devem seguir o formato ISO8601 com microsegundos:
"2026-02-25T16:21:15.000000Z"

Usar biblioteca apropriada para formatação consistente.

