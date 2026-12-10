import { defineType, defineField, defineArrayMember } from 'sanity'

// Helpers ---------------------------------------------------------------
const S = (name: string, title: string, extra: Record<string, any> = {}) =>
  defineField({ name, title, type: 'string', ...extra })

const T = (name: string, title: string, extra: Record<string, any> = {}) =>
  defineField({ name, title, type: 'text', rows: 3, ...extra })

// Lista de strings
const SL = (name: string, title: string) =>
  defineField({ name, title, type: 'array', of: [{ type: 'string' }] })

// Imagen: asset nativo de Sanity (se sube arrastrando; se sirve desde el CDN de Sanity)
const IMG = (name: string, title: string) =>
  defineField({ name, title, type: 'image', options: { hotspot: true } })

// Vídeo: NO se sube a Sanity (se comería el ancho de banda del plan). Se sube a Bunny
// Stream y aquí se pega la URL. También acepta una ruta local /assets/*.mp4.
const VID = (name: string, title: string) =>
  defineField({
    name, title, type: 'url',
    description: 'URL del .mp4 (Bunny Stream) o ruta local, ej. /assets/clip.mp4',
    validation: (r: any) => r.uri({ allowRelative: true, scheme: ['http', 'https'] }),
  })

// Vídeo subido al Studio (mp4). Si existe, manda sobre la URL/ruta de `media`.
// Límite de peso: un clip decorativo pesado hunde la carga en móvil.
const MAX_MB = 4
const VFILE = (name: string, title: string) =>
  defineField({
    name, title, type: 'file',
    options: { accept: 'video/mp4' },
    description: `Sube aquí el .mp4 (máx. ${MAX_MB} MB, sin audio, ~720 px de ancho). Si lo subes, sustituye al vídeo de abajo.`,
    validation: (r: any) => r.custom(async (v: any, ctx: any) => {
      const ref = v?.asset?._ref
      if (!ref) return true
      const size = await ctx.getClient({ apiVersion: '2024-01-01' }).fetch('*[_id == $id][0].size', { id: ref })
      return size > MAX_MB * 1e6
        ? `Este vídeo pesa ${(size / 1e6).toFixed(1)} MB y el máximo es ${MAX_MB} MB: comprímelo (o pásaselo a Isaac) antes de publicarlo.`
        : true
    }),
  })

// Botón / enlace {label, href}
const CTA = (name: string, title: string) =>
  defineField({
    name, title, type: 'object',
    options: { collapsible: true, collapsed: false },
    fields: [S('label', 'Texto del botón'), S('href', 'Enlace (URL o #ancla)')],
  })

// Objeto colapsable de sección
const section = (name: string, title: string, fields: any[]) =>
  defineField({ name, title, type: 'object', options: { collapsible: true, collapsed: true }, fields })

