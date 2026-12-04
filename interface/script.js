
const formulario = document.getElementById("formulario");
const lista = document.getElementById("lista-producoes");
const campoBusca = document.getElementById("busca-producao");
const campoData = document.getElementById("data-producao");

const formularioRelatorio = document.getElementById("formulario-relatorio");
const resultadoRelatorio = document.getElementById("resultado-relatorio");

const campoDataInicial = document.getElementById("data-inicial");
const campoDataFinal = document.getElementById("data-final");
const botaoPDF = document.getElementById("exportar-pdf");

const graficoProducao = document.getElementById("grafico-producao");

let producoesAtuais = [];


// =====================================
// DATA ATUAL
// =====================================

function obterDataAtual() {

    const hoje = new Date();

    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");

    return ano + "-" + mes + "-" + dia;

}

campoData.value = obterDataAtual();
campoData.max = obterDataAtual();


// =====================================
// MÁSCARA DD/MM/AAAA
// =====================================

function aplicarMascaraData(campo) {

    campo.addEventListener("input", function() {

        const posicaoCursor = campo.selectionStart;
        const valorAntes = campo.value.substring(0, posicaoCursor);
        const digitosAntes = valorAntes.replace(/\D/g, "").length;

        const digitos = campo.value.replace(/\D/g, "").slice(0, 8);

        let dataFormatada = "";

        if (digitos.length > 0) {
            dataFormatada = digitos.slice(0, 2);
        }

        if (digitos.length > 2) {
            dataFormatada += "/" + digitos.slice(2, 4);
        }

        if (digitos.length > 4) {
            dataFormatada += "/" + digitos.slice(4, 8);
        }

        campo.value = dataFormatada;

        let novaPosicao = 0;
        let quantidadeDigitos = 0;

        while (
            novaPosicao < dataFormatada.length &&
            quantidadeDigitos < digitosAntes
        ) {

            if (/\d/.test(dataFormatada[novaPosicao])) {
                quantidadeDigitos++;
            }

            novaPosicao++;

        }

        if (digitosAntes > 0 && digitosAntes < 8) {

            if (dataFormatada[novaPosicao] === "/") {
                novaPosicao++;
            }

        }

        campo.setSelectionRange(novaPosicao, novaPosicao);

    });

}

aplicarMascaraData(campoDataInicial);
aplicarMascaraData(campoDataFinal);


// =====================================
// CONVERTER DATA PARA O BANCO
// =====================================

function converterDataParaISO(dataTexto) {

    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dataTexto)) {
        return null;
    }

    const partes = dataTexto.split("/");

    const dia = Number(partes[0]);
    const mes = Number(partes[1]);
    const ano = Number(partes[2]);

    const data = new Date(ano, mes - 1, dia);

    if (
        data.getFullYear() !== ano ||
        data.getMonth() !== mes - 1 ||
        data.getDate() !== dia
    ) {
        return null;
    }

    return ano + "-" +
        String(mes).padStart(2, "0") + "-" +
        String(dia).padStart(2, "0");

}


// =====================================
// FORMATAR DATA
// =====================================

function formatarData(data) {

    if (!data) {
        return "Data não informada";
    }

    const partes = data.split("-");

    if (partes.length !== 3) {
        return "Data não informada";
    }

    return partes[2] + "/" + partes[1] + "/" + partes[0];

}


// =====================================
// ATUALIZAR PAINEL
// =====================================

function atualizarPainel(producoes) {

    const totalRegistros = document.getElementById("total-registros");
    const totalChocolates = document.getElementById("total-chocolates");
    const maiorProducao = document.getElementById("maior-producao");
    const tiposChocolate = document.getElementById("tipos-chocolate");

    totalRegistros.textContent = producoes.length;

    let soma = 0;

    producoes.forEach(function(producao) {
        soma += Number(producao.quantidade);
    });

    totalChocolates.textContent = soma.toLocaleString("pt-BR");

    if (producoes.length === 0) {

        maiorProducao.textContent = "—";

    } else {

        let maior = producoes[0];

        producoes.forEach(function(producao) {

            if (Number(producao.quantidade) > Number(maior.quantidade)) {
                maior = producao;
            }

        });

        maiorProducao.textContent =
            maior.tipo + " (" + maior.quantidade + ")";

    }

    const tipos = new Set();

    producoes.forEach(function(producao) {
        tipos.add(producao.tipo.trim().toLowerCase());
    });

    tiposChocolate.textContent = tipos.size;

    // Atualiza o gráfico junto com os indicadores
    atualizarGrafico(producoes);

}


