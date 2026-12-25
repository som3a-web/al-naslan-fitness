/* Local acoustic name spotting. A keyword result, never an ASR sentence match.
 * Runtime/model are pinned; preparation uses same-origin assets only. */
let spotter,stream,busy=false,epoch=0;
const base='/speech/aria-name/',nativeFetch=globalThis.fetch.bind(globalThis);
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
globalThis.WebSocket=undefined;globalThis.XMLHttpRequest=undefined;
globalThis.onmessage=async({data})=>{
 if(data?.type==='prepare'){
  try{
   const m=data.manifest;if(m?.version!==1||m.model!=='sherpa-onnx-kws-zipformer-gigaspeech-3.3M-2024-01-01'||m.runtimeRevision!=='6a6f3379ba6591bb17baf95537f278d1078d4d53')throw Error('Manifest');
   async function asset(name){const pin=m.files[name];if(!pin||pin.bytes>20000000)throw Error('Pin');const r=await nativeFetch(base+name,{credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Asset');const b=await r.arrayBuffer();if(b.byteLength!==pin.bytes||await hash(b)!==pin.sha256)throw Error('Integrity');return b;}
   const [wasm,model]=await Promise.all([asset('runtime.wasm'),asset('model.data')]);await asset('kws.js');await asset('runtime.js');
   // Emscripten receives verified bytes directly; its XHR/package and remote
   // loader paths are disabled. No speech data can enter asset requests.
   globalThis.fetch=async()=>{throw Error('Runtime network disabled');};
   globalThis.Module={wasmBinary:new Uint8Array(wasm),getPreloadedPackage:()=>model,locateFile:name=>base+(name.endsWith('.wasm')?'runtime.wasm':'model.data'),print:()=>{},printErr:()=>{},
    onAbort:()=>globalThis.postMessage({type:'ready',ready:false,failure:'runtime'}),
    onRuntimeInitialized:()=>{try{
      spotter=createKws(Module,{featConfig:{samplingRate:16000,featureDim:80},modelConfig:{transducer:{encoder:'./encoder.onnx',decoder:'./decoder.onnx',joiner:'./joiner.onnx'},tokens:'./tokens.txt',provider:'cpu',modelType:'',numThreads:1,debug:0,modelingUnit:'bpe',bpeVocab:''},maxActivePaths:4,numTrailingBlanks:1,keywordsScore:3.5,keywordsThreshold:.1,keywords:'',keywordsBuf:'▁A R IA @Aria\n▁ AR IA @Aria\n▁A RI A @Aria',keywordsBufLen:new TextEncoder().encode('▁A R IA @Aria\n▁ AR IA @Aria\n▁A RI A @Aria').length});
      stream=spotter.createStream();globalThis.postMessage({type:'ready',ready:true});
    }catch(error){globalThis.postMessage({type:'ready',ready:false,failure:'model',diagnostic:String(error?.message??'').slice(0,200)});}}};
   importScripts(base+'kws.js');importScripts(base+'runtime.js');
  }catch(error){globalThis.postMessage({type:'ready',ready:false,failure:'preparation',diagnostic:String(error?.message??'').slice(0,200)});}return;
 }
 if(data?.type==='reset'){epoch=data.epoch;try{if(stream)spotter.reset(stream);}catch{}return;}
 if(data?.type!=='audio'||!spotter||!stream||!(data.audio instanceof Float32Array)||data.audio.length>16000)return;
 let stage="input";try{
  if(data.epoch!==epoch||busy)return;busy=true;
  stream.acceptWaveform(16000,data.audio);let iterations=0;
  stage="ready";while(spotter.isReady(stream)){if(++iterations>64)throw Error('Bound');stage="decode";spotter.decode(stream);stage="result";const r=spotter.getResult(stream);
   if(r.keyword==='Aria'){spotter.reset(stream);globalThis.postMessage({type:'detected',epoch,id:data.id,keyword:'Aria'});break;}}
 }catch(error){globalThis.postMessage({type:'failure',failure:'decode',diagnostic:stage+': '+String(error?.message??'').slice(0,180)});}finally{busy=false;data.audio.fill(0);globalThis.postMessage({type:'ack',epoch:data.epoch,id:data.id});}
};

