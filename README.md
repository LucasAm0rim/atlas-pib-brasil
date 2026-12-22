# Atlas PIB Brasil

**O que aconteceu com o crescimento do Brasil depois de 2014?** Um painel do PIB trimestral com dados oficiais do IBGE. Ele escreve a leitura de cada trimestre, compara as recuperações e mostra quais partes da economia ficaram para trás. Os números e os textos saem dos dados, sem nada digitado à mão.

**[Carta do PIB, 2 páginas (PDF)](docs/carta_pib.pdf)**

![Manchete do trimestre e perfil do nível do PIB desde 1996](docs/hero.png)

## O que descobri

Dados até o 3º trimestre de 2026.

1. **O PIB levou 33 trimestres para voltar ao pico de 2014.** Depois dos picos de 2008 e de 2019, foram 5.
2. **O crescimento mudou de ritmo.** De pico a pico, foi de 3,1% ao ano entre 1997 e 2014 e de 1,0% desde então.
3. **O investimento não voltou.** Está 7,1% abaixo do 1º trimestre de 2014 em volume. Como parcela do PIB, caiu de 21,0% para 16,2%.
4. **A recuperação foi desigual.** Das 12 atividades, 9 estão no pico ou a menos de 2% dele. A indústria de transformação segue 16,4% abaixo de 2008, e a construção, 12,2% abaixo de 2014.

![Recuperações comparadas: o PIB depois de cada pico](docs/cycles.png)

![Distância de cada atividade até o pico e taxa de investimento](docs/structure.png)

Os dados mostram onde o crescimento parou, e não a causa.

## O que o painel faz

- **Escreve a manchete a partir dos dados.** "PIB recua 0,4% no 3º trimestre de 2026 e interrompe 20 altas seguidas" é um texto gerado. Regras identificam sequências, recessões técnicas, recordes e retomadas. Quando o IBGE divulga um trimestre, o texto muda junto.
- **Analisa qualquer trimestre desde 1996.** Selecione um ponto do gráfico, e a página inteira passa a se referir àquele trimestre. Bons pontos de partida são a pandemia (`?trimestre=2020T2`) e a recessão de 2015 (`?trimestre=2015T4`).
- **Compara as recuperações.** Mostra PIB, consumo, investimento ou indústria de transformação nos trimestres depois de cada pico, com a datação oficial do Codace/FGV.
- **Mede quem ficou para trás.** Calcula a distância de cada atividade até o próprio pico e a taxa de investimento do país.
- **Decompõe o crescimento.** A contribuição de cada componente para a taxa interanual é sua participação nominal no período-base vezes seu crescimento em volume. O que a conta não explica aparece como resíduo.
- **Calcula o carregamento estatístico.** Mostra quanto o PIB cresceria no ano se ficasse parado no nível atual. No 3º trimestre de 2026, o carregamento é de 1,7%.
- **Cobre as duas óticas.** Oferta (agropecuária, indústria, serviços, impostos e 12 atividades) e demanda (famílias, governo, investimento, exportações e importações).
- **Permite compartilhar cada visualização.** Ótica, medida, período, séries ocultas, ciclo e trimestre ficam na URL.
- **Exporta o que está na tela** em um CSV que abre corretamente no Excel e no LibreOffice em português.

![Crescimento por componente e leitura do trimestre](docs/analysis.png)

## Dados