// =====================================
// GRÁFICO DE PRODUÇÃO
// =====================================

function atualizarGrafico(producoes) {

    graficoProducao.innerHTML = "";

    if (producoes.length === 0) {

        const mensagem = document.createElement("p");

        mensagem.className = "grafico-vazio";
        mensagem.textContent =
            "Nenhuma produção cadastrada para exibir no gráfico.";

        graficoProducao.appendChild(mensagem);

        return;

    }

    // Agrupa as quantidades pelo nome do chocolate
    const totaisPorTipo = {};

    producoes.forEach(function(producao) {

        const nome = producao.tipo.trim();
        const chave = nome.toLowerCase();

        if (!totaisPorTipo[chave]) {

            totaisPorTipo[chave] = {
                nome: nome,
                quantidade: 0
            };

        }

        totaisPorTipo[chave].quantidade += Number(producao.quantidade);

    });

    // Transforma os dados em uma lista
    const dadosGrafico = Object.values(totaisPorTipo);

    // Organiza do maior para o menor
    dadosGrafico.sort(function(a, b) {
        return b.quantidade - a.quantidade;
    });

    // Descobre a maior quantidade para calcular as barras
    const maiorQuantidade = Math.max(
        ...dadosGrafico.map(function(item) {
            return item.quantidade;
        })
    );

    dadosGrafico.forEach(function(item) {

        const linha = document.createElement("div");
        linha.className = "grafico-item";

        const cabecalho = document.createElement("div");
        cabecalho.className = "grafico-cabecalho";

        const nome = document.createElement("span");
        nome.textContent = item.nome;

        const quantidade = document.createElement("span");
        quantidade.textContent =
            item.quantidade.toLocaleString("pt-BR") + " unidades";

        cabecalho.appendChild(nome);
        cabecalho.appendChild(quantidade);

        const fundo = document.createElement("div");
        fundo.className = "grafico-barra-fundo";

        const barra = document.createElement("div");
        barra.className = "grafico-barra";

        const porcentagem =
            (item.quantidade / maiorQuantidade) * 100;

        barra.style.width = porcentagem + "%";

        fundo.appendChild(barra);

        linha.appendChild(cabecalho);
        linha.appendChild(fundo);

        graficoProducao.appendChild(linha);

    });

}


// =====================================
// NORMALIZAR TEXTO
// =====================================

function normalizarTexto(texto) {

    return texto
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

}


// =====================================
// EDIÇÃO EM JANELA DO SISTEMA
// =====================================

