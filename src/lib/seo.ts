/** Endereço público da página (o domínio publicado no Lovable). */
export const SITE = 'https://floresta-da-sua-infancia.lovable.app';

/** Metadados de busca e de prévia de link (WhatsApp, redes, Google) de uma página. */
export function seo({ path, title, description, image, alt, socialTitle }: { path: string; title: string; description: string; image: string; alt: string; socialTitle?: string }) {
  const url = `${SITE}${path}`;
  const img = `${SITE}/og/${image}`;
  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:site_name', content: 'A floresta da sua infância' },
      { property: 'og:locale', content: 'pt_BR' },
      { property: 'og:type', content: 'website' },
      { property: 'og:url', content: url },
      { property: 'og:title', content: socialTitle ?? title },
      { property: 'og:description', content: description },
      { property: 'og:image', content: img },
      { property: 'og:image:secure_url', content: img },
      { property: 'og:image:type', content: 'image/png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: alt },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: socialTitle ?? title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: img },
    ],
    links: [{ rel: 'canonical', href: url }],
  };
}

/** Convite que vai junto do resultado quando a pessoa compartilha. */
export function inviteUrl(biome: string, source: string) {
  return `${SITE}/?bioma=${biome}&utm_source=${source}`;
}

/** Texto pronto para o WhatsApp: o resultado da pessoa e o convite "e na sua cidade?". */
export function whatsappText({ place, ref, age, past, today, guess, noun, biome }: { place: string; ref: number; age: number; past: number; today: number; guess: number; noun: string; biome: string }) {
  const lines = [
    `Em ${ref}, quando eu tinha ${age} anos, ${Math.round(past)}% de ${place} era ${noun}. Em 2025, ${Math.round(today)}%.`,
    `Eu chutei ${Math.round(guess / 10)} de cada 10 pedaços.`,
    '',
    `E na sua cidade? Quanto de ${noun} tinha quando você era criança? Faça o seu chute: ${inviteUrl(biome, 'whatsapp-resultado')}`,
  ];
  return lines.join('\n');
}

export const whatsappLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
