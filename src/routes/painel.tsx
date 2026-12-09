import { createFileRoute, Link } from '@tanstack/react-router';
import { inviteUrl, seo, whatsappLink } from '@/lib/seo';
import { ArrowRight, MessageCircle, Sprout } from 'lucide-react';
import { MemoryPanel } from '@/components/forest/MemoryPanel';

export const Route = createFileRoute('/painel')({
  head: () => seo({ path: '/painel', image: 'painel.png',
    title: 'O que o Brasil lembra · A floresta da sua infância',
    description: 'Resultados da pesquisa: quanta floresta as pessoas lembram de ter visto na infância e quanto acham que perderam, comparado com os mapas de satélite do MapBiomas.',
    alt: 'O que o Brasil lembra da paisagem da infância: memória x satélite' }),
  component: Painel,
});

function Painel() {
  return <div className="app-shell"><main className="question-page panel-page">
    <div className="question-top"><Link to="/" className="brand-mark"><Sprout aria-hidden="true" /> A floresta da sua infância</Link><span className="step-count">Painel público</span></div>
    <p className="eyebrow">Memória coletiva x satélite</p>
    <h1>O que o Brasil lembra</h1>
    <p className="reveal-sentence">Cada pessoa contou quanta floresta, mata, cerrado, caatinga ou campo nativo lembra de ter visto aos 10 anos no seu município. Aqui juntamos essas lembranças e comparamos com o que os satélites registraram.</p>
    <MemoryPanel />
    <p className="method-note">Os números do satélite vêm do MapBiomas, Coleção 11. <Link to="/sobre">Veja como são calculados</Link>.</p><div className="action-stack"><Link to="/" className="panel-cta">Fazer o meu chute <ArrowRight aria-hidden="true" /></Link><a className="panel-link" href={whatsappLink(`Quanta floresta tinha na sua cidade quando você era criança? Fiz o meu chute e comparei com o satélite do MapBiomas. Faça o seu: ${inviteUrl('amazonia', 'whatsapp-painel').replace('bioma=amazonia&', '')}`)} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" style={{ display: 'inline', width: '1.1em', verticalAlign: '-0.2em' }} /> Convidar alguém pelo WhatsApp</a></div>
  </main></div>;
}
