# PortalDASC — Preparação do ambiente de desenvolvimento

Este documento registra a configuração inicial do ambiente de desenvolvimento do PortalDASC e orienta os integrantes a preparar o projeto localmente.

O objetivo é padronizar as ferramentas, dependências e configurações utilizadas pelo backend, permitindo que qualquer integrante consiga executar e validar o projeto.

## 1. Preparação do ambiente

### 1.1. Pré-requisitos

Antes de começar, instale as seguintes ferramentas:

| Ferramenta | Versão |
|---|---|
| Node.js | 26.x |
| pnpm | 12.30.1 |
| Docker Desktop | Versão compatível com Docker Compose |
| Git | Versão recente |

Verifique as instalações:

```powershell
node -v
pnpm -v
docker --version
docker compose version
git --version
```

### 1.2. Clonar o repositório

Clone o projeto e entre no diretório:

```powershell
git clone https://github.com/DASC-UFF/PortalDASC.git

cd PortalDASC
```

Se você já possui o repositório localmente, basta entrar no diretório e atualizar sua branch conforme a orientação da equipe.

### 1.3. Inicialização do Next.js (configuração inicial)

Esta etapa foi realizada durante a criação inicial do projeto. **Não deve ser executada novamente por quem está apenas clonando o repositório já configurado.**

A inicialização foi feita com:

```powershell
pnpm create next-app@latest .
```

As opções selecionadas foram:

- TypeScript: Sim
- ESLint: Sim
- Tailwind CSS: conforme configuração definida pela equipe
- Diretório `src/`: Sim
- App Router: Sim
- Alias de importação: `@/*`

A estrutura inicial passou a utilizar o App Router, com os arquivos principais em `src/app/`.

### 1.4. Configuração do TypeScript e ESLint

Também realizada durante a preparação inicial.

Foram utilizadas as dependências:

```powershell
pnpm add -D typescript @types/node @types/react @types/react-dom
```

A configuração do TypeScript foi inicializada com:

```powershell
pnpm exec tsc --init
```

O `tsconfig.json` foi ajustado para trabalhar com o Next.js, incluindo:

- `module: "esnext"`
- `moduleResolution: "bundler"`
- `jsx: "react-jsx"`
- `types: ["node"]`
- `noEmit: true`
- Alias `@/*` apontando para `./src/*`

O ESLint foi configurado para ignorar arquivos e diretórios gerados automaticamente, incluindo `node_modules`, `.next`, `coverage` e `src/generated`.

### 1.5. Instalação das dependências do backend

As dependências utilizadas pelo backend foram instaladas durante a configuração inicial.

**Dependências de produção:**

```powershell
pnpm add @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 zod@4
```

**Dependências de desenvolvimento:**

```powershell
pnpm add -D prisma@7.10.1 dotenv tsx vitest@5
```

Principais responsabilidades:

| Dependência | Finalidade |
|---|---|
| `@prisma/client` | Cliente utilizado para acessar o banco de dados |
| `@prisma/adapter-pg` | Adaptador PostgreSQL para o Prisma |
| `prisma` | CLI para gerenciamento do banco e das migrations |
| `dotenv` | Carregamento das variáveis do arquivo `.env` |
| `tsx` | Execução de arquivos TypeScript |
| `zod` | Validação de dados |
| `vitest` | Execução dos testes automatizados |

As dependências de TypeScript e seus tipos também fazem parte da configuração de desenvolvimento.

Dependências transitivas, como `@prisma/engines` e `esbuild`, são resolvidas pelo pnpm e não precisam ser instaladas manualmente.

### 1.6. Configuração do PostgreSQL e variáveis de ambiente

O projeto utiliza PostgreSQL executado em container Docker.

O arquivo `compose.yaml` define a configuração do serviço de banco de dados.

Primeiro, crie o arquivo de ambiente local, caso ainda não exista:

```powershell
Copy-Item .env.example .env
```

Configure a variável `DATABASE_URL` no arquivo `.env`, utilizando os dados definidos no `compose.yaml`.

Formato esperado:

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/dasc"
```

Os valores devem corresponder à configuração real do container.

**Importante:** o arquivo `.env` não deve ser enviado ao Git, pois pode conter credenciais e outras informações privadas.

Para iniciar o banco:

```powershell
docker compose up -d --wait
```

Verifique se o container está em execução:

```powershell
docker compose ps
```

### 1.7. Configuração do Prisma

O projeto utiliza Prisma 7.10.1 com PostgreSQL.

O arquivo `prisma/schema.prisma` define o gerador do cliente e o provedor do banco:

```prisma
generator client {
  provider            = "prisma-client"
  output              = "../src/generated/prisma"
  importFileExtension = "ts"
}