| Tabela do SIDRA                               | Conteúdo                                                       |
| --------------------------------------------- | -------------------------------------------------------------- |
| [5932](https://sidra.ibge.gov.br/tabela/5932) | Taxas: na margem, interanual, em quatro trimestres e no ano    |
| [1621](https://sidra.ibge.gov.br/tabela/1621) | Índice de volume com ajuste sazonal (1995 = 100)               |
| [1846](https://sidra.ibge.gov.br/tabela/1846) | Preços correntes (R$ milhões), para os pesos das contribuições |

`npm run data:fetch` baixa as três tabelas e grava `src/data/snapshot.json`. Antes de gravar, o script confere se o eixo do tempo não tem lacunas, se as séries têm o tamanho certo e se a do PIB está completa. O arquivo é versionado: os builds são reproduzíveis, e a página não depende de o SIDRA estar no ar.

Um [workflow agendado](.github/workflows/refresh-data.yml) repete a coleta toda segunda-feira. Se os números mudaram, por divulgação ou revisão, ele roda os testes, faz o commit do snapshot e publica o painel.

A carta e os números do README são datados e não mudam sozinhos: `npm run carta` refaz o PDF e para com um aviso se os dados novos contrariarem a tese.

> O GitHub desativa workflows agendados em repositórios públicos após 60 dias sem atividade. Se isso ocorrer, reative "Atualizar dados do IBGE" na aba Actions.

## Notas de método

- **Contribuições:** `cᵢ(t) = sᵢ · wᵢ(t−4) · gᵢ(t)`, em que `w` é a participação do componente no PIB nominal do mesmo trimestre do ano anterior, `g` é seu crescimento interanual em volume e `s` é o sinal (−1 para importações).
- **Resíduo:** na oferta, é de 0,1 p.p. em média. Na demanda, sobe para perto de 1 p.p., porque inclui a variação de estoques, que o IBGE divulga só a preços correntes.
- **Carregamento estatístico:** repete o nível com ajuste sazonal nos trimestres que faltam e compara as médias anuais. No 4º trimestre, refere-se ao ano seguinte. É uma conta mecânica, não uma projeção. Fechado o ano, a diferença para a taxa oficial, que usa a série sem ajuste, é de 0,2 p.p. em média.
- **Volta ao pico:** conta os trimestres desde o pico do Codace até a série alcançar de novo aquele nível, a partir do vale do ciclo. Sem essa condição, uma série que ainda subia no início da recessão, como o consumo em 2014, pareceria recuperada antes de cair.
- **Taxa de investimento:** formação bruta de capital fixo sobre o PIB, a preços correntes, em quatro trimestres. Também muda com o preço relativo das máquinas e da construção.
- **Recessão técnica:** dois ou mais trimestres seguidos de queda na margem. A datação oficial dos ciclos brasileiros é feita pelo CODACE/FGV.
- **Revisões:** os valores são os da última revisão do IBGE, e não os da primeira divulgação de cada trimestre.

## Engenharia

- **React 19 e TypeScript** na configuração mais estrita, com **ESLint** em `strictTypeChecked`.
- **Gráficos em SVG** feitos com `d3-scale` e `d3-shape`, sem biblioteca de gráficos.
- **Domínio separado da interface.** `src/domain` não depende de React nem do navegador. Trimestres, contribuições, ciclos, indicadores e textos são funções puras, testadas com casos simples e com os dados reais. Os testes percorrem todos os trimestres da série para conferir as manchetes.
- **Acessibilidade:**
  - Teclado: os gráficos são navegáveis (←/→ por trimestre, PgUp/PgDn por ano, Enter para analisar).
  - Tabelas: o mapa de atividades é uma `<table>`, e o gráfico de crescimento tem versão em tabela.
  - Contraste: os textos atendem ao nível AA da WCAG nos dois temas.
  - Movimento: as animações respeitam `prefers-reduced-motion`.
- **Cores verificadas.** A paleta categórica foi testada para daltonismo nos dois temas (ΔE ≥ 11 entre séries vizinhas), e cada célula do mapa mostra o valor.
- **CI:** tipos, lint, formatação e testes em cada pull request.

```
src/
├── app/          estrutura do app, estado na URL e exportação em CSV
├── components/   gráficos, mapa de atividades e elementos de interface
├── data/         catálogo das séries, validação e snapshot.json
├── domain/       trimestres, contribuições, ciclos, indicadores e textos
├── lib/          formatação em pt-BR, CSV e hooks
├── sections/     seções da página
└── styles/       tokens de design e estilos globais
scripts/
├── fetch-ibge.ts   SIDRA → snapshot.json
└── gerar-carta.ts  domínio → docs/carta_pib.pdf
```

## Como executar

Requer Node 22.18 ou mais recente, porque o script de coleta roda TypeScript nativamente.

```bash
npm install
npm run dev          # servidor de desenvolvimento
npm run check        # tipos, lint, formatação e testes
npm run build        # build de produção em dist/
npm run data:fetch   # atualiza os dados do IBGE
npm run carta        # refaz a carta em PDF (usa o Chrome)
```

As fontes em `docs/fontes/` (Playfair Display e Source Serif 4) seguem a SIL Open Font License 1.1.

## Fonte

IBGE, Contas Nacionais Trimestrais. Projeto independente, sem vínculo com o IBGE.

**Autor:** Lucas Amorim · [GitHub](https://github.com/LucasAm0rim)
