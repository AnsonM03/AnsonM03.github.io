import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getCurrentUser, login, register, logout } from '../src/api/authApi.js';

test('Niet ingelogd: /me 401 geeft null en gebruikt cookies/no-store', async (t) => {
 t.mock.method(globalThis, 'fetch', async (url, options) => {
  assert.equal(url, '/api/auth/me');
  assert.equal(options.credentials, 'same-origin');
  assert.equal(options.cache, 'no-store');
  return new Response(null, {status:401});
 });
 assert.equal(await getCurrentUser(), null);
});
test('Ingelogd: /me geeft gebruiker en rollen', async (t) => {
 const user={id:'test-id',email:'test@example.com',roles:['Gast','Editor']};
 t.mock.method(globalThis, 'fetch', async () => Response.json(user));
 assert.deepEqual(await getCurrentUser(), user);
});
test('Verkeerd wachtwoord blijft herkenbaar als 401', async (t) => {
 t.mock.method(globalThis,'fetch',async()=>Response.json({message:'E-mailadres of wachtwoord is onjuist.'},{status:401}));
 await assert.rejects(login('test@example.com','dummy'),error=>error.status===401 && error.message.includes('onjuist'));
});
test('Registratiefouten uit Identity blijven zichtbaar', async (t) => {
 t.mock.method(globalThis,'fetch',async()=>Response.json({errors:['Email already taken.']},{status:400}));
 await assert.rejects(register('test@example.com','dummy'), /Email already taken/);
});
test('DTO-validatiefouten worden leesbare meldingen', async (t) => {
 t.mock.method(globalThis,'fetch',async()=>Response.json({errors:{Email:['Ongeldig e-mailadres.'],Password:['Wachtwoord ontbreekt.']}},{status:400}));
 await assert.rejects(register('',''), error=>error.message.includes('Ongeldig') && error.message.includes('ontbreekt'));
});
test('Uitloggen accepteert 204 zonder JSON', async (t) => {
 t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:204}));
 await logout();
});
test('Uitloggen met verlopen sessie accepteert 401', async (t) => {
 t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:401}));
 await logout();
});
test('Verbindingsfout bij /me wordt geen anonieme sessie', async (t) => {
 t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('fetch failed');});
 await assert.rejects(getCurrentUser(), /Geen verbinding met de API/);
});
test('Afgebroken sessiecontrole blijft herkenbaar', async (t) => {
 const controller=new AbortController(); controller.abort();
 t.mock.method(globalThis,'fetch',async(url,options)=>{throw options.signal.reason;});
 await assert.rejects(getCurrentUser(controller.signal), error=>error.name==='AbortError');
});
