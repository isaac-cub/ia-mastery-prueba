import { stegaClean } from '@sanity/client/stega';
import seed from '../content/edicion.json';

// /edicion/ = doc `home` + lo que pisa el doc `edicion`. Campo vacío = se queda el de `home`.
const filled = (o: Record<string, any> = {}) =>
  Object.fromEntries(Object.entries(o).filter(([k, v]) => !k.startsWith('_') && v != null && v !== '' && !(Array.isArray(v) && !v.length)));

export function mergeEdicion(home: any, b: any) {
  const answers = new Map(
    (b.faqAnswers ?? []).filter((x: any) => x?.q && x?.a).map((x: any) => [stegaClean(x.q).trim(), x.a]),
  );
  return {
    ...home,
    ...filled({ seoTitle: b.seoTitle, seoDescription: b.seoDescription, brandNote: b.brandNote }),
    hero: { ...home.hero, checks: seed.hero.checks, ...filled(b.hero) },
    programa: { ...home.programa, heading: b.programa?.heading || seed.programa.heading },
    programaB: { ...seed.programa, ...filled(b.programa) },
    dolor: { ...seed.dolor, ...filled(b.dolor) },
    pasos: { ...seed.pasos, ...filled(b.pasos) },
    academia: { ...seed.academia, ...filled(b.academia) },
    closing: { ...home.closing, ...filled(b.closing) },
    comparativa: b.comparativa?.video ? b.comparativa : undefined,
    estilos: b.estilos?.video ? b.estilos : undefined,
    novedadesWide: b.novedadesWide?.title ? b.novedadesWide : undefined,
    faq: { ...home.faq, items: home.faq.items.map((i: any) => ({ ...i, a: answers.get(stegaClean(i.q).trim()) ?? i.a })) },
  };
}
