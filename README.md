# Painel da Feira de Ciências (HTML, Tailwind CSS e TypeScript)

Projeto Final da disciplina Desenvolvimento Web Frontend (IFRN Campus Currais Novos). Continuação do painel entregue no encontro 15: os seis projetos, as pontuações, o total, a média, a nota de referência e a classificação foram mantidos. O JavaScript foi substituído por TypeScript e foi acrescentada uma funcionalidade nova: **registrar notas por critério e gerar uma classificação ordenada**.

Dupla: Eduardo Igor e Francisco Sallyson.

## O que mudou em relação ao encontro 15

| Antes (JavaScript) | Agora (TypeScript) |
| --- | --- |
| Cada projeto tinha uma nota única | Cada projeto tem uma lista de notas, uma por critério |
| Cálculos feitos uma vez, ao carregar a página | Tudo é recalculado a cada nota registrada |
| `src/script.js` | `src/script.ts`, compilado para `dist/script.js` |
| Cards montados com `innerHTML` | Cards montados com `createElement` e `textContent` |

As notas iniciais por critério foram escolhidas para que a média de cada projeto seja igual à nota original (9.5, 8.8, 7.2, 9.0, 6.8 e 8.5). Por isso o total (49.8), a média (8.30), a quantidade acima da referência (4) e a classificação geral (Bom Desempenho) continuam iguais ao esperado.

## Como executar

### Com Docker (recomendado)

1. Na primeira vez, atualize o `package-lock.json` com o TypeScript (o Dockerfile usa `npm ci`, que exige o lock em dia):

   ```bash
   docker run --rm -v "$(pwd):/app" -w /app node:22-alpine npm install
   ```

   No PowerShell, troque `$(pwd)` por `${PWD}`.

2. Suba os serviços:

   ```bash
   docker compose up --build
   ```

3. Abra `http://localhost:8080`.

Serviços do `compose.yaml`:

- `tailwind`: gera `src/output.css` a cada mudança nas classes (`npm run dev`).
- `typescript`: compila `src/script.ts` para `dist/script.js` a cada mudança (`npm run watch:ts`).
- `web`: serve a pasta do projeto com nginx.

### Sem Docker

```bash
npm install
npm run build          # gera src/output.css e dist/script.js
npx serve .            # ou qualquer servidor estático
```

### Scripts

| Comando | O que faz |
| --- | --- |
| `npm run check` | Verifica os tipos com `tsc --noEmit`, sem gerar arquivos |
| `npm run build:ts` | Compila o TypeScript para `dist/` |
| `npm run build:css` | Gera o CSS do Tailwind minificado |
| `npm run build` | Faz os dois passos acima |
| `npm run watch:ts` | Compila o TypeScript a cada alteração |

O navegador não executa TypeScript. Por isso o HTML carrega o arquivo compilado:

```html
<script type="module" src="./dist/script.js"></script>
```

## Estrutura

```text
├── index.html
├── compose.yaml
├── Dockerfile
├── package.json
├── tsconfig.json
├── src/
│   ├── input.css
│   ├── output.css      (gerado pelo Tailwind)
│   └── script.ts       (código-fonte)
└── dist/
    └── script.js       (gerado pelo compilador)
```

## Modelagem TypeScript

```ts
type Situacao = "destaque" | "bom" | "desenvolvimento";
type CriterioId = "criatividade" | "metodo" | "clareza";

interface Avaliacao {
  criterio: CriterioId;
  valor: number;
}

interface ProjetoFeira {
  readonly id: number;
  titulo: string;
  descricao: string;
  icone?: string;      // opcional: usa um ícone padrão se faltar
  notas: Avaliacao[];
}
```

Outros tipos usados:

- `Indicadores`, com `situacao: Situacao | null`, porque sem nenhuma nota não existe classificação.
- `ResultadoValidacao`, uma união discriminada: `{ ok: true, dados }` ou `{ ok: false, campo, mensagem }`.
- `ehCriterio(texto): texto is CriterioId`, um type guard que transforma o texto do `<select>` em `CriterioId`.