function abrirEdicao(producao) {
    let dialogo = document.getElementById("dialogo-edicao");

    if (!dialogo) {
        dialogo = document.createElement("dialog");
        dialogo.id = "dialogo-edicao";
        dialogo.className = "dialogo-sistema";
        dialogo.innerHTML = `
            <form id="formulario-edicao" method="dialog">
                <h2>Editar produção</h2>
                <label for="edicao-tipo">Nome do chocolate</label>
                <input id="edicao-tipo" type="text" minlength="3" maxlength="60" required>
                <label for="edicao-quantidade">Quantidade produzida</label>
                <input id="edicao-quantidade" type="number" min="1" max="1000000" step="1" required>
                <label for="edicao-data">Data da produção</label>
                <input id="edicao-data" type="date" required>
                <p id="erro-edicao" class="erro-formulario" aria-live="polite"></p>
                <div class="acoes-dialogo">
                    <button type="button" id="cancelar-edicao">Cancelar</button>
                    <button type="submit">Salvar alterações</button>
                </div>
            </form>`;
        document.body.appendChild(dialogo);
        dialogo.querySelector("#cancelar-edicao").addEventListener("click", () => dialogo.close());
    }

    const form = dialogo.querySelector("#formulario-edicao");
    const nome = dialogo.querySelector("#edicao-tipo");
    const quantidade = dialogo.querySelector("#edicao-quantidade");
    const data = dialogo.querySelector("#edicao-data");
    const erro = dialogo.querySelector("#erro-edicao");

    nome.value = producao.tipo;
    quantidade.value = producao.quantidade;
    data.value = producao.data_producao || obterDataAtual();
    data.max = obterDataAtual();
    erro.textContent = "";

    form.onsubmit = async function(event) {
        event.preventDefault();
        const nomeLimpo = nome.value.trim().replace(/\s+/g, " ");
        const qtd = Number(quantidade.value);

        if (nomeLimpo.length < 3 || nomeLimpo.length > 60 || !/[A-Za-zÀ-ÿ]/.test(nomeLimpo)) {
            erro.textContent = "Use um nome de 3 a 60 caracteres.";
            return;
        }
        if (!Number.isInteger(qtd) || qtd < 1 || qtd > 1000000) {
            erro.textContent = "A quantidade deve estar entre 1 e 1.000.000.";
            return;
        }
        if (!data.value || data.value > obterDataAtual()) {
            erro.textContent = "Informe uma data válida que não seja futura.";
            return;
        }

        try {
            const resposta = await fetch("/api/producoes/" + producao.id, {
                method: "PUT",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({
                    tipo: nomeLimpo,
                    quantidade: qtd,
                    data_producao: data.value
                })
            });
            const resultado = await resposta.json();
            if (!resposta.ok) {
                erro.textContent = resultado.erro || "Não foi possível editar.";
                return;
            }
            dialogo.close();
            notificar(resultado.mensagem || "Produção atualizada!");
            await mostrarProducoes();
        } catch (falha) {
            erro.textContent = "Falha de comunicação com o servidor.";
            console.error(falha);
        }
    };

    if (typeof dialogo.showModal === "function") dialogo.showModal();
    else dialogo.setAttribute("open", "");
}


// Confirmação de exclusão usando uma janela do próprio sistema.
function perguntarConfirmacao(mensagem) {
    return new Promise(function(resolve) {
        let dialogo = document.getElementById("dialogo-confirmacao");
        if (!dialogo) {
            dialogo = document.createElement("dialog");
            dialogo.id = "dialogo-confirmacao";
            dialogo.className = "dialogo-sistema";
            dialogo.innerHTML = `
                <form method="dialog">
                    <h2>Confirmar exclusão</h2>
                    <p id="texto-confirmacao"></p>
                    <div class="acoes-dialogo">
                        <button value="nao">Cancelar</button>
                        <button value="sim">Excluir</button>
                    </div>
                </form>`;
            document.body.appendChild(dialogo);
        }
        dialogo.onclose = function() {
            resolve(dialogo.returnValue === "sim");
        };
        dialogo.querySelector("#texto-confirmacao").textContent = mensagem;
        if (typeof dialogo.showModal === "function") dialogo.showModal();
        else dialogo.setAttribute("open", "");
    });
}


// Mensagens dentro da página, sem caixas notificar().
function notificar(mensagem, tipo = "sucesso") {
    let area = document.getElementById("notificacoes");
    if (!area) {
        area = document.createElement("div");
        area.id = "notificacoes";
        area.setAttribute("role", "status");
        area.setAttribute("aria-live", "polite");
        document.body.appendChild(area);
    }
    area.textContent = mensagem;
    area.className = "notificacao " + tipo;
    area.classList.add("visivel");
    clearTimeout(area._temporizador);
    area._temporizador = setTimeout(() => area.classList.remove("visivel"), 3500);
}


// =====================================
// MOSTRAR PRODUÇÕES
// =====================================

