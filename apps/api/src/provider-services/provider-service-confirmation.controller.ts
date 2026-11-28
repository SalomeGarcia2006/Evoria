import { Body, Controller, Get, Header, Post } from '@nestjs/common';
import {
  IsIn,
  IsMongoId,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import { createHash } from 'node:crypto';
import { Public } from '../auth/decorators/public.decorator';
import { ProviderServiceWorkflow } from './provider-service-workflow.service';

export class ProviderConfirmationLinkDto {
  @IsMongoId() serviceId!: string;
  @IsString() @Length(64, 64) token!: string;
}
export class ProviderConfirmationResponseDto extends ProviderConfirmationLinkDto {
  @IsIn(['aceptar', 'rechazar']) decision!: 'aceptar' | 'rechazar';
  @IsOptional() @IsString() @MaxLength(1000) reason?: string;
}

// The token is carried in the URL fragment, never in a query string/access log.
// A GET renders only a generic page: email scanners cannot accept a service.
const script = `const params=new URLSearchParams(location.hash.slice(1));
const credentials={serviceId:params.get('id'),token:params.get('token')};
history.replaceState(null,'',location.pathname);
const output=document.getElementById('details'), actions=document.getElementById('actions');
async function request(path,body){const response=await fetch(location.pathname.replace(/\\/$/,'')+path,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw new Error(Array.isArray(result.message)?result.message.join(' '):result.message||'No se pudo procesar la solicitud.');return result.data;}
const labels={pendiente:'Pendiente de tu respuesta',aceptado_sin_saldo:'Aceptaste. La empresa tiene hasta 24 horas para disponer del presupuesto. El servicio todavía no está asignado.',confirmado:'Servicio asignado',rechazado:'Rechazaste el servicio',vencido:'La solicitud venció',cancelado:'El servicio fue cancelado'};
function show(data){output.textContent='Evento: '+data.eventName+'\\nServicio: '+data.serviceName+'\\nDescripción: '+(data.description||'—')+'\\nInicio: '+data.startDate+' '+(data.startTime||'')+'\\nFin: '+(data.endDate||'—')+' '+(data.endTime||'')+'\\nMonto: '+data.agreedAmountCop.toLocaleString('es-CO')+' COP\\nEstado: '+(labels[data.status]||data.status)+'\\nVence: '+new Date(data.responseExpiresAt).toLocaleString();actions.hidden=!data.canRespond;}
if(!credentials.serviceId||!credentials.token)output.textContent='Vuelve a abrir el enlace de tu correo para consultar la solicitud.';
else request('/details',credentials).then(show).catch(error=>{output.textContent=error.message;});
for(const button of document.querySelectorAll('button'))button.addEventListener('click',async()=>{for(const b of document.querySelectorAll('button'))b.disabled=true;try{show(await request('/respond',{...credentials,decision:button.value,reason:document.getElementById('reason').value}));}catch(error){output.textContent=error.message;actions.hidden=true;}finally{for(const b of document.querySelectorAll('button'))b.disabled=false;}});`;
const hash = createHash('sha256').update(script).digest('base64');
const styles = `*{box-sizing:border-box}body{margin:0;background:#f6f4fb;color:#25233b;font-family:system-ui,-apple-system,sans-serif;line-height:1.55}main{width:min(100% - 32px,660px);margin:48px auto}.brand{font-size:15px;font-weight:800;letter-spacing:.12em;color:#6848d7}.card{margin-top:20px;background:white;border:1px solid #e6e2f2;border-radius:24px;box-shadow:0 16px 45px #34245b12;overflow:hidden}.heading{padding:30px 32px 20px;border-bottom:1px solid #edeaf4}.eyebrow{margin:0;color:#7358d1;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.08em}h1{margin:8px 0;font-size:clamp(24px,5vw,32px);line-height:1.2}.intro{margin:0;color:#625e75}.content{padding:24px 32px 32px}pre{margin:0;padding:20px;border-radius:16px;background:#f7f6fb;color:#39364b;font:inherit;line-height:1.9;white-space:pre-wrap;overflow-wrap:anywhere}label{display:block;margin-top:24px;font-weight:650}textarea{display:block;width:100%;min-height:90px;margin-top:8px;padding:12px;border:1px solid #cbc6dc;border-radius:12px;font:inherit;resize:vertical}textarea:focus{outline:2px solid #7755e0;outline-offset:2px}.buttons{display:flex;gap:12px;flex-wrap:wrap;margin:24px 0 0}button{border:0;border-radius:12px;padding:13px 20px;font:inherit;font-weight:700;cursor:pointer}button[value=aceptar]{background:#6848d7;color:white}button[value=rechazar]{background:white;color:#9c3449;border:1px solid #e1bbc4}button:disabled{opacity:.5;cursor:wait}button:focus-visible{outline:3px solid #a996f0;outline-offset:3px}.note{margin:20px 0 0;color:#716c81;font-size:13px}[hidden]{display:none!important}@media(max-width:500px){main{margin:24px auto}.heading,.content{padding:24px 20px}.buttons button{width:100%}}`;
const styleHash = createHash('sha256').update(styles).digest('base64');
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Confirmación de servicio · EVORIA</title><style>${styles}</style></head><body><main><div class="brand">EVORIA</div><article class="card"><header class="heading"><p class="eyebrow">Solicitud de servicio</p><h1>Confirma tu disponibilidad</h1><p class="intro">Revisa los detalles de la solicitud y cuéntanos si puedes prestar el servicio.</p></header><div class="content"><pre id="details" aria-live="polite">Consultando solicitud…</pre><section id="actions" hidden><label for="reason">Motivo del rechazo (opcional)</label><textarea id="reason" maxlength="1000" placeholder="Si lo deseas, explica por qué no puedes aceptar"></textarea><div class="buttons"><button type="button" value="aceptar">Aceptar servicio</button><button type="button" value="rechazar">Rechazar servicio</button></div></section><p class="note">Abrir este enlace no confirma el servicio. Tu respuesta se registra solo al pulsar una opción.</p><noscript>Activa JavaScript para revisar y responder a la solicitud.</noscript></div></article></main><script>${script}</script></body></html>`;

@Public()
@Controller('provider-service-confirmation')
export class ProviderServiceConfirmationController {
  constructor(private readonly workflow: ProviderServiceWorkflow) {}
  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  @Header('Referrer-Policy', 'no-referrer')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header(
    'Content-Security-Policy',
    `default-src 'none'; script-src 'sha256-${hash}'; style-src 'sha256-${styleHash}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  )
  page() {
    return html;
  }

  @Post('details')
  @Header('Cache-Control', 'no-store')
  async details(@Body() dto: ProviderConfirmationLinkDto) {
    return {
      data: await this.workflow.inspect(dto.serviceId, dto.token),
      message: 'Solicitud consultada.',
    };
  }

  @Post('respond')
  @Header('Cache-Control', 'no-store')
  async respond(@Body() dto: ProviderConfirmationResponseDto) {
    return {
      data: await this.workflow.respond(
        dto.serviceId,
        dto.token,
        dto.decision,
        dto.reason,
      ),
      message: 'Respuesta registrada.',
    };
  }
}
