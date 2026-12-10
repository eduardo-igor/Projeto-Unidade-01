/**
 * Painel da Feira de Ciências — versão TypeScript.
 *
 * Organização do arquivo:
 *   1. Modelagem (tipos e interfaces)
 *   2. Constantes e dados iniciais
 *   3. Regras de negócio (validação, médias, classificação, ranking)
 *   4. Acesso seguro ao DOM
 *   5. Renderização (cards, indicadores, ranking, mensagens)
 *   6. Eventos do formulário e inicialização
 */
// ---------------------------------------------------------------------------
// 1. Modelagem
// ---------------------------------------------------------------------------
/** Fonte única dos critérios: o tipo CriterioId é derivado desta lista. */
const IDS_CRITERIOS = ["criatividade", "metodo", "clareza"];
// ---------------------------------------------------------------------------
// 2. Constantes e dados iniciais
// ---------------------------------------------------------------------------
const NOTA_MINIMA = 0;
const NOTA_MAXIMA = 10;
const NOTA_REFERENCIA = 8.0;
const LIMITE_DESTAQUE = 8.5;
const LIMITE_BOM = 7.0;
const ICONE_PADRAO = "fa-flask";
const FORMATO_NOTA = /^-?\d+([.,]\d+)?$/;
const NOMES_CRITERIOS = {
    criatividade: "Criatividade e Inovação",
    metodo: "Método Científico",
    clareza: "Clareza na Apresentação",
};
// As classes ficam escritas por inteiro para o Tailwind conseguir encontrá-las.
const SITUACOES = {
    destaque: {
        rotulo: "Destaque",
        classeTexto: "text-amber-600",
        classeSelo: "bg-amber-100 text-amber-800",
    },
    bom: {
        rotulo: "Bom Desempenho",
        classeTexto: "text-emerald-600",
        classeSelo: "bg-emerald-100 text-emerald-800",
    },
    desenvolvimento: {
        rotulo: "Em Desenvolvimento",
        classeTexto: "text-blue-600",
        classeSelo: "bg-blue-100 text-blue-800",
    },
};
const BASE_MENSAGEM = "rounded-lg border p-3 text-sm";
const CLASSES_MENSAGEM = {
    info: "bg-slate-50 border-slate-200 text-slate-700",
    sucesso: "bg-emerald-50 border-emerald-300 text-emerald-800",
    erro: "bg-red-50 border-red-300 text-red-800",
};
const MENSAGEM_INICIAL = "Escolha um projeto e um critério e informe uma nota de 0 a 10 (por exemplo, 8,5).";
/**
 * Os seis projetos da primeira versão. Antes cada projeto tinha uma nota única;
 * agora cada um tem uma nota por critério, escolhidas para que a média de cada
 * projeto continue igual à nota original (9.5, 8.8, 7.2, 9.0, 6.8 e 8.5).
 */
