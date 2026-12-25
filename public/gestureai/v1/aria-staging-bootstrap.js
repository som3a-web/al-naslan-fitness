// Inert NFC staging bootstrap. No model, submission receiver or credential.
import {createWebsiteIntegration} from '/gestureai/v1/widget-site.js';
const root=document.getElementById('nfc-application-root');
if(!root)throw Error('Reviewed persistent NFC website root required');
const scope={origin:location.origin,pathPrefix:'/'};
const installation=createWebsiteIntegration({root,navigationAncestors:[root,document.scrollingElement],textFields:true,reversibleControls:true,personalData:()=>false,personalPlanning:()=>false,discoverPublicContent:true,sameOriginNavigation:scope,browserHistory:{homePath:'/',publicHashSections:true}});
const widget=document.createElement('script');widget.src='/gestureai/v1/widget.js';widget.dataset.gestureaiAria='1';widget.dataset.gestureaiLocalControlsOnly='1';widget.onload=()=>{if(typeof window.GestureAI?.registerVoiceSite!=='function')throw Error('Matching public SDK/widget required');window.GestureAI.registerVoiceSite(installation.site);};document.body.append(widget);
