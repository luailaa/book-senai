import pymysql
from fastapi import FastAPI, HTTPException
from pymysql import MySQLError
from datetime import date, datetime, timedelta
from contextlib import contextmanager
from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

app = FastAPI()
FRONTEND = Path(__file__).resolve().parent / "frontend"
app.mount("/frontend", StaticFiles(directory=str(FRONTEND)), name="frontend")

def conectar():
    return pymysql.connect(
        host="localhost",
        user="root",
        password="",
        database="book_senai",
        cursorclass=pymysql.cursors.DictCursor
    )

@app.get("/")
def inicio():
    return FileResponse(FRONTEND / "index.html")

@app.get("/clientes")
def listarClientes():
    return consultar("SELECT * FROM cliente")

@app.get("/clientes/{id_cliente}")
def buscarCliente(id_cliente: int):
    validarId(id_cliente)
    cliente = consultar("SELECT * FROM cliente WHERE id = %s", (id_cliente,), unico=True)
    if cliente is None:
        raise HTTPException(status_code=404, detail="Cliente nao encontrado.")
    return cliente

@app.post("/clientes")
def cadastrarCliente(nome: str, cpf: str, telefone: str):
    nome = validarTexto(nome, "nome", 100)
    cpf = validarCpf(cpf)
    telefone = validarTexto(telefone, "telefone", 20)
    with transacao() as cursor: # 'with' serve pra usar a funcao transacao() enquanto usa o SQL
        validarCpfUnico(cursor, cpf)
        cursor.execute(
            "INSERT INTO cliente (nome, cpf, telefone) VALUES (%s, %s, %s)",
            (nome, cpf, telefone)
        )
    return "Cliente cadastrado com sucesso!"

@app.patch("/clientes/{id_cliente}")
def atualizarCliente(id_cliente: int, campo: str, novo_valor: str):
    validarId(id_cliente)
    validarCampo(campo, ("nome", "cpf", "telefone"))
    if campo == "nome":
        novo_valor = validarTexto(novo_valor, "nome", 100)
    elif campo == "cpf":
        novo_valor = validarCpf(novo_valor)
    elif campo == "telefone":
        novo_valor = validarTexto(novo_valor, "telefone", 20)

    with transacao() as cursor:
        validarCliente(cursor, id_cliente)
        if campo == "cpf":
            validarCpfUnico(cursor, novo_valor, id_cliente)
        cursor.execute(
            f"UPDATE cliente SET {campo} = %s WHERE id = %s",
            (novo_valor, id_cliente)
        )
    return "Cliente atualizado com sucesso!"

@app.delete("/clientes/{id_cliente}")
def excluirCliente(id_cliente: int):
    validarId(id_cliente)
    with transacao() as cursor:
        validarCliente(cursor, id_cliente)
        validarExclusaoCliente(cursor, id_cliente)
        cursor.execute("DELETE FROM cliente WHERE id = %s", (id_cliente,))
    return "Cliente excluido com sucesso!"

@app.get("/livros")
def consultarlivros():
    return consultar("SELECT * FROM livro")

@app.get("/livros/busca")
def buscarLivro(busca: str):
    busca = validarTexto(busca, "busca")
    return consultar(
        "SELECT * FROM livro WHERE isbn LIKE %s OR titulo LIKE %s OR autor LIKE %s",
        (f"%{busca}%", f"%{busca}%", f"%{busca}%")
    )

@app.post("/livros")
def cadastrarLivro(isbn: str, titulo: str, autor: str, ano_publi: str, qtd_disponivel: int):
    isbn = validarIsbn(isbn)
    titulo = validarTexto(titulo, "titulo", 50)
    autor = validarTexto(autor, "autor", 100)
    ano_publi = validarAno(ano_publi)
    qtd_disponivel = validarQuantidade(qtd_disponivel, minimo=0)
    with transacao() as cursor:
        validarIsbnUnico(cursor, isbn)
        cursor.execute(
            "INSERT INTO livro (isbn, titulo, autor, ano_publi, qtd_disponivel) VALUES (%s, %s, %s, %s, %s)",
            (isbn, titulo, autor, ano_publi, qtd_disponivel)
        )
    return "Livro cadastrado com sucesso!"

