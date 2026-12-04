import json
import re
import sqlite3
from pathlib import Path
from datetime import date, datetime
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse

PASTA = Path(__file__).resolve().parent
PASTA_INTERFACE = PASTA.parent / "interface"
BANCO = PASTA / "chocogestao.db"
QUANTIDADE_MAXIMA = 1_000_000
TAMANHO_MAXIMO_JSON = 1_000_000


def conectar_banco():
    conexao = sqlite3.connect(BANCO, timeout=10)
    conexao.row_factory = sqlite3.Row
    conexao.execute("PRAGMA foreign_keys = ON")
    return conexao


def normalizar_nome(nome):
    return " ".join(nome.split())


def criar_tabela():
    """Cria o catálogo e migra os registros antigos sem apagar produções."""
    with conectar_banco() as conexao:
        conexao.execute("""
            CREATE TABLE IF NOT EXISTS chocolates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL COLLATE NOCASE UNIQUE
            )
        """)
        conexao.execute("""
            CREATE TABLE IF NOT EXISTS producoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tipo TEXT NOT NULL,
                quantidade INTEGER NOT NULL,
                data_producao TEXT NOT NULL DEFAULT ''
            )
        """)

        colunas = {linha["name"] for linha in
                   conexao.execute("PRAGMA table_info(producoes)").fetchall()}

        if "data_producao" not in colunas:
            conexao.execute(
                "ALTER TABLE producoes ADD COLUMN data_producao TEXT NOT NULL DEFAULT ''"
            )
        if "chocolate_id" not in colunas:
            conexao.execute(
                "ALTER TABLE producoes ADD COLUMN chocolate_id INTEGER REFERENCES chocolates(id)"
            )

        conexao.execute("""
            CREATE INDEX IF NOT EXISTS idx_producoes_data
            ON producoes(data_producao)
        """)
        conexao.execute("""
            CREATE INDEX IF NOT EXISTS idx_producoes_chocolate
            ON producoes(chocolate_id)
        """)

        # Migração dos dados existentes para o catálogo.
        registros = conexao.execute(
            "SELECT id, tipo FROM producoes WHERE chocolate_id IS NULL"
        ).fetchall()
        for registro in registros:
            nome = normalizar_nome(registro["tipo"])
            if not nome:
                continue
            conexao.execute(
                "INSERT OR IGNORE INTO chocolates (nome) VALUES (?)", (nome,)
            )
            chocolate = conexao.execute(
                "SELECT id FROM chocolates WHERE nome = ? COLLATE NOCASE", (nome,)
            ).fetchone()
            conexao.execute(
                "UPDATE producoes SET chocolate_id = ?, tipo = ? WHERE id = ?",
                (chocolate["id"], nome, registro["id"])
            )


