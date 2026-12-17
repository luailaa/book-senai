# BookSenai — Mini-mundo e requisitos

## 1. Identificação do trabalho

- **Trabalho:** Integração de Competências.
- **Curso/área:** SENAI — Backend / Desenvolvimento de API.
- **Sistema:** BookSenai — Controle de livros e empréstimos.
- **Integrantes:** Michael, Luaila e Laura.
- **Status:** implementação da API e das validações; demais entregas em andamento.
- **Última atualização:** 12/10/2026.

## 2. Mini-mundo

A biblioteca BookSenai registra seus empréstimos de livros manualmente. Para organizar esse processo, será desenvolvido um sistema que permita ao funcionário cadastrar clientes e livros, registrar empréstimos e realizar devoluções.

Somente o funcionário utilizará o sistema. Os clientes serão cadastrados para vincular os empréstimos, mas não acessarão a aplicação. Nesta etapa, não haverá login, cadastro de funcionários ou diferentes níveis de permissão.

O cadastro de clientes conterá nome, telefone e CPF, além de um identificador gerado automaticamente. O CPF será único. Cada livro será cadastrado com título, autor, ano de publicação, ISBN e quantidade de exemplares disponíveis. O ISBN identificará unicamente o livro. Será possível corrigir os dados cadastrais e atualizar o estoque, respeitando a preservação do histórico.

Um empréstimo será vinculado a um cliente e poderá conter um ou mais livros. Os livros e suas quantidades serão registrados em itens ligados ao protocolo do empréstimo. Cada cliente poderá manter até três exemplares emprestados simultaneamente, considerando todos os empréstimos em aberto. As datas serão calculadas pelo sistema: início na data atual e prazo previsto de 15 dias.

Os únicos estados do empréstimo serão **em aberto** e **concluído**. Um empréstimo permanecerá em aberto mesmo depois do prazo. Ao tentar cadastrar outro empréstimo, o sistema consultará os empréstimos em aberto daquele cliente e impedirá o cadastro se algum tiver a data prevista anterior à data atual. Não haverá status atrasado, atualização automática diária nem alteração da situação do cliente para controlar esse bloqueio.

Registrar o empréstimo reduzirá o estoque de cada livro. A devolução será integral: todos os itens serão devolvidos juntos, as quantidades serão repostas e o empréstimo será concluído. Um empréstimo já concluído não poderá ser concluído novamente.

Os dados de um empréstimo registrado não poderão ser editados. Se o funcionário cometer um erro, concluirá o registro para repor o estoque e fará outro empréstimo com os dados corretos. Não haverá cancelamento. O histórico não distinguirá uma correção de uma devolução real e não registrará a data efetiva da devolução.

O funcionário poderá consultar livros e pesquisar por ISBN, título ou autor, além de consultar clientes e o histórico dos empréstimos. A busca de clientes pelo nome e o filtro de histórico por cliente e situação continuam previstos nos requisitos. Livros e clientes com histórico não poderão ser excluídos, e os empréstimos serão preservados.

O sistema terá uma interface web conectada à API em Python, com banco relacional. O frontend será desenvolvido com auxílio de IA e organizará as funções em menus com campos e botões necessários para cada operação.

## 3. Requisitos funcionais (RF)

- **RF01 — Manter livros e clientes:** cadastrar, editar e excluir livros e clientes, respeitando as regras de identificação e preservação do histórico.
- **RF02 — Registrar empréstimos:** registrar um ou mais livros para um cliente, verificando existência, quantidades, estoque, limite de três exemplares e prazo vencido.
- **RF03 — Registrar devoluções:** concluir integralmente um empréstimo em aberto e repor o estoque uma única vez.
- **RF04 — Consultar livros:** listar livros e quantidades disponíveis e pesquisar por ISBN, título ou autor.
- **RF05 — Consultar clientes:** consultar clientes cadastrados e permitir busca pelo nome.
- **RF06 — Consultar empréstimos e histórico:** consultar empréstimos e seus itens, com datas e status, por protocolo e por cliente, com filtro entre em aberto e concluído.

## 4. Requisitos não funcionais (RNF)

- **RNF01 — Interface:** organizar funcionalidades em menus por finalidade, apresentar apenas os campos e botões necessários e identificar campos com rótulos claros e exemplos quando necessário. Placeholders não devem substituir os rótulos.
- **RNF02 — Banco de dados:** utilizar banco relacional.
- **RNF03 — Compatibilidade:** permitir acesso ao frontend por Chrome, Firefox e Edge.
- **RNF04 — Tempo de resposta:** responder em até 2 segundos, com condições de medição ainda a definir.

## 5. Regras de negócio (RN)

