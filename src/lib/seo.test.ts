import { describe, expect, it } from 'vitest';
import { seo, whatsappLink, whatsappText } from './seo';

describe('prévia do link e convite', () => {
  it('usa endereço e imagem absolutos para o WhatsApp ler a prévia', () => {
    const h = seo({ path: '/painel', title: 'T', description: 'D', image: 'painel.png', alt: 'A' });
    expect(h.meta).toContainEqual({ property: 'og:image', content: 'https://floresta-da-sua-infancia.lovable.app/og/painel.png' });
    expect(h.meta).toContainEqual({ property: 'og:url', content: 'https://floresta-da-sua-infancia.lovable.app/painel' });
    expect(h.links).toEqual([{ rel: 'canonical', href: 'https://floresta-da-sua-infancia.lovable.app/painel' }]);
  });
  it('leva o resultado da pessoa e o convite "e na sua cidade?"', () => {
    const t = whatsappText({ place: 'Belém', ref: 2000, age: 10, past: 32.3, today: 29.9, guess: 30, noun: 'floresta', biome: 'amazonia' });
    expect(t).toContain('Em 2000, quando eu tinha 10 anos, 32% de Belém era floresta. Em 2025, 30%.');
    expect(t).toContain('Eu chutei 3 de cada 10 pedaços.');
    expect(t).toContain('E na sua cidade?');
    expect(t).toContain('https://floresta-da-sua-infancia.lovable.app/?bioma=amazonia&utm_source=whatsapp-resultado');
    expect(whatsappLink(t)).toMatch(/^https:\/\/wa\.me\/\?text=Em%202000/);
  });
});
