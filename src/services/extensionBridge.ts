import type {
  BrowserTarget,
  ExtensionConnectionStatus,
  ExtensionFillResult,
  ExtensionHandoff,
  GrievanceDraft,
  GrievancePayload,
} from '@/types';
import { IntegrationUnavailableError, type ServiceAvailability } from './errors';

export interface ExtensionBridge {
  getAvailability(): ServiceAvailability;
  detectConnection(target: BrowserTarget): Promise<ExtensionConnectionStatus>;
  sendApprovedHandoff(handoff: ExtensionHandoff): Promise<ExtensionFillResult>;
}

export const stage1ExtensionBridge: ExtensionBridge = {
  getAvailability() {
    return {
      configured: false,
      stageNote: 'Extension packages and runtime messaging are pending Stage 2+ build.',
    };
  },
  async detectConnection() {
    return 'unavailable';
  },
  async sendApprovedHandoff() {
    throw new IntegrationUnavailableError('ExtensionBridge');
  },
};

export interface ExtensionProgressEvent {
  handoffId: string;
  phase: 'connecting' | 'opening_portal' | 'filling_fields' | 'awaiting_manual_verification' | 'error';
  message: string;
}

export interface ExtensionBridgeStatus {
  target: BrowserTarget;
  connection: ExtensionConnectionStatus;
  extensionVersion: string | null;
  lastFillResult: ExtensionFillResult | null;
  errorMessage: string | null;
}

/**
 * Converts a citizen-approved GrievanceDraft into the preliminary shared GrievancePayload
 * agreed with Codex for Opera GX, Chrome, and Edge companion extensions.
 */
export function buildGrievancePayload(draft: GrievanceDraft): GrievancePayload {
  return {
    schemaVersion: 1,
    draftId: draft.id,
    portalId: 'mp-cm-helpline',
    category: draft.category,
    ...(draft.subcategory ? { subcategory: draft.subcategory } : {}),
    state: draft.location.state?.trim() || '',
    district: draft.location.district?.trim() || '',
    ...(draft.location.locality?.trim() ? { locality: draft.location.locality.trim() } : {}),
    ...(draft.suggestedAuthority?.trim() ? { department: draft.suggestedAuthority.trim() } : {}),
    subject: draft.subject,
    description: draft.narrative,
    language: draft.language === 'hi' ? 'hi' : 'en',
  };
}


const IDS: Record<BrowserTarget,string> = {
  opera_gx:'okcdmgcinhocdbfenclkbppidlgcmeeg',
  chrome:'licmpmanandkoiimhnfbnbmfgoploghi',
  edge:'lhmakaieaocclfcfmldmijfbohanggml',
};
type Runtime = {sendMessage: (id:string,request:unknown,callback:(response:unknown)=>void)=>void;lastError?:{message?:string}};
interface JobStatus {handoffId:string;state:'opening'|'filling'|'partial'|'manual';expiresAt:number;filledFields:string[];manualFields:string[];issues:string[]}
interface Reply {protocolVersion:number;requestId:string;ok:boolean;type:string;code?:string;extensionVersion?:string;browserTarget?:string;status?:JobStatus}
function send(target:BrowserTarget,type:string,extra:Record<string,unknown>={},requestId=crypto.randomUUID()):Promise<Reply>{
  return new Promise((resolve,reject)=>{
    const runtime=(window as unknown as {chrome?:{runtime?:Runtime}}).chrome?.runtime;
    if(!runtime?.sendMessage) {reject(new Error('Extension API unavailable'));return;}
    const timer=window.setTimeout(()=>reject(new Error('Extension response timed out')),8000);
    try {runtime.sendMessage(IDS[target],{...extra,protocolVersion:1,requestId,type},(raw)=>{
      window.clearTimeout(timer);
      if(runtime.lastError){reject(new Error(runtime.lastError.message || 'Extension unavailable'));return;}
      const response=raw as Reply|undefined;
      if(!response || response.protocolVersion!==1 || response.requestId!==requestId || (response.ok===true?response.type!==type:response.ok!==false||response.type!=='GRIEVANCE_BRIDGE_ERROR')){reject(new Error('Unexpected extension response'));return;}
      if(!response.ok){reject(new Error(response.code||'Extension rejected request'));return;}
      resolve(response);
    });}catch(err){window.clearTimeout(timer);reject(err);}
  });
}
const disconnected=(target:BrowserTarget):ExtensionBridgeStatus=>({target,connection:'not_detected',extensionVersion:null,lastFillResult:null,errorMessage:'Install or reload Grievance Bridge for this browser, then refresh this page.'});
export const websiteExtensionBridge = {
  getAvailability():ServiceAvailability {return {configured:true,stageNote:'Production packages available; install the matching browser extension.'};},
  async detectConnection(target:BrowserTarget):Promise<ExtensionBridgeStatus>{
    try{
      const r=await send(target,'GRIEVANCE_BRIDGE_PING');
      if(r.browserTarget!==target.replace('_','-')||typeof r.extensionVersion!=='string')return disconnected(target);
      return {target,connection:'connected',extensionVersion:r.extensionVersion,lastFillResult:null,errorMessage:null};
    }catch{return disconnected(target);}
  },
  async detectAny():Promise<ExtensionBridgeStatus>{
    const found=await Promise.all((Object.keys(IDS) as BrowserTarget[]).map(t=>this.detectConnection(t)));
    return found.find(s=>s.connection==='connected')??disconnected('chrome');
  },
  onFillProgress(_handoffId:string,_listener:(progress:ExtensionProgressEvent)=>void):()=>void{return ()=>{};},
  async sendDraft(payload:GrievancePayload,target:BrowserTarget,onProgress?:(status:JobStatus)=>void):Promise<JobStatus>{
    if(!payload.state.trim()||!payload.district.trim()||!payload.subject.trim()||!payload.description.trim())throw new Error('Complete the state, district, subject and description before approving handoff.');
    const id=crypto.randomUUID();
    const reply=await send(target,'GRIEVANCE_BRIDGE_HANDOFF',{citizenApproved:true,payload},id);
    let status=reply.status;
    if(!status?.handoffId)throw new Error('Extension did not return handoff status');
    const deadline=Date.now()+65000;
    while(status.state==='opening'||status.state==='filling'){
      onProgress?.(status);
      if(Date.now()>deadline)throw new Error('Check the extension popup or official form for remaining fields.');
      await new Promise(resolve=>window.setTimeout(resolve,1000));
      const next=await send(target,'GRIEVANCE_BRIDGE_STATUS',{handoffId:status.handoffId});
      if(!next.status)throw new Error('Missing extension status');
      status=next.status;
    }
    onProgress?.(status);
    return status;
  },
  async sendApprovedHandoff(handoff:ExtensionHandoff):Promise<ExtensionFillResult>{
    if(!handoff.citizenExplicitlyApproved||!handoff.grievancePayload)throw new Error('Citizen approval and reviewed payload are required.');
    const connection=await this.detectAny();
    if(connection.connection!=='connected')throw new IntegrationUnavailableError('ExtensionBridge','Companion extension not detected.');
    const result=await this.sendDraft(handoff.grievancePayload,connection.target);
    return {contractVersion:handoff.contractVersion,handoffId:handoff.handoffId,extensionVersion:connection.extensionVersion??'1.0.0',browserTarget:connection.target,adapterId:handoff.adapterId,outcome:result.filledFields.length?'partially_filled':'failed',filledFieldKeys:result.filledFields,skippedFieldKeys:result.manualFields,message:result.issues.join(', '),completedAtIso:new Date().toISOString()};
  }
};