// -----------------------------------------------------------------------
export const homeType = defineType({
  name: 'home',
  title: 'Landing AI Mastery',
  type: 'document',
  description: 'Solo la página principal (iamastery.store). /edicion/ tiene su propio documento, «Landing Edición»; las páginas legales de aquí sirven para las dos.',
  fields: [
    // SEO
    S('seoTitle', 'SEO · Título', { validation: (r: any) => r.required() }),
    T('seoDescription', 'SEO · Descripción'),
    S('announcement', 'Barra superior (aviso)'),

    // Barra de escasez: el aviso de arriba + cuenta atrás. Vuelve a asomar al bajar.
    section('scarcity', 'Barra superior · escasez', [
      S('claim', 'Mensaje'),
      S('badge', 'Etiqueta (texto de reserva si no hay fecha)'),
      defineField({
        name: 'deadline', title: 'Fecha límite', type: 'datetime',
        description: 'Con fecha, la etiqueta se reescribe sola a "Quedan N días". Sin fecha (o pasada y sin renovación), no se muestra. En la etiqueta puedes escribir {fecha} para que salga el día.',
      }),
      defineField({
        name: 'deadlineEvery', title: 'Renovar la fecha límite cada (días)', type: 'number',
        description: 'Si lo rellenas, al vencer la fecha límite se renueva sola sumando este número de días, tantas veces como haga falta. Vacío = caduca de verdad.',
        validation: (r: any) => r.integer().positive(),
      }),
      CTA('cta', 'Botón (solo en escritorio)'),
    ]),

    // Header
    defineField({
      name: 'nav', title: 'Menú (header)', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'navItem',
        fields: [S('label', 'Texto'), S('href', 'Enlace')],
        preview: { select: { title: 'label', subtitle: 'href' } },
      })],
    }),
    CTA('headerCta', 'Botón del header'),

    // Hero
    section('hero', 'Hero (portada)', [
      S('badgeTag', 'Etiqueta azul (ej. Actualizado {mes})', { description: 'Vacío = "Actualizado {mes}". {mes} se sustituye por el mes y año actuales y se renueva solo el día 1 de cada mes.' }),
      S('badge', 'Etiqueta (badge)'),
      S('h1Line1', 'Título · línea 1'),
      S('h1Highlight', 'Título · palabra resaltada'),
      S('h1Line3', 'Título · línea final'),
      T('lead', 'Párrafo (HTML permitido)'),
      CTA('ctaPrimary', 'Botón principal'),
      CTA('ctaSecondary', 'Botón secundario'),
      defineField({
        name: 'avatars', title: 'Avatares (prueba social)', type: 'array',
        of: [defineArrayMember({ type: 'image', options: { hotspot: true } })],
        options: { layout: 'grid' },
      }),
      S('socialProofCount', 'Nº prueba social'),
      S('socialProofText', 'Texto prueba social'),
      S('videoEmbed', 'URL del vídeo (embed)'),
      S('chipBefore', 'Chip · precio de antes (tachado)', { description: 'Vacío = la cifra «Antes» de la sección de los números + $.' }),
      S('chipPrice', 'Chip · precio'),
      S('chipPriceUnit', 'Chip · unidad'),
      S('chipNote', 'Chip · nota'),
      S('handNote', 'Nota manuscrita'),
    ]),

    // Novedades: tarjetas de ofertas de las plataformas (FOMO), justo debajo del hero.
    section('novedades', 'Novedades · ofertas (debajo del vídeo)', [
      S('eyebrow', 'Eyebrow'),
      S('heading', 'Título'),
      S('highlight', 'Título · parte resaltada'),
      T('lead', 'Párrafo'),
      defineField({
        name: 'cards', title: 'Tarjetas (3 o 4)', type: 'array',
        description: 'Si lo dejas vacío salen las tarjetas por defecto.',
        of: [defineArrayMember({
          type: 'object', name: 'oferta',
          fields: [S('tag', 'Cifra grande (ej. GRATIS, -50%)'), S('title', 'Modelo / plataforma'), S('text', 'Frase corta')],
          preview: { select: { title: 'title', subtitle: 'tag' } },
        })],
      }),
      CTA('cta', 'Botón'),
    ]),

    // Marquee
    section('marquee', 'Marquesina + plataformas', [
      SL('tools', 'Herramientas (tachadas)'),
      SL('phrases', 'Frases (doradas)'),
      S('forLabel', 'Etiqueta "Crea para"'),
      SL('platforms', 'Plataformas'),
    ]),

    // Entrada 01
    section('entry01', 'Entrada 01 · La verdad', [
      S('eyebrow', 'Eyebrow'),
      T('heading', 'Título (HTML)'),
      T('para1', 'Párrafo 1'),
      T('listTools', 'Lista herramientas (HTML con <br>)'),
      T('para2', 'Párrafo 2'),
      SL('cons', 'Contras (HTML)'),
      T('para3', 'Párrafo 3'),
      T('question', 'Pregunta destacada'),
      S('handNote', 'Nota manuscrita'),
    ]),

    // Entrada 02
    section('entry02', 'Entrada 02 · El giro', [
      S('eyebrow', 'Eyebrow'),
      S('heading', 'Título'),
      T('para1', 'Párrafo 1'),
      T('para2', 'Párrafo 2'),
      T('para3', 'Párrafo 3'),
      S('cardALabel', 'Tarjeta A · etiqueta'),
      T('cardAText', 'Tarjeta A · texto'),
      S('cardBLabel', 'Tarjeta B · etiqueta'),
      T('cardBText', 'Tarjeta B · texto (HTML)'),
      T('para4', 'Cierre (HTML)'),
      S('handNote', 'Nota manuscrita'),
    ]),

    // Entrada 03
    section('entry03', 'Entrada 03 · Los números', [
      S('eyebrow', 'Eyebrow'),
      S('heading', 'Título'),
      S('beforeLabel', 'Antes · etiqueta'),
      S('beforeValue', 'Antes · valor'),
      S('beforeUnit', 'Antes · unidad'),
      T('beforeText', 'Antes · texto'),
      S('afterBadge', 'Ahora · badge'),
      S('afterLabel', 'Ahora · etiqueta'),
      S('afterValue', 'Ahora · valor (nº anima)'),
      S('afterUnit', 'Ahora · unidad'),
      T('afterText', 'Ahora · texto (HTML)'),
      T('closer', 'Cierre (HTML)'),
    ]),

    // Programa
    section('programa', 'El programa (formatos)', [
      S('eyebrow', 'Eyebrow'),
      T('heading', 'Título (HTML)'),
      T('lead', 'Intro'),
      defineField({
        name: 'cards', title: 'Tarjetas de formato', type: 'array',
        of: [defineArrayMember({
          type: 'object', name: 'formatCard',
          fields: [
            S('type', 'Tipo', { options: { list: ['video', 'image'] } }),
            VFILE('mediaFile', 'Vídeo · subir archivo (si Tipo = video)'),
            VID('media', 'Vídeo · URL o ruta (si no subes archivo)'),
            IMG('image', 'Imagen (si Tipo = image)'),
            S('badge', 'Etiqueta sobre media (opcional)'),
            S('cornerTag', 'Sello esquina (opcional, ej. NUEVO)'),
            S('title', 'Título'),
            T('text', 'Texto'),
          ],
          preview: { select: { title: 'title', subtitle: 'type' } },
        })],
      }),
      section('highlight', 'Formato destacado (avatares clonados)', [
        S('badge', 'Badge'),
        S('title', 'Título'),
        T('text', 'Texto'),
        VFILE('mediaFile', 'Vídeo · subir archivo'), VID('media', 'Vídeo · URL o ruta (si no subes archivo)'),
        S('videoEmbed', 'URL del reproductor de Bunny (embed)', {
          description: 'Si se rellena, sustituye al vídeo en bucle por el reproductor de Bunny (16:9).',
        }),
      ]),
    ]),

    // Nuevas clases
    section('class01', 'Nueva clase 1', [
      S('eyebrow', 'Eyebrow'), S('badge', 'Sello'), S('heading', 'Título'),
      S('lead', 'Subtítulo'), T('body', 'Cuerpo'), VFILE('mediaFile', 'Vídeo · subir archivo'), VID('media', 'Vídeo · URL o ruta (si no subes archivo)'),
      S('videoEmbed', 'URL del reproductor (embed con sonido y botón de play)', {
        description: 'Si se rellena, sustituye al vídeo en bucle por el reproductor de Bunny.',
      }),
      SL('bullets', 'Bullets'),
    ]),
    section('class02', 'Nueva clase 2', [
      S('eyebrow', 'Eyebrow'), S('badge', 'Sello'), S('heading', 'Título'),
      S('lead', 'Subtítulo'), T('body', 'Cuerpo'), VFILE('mediaFile', 'Vídeo · subir archivo'), VID('media', 'Vídeo · URL o ruta (si no subes archivo)'),
      S('videoEmbed', 'URL del reproductor (embed con sonido y botón de play)', {
        description: 'Si se rellena, sustituye al vídeo en bucle por el reproductor de Bunny.',
      }),
      SL('bullets', 'Bullets'),
    ]),

    section('class03', 'Nueva clase 3', [
      S('eyebrow', 'Eyebrow'), S('badge', 'Sello'), S('heading', 'Título'),
      S('lead', 'Subtítulo'), T('body', 'Cuerpo'), VFILE('mediaFile', 'Vídeo · subir archivo'), VID('media', 'Vídeo · URL o ruta (si no subes archivo)'),
      S('videoEmbed', 'URL del reproductor (embed con sonido y botón de play)', {
        description: 'Si se rellena, sustituye al vídeo en bucle por el reproductor de Bunny.',
      }),
      SL('bullets', 'Bullets'),
    ]),

    section('class04', 'Nueva clase 4 (Conviértete en cualquier persona)', [
      S('eyebrow', 'Eyebrow'), S('badge', 'Sello'), S('heading', 'Título'),
      S('lead', 'Subtítulo'), T('body', 'Cuerpo'), VFILE('mediaFile', 'Vídeo · subir archivo'), VID('media', 'Vídeo · URL o ruta (si no subes archivo)'),
      S('videoEmbed', 'URL del reproductor (embed con sonido y botón de play)', {
        description: 'Si se rellena, sustituye al vídeo en bucle por el reproductor de Bunny.',
      }),
      SL('bullets', 'Bullets'),
    ]),

    section('premiumEdit', 'Edición premium (sección destacada)', [
      S('eyebrow', 'Eyebrow'), S('heading', 'Título'),
      S('headingHighlight', 'Título · palabra en dorado'),
      T('body', 'Texto (separa párrafos con una línea en blanco)'),
      S('videoEmbed', 'URL del reproductor de Bunny (embed)'),
    ]),

    // Por dentro (capturas reales de la plataforma)
    section('inside', 'Por dentro (capturas reales)', [
      S('eyebrow', 'Eyebrow'),
      S('heading', 'Título'),
      S('headingHighlight', 'Título · resaltado'),
      T('lead', 'Intro'),
      S('note', 'Pastilla de actualización'),
      S('swipeNote', 'Nota manuscrita del slider'),
      defineField({
        name: 'slides', title: 'Capturas', type: 'array',
        of: [defineArrayMember({
          type: 'object', name: 'insideSlide',
          fields: [IMG('image', 'Captura'), S('title', 'Título'), T('text', 'Texto')],
          preview: { select: { title: 'title', subtitle: 'text', media: 'image' } },
        })],
      }),
      SL('bullets', 'Pastillas de resumen'),
      CTA('cta', 'Botón'),
    ]),

    // Métricas
    defineField({
      name: 'metrics', title: 'Métricas de impacto', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'metric',
        fields: [S('value', 'Valor'), T('text', 'Texto')],
        preview: { select: { title: 'value', subtitle: 'text' } },
      })],
    }),

    // Lo que te llevas
    section('included', 'Lo que te llevas', [
      S('heading', 'Título'),
      S('headingHighlight', 'Título · resaltado'),
      T('lead', 'Intro'),
      SL('items', 'Ítems (HTML permitido)'),
      S('highlightItem', 'Ítem destacado'),
      CTA('cta', 'Botón'),
      S('ctaNote', 'Nota bajo botón'),
    ]),

    // Temario (módulos)
    section('curriculum', 'Temario (módulos)', [
      S('eyebrow', 'Eyebrow'),
      S('heading', 'Título'),
      S('headingHighlight', 'Título · resaltado'),
      T('lead', 'Intro'),
      T('sub', 'Segundo párrafo'),
      S('badge', 'Pastilla de cifras'),
      defineField({
        name: 'items', title: 'Módulos', type: 'array',
        of: [defineArrayMember({
          type: 'object', name: 'module',
          fields: [
            S('tag', 'Etiqueta (MÓDULO 1, NUEVO, BONUS…)'),
            S('title', 'Título'),
            T('text', 'Descripción'),
            SL('bullets', 'Viñetas (opcional)'),
            S('meta', 'Lecciones y duración'),
            defineField({ name: 'hot', title: 'Destacado', type: 'boolean', initialValue: false }),
          ],
          preview: { select: { title: 'title', subtitle: 'meta' } },
        })],
      }),
      S('total', 'Línea de totales'),
      S('close', 'Cierre'),
      CTA('cta', 'Botón'),
    ]),

    // Filosofía
    section('philosophy', 'Filosofía', [
      S('headingA', 'Título · línea 1'),
      S('headingB', 'Título · línea 2'),
      T('para1', 'Párrafo 1'), T('para2', 'Párrafo 2'), T('para3', 'Párrafo 3'),
    ]),

    // Lo que NO es
    section('notIs', 'Lo que NO es', [
      S('eyebrow', 'Eyebrow'),
      S('heading', 'Título (HTML)'),
      defineField({
        name: 'cards', title: 'Tarjetas', type: 'array',
        of: [defineArrayMember({
          type: 'object', name: 'notIsCard',
          fields: [S('title', 'Título'), T('text', 'Texto')],
          preview: { select: { title: 'title' } },
        })],
      }),
      T('isText', 'Lo que SÍ es (HTML)'),
    ]),

    // Testimonios
    section('testimonials', 'Testimonios', [
      S('eyebrow', 'Eyebrow'),
      S('heading', 'Título'),
      defineField({
        name: 'screenshots', title: 'Capturas (DMs)', type: 'array',
        of: [defineArrayMember({
          type: 'object', name: 'screenshot',
          fields: [IMG('src', 'Imagen'), S('alt', 'Alt (SEO)')],
          preview: { select: { title: 'alt', media: 'src' } },
        })],
      }),
      S('sliderNote', 'Nota del slider'),
      CTA('cta', 'Botón'),
    ]),

    // Certificado
    section('certificate', 'Certificado', [
      S('eyebrow', 'Eyebrow'), S('heading', 'Título'),
      T('para1', 'Párrafo 1'), T('para2', 'Párrafo 2 (HTML)'), T('para3', 'Párrafo 3 (HTML)'),
      T('cardBody', 'Texto del certificado (HTML)'),
      S('founderName', 'Firma · nombre'), S('founderRole', 'Firma · rol'),
    ]),

    // Fundador
    section('founder', 'Quién está detrás', [
      S('eyebrow', 'Eyebrow'), S('heading', 'Título'),
      IMG('image', 'Foto'), S('imageAlt', 'Alt de la foto'),
      T('para1', 'Párrafo 1 (HTML)'), T('para2', 'Párrafo 2 (HTML)'),
      S('handNote', 'Nota manuscrita'),
    ]),

    // Precio
    section('pricing', 'Precio (order box)', [
      S('eyebrow', 'Eyebrow'), S('heading', 'Título'), S('headingHighlight', 'Título · resaltado'),
      T('lead', 'Intro'),
      S('includesTitle', 'Título de "Todo lo que te llevas"'),
      SL('includes', 'Incluye (HTML)'),
      S('bonusTitle', 'Título bonus'),
      SL('bonuses', 'Bonus (HTML)'),
      S('totalValueLabel', 'Etiqueta valor total'), S('totalValue', 'Valor total'),
      IMG('boxImage', 'Imagen del order box'), S('boxImageAlt', 'Alt imagen'),
      S('boxTitle', 'Título order box'), S('discountBadge', 'Badge descuento'),
      S('anchorLabel', 'Etiqueta precio anclaje'), S('anchorPrice', 'Precio anclaje (tachado)'),
      S('price', 'PRECIO'),
      S('priceNote', 'Nota precio (HTML con <br>)'),
      T('priceSub', 'Subtexto precio'),
      CTA('cta', 'Botón de compra'),
      S('guaranteeNote', 'Nota garantía'),
      SL('boxBullets', 'Bullets del box'),
      T('boxFooter', 'Pie del box (HTML)'),
    ]),

    // Garantía
    section('guarantee', 'Garantía', [
      S('days', 'Días (nº)'), S('daysLabel', 'Etiqueta días'), S('heading', 'Título'),
      T('para1', 'Párrafo 1 (HTML)'), T('para2', 'Párrafo 2'),
    ]),

    // FAQ
    section('faq', 'FAQ', [
      S('eyebrow', 'Eyebrow'), S('heading', 'Título'),
      defineField({
        name: 'items', title: 'Preguntas', type: 'array',
        of: [defineArrayMember({
          type: 'object', name: 'faqItem',
          fields: [S('q', 'Pregunta'), T('a', 'Respuesta')],
          preview: { select: { title: 'q' } },
        })],
      }),
    ]),

    // Cierre
    section('closing', 'Cierre', [
      S('eyebrow', 'Eyebrow'),
      S('heading', 'Título (HTML con <br>)'),
      T('body', 'Cuerpo'),
      S('handNote', 'Nota manuscrita'),
      CTA('cta', 'Botón'),
      S('note', 'Nota bajo botón'),
    ]),

    // Footer
    section('footer', 'Footer', [
      S('brandSuffix', 'Sufijo de marca'),
      defineField({
        name: 'links', title: 'Enlaces', type: 'array',
        of: [defineArrayMember({
          type: 'object', name: 'footerLink',
          fields: [S('label', 'Texto'), S('href', 'Enlace')],
          preview: { select: { title: 'label', subtitle: 'href' } },
        })],
      }),
      S('copyright', 'Copyright'),
    ]),

    // Páginas legales: cada una se publica en iamastery.store/<ruta>/
    defineField({
      name: 'legal', title: 'Páginas legales', type: 'array',
      description: 'Texto jurídico de iamastery.store. Cambiarlo tiene consecuencias legales: edítalo solo si sabes lo que haces.',
      of: [defineArrayMember({
        type: 'object', name: 'legalPage',
        fields: [
          S('slug', 'Ruta', { description: 'ej. terminos-y-condiciones. Cambiarla rompe los enlaces existentes.' }),
          S('title', 'Título de la pestaña'),
          S('h1', 'Titular'),
          S('updated', 'Línea de última actualización'),
          defineField({
            name: 'blocks', title: 'Bloques', type: 'array',
            of: [defineArrayMember({
              type: 'object', name: 'legalBlock',
              fields: [
                defineField({
                  name: 'tag', title: 'Tipo', type: 'string',
                  options: { list: [
                    { title: 'Párrafo', value: 'p' },
                    { title: 'Subtítulo', value: 'h2' },
                    { title: 'Punto de lista', value: 'li' },
                  ] },
                  initialValue: 'p',
                }),
                T('text', 'Texto', { rows: 5 }),
              ],
              preview: { select: { title: 'text', subtitle: 'tag' } },
            })],
          }),
        ],
        preview: { select: { title: 'title', subtitle: 'slug' } },
      })],
    }),

    // Sticky bar móvil
    section('stickyBar', 'Barra fija móvil', [
      S('price', 'Precio'), S('anchorPrice', 'Precio tachado'), S('note', 'Nota'),
      CTA('cta', 'Botón'),
    ]),
  ],
  preview: { select: { title: 'seoTitle' } },
})