const projetos = [
    {
        id: 1,
        titulo: "Robô de Reciclagem Automatizado",
        descricao: "Utiliza sensores óticos para separar plástico, metal e vidro automaticamente.",
        icone: "fa-robot",
        notas: [
            { criterio: "criatividade", valor: 10 },
            { criterio: "metodo", valor: 9.5 },
            { criterio: "clareza", valor: 9 },
        ],
    },
    {
        id: 2,
        titulo: "Energia Solar de Baixo Custo",
        descricao: "Painéis montados a partir de materiais recicláveis e CDs antigos.",
        icone: "fa-solar-panel",
        notas: [
            { criterio: "criatividade", valor: 9 },
            { criterio: "metodo", valor: 8.4 },
            { criterio: "clareza", valor: 9 },
        ],
    },
    {
        id: 3,
        titulo: "Purificador de Água Orgânico",
        descricao: "Filtro construído com sementes e carvão ativado natural.",
        icone: "fa-droplet",
        notas: [
            { criterio: "criatividade", valor: 7.4 },
            { criterio: "metodo", valor: 7 },
            { criterio: "clareza", valor: 7.2 },
        ],
    },
    {
        id: 4,
        titulo: "Horta Hidropônica Inteligente",
        descricao: "Controle de nutrientes via app com irrigação automatizada.",
        icone: "fa-leaf",
        notas: [
            { criterio: "criatividade", valor: 9.5 },
            { criterio: "metodo", valor: 8.5 },
            { criterio: "clareza", valor: 9 },
        ],
    },
    {
        id: 5,
        titulo: "Bioplástico de Casca de Banana",
        descricao: "Alternativa ecológica ao plástico comum com rápida degradação.",
        icone: "fa-recycle",
        notas: [
            { criterio: "criatividade", valor: 7.2 },
            { criterio: "metodo", valor: 6 },
            { criterio: "clareza", valor: 7.2 },
        ],
    },
    {
        id: 6,
        titulo: "App de Carona Escolar Segura",
        descricao: "Aplicativo para otimizar rotas de pais e reduzir a emissão de CO2.",
        icone: "fa-car",
        notas: [
            { criterio: "criatividade", valor: 9 },
            { criterio: "metodo", valor: 8 },
            { criterio: "clareza", valor: 8.5 },
        ],
    },
];
// ---------------------------------------------------------------------------
// 3. Regras de negócio
// ---------------------------------------------------------------------------
function arredondar(valor, casas) {
    const fator = 10 ** casas;
    return Math.round(valor * fator) / fator;
}
function estaNaEscala(valor) {
    return valor >= NOTA_MINIMA && valor <= NOTA_MAXIMA;
}
function temNoMaximoUmaCasa(valor) {
    return arredondar(valor, 1) === valor;
}
/** Uma nota só é válida se for um número finito, dentro da escala e com até 1 casa decimal. */
function validarNota(valor) {
    return Number.isFinite(valor) && estaNaEscala(valor) && temNoMaximoUmaCasa(valor);
}
/** Type guard: depois dela, o TypeScript sabe que o texto é um CriterioId. */
function ehCriterio(texto) {
    return IDS_CRITERIOS.includes(texto);
}
function buscarProjeto(colecao, id) {
    return colecao.find((projeto) => projeto.id === id);
}
function falha(campo, mensagem) {
    return { ok: false, campo, mensagem };
}
/** Converte o texto digitado em dados do domínio ou devolve o primeiro erro encontrado. */
function validarFormulario(entrada, colecao) {
    if (entrada.projeto === "") {
        return falha("projeto", "Selecione um projeto.");
    }
    const projeto = buscarProjeto(colecao, Number(entrada.projeto));
    if (projeto === undefined) {
        return falha("projeto", "Projeto não encontrado. Escolha um projeto da lista.");
    }
    const criterio = entrada.criterio;
    if (criterio === "") {
        return falha("criterio", "Selecione um critério.");
    }
    if (!ehCriterio(criterio)) {
        return falha("criterio", "Critério inválido. Escolha um critério da lista.");
    }
    const texto = entrada.nota.trim();
    if (texto === "") {
        return falha("nota", "Informe a nota.");
    }
    if (!FORMATO_NOTA.test(texto)) {
        return falha("nota", "A nota deve ser um número, como 8 ou 8,5.");
    }
    const valor = Number(texto.replace(",", "."));
    if (!estaNaEscala(valor)) {
        return falha("nota", `A nota deve estar entre ${NOTA_MINIMA} e ${NOTA_MAXIMA}.`);
    }
    if (!temNoMaximoUmaCasa(valor)) {
        return falha("nota", "Use no máximo uma casa decimal, como 8,5.");
    }
    return { ok: true, dados: { projeto, criterio, valor } };
}
/** Cria a nota do critério ou, se ele já tiver nota, substitui o valor. */
function registrarAvaliacao(projeto, avaliacao) {
    if (!validarNota(avaliacao.valor)) {
        throw new RangeError(`Nota fora da escala: ${avaliacao.valor}`);
    }
    const existente = projeto.notas.find((nota) => nota.criterio === avaliacao.criterio);
    if (existente !== undefined) {
        existente.valor = avaliacao.valor;
        return "atualizada";
    }
    projeto.notas.push({ ...avaliacao });
    return "criada";
}
function limparNotas(projeto) {
    projeto.notas = [];
}
/** Média das notas do projeto, ou null se ele ainda não foi avaliado (null não é zero). */
function calcularMediaProjeto(projeto) {
    if (projeto.notas.length === 0) {
        return null;
    }
    const soma = projeto.notas.reduce((acumulado, nota) => acumulado + nota.valor, 0);
    return arredondar(soma / projeto.notas.length, 2);
}
function classificarMedia(media) {
    if (media >= LIMITE_DESTAQUE) {
        return "destaque";
    }
    else if (media >= LIMITE_BOM) {
        return "bom";
    }
    return "desenvolvimento";
}
function calcularIndicadores(colecao) {
    let total = 0;
    let avaliados = 0;
    let acimaReferencia = 0;
    for (const projeto of colecao) {
        const media = calcularMediaProjeto(projeto);
        if (media === null) {
            continue;
        }
        total += media;
        avaliados += 1;
        if (media > NOTA_REFERENCIA) {
            acimaReferencia += 1;
        }
    }
    if (avaliados === 0) {
        return { total: 0, media: 0, acimaReferencia: 0, avaliados, situacao: null };
    }
    const media = arredondar(total / avaliados, 2);
    return {
        total: arredondar(total, 2),
        media,
        acimaReferencia,
        avaliados,
        situacao: classificarMedia(media),
    };
}
/**
 * Gera a classificação ordenada. O parâmetro é `readonly ProjetoFeira[]`, que nem
 * tem o método sort: o compilador obriga a trabalhar em uma cópia, e a ordem
 * original da coleção (a dos cards) nunca é alterada.
 */