## Funcionalidade nova

Na seção **Registrar Avaliação**, a pessoa escolhe o projeto, o critério e digita a nota.

- A nota é validada: não pode estar vazia, tem que ser um número, ficar entre 0 e 10 e ter no máximo uma casa decimal. Vírgula e ponto são aceitos.
- Se o critério ainda não tem nota, ela é criada. Se já tem, é substituída.
- A média do projeto, o card, os indicadores e a classificação são atualizados na hora, sem recarregar a página.
- O botão **Limpar notas do projeto** remove as notas do projeto escolhido. Um projeto sem notas fica fora da classificação.
- Tudo funciona pelo teclado, e o `Enter` no campo da nota envia o formulário.

### Classificação ordenada sem alterar a coleção original

```ts
function gerarRanking(colecao: readonly ProjetoFeira[]): ItemRanking[] {
  const copia: ProjetoFeira[] = [...colecao];   // cópia
  copia.sort(/* maior média primeiro */);
  // ...
}
```

O parâmetro é `readonly ProjetoFeira[]`, tipo que nem tem o método `sort`. Se alguém tentar ordenar o array original, o compilador acusa o erro. Os cards continuam sempre na ordem original, e só a lista de classificação é ordenada. Projetos com a mesma média dividem a mesma posição.

## Decisões

- **Critérios**: os três critérios que já estavam explicados na página (Criatividade e Inovação, Método Científico e Clareza na Apresentação). A lista fica em uma constante e o tipo `CriterioId` é derivado dela.
- **Classificação**: os mesmos limites da primeira versão. Média a partir de 8.5 é Destaque, a partir de 7.0 é Bom Desempenho e abaixo disso é Em Desenvolvimento. A referência de excelência continua 8.0.
- **Média sem nota**: `calcularMediaProjeto` devolve `null` para um projeto sem notas, e não `0`, para não confundir "sem avaliação" com "nota zero".
- **DOM seguro**: nenhum `innerHTML`. Os elementos são criados com `createElement` e o texto entra com `textContent`. Os elementos da página são buscados por `obterElemento`, que confere se existe e se é do tipo esperado.
- **Contraste**: as cores de texto de classificação e de nota foram escurecidas (por exemplo, `text-amber-600` no lugar de `text-yellow-500`) para melhorar a leitura.
- **Sem `any`**: todas as funções têm parâmetros e retorno tipados, e o projeto usa `strict` e `noUncheckedIndexedAccess`.

## Testes realizados

Testes manuais no navegador. O `npm run check` também precisa passar sem erros.

| Caso | Entrada | Resultado esperado |
| --- | --- | --- |
| Estado inicial | abrir a página | 6 cards, total 49.8, média 8.30, 4 acima da referência, Bom Desempenho, mensagem de orientação |
| Tudo vazio | enviar sem preencher | "Selecione um projeto." e foco no campo |
| Nota vazia | projeto e critério escolhidos | "Informe a nota." |
| Texto | `abc` | "A nota deve ser um número..." |
| Notação científica | `1e1` | "A nota deve ser um número..." |
| Negativa | `-1` | "A nota deve estar entre 0 e 10." |
| Acima do limite | `11` e `10.1` | "A nota deve estar entre 0 e 10." |
| Duas casas decimais | `8,55` | "Use no máximo uma casa decimal..." |
| Nota válida com vírgula | `8,5` | Mensagem de sucesso, média e ranking atualizados |
| Critério já avaliado | repetir projeto e critério | A nota é atualizada, não duplicada |
| Ordem dos cards | registrar qualquer nota | Os cards continuam na ordem original |
| Empate | dois projetos com média 10 | Os dois ficam em 1º |
| Teclado | `Tab` entre os campos e `Enter` no campo da nota | O formulário é enviado |
| Estado vazio | limpar as notas dos seis projetos | Aviso "Nenhum projeto avaliado ainda", indicadores zerados e classificação "-" |
| Limpar sem projeto | clicar em limpar sem escolher projeto | Mensagem de erro |