// Página «reservar llamada» de Content Accelerator (/llamada/). **negrita** en los textos.
const IMGALT = (name: string, title: string) =>
  defineField({
    name, title, type: 'array',
    of: [defineArrayMember({ type: 'image', options: { hotspot: true }, fields: [S('alt', 'Texto alternativo')] })],
  })
const ITEMS = (name: string, title: string, fields: any[]) =>
  defineField({
    name, title, type: 'array',
    of: [defineArrayMember({ type: 'object', fields, preview: { select: { title: fields[0].name, subtitle: fields[1]?.name } } })],
  })

export const llamadaType = defineType({
  name: 'llamada',
  title: 'Página de llamada (Content Accelerator)',
  type: 'document',
  fields: [
    S('seoTitle', 'SEO: título'), S('seoDescription', 'SEO: descripción'),
    S('calendly', 'Enlace de Calendly (todos los botones)'),
    S('cta', 'Texto de los botones'), S('ctaMicro', 'Texto bajo los botones'),
    section('confirm', 'Franja de compra confirmada (vacía = no sale)', [S('text', 'Texto'), S('small', 'Texto pequeño')]),
    section('hero', 'Cabecera', [
      S('eyebrow', 'Etiqueta'), S('h1', 'Titular'), S('h1Highlight', 'Titular: parte resaltada'),
      defineField({ name: 'sub', title: 'Párrafos', type: 'array', of: [{ type: 'text', rows: 2 }] }),
      SL('steps', 'Pasos (3)'),
    ]),
    defineField({
      name: 'vsl', title: 'VSL', type: 'object',
      description: 'Pega el enlace de Bunny o YouTube y activa el interruptor para que aparezca bajo el titular.',
      fields: [
        defineField({ name: 'show', title: 'Mostrar el vídeo', type: 'boolean', initialValue: false }),
        defineField({ name: 'url', title: 'Enlace del vídeo (Bunny o YouTube)', type: 'url' }),
      ],
    }),
    section('testimonials', 'Testimonios', [
      S('h2', 'Título'),
      ITEMS('items', 'Vídeos de YouTube', [S('result', 'Resultado'), S('name', 'Nombre'), S('role', 'Rol (alumno/alumna)'), S('video', 'ID del vídeo de YouTube')]),
      S('wallH3', 'Título de las capturas'),
      IMGALT('wall', 'Capturas'),
    ]),
    section('problem', 'Voy a ser honesto', [
      S('eyebrow', 'Etiqueta'), S('h2', 'Título'),
      defineField({ name: 'paras', title: 'Párrafos', type: 'array', of: [{ type: 'text', rows: 3 }] }),
      S('punch', 'Frase final'),
    ]),
    section('services', 'Servicios', [
      S('eyebrow', 'Etiqueta'), S('h2', 'Título'),
      ITEMS('items', 'Servicios', [S('title', 'Título'), T('body', 'Texto')]),
    ]),
    section('mechanism', 'Mecanismo y bolsa de clientes', [
      S('eyebrow', 'Etiqueta'), S('h2', 'Título'), T('intro', 'Intro'),
      ITEMS('steps', 'Pasos', [S('title', 'Título'), T('body', 'Texto')]),
      S('offersH3', 'Título de las ofertas'), IMGALT('offers', 'Ofertas (capturas)'),
    ]),
    section('fit', 'Para quién es', [
      S('yesH2', 'Título «sí»'), SL('yes', 'Es para ti si'), S('noH2', 'Título «no»'), SL('no', 'No es para ti si'),
    ]),
    section('founder', 'Diego', [
      S('eyebrow', 'Etiqueta'), S('title', 'Título'), S('titleHighlight', 'Título: parte resaltada'),
      defineField({ name: 'body', title: 'Párrafos', type: 'array', of: [{ type: 'text', rows: 3 }] }),
      IMG('photo', 'Foto'),
    ]),
    S('faqTitle', 'FAQ: título'),
    ITEMS('faq', 'FAQ', [S('q', 'Pregunta'), T('a', 'Respuesta')]),
    section('close', 'Cierre', [S('h2', 'Título'), T('body', 'Texto'), T('warning', 'Aviso')]),
    section('sticky', 'Barra fija', [S('title', 'Título'), S('cta', 'Botón')]),
  ],
  preview: { prepare: () => ({ title: 'Página de llamada (Content Accelerator)' }) },
})

