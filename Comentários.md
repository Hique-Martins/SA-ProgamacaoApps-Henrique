# Devolutiva formativa — B4 da SA

**Estudante:** Henrique Gabriel Martins  
**Turma:** Rio Negrinho — Manhã  
**Unidade Curricular:** Programação de Aplicativos  
**Projeto:** ChocoGestão — Fábrica de Chocolate  
**Atividade:** Implementação de banco de dados e operações CRUD  
**Referência da revisão:** 02/12/2026  
**Arquivo analisado:** `codigo/app.py`

## O que você já conseguiu desenvolver

Henrique, na etapa anterior, o ChocoGestão dependia de uma lista em Python e do armazenamento local do navegador.

Agora, o arquivo principal contém uma API HTTP e um banco SQLite denominado `chocogestao.db`.

Essa mudança é importante porque os registros de produção deixam de depender exclusivamente de um navegador ou de uma variável armazenada em memória.

Pontos positivos identificados:

- A função `criar_tabela()` inicializa a tabela `producoes`.
- A função `conectar_banco()` centraliza a abertura do SQLite.
- Os métodos `do_GET`, `do_POST`, `do_PUT` e `do_DELETE` representam as quatro operações CRUD.
- As consultas utilizam parâmetros.
- As alterações são confirmadas com `commit()`.
- A função `validar_producao()` concentra verificações dos dados recebidos.

## Comparação com a devolutiva anterior

### 1. Armazenamento permanente — ATENDIDO

O cadastro deixou de depender apenas de arrays e do `localStorage`.

### 2. Validação da quantidade — EVOLUÇÃO IDENTIFICADA

A API possui uma função de validação própria. Ainda é necessário demonstrar o comportamento do servidor quando recebe entradas inválidas.

### 3. Integração com a interface — A DEMONSTRAR

A API oferece as operações necessárias.

Confira se a interface anterior chama essas rotas ou se continua mantendo uma lista independente no navegador.

## O que precisa ser corrigido

### 4. Conferir as respostas HTTP

Uma alteração ou exclusão de um identificador inexistente não deve ser interpretada como sucesso.

**Como melhorar:** verificar a quantidade de linhas alteradas e retornar uma mensagem clara quando o registro não existir.

Exemplo de comportamento esperado:

- Registro encontrado: realizar a operação.
- Registro inexistente: informar o problema.
- Dados inválidos: impedir a alteração.

### 5. Evitar duplicidades no banco

A regra de não cadastrar duas vezes o mesmo chocolate deve funcionar mesmo quando dois usuários enviam requisições próximas.

**Como melhorar:** normalizar o nome do produto e, caso a regra do sistema exija exclusividade, utilizar uma restrição `UNIQUE`.

### 6. Registrar falhas de gravação

Validar o JSON recebido é diferente de tratar erros do SQLite.

**Como melhorar:** tratar `sqlite3.Error`, garantir o fechamento das conexões e não apresentar mensagens de sucesso antes da confirmação da gravação.

## Testes recomendados

| Teste | Resultado esperado |
|---|---|
| Cadastrar 20 unidades de chocolate | O registro aparece na consulta |
| Editar a produção para 35 unidades | O mesmo ID apresenta a quantidade atualizada |
| Enviar quantidade negativa ou fracionária | A API rejeita a entrada |
| Excluir um registro e reiniciar | O registro excluído não reaparece |
| Editar um ID inexistente | O sistema informa que o registro não foi encontrado |

## Prioridades para a próxima versão

- [ ] Testar os quatro métodos HTTP.
- [ ] Confirmar a ligação da interface com a API.
- [ ] Revisar o tratamento de erros.
- [ ] Documentar como o arquivo SQLite é criado.
- [ ] Manter as validações consistentes entre interface e servidor.

## Mensagem final

Henrique, você resolveu uma das principais limitações identificadas na etapa anterior: a produção agora possui uma estrutura de persistência.

Na apresentação final, procure explicar a diferença entre alterar um objeto em JavaScript e alterar uma linha no banco de dados.

O próximo passo é demonstrar que todas as operações disponíveis na interface utilizam efetivamente a API desenvolvida.
