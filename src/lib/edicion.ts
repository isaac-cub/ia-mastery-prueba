// /edicion/ = solo el doc `edicion` (independiente de `home`). Aquí se adapta a lo que espera Landing.astro.
export function edicionView(d: any) {
  return {
    ...d,
    programaB: { videoTitle: d.programa?.videoTitle, videoNote: d.programa?.videoNote },
    comparativa: d.comparativa?.video ? d.comparativa : undefined,
    estilos: d.estilos?.video ? d.estilos : undefined,
    novedadesWide: d.novedadesWide?.title ? d.novedadesWide : undefined,
  };
}
