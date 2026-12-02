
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
// ESTILO DO GRÁFICO
// =====================================

const estiloGrafico = document.createElement("style");

estiloGrafico.textContent = `

    .grafico-container {
        background: #fffaf3;
        border: 1px solid #e5d3bd;
        border-radius: 14px;
        padding: 22px;
        margin: 25px 0;
        text-align: left;
    }

    .grafico-container h2 {
        color: #603725;
        margin-bottom: 8px;
    }

    .grafico-item {
        margin: 20px 0;
    }

    .grafico-cabecalho {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 7px;
        color: #32180f;
        font-weight: bold;
    }

    .grafico-barra-fundo {
        width: 100%;
        height: 18px;
        background: #eadfd2;
        border-radius: 20px;
        overflow: hidden;
    }

    .grafico-barra {
        height: 100%;
        background: linear-gradient(90deg, #8b5638, #c18a5b);
        border-radius: 20px;
        transition: width 0.5s ease;
    }

    .grafico-vazio {
        color: #765d4c;
        text-align: center;
        padding: 20px 5px;
    }

    @media print {
        .grafico-container {
            break-inside: avoid;
        }
    }

`;

document.head.appendChild(estiloGrafico);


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


        // EDITAR
        const editar = document.createElement("button");

        editar.textContent = "Editar";
        editar.type = "button";

        editar.addEventListener("click", async function() {

            const novoTipo = prompt(
                "Novo nome do chocolate:",
                producao.tipo
            );

            if (novoTipo === null) return;

            const novaQuantidade = prompt(
                "Nova quantidade:",
                producao.quantidade
            );

            if (novaQuantidade === null) return;

            const novaData = prompt(
                "Nova data da produção (AAAA-MM-DD):",
                producao.data_producao || obterDataAtual()
            );

            if (novaData === null) return;

            if (!novoTipo.trim()) {

                alert("Informe o nome do chocolate.");
                return;

            }

            if (
                novaQuantidade.trim() === "" ||
                !Number.isInteger(Number(novaQuantidade)) ||
                Number(novaQuantidade) <= 0
            ) {

                alert("Informe uma quantidade inteira maior que zero.");
                return;

            }

            try {

                const resposta = await fetch(
                    "/api/producoes/" + producao.id,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            tipo: novoTipo.trim(),
                            quantidade: Number(novaQuantidade),
                            data_producao: novaData
                        })
                    }
                );

                const resultado = await resposta.json();

                alert(resultado.mensagem || resultado.erro);

                if (resposta.ok) {
                    await mostrarProducoes();
                }

            } catch (erro) {

                alert("Não foi possível editar a produção.");
                console.error(erro);

            }

        });


        // EXCLUIR
        const excluir = document.createElement("button");

        excluir.textContent = "Excluir";
        excluir.type = "button";

        excluir.addEventListener("click", async function() {

            const confirmar = confirm(
                "Deseja excluir esta produção?"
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

                alert(resultado.mensagem || resultado.erro);

                if (resposta.ok) {
                    await mostrarProducoes();
                }

            } catch (erro) {

                alert("Não foi possível excluir a produção.");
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

        alert("Não foi possível carregar as produções.");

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

    if (!dataProducao) {

        alert("Selecione a data da produção.");
        return;

    }

    try {

        const resposta = await fetch("/api/producoes", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                tipo: tipo,
                quantidade: quantidade,
                data_producao: dataProducao
            })

        });

        const resultado = await resposta.json();

        if (!resposta.ok) {

            alert(resultado.erro);
            return;

        }

        alert(resultado.mensagem);

        formulario.reset();

        campoData.value = obterDataAtual();

        await mostrarProducoes();

        document.getElementById("inicio").checked = true;

    } catch (erro) {

        alert("Não foi possível cadastrar a produção.");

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

        alert("Informe datas válidas no formato DD/MM/AAAA.");
        return;

    }

    if (dataInicial > dataFinal) {

        alert("A data inicial não pode ser maior que a data final.");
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
// =====================================

const estiloImpressao = document.createElement("style");

estiloImpressao.media = "print";

estiloImpressao.textContent = `

    @media print {

        body * {
            visibility: hidden !important;
        }

        .tela-relatorio,
        .tela-relatorio * {
            visibility: visible !important;
        }

        .tela-relatorio {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
        }

        header,
        .voltar,
        #formulario-relatorio,
        #exportar-pdf {
            display: none !important;
        }

        .item-producao,
        .cartao-indicador {
            break-inside: avoid;
        }

    }

`;

document.head.appendChild(estiloImpressao);


botaoPDF.addEventListener("click", function() {

    if (
        resultadoRelatorio.textContent.includes(
            "Selecione um período e clique em Gerar relatório."
        )
    ) {

        alert("Primeiro, gere um relatório para exportar.");
        return;

    }

    window.print();

});


// =====================================
// CARREGAR AO ABRIR O SISTEMA
// =====================================

mostrarProducoes();
