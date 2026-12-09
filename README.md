# Sistema de Chamados de Suporte

Sistema web de help desk: clientes abrem chamados, técnicos atendem e administradores gerenciam usuários, categorias e acompanham os números do atendimento.

| Pasta | O que é | Tecnologias |
|---|---|---|
| `frontend/` | Telas do sistema | React 18, Vite, React Router, Axios, ícones Lucide, fonte Inter |
| `backend/` | API REST e banco de dados | Node.js, Express 5, Sequelize, SQLite, JWT, Multer |

## Sumário

- [Como rodar](#como-rodar)
  - [Sistema completo](#sistema-completo)
  - [Usuários de teste](#usuários-de-teste)
  - [Testes automáticos da API](#testes-automáticos-da-api)
  - [Scripts de Inicialização](#scripts-de-inicialização)
  - [Problemas comuns](#problemas-comuns)
- [Funcionalidades](#funcionalidades)
- [Arquitetura](#arquitetura)
- [Front-end](#front-end)
- [Back-end](#back-end)
- [Rotas da API](#rotas-da-api)
- [Decisões de projeto](#decisões-de-projeto)

---

## Como rodar

Requisito: [Node.js](https://nodejs.org) 20 ou mais novo. Os comandos abaixo partem da raiz do repositório e estão no formato do Windows; no Linux ou no macOS, use `cp` no lugar de `copy`.

### Sistema completo

Use dois terminais.

**Terminal 1: back-end**

```bash
cd backend
copy .env.example .env
npm install
npm run seed
npm run dev
```

Antes de subir, abra o `backend/.env` e troque o `JWT_SECRET` por um texto longo e aleatório. Informações sobre a geração desse código estão contidas no próprio arquivo de exemplo.

A API fica em `http://localhost:3000/api`. Para conferir, abra `http://localhost:3000/api/health`: deve aparecer `{"status":"ok"}`.

**Terminal 2: front-end**

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

O sistema abre em `http://localhost:5173`. O `frontend/.env` só define o endereço da API (`VITE_API_URL=http://localhost:3000/api`) e não precisa de passos extras.

### Usuários de teste

Criados pelo `npm run seed`, junto com 5 categorias e 12 chamados em vários status. A senha de todos é `123456`.

| E-mail | Nome | Perfil |
|---|---|---|
| admin@teste.com | Ana Admin | Administrador |
| tecnico@teste.com | Carlos Técnico | Técnico |
| tecnico2@teste.com | Paula Técnica | Técnico |
| cliente@teste.com | Maria Cliente | Cliente |
| cliente2@teste.com | João Cliente | Cliente |

O `npm run seed` apaga tudo e recria esses dados. Rode de novo sempre que quiser voltar ao estado inicial.

### Testes automáticos da API

A pasta `backend/tests/` tem uma coleção do Postman com cerca de 100 requisições e 150 verificações, cobrindo todas as rotas, as permissões de cada perfil e os casos de erro. A coleção cria os próprios dados a cada execução, então pode ser rodada várias vezes seguidas. Ela só precisa que o seed tenha sido feito pelo menos uma vez.

**Pelo terminal (Newman):**

**Obs:** São necessários dois terminais para rodar a coleção usando o Newman

```bash
# terminal 1, em backend/
npm run seed
npm start

# terminal 2, em backend/ (com a API já no ar)
npm run test:api
```

O resumo final deve mostrar `assertions 150` e `failed 0`.

**Pelo Postman:**

1. Importe `backend/tests/suite_teste_postman.json`.
2. Em *Settings → General → Working directory*, aponte para a pasta `backend/tests` (necessário para os testes que enviam anexos).
3. Clique com o botão direito na coleção → *Run collection* → *Run*.

### Scripts de Inicialização

| Pasta | Comando | O que faz |
|---|---|---|
| `backend/` | `npm run dev` | Sobe a API e reinicia sozinha a cada arquivo salvo |
| `backend/` | `npm start` | Sobe a API sem reiniciar sozinha (use durante os testes) |
| `backend/` | `npm run seed` | Recria o banco com os dados de teste e apaga os anexos enviados |
| `backend/` | `npm run test:api` | Roda a suíte de testes da API (a API precisa estar no ar) |
| `frontend/` | `npm run dev` | Sobe o front em modo de desenvolvimento |
| `frontend/` | `npm run build` | Gera a versão de produção em `frontend/dist` |
| `frontend/` | `npm run preview` | Serve a versão gerada pelo `build` |
| `frontend/` | `npm run lint` | Procura erros no código com o ESLint (requer Node 20.19 ou mais novo) |
| `frontend/` | `npm run format` | Formata todos os arquivos com o Prettier |
| `frontend/` | `npm run format:check` | Só confere se a formatação está em dia, sem alterar nada |

### Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| A API fecha ao subir com "Defina JWT_SECRET no arquivo .env" | Falta o `.env` do back-end ou o `JWT_SECRET` nele |
| O front mostra "Não foi possível conectar à API" | A API não está rodando, ou o `VITE_API_URL` do front aponta para outro endereço |
| Testes falham com `ECONNREFUSED` no meio da execução | A API reiniciou durante os testes. O `npm run dev` reinicia quando a `node_modules` muda: pare a API antes de instalar pacotes e use `npm start` para rodar a suíte |
| `'vite' não é reconhecido como um comando` | Falta rodar `npm install` dentro de `frontend/` |
| Depois de trocar o `JWT_SECRET`, o sistema volta para a tela de login | Os tokens antigos deixam de valer quando a chave muda: basta entrar de novo |

---

## Funcionalidades

### Por perfil

| Perfil | Código | Telas | Pode |
|---|---|---|---|
| Cliente | `cliente` | Meus chamados, Abrir chamado, Meu resumo | Abrir chamados; ver, comentar e anexar arquivos nos próprios chamados; confirmar a solução ou reabrir um chamado resolvido |
| Técnico | `tecnico` | Fila de atendimento, Meus atendimentos, Resumo dos atendimentos | Ver todos os chamados; assumir chamados livres; mudar status e prioridade, comentar e anexar nos chamados livres ou atribuídos a ele |
| Administrador | `admin` | Dashboard, Usuários, Categorias, Todos os chamados | Tudo o que o técnico faz, em qualquer chamado; gerenciar usuários e categorias |

Todos os perfis abrem a tela de detalhe do chamado clicando no título na lista.

### Recursos

- **Login e cadastro** com token JWT. O cadastro público cria sempre um cliente; técnicos e administradores são criados pelo admin.
- **Controle de acesso por perfil** no menu, nas rotas do front e em todas as rotas da API.
- **Gestão de usuários** (admin): criar, editar (inclusive trocar a senha) e excluir. O admin não exclui a si mesmo nem muda o próprio perfil, e usuários com chamados não podem ser excluídos.
- **Gestão de categorias** (admin): criar, editar e excluir. Não aceita nomes repetidos (ignorando maiúsculas e acentos) nem excluir categoria em uso.
- **Abertura de chamado** (cliente) com título, descrição, categoria e prioridade.
- **Listas de chamados** com status e prioridade de cada chamado, busca por texto (sem diferenciar acentos e maiúsculas) e filtros por status, prioridade e categoria.
- **Detalhe do chamado** com:
  - fluxo de status, em que os botões mostram só as mudanças que o usuário logado pode fazer;
  - troca de prioridade (técnico e admin);
  - comentários, com destaque para os do suporte;
  - anexos de imagem ou PDF (até 5 MB), com visualizar e baixar;
  - layout em duas colunas, utilizável só pelo teclado e com contraste no padrão WCAG AA;
  - histórico de alterações (timeline) com quem fez cada mudança e quando.
- **Dashboard** com total de chamados, contagens por status, prioridade e categoria, e tempo médio de atendimento. Cada perfil vê os próprios números: o cliente, os chamados que abriu; o técnico, os que atende; o admin, todos.

---

## Arquitetura

```
 Navegador (React)  ──HTTP + JSON──►  API (Express)  ──Sequelize──►  SQLite (database.sqlite)
  localhost:5173      Authorization:   localhost:3000/api              backend/uploads/ (anexos)
                      Bearer <token>
```

- O front guarda o token do login e o envia em toda requisição.
- A API confere o token, o perfil e se o usuário pode ver ou alterar o chamado, e só então lê ou grava no banco.
- Toda resposta de erro vem no formato `{ "message": "texto" }`, que o front mostra na tela.

```
.
├── backend/     # API REST (ver "Back-end")
├── frontend/    # telas React (ver "Front-end")
└── README.md
```

---

## Front-end

### Estrutura de pastas

```
frontend/src/
├── components/
│   ├── layout/        # AppLayout (menu lateral + conteúdo) e navItems (itens do menu por perfil)
│   └── ui/            # Badge, BarChart, Button, DonutChart, Input/Select/Textarea, Modal, StatCard, Table
├── constants/         # perfis, status e prioridades (códigos, rótulos e cores)
├── contexts/          # AuthContext: usuário logado, login e logout
├── pages/
│   ├── admin/         # Users, Categories
│   ├── tickets/       # TicketList, NewTicket, TicketDetail
│   ├── Dashboard.jsx  # usado pelos três perfis, com títulos diferentes
│   ├── Login.jsx, Register.jsx
│   └── Forbidden.jsx, NotFound.jsx
├── routes/            # AppRoutes (todas as rotas) e ProtectedRoute
├── services/          # cliente HTTP (api.js) e uma função por chamada à API
├── styles/            # global.css (estilos de todas as telas)
├── App.jsx
└── main.jsx
```

### Rotas e telas

| Caminho | Tela | Perfis |
|---|---|---|
| `/login` | Login | Público |
| `/cadastro` | Cadastro (cria um cliente) | Público |
| `/` | Redireciona para a primeira tela do menu do perfil | Logado |
| `/chamados` | Meus chamados | Cliente |
| `/chamados/novo` | Abrir chamado | Cliente |
| `/resumo` | Meu resumo (dashboard) | Cliente |
| `/fila` | Fila de atendimento (todos os chamados) | Técnico |
| `/atendimentos` | Meus atendimentos (chamados atribuídos a ele) | Técnico |
| `/resumo-atendimentos` | Resumo dos atendimentos (dashboard) | Técnico |
| `/admin/dashboard` | Dashboard geral | Admin |
| `/admin/usuarios` | Usuários | Admin |
| `/admin/categorias` | Categorias | Admin |
| `/admin/chamados` | Todos os chamados | Admin |
| `/chamados/:id` | Detalhe do chamado | Todos (a API decide o que cada um vê e pode fazer) |
| `/acesso-negado` | Aviso de perfil sem permissão | Logado |

### Autenticação no front

- `AuthContext` guarda o usuário logado e o token no `localStorage`, para a sessão continuar depois de recarregar a página. Use `useAuth()` para ler o usuário (`user.perfil`) ou sair (`logout()`).
- `services/api.js` (Axios) envia o cabeçalho `Authorization: Bearer <token>` em toda requisição. Se a API responder **401**, ele limpa a sessão e volta para `/login`.
- `getErrorMessage(err)` extrai a mensagem de erro da API para mostrar na tela.
- `ProtectedRoute` exige login e, com `roles`, um dos perfis informados. Perfil sem permissão vai para `/acesso-negado`.

### Services

| Arquivo | Funções |
|---|---|
| `authService.js` | `login`, `register` |
| `userService.js` | `listUsers`, `createUser`, `updateUser`, `deleteUser` |
| `categoryService.js` | `listCategories`, `createCategory`, `updateCategory`, `deleteCategory` |
| `ticketService.js` | `listTickets`, `createTicket`, `getTicket`, `changeStatus`, `changePriority`, `assignTechnician`, `addComment`, `uploadAttachment`, `openAttachment`, `downloadAttachment` |
| `dashboardService.js` | `getDashboard` |

O download de anexos exige login, então não usa um link `<a href>` comum (que não envia o token): `openAttachment` e `downloadAttachment` baixam o arquivo pelo Axios e o abrem ou salvam a partir da memória do navegador.

### Para adicionar uma tela

- Registre a rota em `src/routes/AppRoutes.jsx`, dentro do `AppLayout`. Para restringir por perfil, coloque-a dentro de um `<ProtectedRoute roles={[...]}>`:

  ```jsx
  <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
    <Route path="/admin/usuarios" element={<Users />} />
  </Route>
  ```

- Para aparecer no menu, acrescente um item em `src/components/layout/navItems.js`, informando quais perfis o enxergam.
- Reaproveite os componentes de `src/components/ui/`, as constantes de `src/constants/` e crie as chamadas HTTP em `src/services/`.
- Use os estilos do `src/styles/global.css`: além dos componentes, ele tem classes de layout reutilizáveis, como `card`, `detail-grid`, `info-list`, `actions` e `timeline`. Se a tela precisar de um estilo novo, acrescente uma classe genérica no `global.css` usando as variáveis de cor do `:root`, em vez de criar um CSS só para a tela (o CSS importado por uma tela vale para o app inteiro).
- Antes de commitar, rode `npm run format` e `npm run lint` dentro de `frontend/`. No VS Code, as extensões **ESLint** e **Prettier** mostram os avisos enquanto você digita e, com *Format On Save* ligado, formatam o arquivo ao salvar.

---

## Back-end

API REST em `http://localhost:3000/api`. Cada requisição passa por: **rota** → **middlewares** (login, perfil, acesso ao chamado) → **controller** → **model** (banco).

### Estrutura de pastas

```
backend/
├── src/
│   ├── config/          # database.js (conexão) e upload.js (configuração dos anexos)
│   ├── controllers/     # auth, user, category, ticket, ticketFlow, comment, attachment, dashboard
│   ├── database/        # seed.js (dados de teste)
│   ├── middlewares/     # auth.js (login e perfil), chamado.js (acesso ao chamado), errorHandler.js
│   ├── models/          # tabelas, relacionamentos e constantes (perfis, status, prioridades)
│   ├── routes/          # rotas da API, montadas em /api
│   ├── services/        # fluxoChamado.js (regras de mudança de status)
│   ├── utils/           # HttpError, token JWT, validações e normalização de texto
│   ├── app.js           # configuração do Express (CORS, JSON, rotas, erros)
│   └── server.js        # confere o .env, cria as tabelas e sobe o servidor
├── tests/               # coleção do Postman e arquivos usados nos testes de anexo
└── uploads/             # arquivos anexados aos chamados (fora do Git)
```

### Variáveis de ambiente

Ficam em `backend/.env`, que não vai para o GitHub. O `.env.example` serve de modelo.

| Variável | Padrão | Para que serve |
|---|---|---|
| `PORT` | `3000` | Porta da API |
| `CORS_ORIGIN` | `http://localhost:5173` | Endereço do front liberado para chamar a API |
| `DB_STORAGE` | `./database.sqlite` | Arquivo do banco SQLite |
| `DATABASE_URL` | (vazio) | Se preenchido, usa outro banco no lugar do SQLite (ex.: `postgres://usuario:senha@host/banco`) |
| `JWT_SECRET` | (obrigatório) | Chave que assina os tokens de login |
| `JWT_EXPIRES_IN` | `8h` | Validade do token |

### Banco de dados

SQLite via Sequelize: o banco é o arquivo `backend/database.sqlite`, criado sozinho junto com as tabelas quando a API sobe.

| Tabela | Guarda | Campos principais |
|---|---|---|
| `usuarios` | Usuários | nome, email (único), senhaHash, perfil |
| `categorias` | Categorias de chamado | nome (único), descricao |
| `chamados` | Chamados | titulo, descricao, status, prioridade, categoriaId, clienteId, tecnicoId, resolvidoEm |
| `comentarios` | Comentários de um chamado | chamadoId, autorId, mensagem |
| `anexos` | Dados dos arquivos anexados | chamadoId, usuarioId, nome (original), arquivo (nome no disco), mimetype, tamanho |
| `historico` | Alterações de um chamado | chamadoId, usuarioId, acao, descricao, de, para |

- Todas as tabelas têm `criadoEm`; todas menos o histórico têm `atualizadoEm`.
- Os códigos de status e prioridade são os mesmos de `frontend/src/constants/index.js`.
- As senhas são guardadas como hash (bcrypt) e nunca saem nas respostas da API.
- Comentários, anexos e histórico são apagados junto com o chamado.
- Os arquivos anexados ficam em `backend/uploads/` com nome aleatório; o nome original fica só no banco.

### Permissões

As regras de acesso ficam na API; o front apenas esconde o que a API recusaria.

- O cliente só vê os próprios chamados. Um chamado de outra pessoa responde **404**, como se não existisse.
- O técnico vê todos os chamados, mas só altera, comenta e anexa nos chamados **sem técnico** ou **atribuídos a ele**.
- O admin vê e altera qualquer chamado e é o único que gerencia usuários e categorias.
- Perfil do cadastro, cliente de um chamado novo e autor de comentários e anexos vêm sempre do token, nunca do corpo da requisição.
- Chamado fechado não aceita mudança de prioridade, de técnico, comentários nem anexos; os anexos continuam podendo ser baixados.

### Fluxo de status do chamado

As regras ficam em `backend/src/services/fluxoChamado.js`, num único objeto usado tanto para validar as mudanças quanto para informar ao front quais botões mostrar (`proximosStatus`).

```
 aberto ──► em_andamento ──► resolvido ──► fechado
               ▲    │          │  ▲          │
               │    ▼          │  │          │
             aguardando ───────┘  │          │
                                  │          │
   resolvido → aberto (cliente: "o problema persiste")
   resolvido → em_andamento (suporte retoma)
   fechado → aberto (suporte reabre)
```

| De | Para | Quem pode |
|---|---|---|
| aberto | em_andamento | técnico, admin |
| em_andamento | aguardando, resolvido | técnico, admin |
| aguardando | em_andamento, resolvido | técnico, admin |
| resolvido | fechado | cliente, técnico, admin |
| resolvido | aberto | cliente |
| resolvido | em_andamento | técnico, admin |
| fechado | aberto | técnico, admin |

- Um técnico que inicia (`em_andamento`) um chamado sem técnico passa a ser o responsável por ele.
- `resolvidoEm` é preenchido ao resolver e apagado se o chamado voltar a ser trabalhado. O dashboard usa esse campo para o tempo médio de atendimento.
- Criação, mudança de status, de prioridade, de técnico e envio de anexo gravam uma linha no histórico, na mesma transação da alteração. Comentários não entram no histórico.

---

## Rotas da API

Todas começam com `/api`. "Logado" significa qualquer perfil com token válido.

### Autenticação

| Método | Rota | Quem | Corpo | Resposta |
|---|---|---|---|---|
| POST | `/auth/login` | Público | `{ email, senha }` | `{ token, user: { id, nome, email, perfil } }` |
| POST | `/auth/register` | Público | `{ nome, email, senha }` | `201` com o usuário criado (perfil `cliente`) |
| GET | `/auth/me` | Logado | — | Usuário dono do token |

### Usuários

| Método | Rota | Quem | Corpo |
|---|---|---|---|
| GET | `/users` | admin | — |
| POST | `/users` | admin | `{ nome, email, perfil, senha }` |
| PUT | `/users/:id` | admin | Qualquer um de `{ nome, email, perfil, senha }` (senha vazia mantém a atual) |
| DELETE | `/users/:id` | admin | — (`409` se o usuário tiver chamados) |

### Categorias

| Método | Rota | Quem | Corpo |
|---|---|---|---|
| GET | `/categories` | Logado | — |
| POST | `/categories` | admin | `{ nome, descricao? }` |
| PUT | `/categories/:id` | admin | Qualquer um de `{ nome, descricao }` |
| DELETE | `/categories/:id` | admin | — (`409` se estiver em uso) |

### Chamados

| Método | Rota | Quem | Corpo / parâmetros |
|---|---|---|---|
| GET | `/tickets` | Logado | Filtros opcionais: `busca`, `status`, `prioridade`, `categoriaId`, `atribuidos=true` |
| POST | `/tickets` | cliente | `{ titulo, descricao, categoriaId, prioridade }` |
| GET | `/tickets/:id` | Logado | — |
| PATCH | `/tickets/:id/status` | Logado (regras do fluxo) | `{ status }` |
| PATCH | `/tickets/:id/prioridade` | técnico, admin | `{ prioridade }` |
| PATCH | `/tickets/:id/tecnico` | técnico, admin | `{ tecnicoId }` (admin atribui a qualquer técnico ou remove com `null`; técnico só assume para si um chamado livre) |
| POST | `/tickets/:id/comentarios` | Logado | `{ mensagem }` |
| POST | `/tickets/:id/anexos` | Logado | `multipart/form-data` com o arquivo no campo `arquivo` (PNG, JPG, GIF, WEBP ou PDF, até 5 MB) |
| GET | `/tickets/:id/anexos/:anexoId` | Logado | Devolve o arquivo |

Na listagem, o cliente recebe só os próprios chamados; técnico e admin recebem todos. `atribuidos=true` traz só os chamados do técnico logado.

`GET /tickets/:id` e as três rotas `PATCH` devolvem o chamado completo:

```json
{
  "id": 2, "titulo": "...", "descricao": "...", "status": "em_andamento", "prioridade": "alta",
  "categoria": { "id": 2, "nome": "Hardware" },
  "cliente": { "id": 4, "nome": "Maria Cliente" },
  "tecnico": { "id": 3, "nome": "Paula Técnica" },
  "criadoEm": "...", "resolvidoEm": null,
  "proximosStatus": ["aguardando", "resolvido"],
  "comentarios": [{ "id": 1, "mensagem": "...", "autor": { "id": 4, "nome": "...", "perfil": "cliente" }, "criadoEm": "..." }],
  "anexos": [{ "id": 1, "nome": "print.png", "mimetype": "image/png", "tamanho": 42000, "enviadoPor": { "id": 4, "nome": "..." }, "criadoEm": "...", "url": "/tickets/2/anexos/1" }],
  "historico": [{ "id": 1, "acao": "criado", "descricao": "Chamado criado", "de": null, "para": null, "usuario": { "id": 4, "nome": "..." }, "criadoEm": "..." }]
}
```

`proximosStatus` lista para onde **o usuário logado** pode levar o chamado agora.

### Dashboard

| Método | Rota | Quem |
|---|---|---|
| GET | `/dashboard` | Logado |

```json
{
  "total": 12,
  "porStatus": { "aberto": 3, "em_andamento": 3, "aguardando": 1, "resolvido": 4, "fechado": 1 },
  "porPrioridade": { "baixa": 4, "media": 4, "alta": 2, "critica": 2 },
  "porCategoria": [{ "id": 1, "nome": "Rede", "total": 3 }],
  "tempoMedioAtendimentoHoras": 16.9
}
```

Os números consideram os chamados do cliente logado, os atribuídos ao técnico logado ou, para o admin, todos. As contagens são feitas no banco (`COUNT` com `GROUP BY`).

### Outros

| Método | Rota | Para que serve |
|---|---|---|
| GET | `/health` | Verificar se a API está no ar |

### Erros

| Código | Quando |
|---|---|
| 400 | Dados inválidos: campo vazio, status ou prioridade inexistente, transição de status que não existe, arquivo de tipo ou tamanho não permitido |
| 401 | Sem token, token inválido ou expirado (o front volta para o login) |
| 403 | Logado, mas o perfil não pode fazer aquela ação |
| 404 | Não existe, ou o usuário não pode vê-lo (ex.: chamado de outro cliente) |
| 409 | Conflito: e-mail ou categoria repetidos, exclusão de algo em uso, chamado já assumido por outro técnico |
| 500 | Erro inesperado (os detalhes aparecem só no terminal da API) |

---

## Decisões de projeto

- **SQLite:** qualquer pessoa roda o projeto sem instalar um servidor de banco. Como o acesso passa pelo Sequelize, a mesma API roda em PostgreSQL ou MySQL só trocando a `DATABASE_URL` e instalando o driver (`pg` ou `mysql2`).
- **Regras no back-end:** o front esconde ou desabilita o que o usuário não pode fazer, para uma boa experiência; a API é quem garante as regras, porque qualquer pessoa pode montar uma requisição sem passar pela tela.
- **Fluxo como tabela:** as transições de status ficam num único objeto, usado para validar e para informar o front, então a tela e a API nunca discordam.
- **Transações:** cada alteração de chamado e o seu registro no histórico são gravados juntos; se um falhar, nenhum fica no banco.
- **Anexos fora do banco:** os arquivos ficam em disco com nome aleatório (evita sobrescrita e nomes maliciosos), e o download passa pelas mesmas verificações de acesso do chamado.
- **Busca sem acento no JavaScript, contagens no banco:** comparar textos sem acento e calcular datas usam funções diferentes em cada banco; já `COUNT`/`GROUP BY` é SQL padrão. Assim a API continua portátil entre bancos.
- **PUT e PATCH:** usuários e categorias usam PUT, o contrato que o front já usava; as ações do chamado usam PATCH porque cada uma altera um único campo, com regras próprias.
- **Um único CSS (`global.css`):** todas as telas usam as mesmas classes e variáveis de cor, sem CSS por tela. Isso mantém o visual igual em todo o sistema e evita que o estilo de uma tela vaze para as outras.
- **Padrão de código com ESLint e Prettier (front):** o Prettier formata todos os arquivos do mesmo jeito (2 espaços, sem ponto e vírgula, aspas simples) e o ESLint aponta erros como imports sem uso e uso incorreto de hooks antes de o código rodar.