@app.patch("/livros")
def atualizaLivro(isbn: str, campo: str, novo_valor: str):
    isbn = validarIsbn(isbn)
    validarCampo(campo, ("isbn", "titulo", "autor", "ano_publi", "qtd_disponivel"))
    if campo == "isbn":
        novo_valor = validarIsbn(novo_valor)
    elif campo == "titulo":
        novo_valor = validarTexto(novo_valor, "titulo", 50)
    elif campo == "autor":
        novo_valor = validarTexto(novo_valor, "autor", 100)
    elif campo == "ano_publi":
        novo_valor = validarAno(novo_valor)
    elif campo == "qtd_disponivel":
        novo_valor = validarQuantidade(novo_valor, minimo=0)

    with transacao() as cursor:
        validarLivro(cursor, isbn)
        if campo == "isbn" and novo_valor != isbn:
            validarIsbnUnico(cursor, novo_valor)
            validarAlteracaoIsbn(cursor, isbn)
        cursor.execute(
            f"UPDATE livro SET {campo} = %s WHERE isbn = %s",
            (novo_valor, isbn)
        )
    return "Livro atualizado com sucesso!"

@app.delete("/livros")
def excluirLivro(isbn: str):
    isbn = validarIsbn(isbn)
    with transacao() as cursor:
        validarLivro(cursor, isbn)
        validarExclusaoLivro(cursor, isbn)
        cursor.execute("DELETE FROM livro WHERE isbn = %s", (isbn,))
    return "Livro excluido com sucesso!"

@app.get("/emprestimos")
def listarEmprestimos():
    return consultar("""
        SELECT emprestimo.protocolo, emprestimo.id_cliente,
               emprestimo.data_inicio, emprestimo.data_prevista, emprestimo.status,
               item_emprestimo.isbn, item_emprestimo.quantidade
        FROM emprestimo
        JOIN item_emprestimo ON emprestimo.protocolo = item_emprestimo.protocolo
    """)

@app.get("/emprestimos/{protocolo}")
def buscarEmprestimo(protocolo: int):
    validarId(protocolo)
    registro = consultar("SELECT protocolo FROM emprestimo WHERE protocolo = %s", (protocolo,), unico=True)
    if registro is None:
        raise HTTPException(status_code=404, detail="Emprestimo nao encontrado.")
    return consultar("""
        SELECT emprestimo.protocolo, emprestimo.id_cliente,
               emprestimo.data_inicio, emprestimo.data_prevista, emprestimo.status,
               item_emprestimo.isbn, item_emprestimo.quantidade
        FROM emprestimo
        JOIN item_emprestimo ON emprestimo.protocolo = item_emprestimo.protocolo
        WHERE emprestimo.protocolo = %s
    """, (protocolo,))

@app.post("/emprestimos")
def cadastrarEmprestimo(id_cliente: int, livros: list[dict]):
    validarId(id_cliente)
    livros = validarItens(livros)
    data_inicio = date.today()
    data_prevista = data_inicio + timedelta(days=2)

    with transacao() as cursor:
        validarCliente(cursor, id_cliente)
        validarAtraso(cursor, id_cliente)
        validarLimiteEmprestimo(cursor, id_cliente, livros)
        # Confere todos os livros antes de registrar o emprestimo.
        for item in livros:
            livro = validarLivro(cursor, item["isbn"])
            validarEstoque(livro, item["quantidade"])

        cursor.execute("""
            INSERT INTO emprestimo (id_cliente, data_inicio, data_prevista, status)
            VALUES (%s, %s, %s, %s)
        """, (id_cliente, data_inicio, data_prevista, "em aberto"))
        protocolo = cursor.lastrowid

        for item in livros:
            cursor.execute("""
                INSERT INTO item_emprestimo (protocolo, isbn, quantidade)
                VALUES (%s, %s, %s)
            """, (protocolo, item["isbn"], item["quantidade"]))
            cursor.execute("""
                UPDATE livro SET qtd_disponivel = qtd_disponivel - %s
                WHERE isbn = %s
            """, (item["quantidade"], item["isbn"]))
    return "Emprestimo cadastrado com sucesso!"