// Variante de edición (iamastery.store/edicion/): doc completo e independiente de la Landing
// principal (mismas secciones + las propias de /edicion/). Las páginas legales siguen en «Landing AI Mastery».
const homeField = (n: string): any => (homeType as any).fields.find((f: any) => f.name === n)
// Sección de la principal con subcampos añadidos y/o ocultos (los ocultos no salen en /edicion/).
const variant = (n: string, extra: any[] = [], hide: string[] = []) => {
  const f = homeField(n)
  return { ...f, fields: [...f.fields.map((x: any) => (hide.includes(x.name) ? { ...x, hidden: true } : x)), ...extra] }
}
// Secciones de la principal que /edicion/ no muestra: se guardan pero no se enseñan en el Studio.
const NOT_IN_B = ['entry01', 'entry02', 'entry03', 'metrics', 'class03', 'notIs']
const bOnly: Record<string, any[]> = {
  hero: [
    section('comparativa', 'Comparativa sin/con edición (cabecera)', [
      VID('video', 'Vídeo de la comparativa'),
      S('beforeLabel', 'Etiqueta «sin»'), S('afterLabel', 'Etiqueta «con»'), S('hint', 'Texto bajo la comparativa'),
    ]),
  ],
  novedades: [
    section('novedadesWide', 'Novedades: tarjeta larga (bajo las 4 ofertas)', [
      S('tag', 'Antetítulo'), S('title', 'Título (vacío = no sale)'), T('text', 'Texto'),
    ]),
    section('dolor', 'Dolores de edición (tras Novedades)', [
      S('eyebrow', 'Antetítulo'), S('heading', 'Título'), S('highlight', 'Título: parte subrayada'), T('lead', 'Texto'),
      ITEMS('cards', 'Tarjetas de dolores', [S('title', 'Título'), S('tag', 'Etiqueta (con ✖)'), T('text', 'Texto')]),
      T('note', 'Texto bajo las tarjetas'), S('noteLink', 'Enlace al final de ese texto'),
    ]),
  ],
  premiumEdit: [
    section('estilos', 'Estilos pre-creados', [S('heading', 'Título'), T('text', 'Texto'), VID('video', 'Vídeo')]),
    section('pasos', 'Edita con IA en 3 pasos', [
      S('eyebrow', 'Antetítulo'), S('heading', 'Título'),
      ITEMS('steps', 'Pasos (se numeran solos)', [S('title', 'Título'), T('text', 'Texto')]),
    ]),
  ],
  inside: [
    section('academia', 'Una academia completa de IA', [
      S('eyebrow', 'Antetítulo'), S('heading', 'Título'),
      ITEMS('items', 'Puntos', [S('title', 'Título'), T('text', 'Texto')]),
    ]),
  ],
  footer: [T('brandNote', 'Aviso de marcas (pie de página)')],
}
export const edicionType = defineType({
  name: 'edicion',
  title: 'Landing Edición (/edicion/)',
  type: 'document',
  description: 'Página completa de /edicion/. Lo que cambies aquí solo cambia /edicion/, no la Landing AI Mastery (y al revés). Ojo: el precio, los botones de pago y la fecha límite hay que cambiarlos en las dos.',
  fields: (homeType as any).fields
    .filter((f: any) => f.name !== 'legal')
    .flatMap((f: any) => {
      const base =
        f.name === 'hero' ? variant('hero', [SL('checks', 'Checks bajo el nº de alumnos')], ['chipBefore', 'chipPrice', 'chipPriceUnit', 'chipNote', 'handNote', 'ctaSecondary'])
        : f.name === 'programa' ? variant('programa', [S('videoTitle', 'Título sobre el vídeo del programa'), S('videoNote', 'Nota manuscrita bajo ese título')])
        : f.name === 'class02' || f.name === 'class04' ? variant(f.name, [], ['body'])
        : NOT_IN_B.includes(f.name) ? { ...f, hidden: true }
        : f
      return [base, ...(bOnly[f.name] ?? [])]
    }),
  preview: { prepare: () => ({ title: 'Landing Edición (/edicion/)' }) },
})

export const schemaTypes = [homeType, llamadaType, edicionType]
