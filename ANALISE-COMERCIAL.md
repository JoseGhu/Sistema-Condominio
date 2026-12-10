# Análise técnica e comercial do CondoManager

## Ponto de partida

O produto já cobre o cadastro de moradores, a estrutura física do condomínio e três perfis de acesso. A base serve para demonstrar o fluxo de cadastro e avaliar um piloto com uma instalação por condomínio.

| Achado no ZIP original | Mudança entregue |
| --- | --- |
| Dependências usadas pela API ausentes do manifesto e schema ausente do pacote | Dependências declaradas, esquema MySQL e criação do primeiro administrador |
| Falha de conexão ignorada e endereço da API fixado em localhost | Inicialização valida o MySQL e o segredo, monitoramento de disponibilidade e URL relativa configurável |
| Listas recebiam parâmetros sem limites e cadastros aceitavam entradas inconsistentes | Validação de formulários, IDs e paginação e vínculos protegidos pelo banco |
| O painel incluía unidades em reforma entre as livres e fazia cinco chamadas | Endpoint agregado para o painel, indicador de reforma e ação para repetir o carregamento |
| Um cadastro de morador alterava a unidade, mas a saída deixava o status incorreto | Ocupação calculada com os vínculos ativos, respeitando reforma e ocupação manual |
| A edição de morador podia perder a referência visual ao bloco e ignorava a data de entrada | Bloco disponível na listagem, seleção completa de unidades e atualização da data |
| Sessão local usada sem confirmação inicial, login sem limite de tentativas e alteração de senha sem ação visível na interface | Consulta de perfil, limitação de login e tela Minha conta com troca de senha restrita à conta autenticada |
| Menu móvel sem ação e botões apresentados a perfis sem permissão | Menu móvel funcional e interface coerente com os perfis da API |

## Sequência para vender

1. **Piloto com um condomínio.** Valide com síndico e portaria o cadastro inicial, a troca de turno, a busca de moradores e a movimentação entre unidades. Acompanhe tempo de implantação, tempo para localizar um morador e chamados por semana.
2. **Antes de usar dados reais.** Valide infraestrutura com HTTPS, controle de acesso ao banco, backup e restauração. Defina com o cliente quais perfis precisam ver CPF, e-mail e telefone. Revise retenção, descarte e atendimento aos titulares com o responsável por LGPD. Acrescente trilha de auditoria para inclusão, alteração, exclusão e acesso a dados pessoais.
3. **Antes de hospedar vários clientes no mesmo serviço.** Implemente isolamento de dados e autorização por condomínio, revise sessões, registre eventos administrativos e automatize testes de isolamento. A versão atual foi estruturada para um cliente por instalação. Contas compartilham os registros daquela instalação conforme o papel.
4. **Depois do piloto.** Priorize um fluxo recorrente com base na demanda observada. O registro de retirada de encomendas e o envio de notificações podem complementar os fluxos de portaria já entregues. Comunicados e reservas atendem a operação do síndico. Financeiro, cobrança e conciliação exigem validação separada com os clientes e integrações adequadas.

## Limites da revisão

O acesso a dados de moradores continua disponível aos perfis de leitura da instalação. As sessões usam JWT de oito horas armazenado no navegador. A troca de senha não revoga tokens emitidos anteriormente. O banco anterior, volume real de uso, rotinas de backup e conformidade legal dependem da implantação e precisam de validação própria.

## Validação desta versão

- Build TypeScript da API, build de produção do frontend e lint concluídos.
- A API foi exercitada com 32 verificações HTTP em MySQL 8.4, incluindo login, validação de entrada, permissões, troca de senha, operações de cadastro e transição de ocupação.
- Chromium em tamanhos móvel e desktop confirmou o login, o erro de credenciais, o painel, o menu, a tela Minha conta e a restauração da sessão.
- A auditoria do npm reportou zero vulnerabilidades conhecidas para os dois lockfiles no momento da revisão.


## Fluxos de portaria e portal entregues

O administrador geral cadastra moradores com foto e cria seus acessos. Gestores e porteiros consultam moradores, registram recebimentos e conferem visitas. O morador tem um portal restrito aos seus avisos de encomendas e às suas autorizações de visita.

A atualização foi validada com 30 verificações HTTP em MySQL e com navegação no Chromium, incluindo isolamento entre moradores, registro pelo porteiro, consulta da encomenda e conferência de uma visita antes e depois do cancelamento. O esquema atualizado também foi aplicado em um banco vazio com a carga dos 20 moradores de teste.
