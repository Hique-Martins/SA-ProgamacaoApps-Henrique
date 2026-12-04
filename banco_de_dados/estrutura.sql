-- Estrutura do banco de dados ChocoGestão
-- O app.py executa a criação/migração automaticamente e preserva dados existentes.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS chocolates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL COLLATE NOCASE UNIQUE
);

CREATE TABLE IF NOT EXISTS producoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo TEXT NOT NULL,
    quantidade INTEGER NOT NULL CHECK (quantidade BETWEEN 1 AND 1000000),
    data_producao TEXT NOT NULL,
    chocolate_id INTEGER,
    FOREIGN KEY (chocolate_id) REFERENCES chocolates(id)
);

CREATE INDEX IF NOT EXISTS idx_producoes_data
ON producoes(data_producao);

CREATE INDEX IF NOT EXISTS idx_producoes_chocolate
ON producoes(chocolate_id);
