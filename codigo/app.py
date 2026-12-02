
import json
import sqlite3
from pathlib import Path
from datetime import date, datetime
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse

# Pasta onde está este arquivo
PASTA = Path(__file__).resolve().parent

# Pasta da interface HTML, CSS e JavaScript
PASTA_INTERFACE = PASTA.parent / "interface"

# Banco de dados dentro da pasta codigo
BANCO = PASTA / "chocogestao.db"


# =====================================
# CONECTAR AO BANCO DE DADOS
# =====================================

def conectar_banco():
    conexao = sqlite3.connect(BANCO)
    conexao.row_factory = sqlite3.Row
    return conexao


# =====================================
# CRIAR E ATUALIZAR A TABELA
# =====================================

def criar_tabela():

    conexao = conectar_banco()

    conexao.execute("""
        CREATE TABLE IF NOT EXISTS producoes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tipo TEXT NOT NULL,
            quantidade INTEGER NOT NULL
        )
    """)

    # Verificar se a coluna da data já existe
    colunas = conexao.execute(
        "PRAGMA table_info(producoes)"
    ).fetchall()

    nomes_colunas = [
        coluna["name"] for coluna in colunas
    ]

    # Se não existir, adicionar sem apagar os registros antigos
    if "data_producao" not in nomes_colunas:

        conexao.execute("""
            ALTER TABLE producoes
            ADD COLUMN data_producao TEXT NOT NULL DEFAULT ''
        """)

    conexao.commit()
    conexao.close()


# =====================================
# SERVIDOR DO CHOCOGESTÃO
# =====================================

