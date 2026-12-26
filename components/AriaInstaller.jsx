'use client';
import React,{useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import navigationResourceKey from '../app/nfc-navigation-key.json';

// Leave disabled until native publication, physical acceptance and launch approval.
export function AriaInstaller({enabled=false,contactEditingApproved=false}) {
 const router=useRouter();const[notice,setNotice]=useState('');
 useEffect(()=>{if(!enabled)return;let disposed=false,installation=null;const abort=new AbortController();
 (async()=>{try {
  if(!contactEditingApproved)throw Error('Owner contact-editing approval required');
  const root=document.getElementById('nfc-application-root');
  if(!root)throw Error('Persistent application root required');
  const sdk=await import(/* webpackIgnore: true */ '/gestureai/v1/widget-site.js');
  const publicIndex=await sdk.loadPublicWebsiteIndex(new URL('/api/gestureai/website-map',location.href),{origin:location.origin,pathPrefix:'/'},abort.signal);
  if(disposed)return;
  const module=await import(/* webpackIgnore: true */ '/gestureai/install-aria.mjs');
  const mounted=await module.installAria({root,assetBase:'/gestureai/v1/',pathPrefix:'/',publicIndex,publicIndexUrl:'/api/gestureai/website-map',contactPolicy:{ownerApproved:contactEditingApproved,purpose:'local-contact-edits'},navigationResourceKey,clientNavigate:path=>router.push(path)});
  if(disposed)mounted.dispose();else installation=mounted;
 }catch(error){if(!disposed&&!abort.signal.aborted)setNotice('Aria is temporarily unavailable. You can continue using this website.');}})();
 return()=>{disposed=true;abort.abort();installation?.dispose();};
 },[enabled,contactEditingApproved,router]);
 return notice?<output role='status' data-gestureai-ignore=''>{notice}</output>:null;
}