@app.patch("/emprestimos")
def alterarEmprestimo(protocolo: int):
    validarId(protocolo)
    with transacao() as cursor:
        emprestimo = validarEmprestimo(cursor, protocolo)
        validarDevolucao(emprestimo)
        cursor.execute(
            "SELECT * FROM item_emprestimo WHERE protocolo = %s ORDER BY isbn",
            (protocolo,)
        )
        itens = cursor.fetchall()
        for item in itens:
            cursor.execute("""
                UPDATE livro SET qtd_disponivel = qtd_disponivel + %s
                WHERE isbn = %s
            """, (item["quantidade"], item["isbn"]))
        cursor.execute(
            "UPDATE emprestimo SET status = %s WHERE protocolo = %s",
            ("concluido", protocolo)
        )
    return "Emprestimo concluido com sucesso!"

# Validacoes dos campos

def validarTexto(valor, campo, tamanho=None):
    if not isinstance(valor, str) or not valor.strip():
        raise HTTPException(status_code=400, detail=f"O campo '{campo}' deve ser um texto preenchido.")
    valor = valor.strip()
    if tamanho is not None and len(valor) > tamanho:
        raise HTTPException(status_code=400, detail=f"O campo '{campo}' aceita ate {tamanho} caracteres.")
    return valor

def validarCpf(cpf):
    cpf = validarTexto(cpf, "cpf", 14)
    cpf = cpf.replace(".", "").replace("-", "")
    if len(cpf) != 11 or not cpf.isascii() or not cpf.isdigit():
        raise HTTPException(status_code=400, detail="O CPF deve conter 11 digitos, com ou sem pontos e hifen.")
    return cpf

def validarIsbn(isbn):
    # Apenas preenchimento e tamanho; nao calcula o digito verificador.
    return validarTexto(isbn, "isbn", 13)

def validarAno(ano):
    ano = validarTexto(ano, "ano_publi", 12)
    if not ano.isascii() or not ano.isdigit() or int(ano) <= 0:
        raise HTTPException(status_code=400, detail="O ano de publicacao deve ser um inteiro positivo.")
    return ano

def validarQuantidade(valor, minimo=1):
    if isinstance(valor, str):
        try:
            valor = int(valor)
        except ValueError:
            raise HTTPException(status_code=400, detail="A quantidade deve ser um numero inteiro.")
    if type(valor) is not int or valor < minimo:
        raise HTTPException(status_code=400, detail=f"A quantidade deve ser um inteiro maior ou igual a {minimo}.")
    return valor

def validarId(valor):
    if type(valor) is not int or valor <= 0:
        raise HTTPException(status_code=400, detail="O identificador deve ser um inteiro positivo.")

def validarCampo(campo, permitidos):
    if campo not in permitidos:
        raise HTTPException(status_code=400, detail="Campo nao permitido para atualizacao.")

# Consultas usadas nas validacoes. FOR UPDATE reserva o registro durante a operacao.

def validarCliente(cursor, id_cliente):
    cursor.execute("SELECT * FROM cliente WHERE id = %s FOR UPDATE", (id_cliente,))
    cliente = cursor.fetchone()
    if cliente is None:
        raise HTTPException(status_code=404, detail="Cliente nao encontrado.")
    return cliente

def validarLivro(cursor, isbn):
    cursor.execute("SELECT * FROM livro WHERE isbn = %s FOR UPDATE", (isbn,))
    livro = cursor.fetchone()
    if livro is None:
        raise HTTPException(status_code=404, detail=f"Livro nao encontrado: {isbn}.")
    return livro

def validarEmprestimo(cursor, protocolo):
    cursor.execute("SELECT * FROM emprestimo WHERE protocolo = %s FOR UPDATE", (protocolo,))
    emprestimo = cursor.fetchone()
    if emprestimo is None:
        raise HTTPException(status_code=404, detail="Emprestimo nao encontrado.")
    return emprestimo

def validarCpfUnico(cursor, cpf, id_cliente=0):
    cursor.execute("""
        SELECT id FROM cliente
        WHERE REPLACE(REPLACE(cpf, '.', ''), '-', '') = %s AND id != %s
    """, (cpf, id_cliente))
    if cursor.fetchone() is not None:
        raise HTTPException(status_code=400, detail="CPF ja cadastrado.")

def validarIsbnUnico(cursor, isbn):
    cursor.execute("SELECT isbn FROM livro WHERE isbn = %s", (isbn,))
    if cursor.fetchone() is not None:
        raise HTTPException(status_code=400, detail="ISBN ja cadastrado.")

