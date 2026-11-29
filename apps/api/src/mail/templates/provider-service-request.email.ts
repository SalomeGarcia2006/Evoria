export type ProviderServiceRequestEmail = {
  companyName: string;
  companyNit: string;
  companySector?: string | null;
  eventName: string;
  serviceName: string;
  startDate: string;
  startTime: string | null;
  amountCop: number;
  responseUrl: string;
  responseExpiresAt: Date;
  description?: string | null;
  endDate?: string | null;
  endTime?: string | null;
};

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        character
      ]!,
  );
}

export function providerServiceRequestEmail(
  input: ProviderServiceRequestEmail,
) {
  const amount = new Intl.NumberFormat('es-CO').format(input.amountCop);
  const row = (label: string, value: string) =>
    `<tr><td style="padding:10px 0;color:#5d6b86;vertical-align:top;width:120px">${label}</td><td style="padding:10px 0;color:#14213d;word-break:break-word">${escapeHtml(value)}</td></tr>`;
  const start = `${input.startDate}${input.startTime ? ` ${input.startTime}` : ''}`;
  const end = input.endDate
    ? `${input.endDate}${input.endTime ? ` ${input.endTime}` : ''}`
    : null;
  return {
    subject: 'Solicitud de servicio de EVORIA',
    text: [
      `${input.companyName} solicita tu respuesta para un servicio.`,
      '',
      'Empresa solicitante:',
      `Nombre: ${input.companyName}`,
      `NIT: ${input.companyNit}`,
      ...(input.companySector ? [`Sector: ${input.companySector}`] : []),
      '',
      `Evento: ${input.eventName}`,
      `Servicio: ${input.serviceName}`,
      ...(input.description ? [`Descripción: ${input.description}`] : []),
      `Inicio: ${input.startDate}${input.startTime ? ` ${input.startTime}` : ''}`,
      `Monto acordado: $${amount} COP`,
      ...(input.endDate
        ? [`Fin: ${input.endDate}${input.endTime ? ` ${input.endTime}` : ''}`]
        : []),
      '',
      'Revisa la solicitud y decide si aceptas o rechazas:',
      input.responseUrl,
      '',
      'La solicitud vence 24 horas después de su emisión.',
      `Vencimiento (UTC): ${input.responseExpiresAt.toISOString()}`,
      'Abrir el enlace no confirma el servicio.',
    ].join('\n'),
    html: `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:32px 16px;background:#f3f5fb;font-family:Arial,Helvetica,sans-serif;color:#14213d"><div style="display:none;max-height:0;overflow:hidden;opacity:0">Revisa los detalles y responde a la solicitud de servicio.</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:auto;background:#fff;border:1px solid #e3e8f3;border-radius:18px"><tr><td style="padding:28px 32px;background:#14213d;color:#fff"><p style="margin:0 0 12px;font-size:18px;font-weight:700;letter-spacing:2px">EVORIA<span style="color:#12b5a6">.</span></p><h1 style="margin:0;font-size:25px;line-height:1.3">Solicitud de servicio</h1></td></tr><tr><td style="padding:32px"><p style="margin:0 0 20px;color:#5d6b86;font-size:16px;line-height:1.6"><strong style="color:#14213d">${escapeHtml(input.companyName)}</strong> solicita tu respuesta para el siguiente servicio:</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.5;border-collapse:collapse">${row('Empresa', input.companyName)}${row('NIT', input.companyNit)}${input.companySector ? row('Sector', input.companySector) : ''}${row('Evento', input.eventName)}${row('Servicio', input.serviceName)}${input.description ? row('Descripción', input.description) : ''}${row('Inicio', start)}${end ? row('Fin', end) : ''}${row('Monto acordado', `$${amount} COP`)}</table><p style="margin:26px 0;text-align:center"><a href="${escapeHtml(input.responseUrl)}" style="display:inline-block;padding:14px 24px;background:#12a99b;color:#fff;font-weight:700;text-decoration:none;border-radius:10px">Revisar y responder</a></p><p style="margin:0;color:#5d6b86;font-size:14px;line-height:1.6">La solicitud vence 24 horas después de su emisión. Fecha límite (UTC): ${escapeHtml(input.responseExpiresAt.toISOString())}.</p><p style="margin:20px 0 0;padding-top:20px;border-top:1px solid #e3e8f3;color:#5d6b86;font-size:13px;line-height:1.6">Abrir el enlace no confirma el servicio. Podrás revisar la solicitud y elegir si aceptas o rechazas.</p></td></tr></table></body></html>`,
  };
}
