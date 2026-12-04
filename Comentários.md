
# Devolutiva – Atividade 04 | Produto Final

**Aluno:** Henrique Gabriel Martins  
**Projeto:** ChocoGestão  
**Colega responsável pela avaliação em dupla:** Ewaldo da Silva Ritzmann Neto

## Evolução do projeto

Henrique, o ChocoGestão apresentou uma evolução significativa nesta etapa final, principalmente após a análise realizada pelo seu colega Ewaldo.

Um dos principais avanços foi a reorganização do banco de dados. Anteriormente, o sistema impedia o cadastro de diferentes produções de um mesmo chocolate, comprometendo a finalidade dos relatórios. A separação entre o catálogo de chocolates e os registros de produção demonstrou uma compreensão mais adequada da necessidade real do sistema.

Também foram identificadas melhorias importantes no tratamento de erros, na validação das informações e na organização das operações realizadas pela API.

## Pontos positivos

- Implementação das operações CRUD integradas ao SQLite.
- Separação entre o catálogo de chocolates e os registros de produção.
- Utilização de chaves estrangeiras e consultas SQL parametrizadas.
- Tratamento de requisições inválidas e exceções relacionadas ao banco de dados.
- Correção das limitações relacionadas aos nomes dos chocolates, datas futuras e quantidades.
- Implementação de seis testes automatizados utilizando a biblioteca unittest.
- Utilização de um banco de dados temporário durante os testes.
- Documentação das tecnologias utilizadas e dos procedimentos de execução do sistema.
- Aproveitamento das sugestões apresentadas durante a avaliação em dupla.

## Pontos que precisam ser aprimorados

### Testes unitários

Embora tenham sido implementados testes automatizados, é necessário ampliar sua cobertura para contemplar todas as operações CRUD, especialmente consulta, edição e exclusão de registros.

Também é importante registrar os resultados obtidos após a execução dos testes, demonstrando quais funcionalidades foram validadas e quais problemas ainda permanecem.

O comando indicado na documentação para execução dos testes deve ser revisado, considerando o nome do arquivo testes.py.

### Organização e documentação

A documentação precisa acompanhar as alterações realizadas no sistema. Algumas informações do README ainda descrevem regras de validação e estruturas anteriores às últimas correções.

Recomenda-se também dividir o JavaScript em módulos menores, facilitando a manutenção e a evolução da aplicação.

### Estabilidade e rastreabilidade

A aplicação apresenta melhorias no tratamento de exceções. Entretanto, ainda é necessário documentar evidências da execução dos testes e validar o comportamento integrado entre interface, API e banco de dados.

## Avaliação em dupla

A análise apresentada no arquivo Ajustes.md contribuiu diretamente para a evolução do projeto.

Diversos problemas identificados foram tratados na versão final, demonstrando capacidade de interpretar uma revisão técnica e transformar sugestões em melhorias concretas.

É importante manter essa prática durante o desenvolvimento de software, utilizando uma comunicação profissional, objetiva e respeitosa nas revisões de código e nas mensagens de commit.

## Considerações finais

O ChocoGestão apresenta uma proposta coerente com o cenário de uma fábrica de chocolates e demonstra evolução nas capacidades de programação, integração com banco de dados e validação de informações.

O principal desafio nesta etapa não está mais na implementação das funcionalidades básicas, mas na comprovação da qualidade do produto por meio de testes abrangentes, documentação atualizada e evidências de funcionamento.

Continue desenvolvendo essa preocupação com a qualidade do software, buscando não apenas implementar funcionalidades, mas também demonstrar que elas funcionam corretamente em diferentes situações de uso.