class Servidor(SimpleHTTPRequestHandler):

    def __init__(self, *args, **kwargs):

        super().__init__(
            *args,
            directory=str(PASTA_INTERFACE),
            **kwargs
        )

    # ENVIAR RESPOSTAS EM JSON
    def responder_json(self, dados, status=200):

        resposta = json.dumps(
            dados,
            ensure_ascii=False
        ).encode("utf-8")

        self.send_response(status)

        self.send_header(
            "Content-Type",
            "application/json; charset=utf-8"
        )

        self.send_header(
            "Content-Length",
            str(len(resposta))
        )

        self.end_headers()
        self.wfile.write(resposta)

    # RECEBER DADOS DO NAVEGADOR
    def receber_json(self):

        tamanho = int(
            self.headers.get("Content-Length", 0)
        )

        conteudo = self.rfile.read(tamanho)

        return json.loads(
            conteudo.decode("utf-8")
        )

    # =====================================
    # VALIDAR OS DADOS DA PRODUÇÃO
    # =====================================

    def validar_producao(self, dados):

        tipo = dados.get("tipo", "")
        quantidade = dados.get("quantidade")

        data_producao = dados.get(
            "data_producao",
            date.today().isoformat()
        )

        # Validar nome
        if not isinstance(tipo, str):
            return None

        tipo = tipo.strip()

        letras = sum(
            letra.isalpha() for letra in tipo
        )

        if letras < 4 or not all(
            letra.isalpha() or letra.isspace()
            for letra in tipo
        ):
            return None

        # Validar quantidade
        if (
            isinstance(quantidade, bool)
            or not isinstance(quantidade, int)
            or quantidade <= 0
        ):
            return None

        # Validar data
        if not isinstance(data_producao, str):
            return None

        try:

            data_convertida = datetime.strptime(
                data_producao,
                "%Y-%m-%d"
            )

            # Garantir que a data esteja no formato correto
            if data_convertida.strftime("%Y-%m-%d") != data_producao:
                return None

        except ValueError:
            return None

        return tipo, quantidade, data_producao

    # =====================================
    # READ - CONSULTAR PRODUÇÕES
    # =====================================

    def do_GET(self):

        caminho = urlparse(self.path).path

        if caminho == "/api/producoes":

            conexao = conectar_banco()

            producoes = conexao.execute("""
                SELECT * FROM producoes
                ORDER BY id
            """).fetchall()

            conexao.close()

            self.responder_json([
                dict(producao)
                for producao in producoes
            ])

        else:

            super().do_GET()

    # =====================================
    # CREATE - CADASTRAR PRODUÇÃO
    # =====================================

    def do_POST(self):

        caminho = urlparse(self.path).path

        if caminho != "/api/producoes":

            self.responder_json(
                {"erro": "Endereço não encontrado."},
                404
            )

            return

        try:

            dados = self.receber_json()

            producao = self.validar_producao(dados)

            if producao is None:

                self.responder_json(
                    {"erro": "Nome, quantidade ou data inválidos."},
                    400
                )

                return

            tipo, quantidade, data_producao = producao

            conexao = conectar_banco()

            # Verificar se o chocolate já existe
            existe = conexao.execute("""
                SELECT id FROM producoes
                WHERE LOWER(tipo) = LOWER(?)
            """, (tipo,)).fetchone()

            if existe:

                conexao.close()

                self.responder_json(
                    {"erro": "Esse chocolate já está cadastrado."},
                    400
                )

                return

            # Salvar a produção
            conexao.execute("""
                INSERT INTO producoes
                (tipo, quantidade, data_producao)
                VALUES (?, ?, ?)
            """, (
                tipo,
                quantidade,
                data_producao
            ))

            conexao.commit()
            conexao.close()

            self.responder_json(
                {"mensagem": "Produção cadastrada com sucesso!"},
                201
            )

        except (ValueError, json.JSONDecodeError):

            self.responder_json(
                {"erro": "Dados inválidos."},
                400
            )

    # =====================================
    # UPDATE - EDITAR PRODUÇÃO
    # =====================================

    def do_PUT(self):

        caminho = urlparse(self.path).path

        if not caminho.startswith("/api/producoes/"):

            self.responder_json(
                {"erro": "Endereço não encontrado."},
                404
            )

            return

        try:

            id_producao = int(
                caminho.rsplit("/", 1)[-1]
            )

            dados = self.receber_json()

            conexao = conectar_banco()

            # Procurar a produção existente
            existente = conexao.execute("""
                SELECT * FROM producoes
                WHERE id = ?
            """, (id_producao,)).fetchone()

            if not existente:

                conexao.close()

                self.responder_json(
                    {"erro": "Produção não encontrada."},
                    404
                )

                return

            # Se a data não vier do navegador,
            # manter a data que já estava cadastrada.
            if "data_producao" not in dados:

                dados["data_producao"] = (
                    existente["data_producao"]
                    or date.today().isoformat()
                )

            producao = self.validar_producao(dados)

            if producao is None:

                conexao.close()

                self.responder_json(
                    {"erro": "Nome, quantidade ou data inválidos."},
                    400
                )

                return

            tipo, quantidade, data_producao = producao

            # Verificar nomes duplicados
            duplicado = conexao.execute("""
                SELECT id FROM producoes
                WHERE LOWER(tipo) = LOWER(?)
                AND id != ?
            """, (
                tipo,
                id_producao
            )).fetchone()

            if duplicado:

                conexao.close()

                self.responder_json(
                    {"erro": "Esse chocolate já está cadastrado."},
                    400
                )

                return

            # Atualizar os dados
            conexao.execute("""
                UPDATE producoes
                SET tipo = ?,
                    quantidade = ?,
                    data_producao = ?
                WHERE id = ?
            """, (
                tipo,
                quantidade,
                data_producao,
                id_producao
            ))

            conexao.commit()
            conexao.close()

            self.responder_json(
                {"mensagem": "Produção atualizada com sucesso!"}
            )

        except (ValueError, json.JSONDecodeError):

            self.responder_json(
                {"erro": "Dados inválidos."},
                400
            )

    # =====================================
    # DELETE - EXCLUIR PRODUÇÃO
    # =====================================

    def do_DELETE(self):

        caminho = urlparse(self.path).path

        if not caminho.startswith("/api/producoes/"):

            self.responder_json(
                {"erro": "Endereço não encontrado."},
                404
            )

            return

        try:

            id_producao = int(
                caminho.rsplit("/", 1)[-1]
            )

            conexao = conectar_banco()

            resultado = conexao.execute("""
                DELETE FROM producoes
                WHERE id = ?
            """, (id_producao,))

            conexao.commit()
            conexao.close()

            if resultado.rowcount == 0:

                self.responder_json(
                    {"erro": "Produção não encontrada."},
                    404
                )

                return

            self.responder_json(
                {"mensagem": "Produção excluída com sucesso!"}
            )

        except ValueError:

            self.responder_json(
                {"erro": "ID inválido."},
                400
            )


# =====================================
# INICIAR O SISTEMA
# =====================================

if __name__ == "__main__":

    if not PASTA_INTERFACE.exists():

        raise FileNotFoundError(
            "A pasta interface não foi encontrada!"
        )

    criar_tabela()

    servidor = ThreadingHTTPServer(
        ("127.0.0.1", 5000),
        Servidor
    )

    print("Banco de dados preparado!")

    print(
        "ChocoGestão funcionando em http://127.0.0.1:5000"
    )

    try:

        servidor.serve_forever()

    except KeyboardInterrupt:

        print("\nSistema encerrado.")

        servidor.server_close()
