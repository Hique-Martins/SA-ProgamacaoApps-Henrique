-- Exemplos de CRUD do ChocoGestão
-- CREATE: registrar uma produção (o chocolate é criado no catálogo se ainda não existir).
INSERT OR IGNORE INTO chocolates (nome) VALUES ('Chocolate ao leite');

INSERT INTO producoes (tipo, quantidade, data_producao, chocolate_id)
SELECT 'Chocolate ao leite', 100, '2026-12-04', id
FROM chocolates
WHERE nome = 'Chocolate ao leite' COLLATE NOCASE;

-- READ: consultar todas as produções.
SELECT id, tipo, quantidade, data_producao
FROM producoes
ORDER BY data_producao DESC, id DESC;

-- UPDATE: alterar uma produção pelo ID.
UPDATE producoes
SET quantidade = 150, data_producao = '2026-12-04'
WHERE id = 1;

-- DELETE: excluir uma produção pelo ID.
DELETE FROM producoes
WHERE id = 1;