class Servidor(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PASTA_INTERFACE), **kwargs)

    def responder_json(self, dados, status=200):
        resposta = json.dumps(dados, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(resposta)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(resposta)

    def receber_json(self):
        try:
            tamanho = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ValueError("Tamanho da requisição inválido.")
        if tamanho <= 0 or tamanho > TAMANHO_MAXIMO_JSON:
            raise ValueError("Corpo da requisição vazio ou muito grande.")
        try:
            dados = json.loads(self.rfile.read(tamanho).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ValueError("O corpo precisa conter JSON válido.")
        if not isinstance(dados, dict):
            raise ValueError("O JSON precisa ser um objeto.")
        return dados

    def validar_producao(self, dados):
        if not isinstance(dados, dict):
            return None

        tipo = dados.get("tipo")
        quantidade = dados.get("quantidade")
        data_producao = dados.get("data_producao", date.today().isoformat())

        if not isinstance(tipo, str):
            return None
        tipo = normalizar_nome(tipo)
        # Permite nomes comerciais como Chocolate 70%, Bombom 2 em 1 e Barra 80g.
        if not (3 <= len(tipo) <= 60) or not any(c.isalpha() for c in tipo):
            return None
        permitidos = all(
            c.isalpha() or c.isdigit() or c.isspace() or c in "%-'.,()"
            for c in tipo
        )
        if not permitidos:
            return None

        if (isinstance(quantidade, bool) or not isinstance(quantidade, int)
                or not 1 <= quantidade <= QUANTIDADE_MAXIMA):
            return None

        if not isinstance(data_producao, str):
            return None
        try:
            data_convertida = datetime.strptime(data_producao, "%Y-%m-%d").date()
        except ValueError:
            return None
        if data_convertida.isoformat() != data_producao or data_convertida > date.today():
            return None

        return tipo, quantidade, data_producao

    def buscar_producao(self, conexao, id_producao):
        return conexao.execute(
            "SELECT id, tipo, quantidade, data_producao FROM producoes WHERE id = ?",
            (id_producao,)
        ).fetchone()

    def obter_chocolate_id(self, conexao, nome):
        conexao.execute(
            "INSERT OR IGNORE INTO chocolates (nome) VALUES (?)", (nome,)
        )
        resultado = conexao.execute(
            "SELECT id FROM chocolates WHERE nome = ? COLLATE NOCASE", (nome,)
        ).fetchone()
        return resultado["id"]

    def do_GET(self):
        caminho = urlparse(self.path).path
        try:
            if caminho == "/api/producoes":
                with conectar_banco() as conexao:
                    registros = conexao.execute("""
                        SELECT id, tipo, quantidade, data_producao
                        FROM producoes ORDER BY data_producao DESC, id DESC
                    """).fetchall()
                self.responder_json([dict(r) for r in registros])
                return

            if caminho.startswith("/api/producoes/"):
                try:
                    id_producao = int(caminho.rsplit("/", 1)[-1])
                except ValueError:
                    self.responder_json({"erro": "ID inválido."}, 400)
                    return
                with conectar_banco() as conexao:
                    registro = self.buscar_producao(conexao, id_producao)
                if registro is None:
                    self.responder_json({"erro": "Produção não encontrada."}, 404)
                else:
                    self.responder_json(dict(registro))
                return

            super().do_GET()
        except sqlite3.Error:
            self.responder_json({"erro": "Não foi possível consultar o banco de dados."}, 500)

    def do_POST(self):
        if urlparse(self.path).path != "/api/producoes":
            self.responder_json({"erro": "Endereço não encontrado."}, 404)
            return
        try:
            dados = self.receber_json()
            producao = self.validar_producao(dados)
            if producao is None:
                self.responder_json({
                    "erro": f"Confira o nome (3 a 60 caracteres), a quantidade (1 a {QUANTIDADE_MAXIMA}) e a data (não futura)."
                }, 400)
                return
            tipo, quantidade, data_producao = producao
            with conectar_banco() as conexao:
                chocolate_id = self.obter_chocolate_id(conexao, tipo)
                conexao.execute("""
                    INSERT INTO producoes (tipo, quantidade, data_producao, chocolate_id)
                    VALUES (?, ?, ?, ?)
                """, (tipo, quantidade, data_producao, chocolate_id))
            self.responder_json({"mensagem": "Produção cadastrada com sucesso!"}, 201)
        except ValueError as erro:
            self.responder_json({"erro": str(erro)}, 400)
        except sqlite3.IntegrityError:
            self.responder_json({"erro": "Não foi possível registrar esse chocolate."}, 400)
        except sqlite3.Error:
            self.responder_json({"erro": "Erro ao salvar no banco de dados."}, 500)
        except Exception:
            self.log_error("Erro inesperado ao cadastrar produção")
            self.responder_json({"erro": "Ocorreu um erro interno. Tente novamente."}, 500)

    def do_PUT(self):
        caminho = urlparse(self.path).path
        if not caminho.startswith("/api/producoes/"):
            self.responder_json({"erro": "Endereço não encontrado."}, 404)
            return
        try:
            id_producao = int(caminho.rsplit("/", 1)[-1])
            if id_producao <= 0:
                raise ValueError
        except ValueError:
            self.responder_json({"erro": "ID inválido."}, 400)
            return
        try:
            dados = self.receber_json()
            with conectar_banco() as conexao:
                existente = self.buscar_producao(conexao, id_producao)
                if existente is None:
                    self.responder_json({"erro": "Produção não encontrada."}, 404)
                    return
                if "data_producao" not in dados:
                    dados["data_producao"] = existente["data_producao"] or date.today().isoformat()
                producao = self.validar_producao(dados)
                if producao is None:
                    self.responder_json({
                        "erro": f"Confira o nome (3 a 60 caracteres), a quantidade (1 a {QUANTIDADE_MAXIMA}) e a data (não futura)."
                    }, 400)
                    return
                tipo, quantidade, data_producao = producao
                chocolate_id = self.obter_chocolate_id(conexao, tipo)
                conexao.execute("""
                    UPDATE producoes
                    SET tipo = ?, quantidade = ?, data_producao = ?, chocolate_id = ?
                    WHERE id = ?
                """, (tipo, quantidade, data_producao, chocolate_id, id_producao))
            self.responder_json({"mensagem": "Produção atualizada com sucesso!"})
        except ValueError as erro:
            self.responder_json({"erro": str(erro) or "Dados inválidos."}, 400)
        except sqlite3.Error:
            self.responder_json({"erro": "Erro ao atualizar o banco de dados."}, 500)
        except Exception:
            self.log_error("Erro inesperado ao editar produção")
            self.responder_json({"erro": "Ocorreu um erro interno. Tente novamente."}, 500)

    def do_DELETE(self):
        caminho = urlparse(self.path).path
        if not caminho.startswith("/api/producoes/"):
            self.responder_json({"erro": "Endereço não encontrado."}, 404)
            return
        try:
            id_producao = int(caminho.rsplit("/", 1)[-1])
            if id_producao <= 0:
                raise ValueError
        except ValueError:
            self.responder_json({"erro": "ID inválido."}, 400)
            return
        try:
            with conectar_banco() as conexao:
                resultado = conexao.execute(
                    "DELETE FROM producoes WHERE id = ?", (id_producao,)
                )
            if resultado.rowcount == 0:
                self.responder_json({"erro": "Produção não encontrada."}, 404)
            else:
                self.responder_json({"mensagem": "Produção excluída com sucesso!"})
        except sqlite3.Error:
            self.responder_json({"erro": "Erro ao excluir do banco de dados."}, 500)
        except Exception:
            self.log_error("Erro inesperado ao excluir produção")
            self.responder_json({"erro": "Ocorreu um erro interno. Tente novamente."}, 500)


if __name__ == "__main__":
    if not PASTA_INTERFACE.exists():
        raise FileNotFoundError("A pasta interface não foi encontrada!")
    criar_tabela()
    servidor = ThreadingHTTPServer(("127.0.0.1", 5000), Servidor)
    print("Banco de dados preparado!")
    print("ChocoGestão funcionando em http://127.0.0.1:5000")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nSistema encerrado.")
    finally:
        servidor.server_close()
