# 📚 BookSenai — API de Controle de Biblioteca e Empréstimos

API RESTful desenvolvida como Projeto de Integração de Competências do curso de **Programador Back-End** (Firjan SENAI). O sistema informatiza o gerenciamento de acervo, cadastro de leitores e controle transacional de empréstimos e devoluções.

## 🚀 Tecnologias Utilizadas

- **Linguagem:** Python 3
- **Framework Web:** FastAPI
- **Banco de Dados:** MySQL / MariaDB (`pymysql`)
- **Frontend:** HTML/CSS/JS integrado via arquivos estáticos

## ⚙️ Principais Funcionalidades e Regras de Negócio

- **Gestão de Clientes e Livros (CRUD):** Cadastro, consulta, busca por título/autor/ISBN, edição e exclusão com proteção de integridade referencial (impede excluir registros com histórico de empréstimos).
- **Controle de Empréstimos:**
  - Cálculo automático de prazo de devolução.
  - Limite máximo de **3 exemplares simultâneos** em aberto por cliente.
  - Bloqueio automático de novos empréstimos caso o cliente possua pendências com prazo vencido.
  - Baixa automática na quantidade disponível do acervo.
- **Devolução Integral e Transações:**
  - Uso de transações explícitas (`COMMIT` / `ROLLBACK`) e bloqueio pessimista (`SELECT ... FOR UPDATE`) para evitar inconsistências de estoque em operações simultâneas.
  - Reposição integral do estoque na conclusão do empréstimo.

## 🗂️ Estrutura do Banco de Dados

O script de criação e carga inicial encontra-se em `book_senai.sql` e é composto por 4 entidades principais:
- `cliente`
- `livro`
- `emprestimo`
- `item_emprestimo` (tabela associativa N:N entre empréstimos e livros)

## 🔧 Como Executar Localmente

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/luailaa/book-senai.git
   cd book-senai