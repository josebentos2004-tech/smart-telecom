# Smart Telecom

Plataforma web demonstrativa para monitorização de clientes de telecomunicações, consumo de dados móveis, saldo e alertas operacionais.

O projecto foi desenvolvido como exercício de portefólio e preparação técnica para desafios de desenvolvimento de software. Utiliza JavaScript no frontend e no backend, com Node.js, Express e MySQL.

> **Nota:** Smart Telecom é um projecto independente e fictício. Não é um produto oficial, nem possui afiliação com a Africell ou outra operadora.

## Funcionalidades

- Dashboard com indicadores de clientes e consumo.
- Registo, consulta, edição e eliminação de clientes (CRUD).
- Pesquisa por nome, telefone e pacote.
- Filtro por estado do cliente.
- Classificação automática do consumo:
  - `NORMAL`: utilização inferior a 80%.
  - `PROXIMO_LIMITE`: utilização igual ou superior a 80% e inferior a 100%.
  - `ATINGIU_LIMITE`: utilização igual ou superior a 100%.
- Alertas de consumo e saldo baixo.
- Recomendações baseadas em regras de negócio.
- API REST com validação de dados.
- Interface responsiva em HTML, CSS e JavaScript puro.

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (Vanilla) |
| Backend | Node.js, Express.js |
| Base de dados | MySQL |
| Comunicação | API REST, JSON, Fetch API |
| Segurança básica | Helmet, CORS, rate limiting, queries parametrizadas |
| Ferramentas | Git, GitHub, npm |

## Requisitos

- Node.js 18 ou superior.
- npm.
- MySQL 8.0 ou compatível.
- Git (opcional, para versionamento).

## Instalação local

### 1. Clonar o repositório

```bash
git clone https://github.com/SEU_UTILIZADOR/smart-telecom.git
cd smart-telecom
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Criar a base de dados

Abra o MySQL Workbench, phpMyAdmin ou terminal MySQL e execute o conteúdo de:

```text
database/schema.sql
```

O script cria a base de dados `smart_telecom`, a tabela `clients` e alguns registos demonstrativos.

### 4. Configurar as variáveis de ambiente

Copie `.env.example` para `.env`:

Windows CMD:

```cmd
copy .env.example .env
```

Linux/macOS:

```bash
cp .env.example .env
```

Edite o ficheiro `.env` com as credenciais do seu MySQL:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=smart_telecom

FRONTEND_ORIGIN=
```

Não publique o ficheiro `.env` no GitHub.

### 5. Iniciar a aplicação

Modo normal:

```bash
npm start
```

Modo de desenvolvimento:

```bash
npm run dev
```

Abra no navegador:

```text
http://localhost:3000
```

A aplicação e a API são servidas pelo mesmo servidor Express.

## API REST

Prefixo: `/api`

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/health` | Verificar estado da API |
| GET | `/dashboard` | Indicadores do dashboard |
| GET | `/clients` | Listar clientes |
| GET | `/clients?search=carlos` | Pesquisar clientes |
| GET | `/clients?status=ATIVO` | Filtrar por estado |
| GET | `/clients/:id` | Consultar um cliente |
| POST | `/clients` | Registar cliente |
| PUT | `/clients/:id` | Actualizar cliente |
| DELETE | `/clients/:id` | Eliminar cliente |
| PATCH | `/clients/:id/usage` | Actualizar consumo |
| GET | `/alerts` | Consultar alertas |
| GET | `/recommendations` | Consultar recomendações |

### Exemplo: criar cliente

`POST /api/clients`

```json
{
  "name": "João Manuel",
  "phone": "923111222",
  "plan": "Internet 10 GB",
  "consumed_gb": 7.5,
  "data_limit_gb": 10,
  "balance_kz": 850,
  "status": "ATIVO"
}
```

### Exemplo: actualizar consumo

`PATCH /api/clients/1/usage`

```json
{
  "consumed_gb": 9.2
}
```

### Exemplo de resposta

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Carlos Manuel",
    "usage_percentage": 120,
    "classification": "ATINGIU_LIMITE"
  }
}
```

## Regras de negócio

A classificação do cliente é calculada a partir do consumo e do limite de dados:

```text
percentagem = (consumo / limite) * 100

Se percentagem >= 100:
    ATINGIU_LIMITE
Senão se percentagem >= 80:
    PROXIMO_LIMITE
Senão:
    NORMAL
```

O alerta de saldo baixo é activado quando o saldo é inferior a 500 Kz.

Estas regras são demonstrativas e podem ser ajustadas de acordo com as regras reais de uma operadora.

## Estrutura do projecto

```text
smart-telecom/
├── database/
│   └── schema.sql
├── public/
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   └── app.js
│   └── index.html
├── src/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── clients.controller.js
│   │   └── dashboard.controller.js
│   ├── middleware/
│   │   └── error.middleware.js
│   ├── routes/
│   │   └── api.routes.js
│   └── utils/
│       └── client.utils.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## Segurança e limitações conhecidas

Este projecto é um MVP demonstrativo, não um sistema pronto para produção.

Antes de utilização real, recomenda-se implementar:

- Autenticação e autorização com perfis de acesso.
- Registo de auditoria para alterações de clientes e consumo.
- Protecção de dados pessoais e política de retenção.
- Testes automatizados para regras de negócio e endpoints.
- Paginação na listagem de clientes.
- Gestão de logs e monitorização.
- HTTPS e configuração de CORS restrita ao domínio de produção.
- Estratégia de backup e recuperação da base de dados.
- Separação entre utilizadores, clientes e histórico de consumo.

O sistema não está ligado a uma operadora real. Os dados e as recomendações são simulados.

## Possíveis evoluções

- Autenticação de administradores e operadores.
- Histórico diário de consumo.
- Gráficos de evolução de utilização.
- Integração com SMS ou WhatsApp para alertas.
- Recomendações personalizadas com IA.
- Exportação de relatórios em PDF e Excel.
- Docker e pipeline de integração contínua.

## Autor

Desenvolvido por **José Bentos**.

GitHub: https://github.com/SEU_UTILIZADOR

## Licença

Este projecto está disponível sob a licença MIT. Consulte o ficheiro `LICENSE`.
