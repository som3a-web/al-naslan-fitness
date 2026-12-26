// Generic Aria-only relay. No Azure credential is read by this module.
import {ariaInstallation} from './_aria-configuration.mjs';
export async function relayAria(request,env,upstreamFetch=fetch) {
 const preparation=env.VERCEL_ENV==='preview'&&env.ARIA_INSTALLATION_ENABLED!=='owner-approved-private-preview'&&env.ARIA_INSTALLATION_ENABLED!=='owner-approved-live';
 const privateLive=env.VERCEL_ENV==='preview'&&env.ARIA_INSTALLATION_ENABLED==='owner-approved-private-preview';
 const privateMode=preparation||privateLive;
 const legacyProbe=privateMode&&request.method==='GET'&&new URL(request.url).pathname==='/api/voice/realtime/status';
 if(!privateMode&&env.ARIA_INSTALLATION_ENABLED!=='owner-approved-live')return new Response('Aria is inactive',{status:503});
 const url=new URL(request.url);
 const backend=privateMode?ariaInstallation.backendOrigin:env.ARIA_BACKEND_ORIGIN;
 const website=privateMode?ariaInstallation.website:env.ARIA_VERIFIED_WEBSITE;
 const expectedOrigin=privateMode&&env.VERCEL_URL?'https://'+env.VERCEL_URL:env.ARIA_CUSTOMER_ORIGIN;
 if(backend!=='https://api.handsaside.com'||expectedOrigin!==url.origin||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(website||'')||(privateMode&&env.VERCEL_PROJECT_ID!==ariaInstallation.projectId))return new Response(null,{status:403});
 const origin=request.headers.get('origin');
 if((origin&&origin!==url.origin)||(!['GET','HEAD'].includes(request.method)&&origin!==url.origin))return new Response(null,{status:403});
 if(/(?:\.\.|%2e|%2f|%5c|\\)|(?:owner-auth|owner-policy|controller|local-test|text-evaluation|private|journals)/i.test(url.pathname))return new Response(null,{status:404});
 const api=url.pathname.startsWith('/api/voice/')||url.pathname.startsWith('/api/gestureai/visitor/')||url.pathname==='/api/gestureai/website-map';
 if(!api||!['GET','HEAD','POST','DELETE'].includes(request.method))return new Response(null,{status:404});
 if(preparation&&!['GET','HEAD'].includes(request.method))return Response.json({error:'PRIVATE_FINANCIAL_APPROVAL_REQUIRED',providerCreated:false,reservationCreated:false},{status:403});
 if(preparation&&!legacyProbe&&!['/api/voice/preview-readiness','/api/voice/multi/status','/api/voice/server-actions/status','/api/gestureai/visitor/status','/api/gestureai/website-map'].includes(url.pathname))return new Response(null,{status:404});
 if(privateLive&&(!env.ARIA_PRIVATE_PREVIEW_RELAY_SECRET||!/^[a-f0-9]{64}$/.test(env.ARIA_PRIVATE_PREVIEW_RELAY_SECRET)))return Response.json({error:'PRIVATE_RELAY_AUTHORITY_REQUIRED'},{status:503});
 const headers=new Headers();
 for(const[k,v]of request.headers)if(['content-type','accept','accept-language','origin'].includes(k)||/^(x-gestureai-|x-aria-)/.test(k))headers.set(k,v);
 headers.delete('x-aria-private-preview-relay');
 if(privateMode)headers.set('origin',expectedOrigin);
 if(privateLive)headers.set('x-aria-private-preview-relay',env.ARIA_PRIVATE_PREVIEW_RELAY_SECRET);
 const cookie=(request.headers.get('cookie')||'').split(';').map(v=>v.trim()).filter(v=>/^__Host-gestureai-visitor=[a-f0-9]{64}$/.test(v));if(cookie.length===1)headers.set('cookie',cookie[0]);
 const ref=request.headers.get('referer');if(ref){try{const r=new URL(ref);if(r.origin===url.origin)headers.set('referer',r.origin+r.pathname);}catch{}}
 let body;if(!['GET','HEAD'].includes(request.method)){const reader=request.body?.getReader();const parts=[];let bytes=0;if(reader)for(;;){const{done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>262144){await reader.cancel();return new Response(null,{status:413});}parts.push(value);}body=new Uint8Array(bytes);let offset=0;for(const p of parts){body.set(p,offset);offset+=p.byteLength;}}
 const deadline=/\/audio-(send|receive|stream)$/.test(url.pathname)?150000:40000;
 try{const response=await upstreamFetch(new URL((privateMode?'/private-preview/':'/tenants/')+website+(legacyProbe?'/api/voice/preview-readiness':url.pathname)+url.search,backend),{method:request.method,headers,body,redirect:'manual',signal:AbortSignal.any([request.signal,AbortSignal.timeout(deadline)])});
 if(legacyProbe){const state=response.ok?await response.json():null;if(state?.prepared!==true)return new Response('Aria backend unavailable',{status:503});return Response.json({version:1,enabled:false,provider:'azure-realtime',mock:false,speechReplyAllowed:false,maxSessions:0,reason:'PRIVATE_MULTI_SESSION_ONLY',providerCreated:false},{headers:{'cache-control':'no-store'}});}
 const resultHeaders=new Headers({'cache-control':'no-store'});const type=response.headers.get('content-type');if(type)resultHeaders.set('content-type',type);
 const date=response.headers.get('date');if(date&&Number.isFinite(Date.parse(date)))resultHeaders.set('date',date);
 for(const c of response.headers.getSetCookie())if(/^__Host-gestureai-visitor=/.test(c))resultHeaders.append('set-cookie',c);
 return new Response(response.body,{status:response.status,headers:resultHeaders});}catch{return new Response('Aria backend unavailable',{status:503});}
}
export function ariaRelay(request){return relayAria(request,process.env);}
