/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { providerServiceRequestEmail } from './provider-service-request.email';

test('correo de proveedor muestra datos y escapa el contenido de la solicitud', () => {
  const email = providerServiceRequestEmail({
    companyName: 'Eventos & Pruebas',
    companyNit: '900123456-7',
    companySector: 'Eventos <empresariales>',
    eventName: '<Evento>',
    serviceName: 'Sonido',
    description: '<script>alert(1)</script>',
    startDate: '2027-02-15',
    startTime: '14:00',
    endDate: '2027-02-15',
    endTime: '18:00',
    amountCop: 300000,
    responseUrl: 'https://example.test/api/confirmation#id=123&token=abc',
    responseExpiresAt: new Date('2027-02-14T12:00:00Z'),
  });
  assert.match(email.text, /Evento: <Evento>/);
  assert.match(email.text, /Nombre: Eventos & Pruebas/);
  assert.match(email.text, /NIT: 900123456-7/);
  assert.match(email.text, /Sector: Eventos <empresariales>/);
  assert.match(email.html, /Eventos &amp; Pruebas/);
  assert.match(email.html, /900123456-7/);
  assert.match(email.html, /Eventos &lt;empresariales&gt;/);
  assert.match(email.html, /&lt;Evento&gt;/);
  assert.match(email.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(email.html, /<script>/);
  assert.match(email.html, /id=123&amp;token=abc/);
  assert.match(email.html, /300\.000 COP/);
  assert.match(email.html, /Revisar y responder/);
});
