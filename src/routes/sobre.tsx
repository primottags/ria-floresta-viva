import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRight, Sprout } from 'lucide-react';

export const Route = createFileRoute('/sobre')({
  head: () => ({ meta: [
    { title: 'Sobre os dados · A floresta da sua infância' },
    { name: 'description', content: 'De onde vêm os números, os mapas e as fotos da página, o que cada bioma mede, os limites dos dados e como citar.' },
    { property: 'og:title', content: 'Sobre os dados · A floresta da sua infância' },
    { property: 'og:description', content: 'Como a página usa os dados do MapBiomas (Coleção 11) para comparar a memória com o satélite.' },
  ] }),
  component: Sobre,
});

const ROWS: [string, string, string][] = [
  ['Amazônia', 'Floresta', 'Formação florestal, formação savânica, mangue, floresta alagável, restinga arbórea e as demais classes de floresta da legenda (classes 3, 4, 5, 6, 7 e 49).'],
  ['Mata Atlântica', 'Mata (floresta)', 'As mesmas classes de floresta da Amazônia. Eucalipto e pinus contam como silvicultura, não como mata.'],
  ['Cerrado, Caatinga e Pampa', 'Vegetação nativa', 'Floresta mais as formações não florestais naturais: campo alagado, formação campestre, afloramento rochoso, apicum, restinga herbácea e outras (classes 10, 11, 12, 29, 32, 50, 77 e 84). Nesses biomas a paisagem natural também é campo, savana e caatinga.'],
  ['Pantanal', 'Vegetação nativa e água', 'A vegetação nativa acima mais rios, lagos e baías (classe 33). Na cheia, o campo alagado aparece no mapa como água; sem somar a água, o número subiria e desceria com a enchente em vez de mostrar a troca de paisagem natural por pasto e lavoura.'],
];

function Sobre() {
  return <div className="app-shell"><main className="question-page panel-page about-page">
    <div className="question-top"><Link to="/" className="brand-mark"><Sprout aria-hidden="true" /> A floresta da sua infância</Link><span className="step-count">Sobre os dados</span></div>
    <p className="eyebrow">Método</p>
    <h1>De onde vêm os números</h1>
    <p className="reveal-sentence">A página compara o que você lembra com o que os satélites registraram. Os números são do MapBiomas, uma rede de universidades, ONGs e empresas de tecnologia que mapeia a cobertura e o uso da terra no Brasil todo ano desde 1985.</p>

    <section aria-labelledby="s-fonte"><h2 id="s-fonte">Fonte</h2>
      <p>Projeto MapBiomas, Coleção 11 da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil, mapas de 30 metros, de 1985 a 2025. As porcentagens por município vêm da planilha oficial de estatísticas &ldquo;Biomas, Estados e Municípios&rdquo; da Coleção 11, baixada em <a href="https://brasil.mapbiomas.org/" rel="noopener" target="_blank">brasil.mapbiomas.org</a> em 25/11/2026.</p>
    </section>

    <section aria-labelledby="s-mede"><h2 id="s-mede">O que cada bioma mede</h2>
      <div className="about-table" role="table" aria-label="Indicador de cada bioma">
        <div role="row" className="about-row about-head"><span role="columnheader">Bioma</span><span role="columnheader">Indicador</span><span role="columnheader">Classes do MapBiomas</span></div>
        {ROWS.map(([b, i, c]) => <div role="row" className="about-row" key={b}><span role="cell"><b>{b}</b></span><span role="cell">{i}</span><span role="cell">{c}</span></div>)}
      </div>
      <p>A porcentagem é a área do indicador dividida pela área total do município no mapa daquele ano (somando todos os biomas, rios e lagos). Um município entra na lista de um bioma quando pelo menos 10% da área dele está nesse bioma; quem fica entre dois biomas aparece nos dois.</p>
    </section>

    <section aria-labelledby="s-chute"><h2 id="s-chute">O chute em 10 pedaços</h2>
      <p>Você responde em pedaços de 10 (cada pedaço vale 10%), porque é mais fácil lembrar assim do que em porcentagem. A comparação com o satélite usa a porcentagem exata, arredondada para o pedaço mais próximo na frase da revelação.</p>
      <p>O ano da lembrança é o ano em que você tinha 10 anos. Para quem tinha 10 anos antes de 1985, o primeiro ano com dados, a comparação é com 1985.</p>
    </section>

    <section aria-labelledby="s-imagens"><h2 id="s-imagens">Mapas, fotos e terreno</h2>
      <ul>
        <li><b>Mapa do município:</b> recorte do mapa da Coleção 11 em três cores (paisagem natural, outros usos e água), um quadro por ano, processado no Google Earth Engine.</li>
        <li><b>Fotos de satélite:</b> Landsat 5, 7, 8 e 9 (USGS/NASA), mediana da estação seca (junho a setembro) de três anos seguidos, sem nuvens, de 5 em 5 anos. São imagens em cores naturais: servem para reconhecer o lugar, os números vêm do MapBiomas.</li>
        <li><b>Terreno do chute:</b> é uma paisagem de exemplo, não o seu município. Ele usa recortes de satélite do tipo de vegetação e de uso mais comuns no município (por exemplo, campo e lavoura, ou mata e cidade), calculados com o mesmo mapa.</li>
      </ul>
    </section>

    <section aria-labelledby="s-limites"><h2 id="s-limites">Limites dos dados</h2>
      <ul>
        <li>Os mapas são feitos por classificação automática de imagens de satélite e têm erros. A taxa de acerto de cada bioma e classe está publicada no site do MapBiomas, na análise de acurácia da coleção.</li>
        <li>Um pixel tem 30 por 30 metros. Quintais, pequenas matas e árvores de rua não aparecem.</li>
        <li>De um ano para o outro o número pode oscilar por causa de seca, cheia ou da própria classificação, sem que a paisagem tenha mudado de verdade. Por isso vale olhar a tendência de vários anos, não um ano isolado.</li>
        <li>Os limites são os dos municípios de hoje em toda a série. Se o seu município foi criado depois de 1985, os números de antes são do mesmo território, que na época pertencia a outro município.</li>
      </ul>
    </section>

    <section aria-labelledby="s-respostas"><h2 id="s-respostas">As respostas</h2>
      <p>Com o seu consentimento, guardamos o bioma, o município, o ano de nascimento e os chutes, sem nome, e-mail ou telefone, e sem gravar o IP junto da resposta. Só maiores de 18 anos são gravados. O <Link to="/painel">painel público</Link> mostra apenas grupos com 5 respostas ou mais. Os detalhes estão no termo da tela inicial.</p>
    </section>

    <section aria-labelledby="s-citar"><h2 id="s-citar">Como citar</h2>
      <p className="about-cite">Silva, Priscila Motta Gadelha. A floresta da sua infância: memória e satélite nos biomas brasileiros. 2026. Disponível em: https://floresta-da-sua-infancia.lovable.app. Dados: Projeto MapBiomas, Coleção 11 da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil, acesso em 25/11/2026.</p>
    </section>

    <div className="action-stack"><Link to="/" className="panel-cta">Fazer o meu chute <ArrowRight aria-hidden="true" /></Link></div>
  </main></div>;
}
