import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relayAria } from './_aria-relay.mjs';
import { ariaInstallation } from './_aria-configuration.mjs';
const origin='https://test-preview.vercel.app';
const env={VERCEL_ENV:'preview',VERCEL_URL:new URL(origin).hostname,VERCEL_PROJECT_ID:ariaInstallation.projectId};
test('native authorization clock survives the relay without reflecting a client clock',async()=>{
 const upstreamDate='Sat, 26 Dec 2026 09:00:00 GMT';
 const response=await relayAria(new Request(origin+'/api/voice/multi/authorize',{method:'POST',headers:{origin,date:'Sat, 26 Dec 2026 10:00:00 GMT'},body:'{}'}),{...env,ARIA_INSTALLATION_ENABLED:'owner-approved-private-preview',ARIA_PRIVATE_PREVIEW_RELAY_SECRET:'a'.repeat(64)},async(_url,options)=>{
 assert.equal(options.headers.has('date'),false);return Response.json({expiresAt:Date.parse(upstreamDate)+30000},{headers:{date:upstreamDate}});
 });assert.equal(response.headers.get('date'),upstreamDate);assert.equal(response.headers.get('cache-control'),'no-store');
});
test('preparation relay binds the unique project and origin; GET readiness reaches only the native private namespace',async()=>{
 let calls=0;
 const response=await relayAria(new Request(origin+'/api/voice/preview-readiness'),env,async(url,options)=>{
  calls++;assert.equal(url.origin,ariaInstallation.backendOrigin);assert.equal(url.pathname,'/private-preview/'+ariaInstallation.website+'/api/voice/preview-readiness');assert.equal(options.headers.get('origin'),origin);assert.equal(options.headers.get('x-aria-private-preview-relay'),null);return Response.json({prepared:true,modelRequests:0});
 });
 assert.equal(response.status,200);assert.equal(calls,1);assert.equal(response.headers.get('cache-control'),'no-store');
});
test('preparation refuses paid mutations, owner routes, forged origins and wrong projects before upstream access',async()=>{
 const noFetch=()=>{throw Error('Unexpected upstream request');};
 for(const path of ['/api/voice/multi/start','/api/voice/multi/stream-admission','/api/gestureai/visitor/enroll'])assert.equal((await relayAria(new Request(origin+path,{method:'POST',headers:{origin},body:'{}'}),env,noFetch)).status,403);
 assert.equal((await relayAria(new Request(origin+'/api/voice/owner-auth'),env,noFetch)).status,404);
 assert.equal((await relayAria(new Request(origin+'/api/voice/preview-readiness',{headers:{origin:'https://attacker.example'}}),env,noFetch)).status,403);
 assert.equal((await relayAria(new Request(origin+'/api/voice/preview-readiness'),{...env,VERCEL_PROJECT_ID:'prj_other'},noFetch)).status,403);
});
test('private funded relay keeps its credential server-side and forwards only the isolated visitor cookie',async()=>{
 const secret='a'.repeat(64);
 const response=await relayAria(new Request(origin+'/api/voice/multi/status',{headers:{cookie:'owner-secret=private; __Host-gestureai-visitor='+'b'.repeat(64),'x-aria-private-preview-relay':'forged',authorization:'private'}}),{...env,ARIA_INSTALLATION_ENABLED:'owner-approved-private-preview',ARIA_PRIVATE_PREVIEW_RELAY_SECRET:secret},async(_url,options)=>{
 assert.equal(options.headers.get('x-aria-private-preview-relay'),secret);assert.equal(options.headers.get('authorization'),null);assert.equal(options.headers.get('cookie'),'__Host-gestureai-visitor='+'b'.repeat(64));return Response.json({enabled:false});
 });assert.equal(response.status,200);assert.equal((await response.text()).includes(secret),false);
});
test('production stays inactive and missing funded authority cannot enable a session',async()=>{
 const noFetch=()=>{throw Error('Unexpected upstream request');};
 assert.equal((await relayAria(new Request('https://naslanfitnesscenter.com/api/voice/multi/status'),{VERCEL_ENV:'production'},noFetch)).status,503);
 assert.equal((await relayAria(new Request(origin+'/api/voice/multi/status'),{...env,ARIA_INSTALLATION_ENABLED:'owner-approved-private-preview'},noFetch)).status,503);
});
test('private legacy capability probe reuses verified readiness and remains disabled; failures grant no authority',async()=>{
 const request=new Request(origin+'/api/voice/realtime/status');
 const response=await relayAria(request,env,async(url)=>{assert.equal(url.pathname,'/private-preview/'+ariaInstallation.website+'/api/voice/preview-readiness');return Response.json({prepared:true,enabled:false,mode:'azure-multi'});});
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{version:1,enabled:false,provider:'azure-realtime',mock:false,speechReplyAllowed:false,maxSessions:0,reason:'PRIVATE_MULTI_SESSION_ONLY',providerCreated:false});
 assert.equal((await relayAria(request,env,async()=>Response.json({prepared:false}))).status,503);
 assert.equal((await relayAria(new Request(origin+'/api/voice/realtime/start',{method:'POST',headers:{origin},body:'{}'}),env,()=>{throw Error('Unexpected upstream');})).status,403);
});
