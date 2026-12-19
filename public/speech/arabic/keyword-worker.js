// A dedicated on-device Arabic recognizer. Never sends audio, transcripts or
// diagnostics to a server. Every runtime/model fetch is same-origin and pinned.
let model,processor,tokenizer,library,busy=false,manifest;
const originalFetch=globalThis.fetch.bind(globalThis);
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
globalThis.fetch=async(input,options={})=>{
 const url=new URL(typeof input==='string'?input:input.url,globalThis.location.href);
 if(url.origin!==globalThis.location.origin||url.username||url.password||url.search||!url.pathname.startsWith('/speech/arabic/')||!['GET','HEAD'].includes(options.method??'GET'))throw Error('Local model fetch rejected');
 const key=url.pathname.slice('/speech/arabic/'.length),pin=manifest?.files[key];if(!pin)throw Error('Unpinned local model asset');
 const response=await originalFetch(url,{...options,credentials:'same-origin',redirect:'error'});if(!response.ok)throw Error('Local asset unavailable');if(options.method==='HEAD')return response;
 const bytes=await response.arrayBuffer();if(bytes.byteLength!==pin.bytes||await hash(bytes)!==pin.sha256)throw Error('Local asset version mismatch');return new Response(bytes,{headers:response.headers,status:response.status});
};
globalThis.onmessage=async event=>{
 const data=event.data;
 if(data?.type==='prepare'){
  try{globalThis.postMessage({type:'phase',phase:'runtime'});manifest=data.manifest;const response=await fetch('/speech/arabic/transformers.min.js');const bytes=await response.arrayBuffer();const blob=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));try{library=await import(blob);}finally{URL.revokeObjectURL(blob);}
   library.env.allowRemoteModels=false;library.env.allowLocalModels=true;library.env.localModelPath='/speech/arabic/';library.env.useBrowserCache=false;
   library.env.backends.onnx.wasm.wasmPaths=new URL('/speech/arabic/',globalThis.location.origin).href;library.env.backends.onnx.wasm.numThreads=1;library.env.backends.onnx.wasm.proxy=false;
   globalThis.postMessage({type:'phase',phase:'model'});processor=await library.AutoProcessor.from_pretrained('Xenova/whisper-tiny');tokenizer=await library.AutoTokenizer.from_pretrained('Xenova/whisper-tiny');model=await library.WhisperForConditionalGeneration.from_pretrained('Xenova/whisper-tiny',{dtype:'q8',device:'wasm'});
   globalThis.postMessage({type:'phase',phase:'warmup'});const input=await processor(new Float32Array(8000));await model.generate({...input,language:'arabic',task:'transcribe',max_new_tokens:2});globalThis.postMessage({type:'ready',ready:true});
  }catch(error){const message=String(error?.message??'');const failure=/version mismatch|unpinned/i.test(message)?'asset-version':/asset unavailable|fetch/i.test(message)?'asset-load':/wasm|webassembly|unsupported|compil|module/i.test(message)?'runtime-unavailable':'initialization-failed';globalThis.postMessage({type:'ready',ready:false,failure});}return;
 }
 if(data?.type!=='decode'||!model||busy||!(data.audio instanceof Float32Array)||data.audio.length>56000)return;
 busy=true;
 try{
  // Decode-token probabilities are not calibrated wake probabilities. Keep the
  // original logits unchanged; do not force a keyword or manufacture confidence.
  const snapshots=[];
  class ScoreProbe extends library.LogitsProcessor{_call(ids,logits){const scores=Float32Array.from(logits.data);let max=-Infinity;for(const s of scores)max=Math.max(max,s);let total=0;for(const s of scores)total+=Math.exp(s-max);snapshots.push({position:ids[0].length,scores,normalizer:max+Math.log(total)});return logits;}}
  const probes=new library.LogitsProcessorList();probes.push(new ScoreProbe());const input=await processor(data.audio);
  const generated=await model.generate({...input,language:'arabic',task:'transcribe',return_timestamps:false,max_new_tokens:24,num_beams:1,do_sample:false,logits_processor:probes});
  const ids=Array.from(generated.data,Number);const probabilities=snapshots.filter(s=>ids[s.position]>=0&&ids[s.position]<50257).map(s=>Math.exp(s.scores[ids[s.position]]-s.normalizer));
  const text=tokenizer.batch_decode(generated,{skip_special_tokens:true})[0]?.trim()??'';
  globalThis.postMessage({type:'keyword',text:text.length<=64?text:'',probability:probabilities.length?Math.min(...probabilities):null});
 }catch{globalThis.postMessage({type:'keyword',text:'',probability:null});}finally{busy=false;data.audio.fill(0);}
};
