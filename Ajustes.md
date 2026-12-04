# Ajustes — ChocoGestão

Análise do projeto **ChocoGestão** (fábrica de chocolate) com críticas e ideias de melhoria.
Li o código completo (`app.py`, `index.html`, `script.js`, `style.css`) e rodei o servidor para testar a API com entradas inválidas. O que está descrito abaixo como problema foi observado no código ou no teste.

---

## O que já está bom

- **Separação clara** entre servidor (`app.py`), interface e banco, com SQLite funcionando de verdade.
- **CRUD completo** nos quatro métodos HTTP, com consultas parametrizadas (`?`), o que protege contra SQL injection.
- **Validação no servidor**, e não só no navegador, com status HTTP coerentes (`201`, `400`, `404`).
- **Interface segura contra XSS:** o `script.js` usa `textContent` em vez de `innerHTML` para mostrar dados digitados.
- **Painel com indicadores e gráfico** feitos sem biblioteca externa, busca sem acento/maiúscula, máscara de data e exportação para PDF.
- Os pontos da devolutiva sobre `404` para ID inexistente e validação própria já foram resolvidos.

---

## 🔴 Prioridade alta — problemas que afetam o funcionamento

### 1. A regra de "chocolate único" impede o uso real do sistema

Hoje não dá para cadastrar o mesmo chocolate duas vezes. No teste, cadastrei "Chocolate ao leite" em 01/12 e a tentativa de registrar outra produção do mesmo chocolate em 02/12 foi recusada com *"Esse chocolate já está cadastrado"*.

Isso contradiz o próprio sistema: ele tem **data de produção** e **relatório por período**, mas cada chocolate só pode ter **um registro**. Na prática, o relatório por período nunca mostra a produção diária de um mesmo produto, e o gráfico "por tipo" fica com uma barra por registro.

**Ideia:** separar em duas tabelas (o que também atende ao "banco normalizado" pedido na SA):

```sql
CREATE TABLE chocolates (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL UNIQUE COLLATE NOCASE
);

CREATE TABLE producoes (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    chocolate_id  INTEGER NOT NULL REFERENCES chocolates(id),
    quantidade    INTEGER NOT NULL CHECK (quantidade > 0),
    data_producao TEXT NOT NULL
);
```

Assim o nome é único na tabela `chocolates`, e cada produção diária fica registrada na tabela `producoes`. Na tela de cadastro, o nome vira uma lista para escolher, com opção de criar um chocolate novo.

### 2. Um corpo de requisição inesperado derruba a resposta da API

Enviando `[]` (uma lista JSON) no `POST`, o servidor gerou `AttributeError: 'list' object has no attribute 'get'`, **não respondeu nada** e a conexão foi encerrada. O `try/except` só captura `ValueError` e `JSONDecodeError`.

**Ideia:** conferir `isinstance(dados, dict)` logo após ler o JSON e devolver `400`. Acrescentar também um `except Exception` final que responda `500` com mensagem genérica, para o cliente nunca ficar sem resposta.

### 3. Erros do SQLite e conexões que podem ficar abertas

Se algo falhar entre `conectar_banco()` e `conexao.close()` (por exemplo, `sqlite3.Error`), a conexão não é fechada e o usuário não recebe mensagem. A devolutiva já alertou sobre isso e ainda está pendente.

**Ideia:** usar `try/finally` ou `contextlib.closing(...)` em todas as rotas, tratar `sqlite3.Error` e devolver `500`. Uma função auxiliar `executar(sql, params)` reduz muito a repetição.

### 4. Duplicidade sem proteção no banco

A checagem de nome repetido é feita em Python antes do `INSERT`. Duas requisições simultâneas podem passar juntas pela verificação (o servidor é multithread). Além disso, "Chocolate ao leite" e "Chocolate  ao leite" (dois espaços) foram aceitos como diferentes no teste.

**Ideia:** `UNIQUE` no banco (item 1) e normalização do nome antes de salvar (remover espaços duplicados, por exemplo `" ".join(tipo.split())`).

---

## 🟠 Prioridade média — validação e experiência de uso

### 5. Nome do chocolate muito restrito

A validação aceita só letras e espaços. Nomes comuns de chocolate são rejeitados, como **"Chocolate 70%"**, **"Bombom 2 em 1"** ou **"Barra 80g"** (testei o primeiro e deu erro).

**Ideia:** permitir números e alguns símbolos (`% - ' ,`), mantendo tamanho mínimo e máximo (por exemplo, 3 a 60 caracteres).

### 6. Datas e quantidades sem limites

- Aceita data futura: o próprio banco enviado tem um registro de **2067** e o teste com **2099** foi aceito.
- Aceita quantidade absurda: `99999999999` foi cadastrada com sucesso.

**Ideia:** rejeitar datas depois de hoje e definir um teto de quantidade (por exemplo, 1.000.000), nos dois lados (servidor e formulário).

### 7. Edição e exclusão com `prompt()`, `alert()` e `confirm()`

Para editar, o usuário passa por **três caixas de diálogo seguidas** (nome, quantidade, data). Isso é desconfortável, não valida a data e quebra o visual do sistema.

**Ideia:**
- Abrir a edição no mesmo formulário de cadastro (preenchido) ou em um painel/`<dialog>`.
- Trocar os `alert()` por mensagens na tela (verde para sucesso, vermelho para erro).
- Usar um `<dialog>` de confirmação para excluir.

