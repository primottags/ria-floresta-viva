export type Municipality = [string, number, number[]];
export interface ForestData { ano0: number; anoN: number; colecao: string; m: Municipality[] }
export type Residence = 'sim' | 'visita' | 'saiu';
export const CONSENT = 'Esta página faz parte de uma pesquisa sobre como cada geração lembra a paisagem natural do seu município: a floresta, a mata, o cerrado, a caatinga ou o campo nativo. Se você concordar, guardamos o bioma escolhido, seu município, seu ano de nascimento e seus chutes. Não pedimos nome, e-mail ou telefone, e não gravamos seu IP junto da resposta. As respostas só aparecem somadas, em gráficos e tabelas. Participar é voluntário e só vale para maiores de 18 anos.';
const UF: Record<string, string> = { '11': 'RO', '12': 'AC', '13': 'AM', '14': 'RR', '15': 'PA', '16': 'AP', '17': 'TO', '21': 'MA', '22': 'PI', '23': 'CE', '24': 'RN', '25': 'PB', '26': 'PE', '27': 'AL', '28': 'SE', '29': 'BA', '31': 'MG', '32': 'ES', '33': 'RJ', '35': 'SP', '41': 'PR', '42': 'SC', '43': 'RS', '50': 'MS', '51': 'MT', '52': 'GO', '53': 'DF' };
/** Sigla do estado a partir dos dois primeiros dígitos do código IBGE. */
export const ufOf = (cod: number) => UF[String(cod).slice(0, 2)] ?? '';
export const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
/** Chave de busca: sem acento, sem apóstrofo e com hífen como espaço ("Sant'Ana" acha "Santana"). */
export const searchKey = (text: string) => normalize(text).replace(/['’`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** Municípios que batem com a busca: nome igual primeiro, depois os que começam com o texto, depois o resto. */
export function matchMunicipalities(list: Municipality[], query: string) {
  const q = searchKey(query);
  if (!q) return list;
  const rank = (m: Municipality) => { const name = searchKey(m[0]); return name === q ? 0 : name.startsWith(q) ? 1 : 2; };
  return list.filter((m) => searchKey(`${m[0]} ${ufOf(m[1])}`).includes(q)).map((m, i) => [rank(m), i, m] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, , m]) => m);
}
export const referenceYear = (birth: number) => Math.max(1985, birth + 10);
export const isAdult = (birth: number, currentYear: number) => currentYear - birth >= 18;
export const isPrototype = (host: string) => host.includes('preview') || host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
export const canRecord = (consent: boolean, birth: number, year: number, exploring: boolean, duplicate: boolean) => consent && isAdult(birth, year) && !exploring && !duplicate;
export function responseCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const code = Array.from(bytes, n => chars[n % chars.length]).join('');
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}
export function forestAt(municipality: Municipality, year: number) {
  const value = municipality[2][year - 1985];
  if (value === undefined) throw new Error('Ano fora da série disponível.');
  return value;
}
const ENDPOINT = 'https://pdxjejfqzfgnhjsnhivs.supabase.co/rest/v1';
export async function insertResearch(table: 'respostas' | 'compartilhamentos' | 'depoimentos' | 'uso', payload: object) {
  if (isPrototype(window.location.hostname)) throw new Error('Gravação desativada no protótipo.');
  const res = await fetch(`${ENDPOINT}/${table}`, {
    method: 'POST', credentials: 'omit',
    headers: { apikey: 'sb_publishable_mYiltuNt9dPS6vVWoWCQtQ_jdmqLb0E', 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Não foi possível guardar sua resposta.');
}

/** Conta uma etapa de uso, sem identificar a pessoa. Falhas são ignoradas. */
export function countUse(etapa: 'inicio' | 'revelacao' | 'painel', modo?: 'participou' | 'explorou') {
  const origem = new URLSearchParams(window.location.search).get('utm_source')?.slice(0, 40) || 'direto';
  return insertResearch('uso', { etapa, modo: modo ?? null, origem }).catch(() => undefined);
}
export const birthDecade = (birth: number) => Math.min(2010, Math.floor(birth / 10) * 10);
export interface PanelGroup { n: number; chute: number; real: number; diferenca: number }
export interface LossGroup { n: number; lembrada: number; real: number; pct_mais: number }
export interface PanelData { minimo: number; total: number; atualizado: string; geracoes: (PanelGroup & { rotulo: string })[]; estados: (PanelGroup & { uf: string })[]; perda?: (LossGroup & { geracoes: (LossGroup & { rotulo: string })[] }) | null }
/** Médias públicas da pesquisa (só grupos com pelo menos `minimo` respostas, calculadas no banco). */
export async function fetchPanel(fetcher: typeof fetch = fetch): Promise<PanelData> {
  const res = await fetcher(`${ENDPOINT}/rpc/painel_publico`, {
    method: 'POST', credentials: 'omit',
    headers: { apikey: 'sb_publishable_mYiltuNt9dPS6vVWoWCQtQ_jdmqLb0E', 'Content-Type': 'application/json' },
    body: '{}',
  });
  if (!res.ok) throw new Error('Painel indisponível.');
  return res.json();
}
/** Frase do achado principal: a geração que mais se afasta do satélite. */
export function panelHeadline(data: PanelData) {
  const loss = data.perda;
  if (loss && loss.n >= data.minimo && Math.round(loss.lembrada) !== Math.round(loss.real)) {
    const l = Math.round(loss.lembrada); const r = Math.round(loss.real);
    return `Quem participou acha que o seu município perdeu, em média, ${l} ${l === 1 ? 'ponto' : 'pontos'} de paisagem nativa desde a infância. O satélite mostra ${r}.`;
  }
  const top = [...data.geracoes].sort((a, b) => Math.abs(b.diferenca) - Math.abs(a.diferenca))[0];
  if (!top) return null;
  const pts = Math.abs(Math.round(top.diferenca));
  if (pts === 0) return `Quem nasceu em ${top.rotulo} lembra a paisagem quase exatamente como o satélite registrou.`;
  return `Quem nasceu em ${top.rotulo} lembra, em média, ${pts} ${pts === 1 ? 'ponto' : 'pontos'} ${top.diferenca > 0 ? 'a mais' : 'a menos'} de paisagem nativa do que o satélite registrou.`;
}