function gerarRanking(colecao) {
    const copia = [...colecao];
    copia.sort((a, b) => (calcularMediaProjeto(b) ?? -1) - (calcularMediaProjeto(a) ?? -1) ||
        a.titulo.localeCompare(b.titulo, "pt-BR"));
    const ranking = [];
    for (const projeto of copia) {
        const media = calcularMediaProjeto(projeto);
        if (media === null) {
            continue; // projeto sem notas não entra na classificação
        }
        const anterior = ranking[ranking.length - 1];
        // notas iguais dividem a mesma posição
        const posicao = anterior !== undefined && anterior.media === media ? anterior.posicao : ranking.length + 1;
        ranking.push({ posicao, projeto, media });
    }
    return ranking;
}
/** Busca o elemento e confere se ele existe e é do tipo esperado (evita null e tipos errados). */
function obterElemento(id, tipo) {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof tipo)) {
        throw new Error(`Elemento #${id} não encontrado ou de tipo inesperado.`);
    }
    return elemento;
}
function obterElementos() {
    return {
        grade: obterElemento("projetos-grid", HTMLElement),
        total: obterElemento("nota-total", HTMLElement),
        media: obterElemento("nota-media", HTMLElement),
        acimaReferencia: obterElemento("acima-referencia", HTMLElement),
        classificacao: obterElemento("classificacao", HTMLElement),
        formulario: obterElemento("form-avaliacao", HTMLFormElement),
        selectProjeto: obterElemento("select-projeto", HTMLSelectElement),
        selectCriterio: obterElemento("select-criterio", HTMLSelectElement),
        inputNota: obterElemento("input-nota", HTMLInputElement),
        botaoLimpar: obterElemento("botao-limpar", HTMLButtonElement),
        mensagem: obterElemento("mensagem-formulario", HTMLElement),
        listaRanking: obterElemento("lista-ranking", HTMLOListElement),
        rankingVazio: obterElemento("ranking-vazio", HTMLElement),
    };
}
// ---------------------------------------------------------------------------
// 5. Renderização (só textContent e createElement, nunca innerHTML)
// ---------------------------------------------------------------------------
function criarElemento(tag, classes, texto) {
    const elemento = document.createElement(tag);
    elemento.className = classes;
    if (texto !== undefined) {
        elemento.textContent = texto;
    }
    return elemento;
}
function criarCardProjeto(projeto) {
    const media = calcularMediaProjeto(projeto);
    const card = criarElemento("article", "bg-white rounded-2xl shadow-sm p-6 border border-slate-100 card-hover flex flex-col justify-between");
    const topo = criarElemento("div", "");
    const caixaIcone = criarElemento("div", "h-12 w-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center text-2xl mb-4");
    const icone = criarElemento("i", `fa-solid ${projeto.icone ?? ICONE_PADRAO}`);
    icone.setAttribute("aria-hidden", "true");
    caixaIcone.append(icone);
    const titulo = criarElemento("h3", "text-xl font-bold text-slate-800 mb-2 leading-tight", projeto.titulo);
    const descricao = criarElemento("p", "text-slate-500 text-sm mb-4", projeto.descricao);
    const lista = criarElemento("ul", "space-y-1 mb-6");
    lista.setAttribute("aria-label", `Notas por critério de ${projeto.titulo}`);
    for (const id of IDS_CRITERIOS) {
        const avaliacao = projeto.notas.find((nota) => nota.criterio === id);
        const item = criarElemento("li", "flex justify-between gap-2 text-xs text-slate-600");
        const valor = avaliacao !== undefined ? avaliacao.valor.toFixed(1) : "sem nota";
        item.append(criarElemento("span", "", NOMES_CRITERIOS[id]), criarElemento("span", "font-bold text-slate-800", valor));
        lista.append(item);
    }
    topo.append(caixaIcone, titulo, descricao, lista);
    const rodape = criarElemento("div", "flex justify-between items-end gap-3 border-t border-slate-100 pt-4");
    const legenda = criarElemento("div", "");
    legenda.append(criarElemento("span", "block text-xs font-bold text-slate-500 uppercase tracking-wider", "Nota Final (média)"));
    let classeNota = "text-slate-500 bg-slate-100";
    if (media === null) {
        legenda.append(criarElemento("span", "inline-block mt-1 text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700", "Sem avaliação"));
    }
    else {
        const estilo = SITUACOES[classificarMedia(media)];
        legenda.append(criarElemento("span", `inline-block mt-1 text-xs font-bold px-2 py-0.5 rounded-full ${estilo.classeSelo}`, estilo.rotulo));
        classeNota = media >= NOTA_REFERENCIA ? "text-emerald-700 bg-emerald-50" : "text-amber-700 bg-amber-50";
    }
    const notaFinal = criarElemento("span", `text-2xl font-black px-3 py-1 rounded-lg ${classeNota}`, media !== null ? media.toFixed(2) : "—");
    rodape.append(legenda, notaFinal);
    card.append(topo, rodape);
    return card;
}
function renderizarProjetos(el, colecao) {
    el.grade.replaceChildren(...colecao.map(criarCardProjeto));
}
function renderizarIndicadores(el, indicadores) {
    el.total.textContent = indicadores.total.toFixed(1);
    el.media.textContent = indicadores.media.toFixed(2);
    el.acimaReferencia.textContent = String(indicadores.acimaReferencia);
    if (indicadores.situacao === null) {
        el.classificacao.textContent = "-";
        el.classificacao.className = "font-black text-xl text-slate-500";
        return;
    }
    const estilo = SITUACOES[indicadores.situacao];
    el.classificacao.textContent = estilo.rotulo;
    el.classificacao.className = `font-black text-xl ${estilo.classeTexto}`;
}
function criarItemRanking(item) {
    const estilo = SITUACOES[classificarMedia(item.media)];
    const linha = criarElemento("li", "flex items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100");
    const posicao = criarElemento("span", "h-9 w-9 shrink-0 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center", `${item.posicao}º`);
    const textos = criarElemento("div", "min-w-0 flex-1");
    textos.append(criarElemento("span", "block font-semibold text-slate-800 text-sm leading-tight", item.projeto.titulo), criarElemento("span", `inline-block mt-1 text-xs font-bold px-2 py-0.5 rounded-full ${estilo.classeSelo}`, estilo.rotulo));
    const media = criarElemento("span", "text-lg font-black text-indigo-700", item.media.toFixed(2));
    linha.append(posicao, textos, media);
    return linha;
}
function renderizarRanking(el, ranking) {
    el.listaRanking.replaceChildren(...ranking.map(criarItemRanking));
    const vazio = ranking.length === 0;
    el.listaRanking.hidden = vazio;
    el.rankingVazio.hidden = !vazio;
}
function mostrarMensagem(el, tipo, texto) {
    el.mensagem.textContent = texto;
    el.mensagem.className = `${BASE_MENSAGEM} ${CLASSES_MENSAGEM[tipo]}`;
    el.mensagem.setAttribute("role", tipo === "erro" ? "alert" : "status");
}
function marcarCampoInvalido(el, campo) {
    const controles = {
        projeto: el.selectProjeto,
        criterio: el.selectCriterio,
        nota: el.inputNota,
    };
    for (const [nome, controle] of Object.entries(controles)) {
        if (nome === campo) {
            controle.setAttribute("aria-invalid", "true");
        }
        else {
            controle.removeAttribute("aria-invalid");
        }
    }
    if (campo !== null) {
        controles[campo].focus();
    }
}
function atualizarInterface(el) {
    renderizarProjetos(el, projetos);
    renderizarIndicadores(el, calcularIndicadores(projetos));
    renderizarRanking(el, gerarRanking(projetos));
}
function preencherOpcoes(select, opcoes) {
    for (const opcao of opcoes) {
        select.append(new Option(opcao.rotulo, opcao.valor));
    }
}
// ---------------------------------------------------------------------------
// 6. Eventos e inicialização
// ---------------------------------------------------------------------------
function tratarEnvio(el) {
    const resultado = validarFormulario({
        projeto: el.selectProjeto.value,
        criterio: el.selectCriterio.value,
        nota: el.inputNota.value,
    }, projetos);
    if (!resultado.ok) {
        mostrarMensagem(el, "erro", resultado.mensagem);
        marcarCampoInvalido(el, resultado.campo);
        return;
    }
    const { projeto, criterio, valor } = resultado.dados;
    const operacao = registrarAvaliacao(projeto, { criterio, valor });
    atualizarInterface(el);
    marcarCampoInvalido(el, null);
    const media = calcularMediaProjeto(projeto);
    const posicao = gerarRanking(projetos).find((item) => item.projeto.id === projeto.id)?.posicao;
    const verbo = operacao === "criada" ? "registrada" : "atualizada";
    const detalheMedia = media !== null ? ` Nova média do projeto: ${media.toFixed(2)}.` : "";
    const detalhePosicao = posicao !== undefined ? ` Posição na classificação: ${posicao}º.` : "";
    mostrarMensagem(el, "sucesso", `Nota ${valor.toFixed(1)} ${verbo} em "${NOMES_CRITERIOS[criterio]}" para "${projeto.titulo}".${detalheMedia}${detalhePosicao}`);
    el.inputNota.value = "";
    el.selectCriterio.value = "";
    el.selectCriterio.focus();
}
function tratarLimpeza(el) {
    const projeto = el.selectProjeto.value === "" ? undefined : buscarProjeto(projetos, Number(el.selectProjeto.value));
    if (projeto === undefined) {
        mostrarMensagem(el, "erro", "Selecione um projeto para limpar as notas.");
        marcarCampoInvalido(el, "projeto");
        return;
    }
    marcarCampoInvalido(el, null);
    if (projeto.notas.length === 0) {
        mostrarMensagem(el, "info", `"${projeto.titulo}" ainda não tem notas registradas.`);
        return;
    }
    limparNotas(projeto);
    atualizarInterface(el);
    mostrarMensagem(el, "info", `As notas de "${projeto.titulo}" foram removidas. Ele fica fora da classificação até receber novas notas.`);
}
function iniciar() {
    const el = obterElementos();
    preencherOpcoes(el.selectProjeto, projetos.map((projeto) => ({ valor: String(projeto.id), rotulo: projeto.titulo })));
    preencherOpcoes(el.selectCriterio, IDS_CRITERIOS.map((id) => ({ valor: id, rotulo: NOMES_CRITERIOS[id] })));
    atualizarInterface(el);
    mostrarMensagem(el, "info", MENSAGEM_INICIAL);
    el.formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        tratarEnvio(el);
    });
    el.botaoLimpar.addEventListener("click", () => tratarLimpeza(el));
}
iniciar();
export {};
//# sourceMappingURL=script.js.map