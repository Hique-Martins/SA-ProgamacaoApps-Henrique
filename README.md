# 🍫 ChocoGestão

Sistema web de gerenciamento de produção para uma **fábrica de chocolate**.
Permite cadastrar, consultar, editar e excluir registros de produção, acompanhar indicadores em um painel e gerar relatórios por período.

Projeto da Situação de Aprendizagem nº 1 — *Da Ideia ao Código* (Técnico em Desenvolvimento de Sistemas, unidade curricular Programação de Aplicativos).

**Aluno:** Henrique Gabriel Martins · **Turma:** Rio Negrinho — Manhã

---

## O que a aplicação faz

- **Painel de controle:** mostra o total de produções cadastradas, o total de chocolates produzidos, a maior produção e a quantidade de tipos diferentes. Inclui um gráfico de produção por tipo de chocolate.
- **Cadastrar produção:** informa nome do chocolate, quantidade e data da produção.
- **Listar produções:** lista todos os registros, com busca por nome e opções de **editar** e **excluir**.
- **Relatório de produção:** filtra os registros por período (datas inicial e final no formato `DD/MM/AAAA`) e permite **exportar em PDF** (usa a função de impressão do navegador).
- **Persistência em banco de dados:** os dados ficam salvos em um arquivo SQLite, então não se perdem ao fechar o navegador ou reiniciar o servidor.

### Regras de validação (feitas no servidor)

- **Nome:** apenas letras e espaços, com no mínimo 4 letras.
- **Quantidade:** número inteiro maior que zero.
- **Data:** formato `AAAA-MM-DD`, e precisa ser uma data válida.
- **Duplicidade:** não é permitido cadastrar dois chocolates com o mesmo nome (sem diferenciar maiúsculas de minúsculas).
- Editar ou excluir um ID inexistente retorna erro `404`.

---

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Backend | Python 3 (`http.server`, `sqlite3`, `json`) |
| Banco de dados | SQLite |
| Interface | HTML, CSS e JavaScript puro |

---

## O que é necessário para executar

- **Python 3.8 ou superior.**
- Um navegador moderno (Chrome, Edge, Firefox etc.).

Não é preciso instalar nenhuma dependência: o projeto usa **somente a biblioteca padrão do Python**, e não há `requirements.txt`, Flask nem Node.js.

> A fonte do `teste.html` (Google Fonts) exige internet, mas esse arquivo é um protótipo à parte e não é necessário para o sistema funcionar.

---

## Como executar

1. Abra um terminal na pasta do projeto.
2. Entre na pasta `codigo`:

   ```bash
   cd codigo
   ```

3. Inicie o servidor:

   ```bash
   python app.py
   ```

   (no Linux/macOS, se necessário, use `python3 app.py`)

4. Acesse no navegador:

   ```
   http://127.0.0.1:5000
   ```

5. Para encerrar o servidor, pressione `Ctrl + C` no terminal.

Ao iniciar, o programa cria automaticamente o arquivo `chocogestao.db` e a tabela `producoes`, caso ainda não existam. Se a tabela for antiga e não tiver a coluna `data_producao`, ela é adicionada sem apagar os registros existentes.

> **Observação:** o `.gitignore` ignora arquivos `*.db`, então o banco **não é enviado ao repositório**. Quem clonar o projeto começa com o banco vazio, criado na primeira execução.

---

## Estrutura do projeto

```text
.
├── README.md
├── Comentários.md             # devolutiva do professor (B4)
├── codigo/
│   ├── app.py                 # servidor HTTP + API REST + acesso ao SQLite
│   └── chocogestao.db         # banco SQLite (gerado automaticamente)
├── interface/
│   ├── index.html             # telas do sistema
│   ├── style.css              # estilos
│   ├── script.js              # lógica da interface e chamadas à API
│   └── teste.html             # protótipo visual separado (usa localStorage, não a API)
├── banco_de_dados/
│   ├── crud.sql               # criação da tabela producoes
│   └── estrutura.sql          # (vazio)
├── documentos/
│   └── SA_INTEGRAL.md         # enunciado da Situação de Aprendizagem
└── .gitignore
```

---

## Banco de dados

Tabela **`producoes`**:

| Coluna | Tipo | Descrição |
| --- | --- | --- |
| `id` | INTEGER, chave primária, autoincremento | Identificador do registro |
| `tipo` | TEXT, obrigatório | Nome do chocolate |
| `quantidade` | INTEGER, obrigatório | Quantidade produzida |
| `data_producao` | TEXT, obrigatório | Data da produção (`AAAA-MM-DD`) |

---

## API

O servidor atende a interface e expõe uma API REST em JSON:

| Método | Rota | Função | Respostas |
| --- | --- | --- | --- |
| `GET` | `/api/producoes` | Lista todas as produções | `200` |
| `POST` | `/api/producoes` | Cadastra uma produção | `201`, `400` |
| `PUT` | `/api/producoes/<id>` | Atualiza uma produção | `200`, `400`, `404` |
| `DELETE` | `/api/producoes/<id>` | Exclui uma produção | `200`, `400`, `404` |

Exemplo de corpo para `POST` e `PUT`:

```json
{
  "tipo": "Chocolate ao leite",
  "quantidade": 50,
  "data_producao": "2026-12-04"
}
```

No `PUT`, se `data_producao` não for enviada, a data já cadastrada é mantida.

---

## Observações

- O servidor escuta apenas em `127.0.0.1` (acesso local), na porta **5000**. Se essa porta estiver ocupada, altere o valor no final do `app.py`.
- Projeto de uso acadêmico, sem autenticação. Não é indicado para uso em produção.


## Atualizações de segurança e validação

- O banco mantém um catálogo de chocolates na tabela `chocolates` e os registros de cada fabricação na tabela `producoes`.
- O mesmo tipo de chocolate pode aparecer em várias produções e datas.
- A inicialização do `app.py` migra os registros antigos para o catálogo sem apagar o histórico.
- O servidor valida os dados novamente, mesmo que o navegador seja contornado: nome de 3 a 60 caracteres, quantidade entre 1 e 1.000.000 e data não futura.
- Erros de JSON inválido recebem resposta HTTP 400; erros do SQLite recebem resposta HTTP 500.
- O endpoint `GET /api/producoes/ID` permite consultar um registro específico.
- O CSS do gráfico e da impressão está centralizado em `interface/style.css`.

## Executar os testes

No terminal, entre na pasta `codigo` e execute:

```powershell
python -m unittest -v
```

## Iniciar o sistema

Ainda na pasta `codigo`:

```powershell
python app.py
```

Depois, acesse `http://127.0.0.1:5000`. Para desligar o servidor, volte ao terminal e pressione `Ctrl + C`.

## Observação sobre evolução futura

A navegação entre telas e a divisão do JavaScript em módulos ainda podem ser aprimoradas em uma próxima etapa. O botão de encerramento da interface informa como parar o servidor, pois a página do navegador não encerra o processo Python.