function mostrarLista(filtradas) {

    lista.innerHTML = "";

    if (producoesAtuais.length === 0) {

        lista.innerHTML = "<p>Nenhuma produção cadastrada.</p>";
        return;

    }

    const total = document.createElement("div");
    total.className = "total-producoes";

    const textoTotal = document.createElement("p");

    textoTotal.textContent =
        "Exibindo " + filtradas.length +
        " de " + producoesAtuais.length +
        " produções";

    total.appendChild(textoTotal);
    lista.appendChild(total);

    if (filtradas.length === 0) {

        const mensagem = document.createElement("p");

        mensagem.textContent =
            "Nenhum chocolate encontrado na pesquisa.";

        lista.appendChild(mensagem);
        return;

    }

    filtradas.forEach(function(producao) {

        const item = document.createElement("div");
        item.className = "item-producao";

        const id = document.createElement("p");
        id.textContent = "ID: " + producao.id;

        const nome = document.createElement("p");
        nome.textContent = "Chocolate: " + producao.tipo;

        const quantidade = document.createElement("p");
        quantidade.textContent =
            "Quantidade: " + producao.quantidade;

        const data = document.createElement("p");
        data.textContent =
            "Data da produção: " + formatarData(producao.data_producao);


        // EDITAR: abre um formulário no próprio sistema, sem prompts.
        const editar = document.createElement("button");
        editar.textContent = "Editar";
        editar.type = "button";
        editar.addEventListener("click", function() {
            abrirEdicao(producao);
        });

        // EXCLUIR
        const excluir = document.createElement("button");

        excluir.textContent = "Excluir";
        excluir.type = "button";

        excluir.addEventListener("click", async function() {

            const confirmar = await perguntarConfirmacao(
                "Deseja realmente excluir esta produção?"
            );

            if (!confirmar) return;

            try {

                const resposta = await fetch(
                    "/api/producoes/" + producao.id,
                    {
                        method: "DELETE"
                    }
                );

                const resultado = await resposta.json();

                notificar(resultado.mensagem || resultado.erro);

                if (resposta.ok) {
                    await mostrarProducoes();
                }

            } catch (erro) {

                notificar("Não foi possível excluir a produção.");
                console.error(erro);

            }

        });

        item.appendChild(id);
        item.appendChild(nome);
        item.appendChild(quantidade);
        item.appendChild(data);
        item.appendChild(editar);
        item.appendChild(excluir);

        lista.appendChild(item);

    });

}


// =====================================
// PESQUISAR PRODUÇÕES
// =====================================

function pesquisarProducoes() {

    const termo = normalizarTexto(campoBusca.value);

    const filtradas = producoesAtuais.filter(function(producao) {

        const nome = normalizarTexto(producao.tipo);

        return nome.includes(termo);

    });

    mostrarLista(filtradas);

}

campoBusca.addEventListener("input", pesquisarProducoes);


// =====================================
// BUSCAR PRODUÇÕES NO BANCO
// =====================================

async function mostrarProducoes() {

    try {

        const resposta = await fetch("/api/producoes");
        const producoes = await resposta.json();

        if (!resposta.ok) {

            lista.innerHTML = "<p>Erro ao carregar produções.</p>";
            return;

        }

        producoesAtuais = producoes;

        atualizarPainel(producoesAtuais);

        pesquisarProducoes();

    } catch (erro) {

        lista.innerHTML =
            "<p>Não foi possível carregar as produções.</p>";

        console.error(erro);

        notificar("Não foi possível carregar as produções.");

    }

}


// =====================================
// CADASTRAR PRODUÇÃO
// =====================================

formulario.addEventListener("submit", async function(event) {

    event.preventDefault();

    const tipo = document.getElementById("tipo").value.trim();

    const quantidade = Number(
        document.getElementById("quantidade").value
    );

    const dataProducao = campoData.value;
    const nomeNormalizado = tipo.replace(/\s+/g, " ");

    if (nomeNormalizado.length < 3 || nomeNormalizado.length > 60 || !/[A-Za-zÀ-ÿ]/.test(nomeNormalizado)) {
        notificar("Informe um nome de chocolate entre 3 e 60 caracteres.", "erro");
        return;
    }

    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 1000000) {
        notificar("A quantidade deve estar entre 1 e 1.000.000.", "erro");
        return;
    }

    if (!dataProducao || dataProducao > obterDataAtual()) {

        notificar("Selecione a data da produção.");
        return;

    }

    try {

        const resposta = await fetch("/api/producoes", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                tipo: nomeNormalizado,
                quantidade: quantidade,
                data_producao: dataProducao
            })

        });

        const resultado = await resposta.json();

        if (!resposta.ok) {

            notificar(resultado.erro);
            return;

        }

        notificar(resultado.mensagem);

        formulario.reset();

        campoData.value = obterDataAtual();

        await mostrarProducoes();

        document.getElementById("inicio").checked = true;

    } catch (erro) {

        notificar("Não foi possível cadastrar a produção.");

        console.error(erro);

    }

});


// =====================================
// GERAR RELATÓRIO
// =====================================

