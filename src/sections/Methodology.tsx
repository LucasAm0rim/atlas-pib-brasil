import type { SnapshotMeta } from '../data/schema.ts';
import styles from './Methodology.module.css';
import section from './Section.module.css';

const sidra = (table: number) => `https://sidra.ibge.gov.br/tabela/${table}`;

const fetchedAt = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'America/Sao_Paulo' }).format(
    new Date(iso),
  );

export function Methodology({ meta }: { readonly meta: SnapshotMeta }) {
  return (
    <footer className={section.section} aria-labelledby="metodo">
      <header className={section.head}>
        <h2 id="metodo" className={section.title}>
          Fonte e método
        </h2>
      </header>

      <dl className={styles.notes}>
        <div>
          <dt>Dados</dt>
          <dd>
            IBGE, Contas Nacionais Trimestrais: tabelas{' '}
            {meta.tables.map((table, i) => (
              <span key={table}>
                <a href={sidra(table)} target="_blank" rel="noreferrer">
                  {table}
                </a>
                {i < meta.tables.length - 2 ? ', ' : i === meta.tables.length - 2 ? ' e ' : ''}
              </span>
            ))}{' '}
            do SIDRA, consultadas em {fetchedAt(meta.fetchedAt)}. Os valores refletem a revisão mais
            recente de cada trimestre, não a primeira divulgação.
          </dd>
        </div>
        <div>
          <dt>Taxas</dt>
          <dd>
            Na margem compara com o trimestre anterior, com ajuste sazonal. Interanual compara com o
            mesmo trimestre do ano anterior. Em 4 trimestres e no ano comparam os períodos
            acumulados com os mesmos períodos um ano antes.
          </dd>
        </div>
        <div>
          <dt>Contribuições</dt>
          <dd>
            Participação do componente no PIB a preços correntes, no mesmo trimestre do ano
            anterior, vezes seu crescimento interanual em volume. As importações entram com sinal
            negativo. A diferença para o PIB aparece como resíduo, sem ser redistribuída.
          </dd>
        </div>
        <div>
          <dt>Carregamento estatístico</dt>
          <dd>
            Crescimento do ano se o PIB repetir, nos trimestres que faltam, o nível atual com ajuste
            sazonal. No 4º trimestre, refere-se ao ano seguinte. Não é uma projeção e pode diferir
            um pouco da taxa anual do IBGE, calculada sem ajuste.
          </dd>
        </div>
        <div>
          <dt>Recessão técnica</dt>
          <dd>
            Dois ou mais trimestres seguidos de queda na margem. É um critério mecânico: a datação
            oficial dos ciclos brasileiros é feita pelo Comitê de Datação de Ciclos Econômicos
            (Codace/FGV), que considera outros indicadores.
          </dd>
        </div>
        <div>
          <dt>Ciclos</dt>
          <dd>
            Picos e vales do Codace/FGV. A volta ao pico só conta a partir do vale: uma série pode
            subir no início da recessão e cair depois. No ciclo de 2014, a queda da pandemia veio
            antes da recuperação completa e faz parte da perda.
          </dd>
        </div>
        <div>
          <dt>Taxa de investimento</dt>
          <dd>
            Formação bruta de capital fixo dividida pelo PIB, a preços correntes, em quatro
            trimestres. Muda também com o preço relativo das máquinas e da construção, por isso a
            leitura cita o volume investido.
          </dd>
        </div>
      </dl>

      <p className={section.note}>
        Atlas PIB Brasil é um projeto independente, sem vínculo com o IBGE.{' '}
        <a href="https://github.com/LucasAm0rim/atlas-pib-brasil" target="_blank" rel="noreferrer">
          Código-fonte no GitHub
        </a>
        .
      </p>
    </footer>
  );
}