### 8. Formatos de data inconsistentes

O cadastro usa seletor de data, o relatório pede `DD/MM/AAAA` digitado, e a edição pede `AAAA-MM-DD` num `prompt`. O mesmo usuário vê três formatos diferentes.

**Ideia:** usar `<input type="date">` também no relatório e na edição, e exibir sempre `DD/MM/AAAA` nas listas.

### 9. Navegação por botões de rádio escondidos

As telas trocam com `input[type=radio]` com `display: none`. Isso funciona com o mouse, mas **não é acessível por teclado** (os rádios escondidos não recebem foco, então não dá para navegar com Tab/Enter), o botão "voltar" do navegador não funciona entre as telas e não há como abrir direto uma tela por link.

**Ideia:** usar botões reais e mostrar/esconder as seções com JavaScript (classe `ativa`), ou usar links `#cadastro`, `#listagem`, etc. com `:target`.

### 10. O botão "Sair" não sai

"Sair" só mostra a tela "Sistema encerrado" — o servidor continua rodando e qualquer pessoa pode voltar ao painel. Sem login, o botão não tem função real.

**Ideia:** remover o botão ou, se quiser manter, implementar login simples (veja "Ideias de funcionalidades").

---

## 🟡 Prioridade baixa — organização e qualidade do código

### 11. CSS dentro do JavaScript

`script.js` cria `<style>` por código (`estiloGrafico` e `estiloImpressao`). Esse CSS deve ficar em `style.css`, junto do restante, com uma seção `@media print`.

### 12. Arquivo JavaScript grande demais

São mais de **970 linhas** em um único `script.js`, misturando máscara de data, painel, gráfico, lista, relatório e impressão.

**Ideia:** dividir em módulos (`api.js`, `painel.js`, `lista.js`, `relatorio.js`, `datas.js`) com `<script type="module">`. Há também código repetido: a função que monta o cartão de produção aparece na lista e no relatório com pequenas diferenças.

### 13. Rotas da API e respostas

- `GET /api/producoes/1` devolve uma página HTML de erro 404, enquanto o resto da API fala JSON. Vale padronizar o erro em JSON.
- Faltam rotas úteis, como buscar um registro por ID.
- Um `PUT` e um `POST` repetem quase o mesmo código; dá para extrair funções (`buscar_por_id`, `nome_duplicado`).

### 14. Banco e arquivos do repositório

- O esquema da tabela está **duplicado**: em `app.py` e em `banco_de_dados/crud.sql`, e o `estrutura.sql` está vazio. Deixe o `estrutura.sql` como fonte oficial (e faça o `app.py` ler esse arquivo) e use o `crud.sql` para exemplos de `INSERT/SELECT/UPDATE/DELETE`.
- O `teste.html` (19 KB, com `localStorage`) e o `README2.md` (vazio) parecem restos de versões antigas. Remova ou documente.
- A devolutiva menciona documentar como o SQLite é criado. O README novo cobre isso.

### 15. Testes

A SA pede testes unitários (CT10) e não há nenhum arquivo de teste. Os testes manuais recomendados na devolutiva podem virar `unittest`: validar produção, criar/editar/excluir e rejeitar entradas inválidas (inclusive o caso do `[]` do item 2).

---

## 💡 Ideias de funcionalidades

Em ordem de dificuldade, da mais simples para a mais completa:

1. **Ordenação e filtros na lista** — por nome, quantidade ou data, e filtro por período na própria listagem.
2. **Paginação** da lista quando houver muitos registros.
3. **Gráfico por data** (produção dos últimos 7 ou 30 dias, ou por mês), além do gráfico por tipo.
4. **Exportar CSV** do relatório, junto com o PDF.
5. **Metas de produção** por chocolate, com aviso no painel quando a meta do mês não for atingida.
6. **Lote e validade** em cada produção (número do lote, data de validade).
7. **Receitas e estoque de ingredientes** (cacau, açúcar, leite): ao registrar uma produção, o sistema desconta os ingredientes e avisa quando o estoque está baixo. É a extensão mais natural para uma fábrica.
8. **Login simples** (usuário e senha com hash) e perfis (operador e gerente).
9. **Histórico de alterações** (quem editou ou excluiu e quando), útil para rastreabilidade (CT8).
10. **Tema escuro** — o CSS fixa `color-scheme: only light`, então hoje não há suporte.

---

## Plano sugerido (ordem de trabalho)

| Etapa | O que fazer | Esforço |
| --- | --- | --- |
| 1 | Corrigir o travamento com corpo inválido, tratar `sqlite3.Error` e fechar conexões (itens 2 e 3) | Baixo |
| 2 | Revisar validações: nome com números, limite de data e quantidade (itens 5 e 6) | Baixo |
| 3 | Separar `chocolates` e `producoes`, com `UNIQUE` e chave estrangeira (itens 1 e 4) | Médio |
| 4 | Trocar `prompt/alert/confirm` por formulário de edição e mensagens na tela (itens 7 e 8) | Médio |
| 5 | Navegação acessível por teclado (item 9) | Médio |
| 6 | Organizar arquivos, mover CSS e criar testes (itens 11 a 15) | Médio |
| 7 | Escolher 1 ou 2 funcionalidades da lista de ideias | Variável |

Se for apresentar o projeto, os itens **1, 2 e 3** são os que mais valem a pena, porque mostram que o banco está bem modelado e que a API não quebra com entradas inesperadas.
