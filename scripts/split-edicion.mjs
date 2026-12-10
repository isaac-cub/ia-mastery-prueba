// 3-dic-2026: convierte el doc `edicion` (antes solo diferencias sobre `home`) en un doc completo
// e independiente: copia de `home` (sin legales) + lo propio de /edicion/. Guarda copia de los dos docs antes.
// Con --drop-faq-answers solo quita el campo viejo `faqAnswers` (tras desplegar el código nuevo).
import { createClient } from '@sanity/client'
import { writeFileSync } from 'node:fs'

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID, dataset: process.env.SANITY_DATASET,
  apiVersion: '2024-01-01', token: process.env.SANITY_AUTH_TOKEN, useCdn: false,
})
if (process.argv.includes('--drop-faq-answers')) {
  console.log(await client.patch('edicion').unset(['faqAnswers']).commit())
  process.exit(0)
}
const { home, b } = await client.fetch(`{ "home": *[_id == "home"][0], "b": *[_id == "edicion"][0] }`)
if (b.faq) throw new Error('edicion ya es un doc completo')
writeFileSync(new URL(`./_backup-split-edicion-${Date.now()}.json`, import.meta.url), JSON.stringify({ home, b }, null, 2))

const { _id, _rev, _createdAt, _updatedAt, _type, legal, ...rest } = home
const answers = new Map((b.faqAnswers ?? []).map((x) => [x.q.trim(), x.a]))
const doc = {
  ...rest,
  _id: 'edicion', _type: 'edicion',
  seoTitle: b.seoTitle, seoDescription: b.seoDescription, brandNote: b.brandNote,
  hero: { ...home.hero, ...b.hero },
  programa: { ...home.programa, ...b.programa },
  faq: { ...home.faq, items: home.faq.items.map((i) => ({ ...i, a: answers.get(i.q.trim()) ?? i.a })) },
  closing: { ...home.closing, ...b.closing, note: b.closing.note.replace('7 días de garantía', 'actualizaciones incluidas') },
  comparativa: b.comparativa, novedadesWide: b.novedadesWide, dolor: b.dolor, pasos: b.pasos, academia: b.academia, estilos: b.estilos,
  // Se mantiene hasta desplegar el código nuevo, para que el código viejo siga pintando igual.
  faqAnswers: b.faqAnswers,
}
if (process.argv.includes('--dry')) { writeFileSync(process.argv.at(-1), JSON.stringify(doc, null, 2)); process.exit(0) }
console.log((await client.createOrReplace(doc))._rev)