- **RN01 — Limite:** cada cliente poderá manter no máximo três exemplares emprestados simultaneamente. O cálculo soma os itens de todos os empréstimos em aberto, incluindo os vencidos, e os exemplares solicitados.
- **RN02 — Prazo:** a data de início será a data atual e a prevista será calculada automaticamente acrescentando 15 dias.
- **RN03 — Bloqueio por atraso:** antes de cadastrar um empréstimo, verificar se o cliente possui algum em aberto com data prevista anterior à data atual. Se possuir, impedir o cadastro, mesmo abaixo do limite de três exemplares. A data prevista de hoje ainda está dentro do prazo.
- **RN04 — Devolução integral:** todos os itens deverão ser devolvidos juntos; não haverá devolução parcial.
- **RN05 — Quantidade em estoque:** deverá ser inteira e não negativa; zero é permitido no cadastro e na edição do estoque.
- **RN06 — Disponibilidade:** só poderão ser emprestadas quantidades existentes no estoque.
- **RN07 — Movimentação:** o empréstimo reduz o estoque e sua conclusão repõe as quantidades. A conclusão só pode ocorrer uma vez por empréstimo.
- **RN08 — Livro disponível:** disponibilidade corresponde à quantidade maior que zero, sem necessidade de um campo booleano preenchido pelo funcionário.
- **RN09 — Dados do livro:** título, autor, ano de publicação, ISBN e quantidade são obrigatórios. Categoria e edição não fazem parte do cadastro.
- **RN10 — Identificação do livro:** ISBN único, usado para selecionar o livro na edição e exclusão.
- **RN11 — Dados do cliente:** nome, telefone e CPF obrigatórios, com ID gerado pelo banco.
- **RN12 — CPF único:** não permitir mais de um cliente com o mesmo CPF, considerando a mesma sequência de dígitos com ou sem pontuação.
- **RN13 — Histórico:** não excluir livros e clientes vinculados a qualquer empréstimo, inclusive concluído. Não excluir registros de empréstimo.
- **RN14 — Estados:** apenas em aberto e concluído. O atraso é uma condição verificada pela data, não um estado gravado ou exibido automaticamente.
- **RN15 — Bloqueio do cliente:** verificar os empréstimos em aberto diretamente. Não criar tem_emprestimo nem atualizar situação do cliente para essa finalidade. A coluna situacao já existente não determina a autorização de empréstimo.
- **RN16 — Datas:** guardar início e previsão; não guardar data efetiva de devolução.
- **RN17 — Sem edição de empréstimos:** não alterar cliente, itens, quantidades ou datas após o registro. Somente concluir. Para corrigir um erro, concluir e criar outro registro.
- **RN18 — Itens:** informar ao menos um item com ISBN e quantidade inteira positiva. ISBNs repetidos no pedido têm as quantidades somadas antes de verificar limite e estoque.
- **RN19 — Existência:** clientes, livros e empréstimos usados nas operações devem existir. Consultas específicas a registros inexistentes devem informar que não foram encontrados.

## 6. Validações implementadas na API

As funções de validação ficam separadas das rotas, seguindo o estilo da ExpressLog. São chamadas antes de gravar as alterações.

- Textos obrigatórios não aceitam vazio ou apenas espaços. Os limites seguem as colunas existentes: nome e autor 100 caracteres, telefone 20, título 50, CPF 14 antes da remoção da pontuação, ISBN 13 e ano 12.
- CPF aceita 11 dígitos, com ou sem pontos e hífen; é armazenado sem pontuação. Não calcula dígitos verificadores.
- ISBN recebe validação de preenchimento, tamanho e duplicidade, sem cálculo do dígito verificador; os ISBNs fictícios dos testes continuam aceitos.
- Ano de publicação deve representar um inteiro positivo. Não é imposto um limite de ano atual.
- Identificadores devem ser inteiros positivos. Quantidades de empréstimo devem ser inteiras positivas; estoque admite zero.
- Edição de cliente permite somente nome, CPF e telefone. Edição de livro permite somente ISBN, título, autor, ano e quantidade disponível.
- Na estrutura atual do banco, a chave estrangeira dos itens impede trocar o ISBN de um livro já vinculado a empréstimos. A API informa essa restrição em vez de tentar a alteração e retornar um erro genérico. Os demais dados continuam editáveis.
- Operações de empréstimo e devolução utilizam uma única transação: só confirmam depois de todas as verificações e alterações. Em caso de erro anterior à confirmação, as alterações são desfeitas.
- Registros envolvidos nas alterações são reservados durante a transação para evitar que duas devoluções reponham o mesmo estoque ou que operações simultâneas usem a mesma disponibilidade.

## 7. Pendências e limites

- Implementar a busca de clientes pelo nome e os filtros de histórico por cliente/status; essas funções não foram acrescentadas na etapa de validações.
- Definir ambiente de execução, condições do teste de 2 segundos e versões dos navegadores.
- Concluir frontend e demais entregas do trabalho.
- Confirmar os testes no MySQL e nas requisições do Postman. Testes com banco simulado não substituem essa verificação.
- CPF único é conferido pela API; a tabela criada anteriormente não possui restrição UNIQUE para CPF. A proteção definitiva contra cadastros duplicados simultâneos exige essa restrição no banco, que não foi alterado nesta etapa.

## 8. Fora do escopo atual

- Login, cadastro de funcionários e permissões.
- Status atrasado ou cancelado, tarefa diária de atualização de status e campo tem_emprestimo.
- Validação matemática de CPF ou ISBN e confirmação de contato.
- Perdas de livros, devoluções parciais e data efetiva de devolução.

Este documento registra requisitos e decisões de implementação. A presença de uma função no código não comprova seu funcionamento no ambiente final.