def validarExclusaoCliente(cursor, id_cliente):
    cursor.execute("SELECT protocolo FROM emprestimo WHERE id_cliente = %s", (id_cliente,))
    if cursor.fetchone() is not None:
        raise HTTPException(status_code=400, detail="Cliente com historico de emprestimos nao pode ser excluido.")

def validarExclusaoLivro(cursor, isbn):
    cursor.execute("SELECT id_item FROM item_emprestimo WHERE isbn = %s", (isbn,))
    if cursor.fetchone() is not None:
        raise HTTPException(status_code=400, detail="Livro com historico de emprestimos nao pode ser excluido.")

def validarAlteracaoIsbn(cursor, isbn):
    cursor.execute("SELECT id_item FROM item_emprestimo WHERE isbn = %s", (isbn,))
    if cursor.fetchone() is not None:
        raise HTTPException(status_code=400, detail="O ISBN de um livro vinculado a emprestimos nao pode ser alterado.")

def validarItens(livros):
    if not isinstance(livros, list) or not livros:
        raise HTTPException(status_code=400, detail="Informe pelo menos um livro.")
    itens = {}
    for livro in livros:
        if not isinstance(livro, dict) or "isbn" not in livro or "quantidade" not in livro:
            raise HTTPException(status_code=400, detail="Cada item deve informar isbn e quantidade.")
        isbn = validarIsbn(livro["isbn"])
        quantidade = validarQuantidade(livro["quantidade"])
        # ISBN repetido na lista tem suas quantidades somadas.
        itens[isbn] = itens.get(isbn, 0) + quantidade
    return [{"isbn": isbn, "quantidade": itens[isbn]} for isbn in sorted(itens)]

def validarAtraso(cursor, id_cliente):
    cursor.execute(
        "SELECT data_prevista FROM emprestimo WHERE id_cliente = %s AND status = %s",
        (id_cliente, "em aberto")
    )
    for emprestimo in cursor.fetchall():
        prazo = emprestimo["data_prevista"] 
        if isinstance(prazo, datetime):
            prazo = prazo.date()
        if prazo < date.today():
            raise HTTPException(status_code=400, detail="Cliente possui emprestimo atrasado. Novo emprestimo nao permitido.")

def validarLimiteEmprestimo(cursor, id_cliente, livros):
    cursor.execute("""
        SELECT COALESCE(SUM(item_emprestimo.quantidade), 0) AS total
        FROM emprestimo
        JOIN item_emprestimo ON emprestimo.protocolo = item_emprestimo.protocolo
        WHERE emprestimo.id_cliente = %s AND emprestimo.status = %s
    """, (id_cliente, "em aberto"))
    total = cursor.fetchone()["total"]
    for livro in livros:
        total += livro["quantidade"]
    if total > 3:
        raise HTTPException(status_code=400, detail="O cliente pode manter no maximo 3 exemplares emprestados.")

def validarEstoque(livro, quantidade):
    if quantidade > livro["qtd_disponivel"]:
        raise HTTPException(status_code=400, detail=f"Estoque insuficiente para o livro {livro['isbn']}.")

def validarDevolucao(emprestimo):
    if emprestimo["status"] != "em aberto":
        raise HTTPException(status_code=400, detail="Somente um emprestimo em aberto pode ser concluido.")

# Acesso ao banco e tratamento de erros

def consultar(sql, parametros=(), unico=False):
    conexao = None
    try:
        conexao = conectar()
        cursor = conexao.cursor()
        cursor.execute(sql, parametros)
        if unico:
            return cursor.fetchone()
        return cursor.fetchall()
    except MySQLError:
        raise HTTPException(status_code=500, detail="Erro ao consultar o banco de dados.")
    finally:
        if conexao is not None:
            conexao.close()

def gravar(sql, parametros=()):
    with transacao() as cursor:
        cursor.execute(sql, parametros)

@contextmanager # Esse e o que faz o comportamento do yeld de "ir e voltar" ser possivel
def transacao():
    conexao = None
    try:
        conexao = conectar()
        cursor = conexao.cursor()
        yield cursor
        conexao.commit()
    except HTTPException:
        if conexao is not None:
            conexao.rollback()
        raise
    except MySQLError:
        if conexao is not None:
            conexao.rollback()
        raise HTTPException(status_code=500, detail="Erro ao gravar no banco de dados.")
    except Exception:
        if conexao is not None:
            conexao.rollback()
        raise
    finally:
        if conexao is not None:
            conexao.close()