datasource db {
  provider = "postgresql"
}
```

A conexão é configurada pelo arquivo `prisma.config.ts`:

```typescript
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
```

Para gerar o Prisma Client:

```powershell
pnpm exec prisma generate
```

O cliente gerado fica em:

```text
src/generated/prisma/
```

Esse diretório é gerado automaticamente e deve permanecer no `.gitignore`:

```gitignore
/src/generated/
```

O projeto também utiliza o script `postinstall` para executar a geração do Prisma Client após a instalação das dependências.

### 1.8. Configuração do acesso ao banco

O acesso ao banco foi centralizado em:

```text
src/server/db.ts
```

A implementação utiliza `PrismaPg` e `PrismaClient`, com inicialização sob demanda e reutilização da instância durante o desenvolvimento.

O objetivo é evitar a criação desnecessária de múltiplas conexões durante o hot reload e permitir que o projeto seja compilado sem estabelecer imediatamente uma conexão com o banco.

A função disponibilizada é:

```typescript
obterDb()
```

Os demais módulos do backend devem utilizar essa função para obter acesso ao banco, evitando instanciar clientes Prisma individualmente.

### 1.9. Endpoint de saúde da aplicação

Foi criado o endpoint:

```text
src/app/api/saude/route.ts
```

Sua finalidade é verificar se a aplicação consegue executar uma consulta simples no PostgreSQL.

O endpoint utiliza:

```sql
SELECT 1
```

Respostas esperadas:

**Banco disponível — HTTP 200**

```json
{
  "status": "ok",
  "banco": "conectado"
}
```

**Banco indisponível — HTTP 503**

```json
{
  "status": "indisponivel",
  "banco": "desconectado"
}
```

A rota utiliza `force-dynamic` para evitar que a resposta seja armazenada em cache.

### 1.10. Configuração dos testes automatizados

O projeto utiliza Vitest para executar testes automatizados.

O arquivo de configuração é:

```text
vitest.config.mts
```

A configuração define o alias `@` e limita a execução aos testes localizados em:

```text
tests/unit/
```

Exemplo de teste inicial:

```typescript
import { describe, expect, it } from "vitest";

describe("Teste inicial", () => {
  it("deve somar dois números corretamente", () => {
    expect(2 + 2).toBe(4);
  });
});
```

O comando para executar os testes é:

```powershell
pnpm test
```

### 1.11. Scripts do projeto

Os scripts foram centralizados no objeto `scripts` do `package.json`.

| Comando | Finalidade |
|---|---|
| `pnpm db:up` | Inicia o banco e aguarda sua disponibilidade |
| `pnpm db:down` | Para os containers e remove a rede, preservando os volumes |
| `pnpm db:logs` | Exibe os logs do serviço do banco |
| `pnpm db:migrate` | Cria e aplica migrations em desenvolvimento |
| `pnpm db:deploy` | Aplica migrations pendentes |
| `pnpm db:seed` | Executa o seed do banco |
| `pnpm db:studio` | Abre o Prisma Studio |
| `pnpm lint` | Executa o ESLint |
| `pnpm typecheck` | Verifica os tipos com TypeScript |
| `pnpm test` | Executa os testes automatizados |
| `pnpm dev` | Inicia o servidor de desenvolvimento |
| `pnpm build` | Gera a build de produção |
| `pnpm start` | Inicia o servidor de produção |

### 1.12. Configurações adicionais de segurança e dependências

Durante a validação do projeto, foram identificadas vulnerabilidades em dependências transitivas.

Foram adicionados overrides no `pnpm-workspace.yaml` para controlar versões específicas de dependências utilizadas pelo Prisma:

```yaml
overrides:
  "@prisma/config@7.10.1>effect": "3.22.1"
  "prisma@7.10.1>mysql2": "3.25.0"
```

Esses overrides evitam que a resolução das dependências utilize as versões vulneráveis identificadas na análise de segurança.

O arquivo também contém configurações relacionadas à autorização de scripts de instalação e à versão do Node.js.

Caso o pnpm bloqueie scripts de dependências durante a instalação, revise os pacotes apresentados e autorize somente os necessários.

## 2. Preparação para quem acabou de clonar o projeto

As etapas anteriores registram a configuração inicial. Quem está clonando o repositório não precisa reproduzi-las manualmente.

O procedimento normal de preparação local é:

**1.** Verificar se Node.js, pnpm e Docker estão instalados.

**2.** Clonar o repositório e entrar no diretório.

**3.** Criar o arquivo `.env` a partir do `.env.example`, caso ainda não exista, e configurar `DATABASE_URL`.

**4.** Instalar as dependências:

```powershell
pnpm install --frozen-lockfile
```

**5.** Iniciar o banco:

```powershell
pnpm db:up
```

**6.** Gerar o Prisma Client, caso necessário:

```powershell
pnpm exec prisma generate
```

**7.** Executar as verificações:

```powershell
pnpm lint
pnpm typecheck
pnpm test
```

**8.** Iniciar a aplicação:

```powershell
pnpm dev
```

A aplicação ficará disponível em:

```text
http://localhost:3000
```

O endpoint de saúde poderá ser acessado em:

```text
http://localhost:3000/api/saude
```

## 3. Observações

- Não execute novamente a inicialização do Next.js em um repositório já configurado.
- Não altere versões de dependências sem avaliar a compatibilidade com o restante do projeto.
- Não envie o arquivo `.env` ao repositório.
- Não versione arquivos gerados automaticamente, como `src/generated/prisma/`.
- Não crie migrations ou altere o schema sem seguir o fluxo definido pela equipe.
- Antes de abrir um PR, execute as verificações disponíveis e siga as orientações de contribuição do projeto.

---

**Objetivo da preparação:** garantir que todos os integrantes tenham um ambiente consistente, reproduzível e pronto para desenvolver as funcionalidades do PortalDASC.