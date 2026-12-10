# CondoManager

Aplicação web em português para cadastro de moradores, apartamentos e blocos, indicadores de ocupação e gerenciamento de usuários. Cada instalação atende um condomínio e usa um banco próprio.

## Instalação em ambiente novo

Requisitos: Node.js 22.12+ ou 24, npm e MySQL 8.4. Execute os comandos na raiz do projeto. Crie, com uma conta administrativa do MySQL, um banco vazio `condominio_db` com `utf8mb4` e aplique o esquema.

```bash
mysql --default-character-set=utf8mb4 -u seu_usuario_de_migracao -p condominio_db < backend/sql/schema.sql
cp backend/.env.example backend/.env
```

Preencha os dados do banco em `backend/.env`. Use uma conta da aplicação com permissões de leitura e escrita nas quatro tabelas. Gere o segredo com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` e copie o resultado para `JWT_SECRET`.

```bash
npm --prefix backend ci
npm --prefix backend run build
npm --prefix frontend ci
npm --prefix frontend run build
npm --prefix frontend run lint
```

Para criar o primeiro administrador, abra um shell dentro de `backend` e digite os dados. A senha digitada com `read -rs` fica oculta no terminal. O comando insere uma nova conta e falha se o e-mail já estiver cadastrado.

```bash
cd backend
read -rp 'Nome: ' ADMIN_NAME
read -rp 'E-mail: ' ADMIN_EMAIL
read -rsp 'Senha (mínimo de 12 caracteres): ' ADMIN_PASSWORD
printf '\n'
ADMIN_NAME="$ADMIN_NAME" ADMIN_EMAIL="$ADMIN_EMAIL" ADMIN_PASSWORD="$ADMIN_PASSWORD" npm run admin:create
unset ADMIN_NAME ADMIN_EMAIL ADMIN_PASSWORD
npm start
```

Em outro terminal, execute `npm --prefix frontend run dev` na raiz e abra o endereço exibido pelo Vite. O proxy de desenvolvimento usa a API na porta 3001. Para servir o build pela API, configure `FRONTEND_DIST` como o caminho absoluto para `frontend/dist` e reinicie o backend. O navegador usa `/api` na mesma origem. Para origens distintas, configure `VITE_API_URL` no build e `CORS_ORIGIN` na API.

## Regras de uso

| Perfil | Permissões |
| --- | --- |
| Administrador geral | Cadastro de moradores com foto, unidades e blocos, criação de acessos, histórico de encomendas e conferência de visitas |
| Gestor / síndico | Consulta de moradores, gestão de unidades e blocos, registro de encomendas e conferência de visitas |
| Porteiro | Consulta de moradores, registro de encomendas e conferência de visitas |
| Morador | Avisos das próprias encomendas e autorizações de visitas |

Uma unidade em reforma aparece nessa categoria, mesmo com morador ativo. Nas demais, o vínculo com morador ativo torna a unidade ocupada. A ocupação manual no cadastro também conta como ocupação. Para voltar automaticamente a livre após a saída do último morador, deixe a situação cadastrada como livre. O painel e as listas usam a mesma regra.

A edição do morador aceita a data de entrada e registra a data de saída quando ele é inativado. A reativação limpa a data de saída. A exclusão de unidade exige remover seus vínculos, inclusive com moradores inativos. A exclusão de bloco exige remover suas unidades.

## Banco existente

O ZIP de origem não incluía o DDL usado em instalações anteriores. `schema.sql` é para instalação nova. Em uma atualização, primeiro faça backup e compare o esquema em uma cópia do banco. Verifique tipos, chaves estrangeiras, CPFs formatados, duplicidades de e-mail e unidades gravadas como ocupadas pela versão original. A situação ocupada já persistida pode representar ocupação manual ou automática histórica e exige conferência antes de alterar em lote. Teste a importação e os cadastros na cópia.

## Operação

Use HTTPS e mantenha o banco em rede privada. A API deve receber tráfego diretamente ou por um proxy confiável configurado em `TRUST_PROXY_HOPS`. O limitador de login é local ao processo. Em múltiplas réplicas, use uma estratégia de limitação compartilhada. O endpoint `/api/health` confirma a conexão com o banco e retorna HTTP 503 se ele estiver indisponível.

## Dados fictícios para teste

Depois de aplicar o esquema, rode a carga em um banco de desenvolvimento ou demonstração.

```bash
mysql --default-character-set=utf8mb4 -u seu_usuario_de_migracao -p condominio_db < backend/sql/demo.sql
```

A carga inclui até 20 moradores fictícios, com registros ativos e inativos para testar os filtros. Se o morador de demonstração já existir, a carga preserva seu cadastro. Você pode rodar o comando novamente sem duplicar os registros. Para criar um banco vazio, aplique somente `schema.sql`.


## Portaria e portal do morador

Para atualizar instalações que já usam o esquema anterior, aplique com o usuário de migração, nesta ordem:

```bash
mysql --default-character-set=utf8mb4 -u seu_usuario_de_migracao -p condominio_db < backend/sql/migrations/002-portaria.sql
mysql --default-character-set=utf8mb4 -u seu_usuario_de_migracao -p condominio_db < backend/sql/migrations/003-portal-morador.sql
```

O esquema das instalações novas já inclui essas tabelas. Faça backup antes de atualizar um banco em uso.

- **Administrador geral:** cadastre o morador em Moradores, com o bloco selecionado a partir da unidade e uma foto JPEG opcional de até 1 MB. Use **Criar acesso** para definir o e-mail e a senha inicial do portal.
- **Portaria:** busque o destinatário em **Encomendas** e informe a loja ou transportadora. O servidor registra o horário e o nome do operador autenticado.
- **Morador:** consulte **Minhas encomendas** e use **Minhas visitas** para gerar um código com início e fim. O operador verifica o código na tela **Conferir visita**. A autorização vale no período programado e o morador pode cancelar.

Os avisos ficam no portal. A conferência é feita pelo sistema e a abertura física de portão depende de integração adicional.
