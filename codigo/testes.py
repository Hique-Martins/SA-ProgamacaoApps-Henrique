import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import app


class TestesChocoGestao(unittest.TestCase):
    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.banco_original = app.BANCO
        app.BANCO = Path(self.pasta.name) / "teste.db"
        app.criar_tabela()
        self.servidor = object.__new__(app.Servidor)

    def tearDown(self):
        app.BANCO = self.banco_original
        self.pasta.cleanup()

    def test_aceita_nome_com_percentual(self):
        dados = {
            "tipo": "Chocolate 70%",
            "quantidade": 100,
            "data_producao": app.date.today().isoformat()
        }
        self.assertIsNotNone(self.servidor.validar_producao(dados))

    def test_aceita_repetir_chocolate_em_outra_producao(self):
        hoje = app.date.today().isoformat()
        with app.conectar_banco() as conexao:
            chocolate_id = self.servidor.obter_chocolate_id(conexao, "Chocolate ao leite")
            conexao.execute(
                "INSERT INTO producoes (tipo, quantidade, data_producao, chocolate_id) VALUES (?, ?, ?, ?)",
                ("Chocolate ao leite", 50, hoje, chocolate_id)
            )
            conexao.execute(
                "INSERT INTO producoes (tipo, quantidade, data_producao, chocolate_id) VALUES (?, ?, ?, ?)",
                ("Chocolate ao leite", 80, hoje, chocolate_id)
            )
            total = conexao.execute("SELECT COUNT(*) FROM producoes").fetchone()[0]
        self.assertEqual(total, 2)

    def test_recusa_quantidade_acima_do_limite(self):
        dados = {
            "tipo": "Barra 80g",
            "quantidade": 1_000_001,
            "data_producao": app.date.today().isoformat()
        }
        self.assertIsNone(self.servidor.validar_producao(dados))

    def test_recusa_data_futura(self):
        dados = {
            "tipo": "Bombom 2 em 1",
            "quantidade": 10,
            "data_producao": "2099-01-01"
        }
        self.assertIsNone(self.servidor.validar_producao(dados))

    def test_recusa_json_que_nao_seja_objeto(self):
        self.assertIsNone(self.servidor.validar_producao([]))

    def test_normaliza_espacos_no_nome(self):
        self.assertEqual(app.normalizar_nome("Chocolate   ao leite"), "Chocolate ao leite")


if __name__ == "__main__":
    unittest.main(verbosity=2)
