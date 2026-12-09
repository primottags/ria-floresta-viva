import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { fetchPanel, panelHeadline, type LossGroup, type PanelData, type PanelGroup } from '@/lib/research';

const UF_NAME: Record<string, string> = { AC: 'Acre', AL: 'Alagoas', AM: 'Amazonas', AP: 'Amapá', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MG: 'Minas Gerais', MS: 'Mato Grosso do Sul', MT: 'Mato Grosso', PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco', PI: 'Piauí', PR: 'Paraná', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RO: 'Rondônia', RR: 'Roraima', RS: 'Rio Grande do Sul', SC: 'Santa Catarina', SE: 'Sergipe', SP: 'São Paulo', TO: 'Tocantins' };

/** Uma linha do painel: a lembrança média e o satélite na mesma régua de 0 a 100%. */
function Row({ label, group }: { label: string; group: PanelGroup }) {
  const lo = Math.min(group.chute, group.real); const hi = Math.max(group.chute, group.real);
  const pts = Math.round(group.diferenca);
  const verdict = pts === 0 ? 'igual ao satélite' : `${Math.abs(pts)} ${Math.abs(pts) === 1 ? 'ponto' : 'pontos'} ${pts > 0 ? 'a mais' : 'a menos'}`;
  return <li className="panel-row">
    <div className="panel-row-head"><span className="panel-label">{label}</span><span className="panel-n">{group.n} {group.n === 1 ? 'pessoa' : 'pessoas'}</span></div>
    <div className="panel-track" role="img" aria-label={`${label}: lembrança média ${Math.round(group.chute)}%, satélite ${Math.round(group.real)}%, ${verdict}.`}>
      <span className="panel-gap" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />
      <span className="panel-dot panel-dot-real" style={{ left: `${group.real}%` }} />
      <span className="panel-dot panel-dot-memory" style={{ left: `${group.chute}%` }} />
    </div>
    <p className="panel-verdict"><b>{Math.round(group.chute)}%</b> lembrado · <b>{Math.round(group.real)}%</b> no satélite · <span className={pts > 0 ? 'panel-more' : pts < 0 ? 'panel-less' : ''}>{verdict}</span></p>
  </li>;
}

/** Uma linha da perda: quanto a pessoa acha que se perdeu desde os 10 anos x o que o satélite mediu, de 0 a 50 pontos. */
function LossRow({ label, group }: { label: string; group: LossGroup }) {
  const max = 50; const pos = (v: number) => Math.max(0, Math.min(100, (v / max) * 100));
  const lo = Math.min(group.lembrada, group.real); const hi = Math.max(group.lembrada, group.real);
  const l = Math.round(group.lembrada); const r = Math.round(group.real);
  return <li className="panel-row">
    <div className="panel-row-head"><span className="panel-label">{label}</span><span className="panel-n">{group.n} {group.n === 1 ? 'pessoa' : 'pessoas'}</span></div>
    <div className="panel-track" role="img" aria-label={`${label}: perda lembrada ${l} pontos, perda medida pelo satélite ${r} pontos.`}>
      <span className="panel-gap" style={{ left: `${pos(lo)}%`, width: `${pos(hi) - pos(lo)}%` }} />
      <span className="panel-dot panel-dot-real" style={{ left: `${pos(group.real)}%` }} />
      <span className="panel-dot panel-dot-memory" style={{ left: `${pos(group.lembrada)}%` }} />
    </div>
    <p className="panel-verdict">Acham que perdeu <b>{l}</b> · satélite: <b>{r}</b> {r === 1 ? 'ponto' : 'pontos'} · {Math.round(group.pct_mais)}% imaginaram mais perda do que houve</p>
  </li>;
}

export function PanelView({ data }: { data: PanelData }) {
  const headline = panelHeadline(data);
  const waiting = !data.geracoes.length && !data.estados.length;
  return <div className="memory-panel">
    <p className="panel-total"><Users aria-hidden="true" /> <b>{data.total.toLocaleString('pt-BR')}</b> {data.total === 1 ? 'lembrança registrada' : 'lembranças registradas'} até agora</p>
    {headline && <p className="panel-headline">{headline}</p>}
    {waiting && <p className="panel-waiting">Ainda estamos juntando lembranças. Cada grupo aparece aqui quando tiver pelo menos {data.minimo} respostas, para que ninguém possa ser identificado.</p>}
    {data.perda && data.perda.geracoes.length > 0 && <section aria-labelledby="painel-perda" className="panel-section"><h2 id="painel-perda" className="panel-title">Quanto se perdeu <small>desde os 10 anos até hoje, em pontos percentuais</small></h2><div className="panel-key"><span><i className="panel-dot-memory" />Perda que as pessoas imaginam</span><span><i className="panel-dot-real" />Perda medida pelo satélite</span></div><div className="panel-axis" aria-hidden="true"><span>0</span><span>25</span><span>50 pontos</span></div><ol className="panel-list"><LossRow label="Todas as respostas" group={data.perda} />{data.perda.geracoes.map((g) => <LossRow key={g.rotulo} label={`Nascidos em ${g.rotulo}`} group={g} />)}</ol><p className="method-note">Perda imaginada = chute para a infância menos chute para hoje. Perda medida = MapBiomas no ano em que a pessoa tinha 10 anos menos MapBiomas 2025. Só entra quem respondeu às duas perguntas.</p></section>}
    {data.geracoes.length > 0 && <section aria-labelledby="painel-geracoes" className="panel-section"><h2 id="painel-geracoes" className="panel-title">Quanta paisagem havia aos 10 anos <small>por ano de nascimento</small></h2><div className="panel-key"><span><i className="panel-dot-memory" />Lembrança média</span><span><i className="panel-dot-real" />Satélite (MapBiomas)</span></div><div className="panel-axis" aria-hidden="true"><span>0%</span><span>50%</span><span>100% de paisagem nativa</span></div><ol className="panel-list">{data.geracoes.map((g) => <Row key={g.rotulo} label={g.rotulo} group={g} />)}</ol></section>}
    {data.estados.length > 0 && <section aria-labelledby="painel-estados" className="panel-section"><h2 id="painel-estados" className="panel-title">Por estado <small>onde fica o município lembrado</small></h2><div className="panel-key"><span><i className="panel-dot-memory" />Lembrança média</span><span><i className="panel-dot-real" />Satélite (MapBiomas)</span></div><div className="panel-axis" aria-hidden="true"><span>0%</span><span>50%</span><span>100% de paisagem nativa</span></div><ol className="panel-list">{data.estados.map((g) => <Row key={g.uf ?? 'outros'} label={g.uf === 'Outros' || !g.uf ? 'Outros estados' : UF_NAME[g.uf] ?? g.uf} group={g} />)}</ol></section>}
    <p className="method-note">Médias das respostas anônimas, comparadas com o que o MapBiomas (Coleção 11) mediu no bioma escolhido (floresta na Amazônia e na Mata Atlântica, vegetação nativa nos outros biomas) no mesmo município e ano. Grupos com menos de {data.minimo} respostas ficam de fora. Os dados são de quem quis participar, não de uma amostra sorteada.</p>
  </div>;
}

export function MemoryPanel() {
  const panel = useQuery({ queryKey: ['painel'], queryFn: () => fetchPanel(), staleTime: 60_000 });
  if (panel.isLoading) return <p className="help">Carregando o painel…</p>;
  if (panel.isError || !panel.data) return <p className="help">Não conseguimos carregar o painel agora. Tente de novo em instantes.</p>;
  return <PanelView data={panel.data} />;
}