formularioRelatorio.addEventListener("submit", function(event) {

    event.preventDefault();

    const dataInicial = converterDataParaISO(campoDataInicial.value);
    const dataFinal = converterDataParaISO(campoDataFinal.value);

    if (!dataInicial || !dataFinal) {

        notificar("Informe datas válidas no formato DD/MM/AAAA.");
        return;

    }

    if (dataInicial > obterDataAtual() || dataFinal > obterDataAtual()) {
        notificar("O relatório não pode usar datas futuras.", "erro");
        return;
    }

    if (dataInicial > dataFinal) {

        notificar("A data inicial não pode ser maior que a data final.");
        return;

    }

    const producoesFiltradas = producoesAtuais.filter(function(producao) {

        if (!producao.data_producao) {
            return false;
        }

        return (
            producao.data_producao >= dataInicial &&
            producao.data_producao <= dataFinal
        );

    });

    mostrarRelatorio(producoesFiltradas, dataInicial, dataFinal);

});


// =====================================
// MOSTRAR RELATÓRIO
// =====================================

function mostrarRelatorio(producoes, dataInicial, dataFinal) {

    resultadoRelatorio.innerHTML = "";

    let soma = 0;

    producoes.forEach(function(producao) {
        soma += Number(producao.quantidade);
    });

    let maior = null;

    producoes.forEach(function(producao) {

        if (
            maior === null ||
            Number(producao.quantidade) > Number(maior.quantidade)
        ) {
            maior = producao;
        }

    });

    const periodo = document.createElement("p");
    periodo.className = "periodo-relatorio";

    periodo.textContent =
        "Período: " + formatarData(dataInicial) +
        " até " + formatarData(dataFinal);

    resultadoRelatorio.appendChild(periodo);


    const indicadores = document.createElement("div");
    indicadores.className = "indicadores-relatorio";

    const cartoes = [

        {
            icone: "🍫",
            valor: soma.toLocaleString("pt-BR"),
            descricao: "Chocolates produzidos"
        },

        {
            icone: "📋",
            valor: producoes.length,
            descricao: "Registros encontrados"
        },

        {
            icone: "🏆",
            valor: maior ? maior.tipo : "—",
            descricao: "Maior produção"
        }

    ];

    cartoes.forEach(function(dado) {

        const cartao = document.createElement("div");
        cartao.className = "cartao-indicador";

        const icone = document.createElement("span");
        icone.className = "icone-indicador";
        icone.textContent = dado.icone;

        const valor = document.createElement("h3");
        valor.textContent = dado.valor;

        const descricao = document.createElement("p");
        descricao.textContent = dado.descricao;

        cartao.appendChild(icone);
        cartao.appendChild(valor);
        cartao.appendChild(descricao);

        indicadores.appendChild(cartao);

    });

    resultadoRelatorio.appendChild(indicadores);


    const titulo = document.createElement("h3");
    titulo.className = "titulo-historico";
    titulo.textContent = "Histórico do período";

    resultadoRelatorio.appendChild(titulo);

    if (producoes.length === 0) {

        const mensagem = document.createElement("p");
        mensagem.className = "mensagem-relatorio";

        mensagem.textContent =
            "Nenhuma produção encontrada neste período.";

        resultadoRelatorio.appendChild(mensagem);
        return;

    }

    producoes.forEach(function(producao) {

        const item = document.createElement("div");
        item.className = "item-producao";

        const id = document.createElement("p");
        id.textContent = "ID: " + producao.id;

        const nome = document.createElement("p");
        nome.textContent = "Chocolate: " + producao.tipo;

        const quantidade = document.createElement("p");
        quantidade.textContent =
            "Quantidade: " + producao.quantidade;

        const data = document.createElement("p");
        data.textContent =
            "Data da produção: " + formatarData(producao.data_producao);

        item.appendChild(id);
        item.appendChild(nome);
        item.appendChild(quantidade);
        item.appendChild(data);

        resultadoRelatorio.appendChild(item);

    });

}


// =====================================
// EXPORTAR RELATÓRIO EM PDF
// O estilo de impressão fica no arquivo style.css.
// =====================================

botaoPDF.addEventListener("click", function() {

    if (
        resultadoRelatorio.textContent.includes(
            "Selecione um período e clique em Gerar relatório."
        )
    ) {

        notificar("Primeiro, gere um relatório para exportar.");
        return;

    }

    window.print();

});


// =====================================
// CARREGAR AO ABRIR O SISTEMA
// =====================================

mostrarProducoes();
