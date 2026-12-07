'use strict';
(() => {
 const PORTAL = 'https://cmhelpline.mp.gov.in/Public/OnlineComplaint.aspx';
 const onPortal = () => location.origin + location.pathname === PORTAL && window.top === window;
 const norm = v => String(v).normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase();
 const unique = id => { const a=document.querySelectorAll('[id="'+id+'"]'); return a.length===1?a[0]:null; };
 const own = el => { if (!el || !el.form || el.form.method.toLowerCase()!=='post') return false; try { const a=new URL(el.form.action); return a.origin+a.pathname===PORTAL; } catch {return false;} };
 const visible = el => el && el.getClientRects().length>0 && getComputedStyle(el).visibility==='visible' && !el.matches(':disabled') && !el.readOnly && !el.closest('[hidden],[inert]');
 const sleep = ms => new Promise(r=>setTimeout(r,ms));
 const map = {department:['cmbMainDept','txtDept'],district:['cmbDist','txtdistrict']};
 const placeholder = v => ['', 'select','चयन करे','चयन करें','--select--','-- select --'].includes(norm(v));
 function description() { const el=unique('txtRemarks');return el instanceof HTMLTextAreaElement && el.name==='txtRemarks' && own(el) && visible(el)?el:null; }
 function dropdown(field,label) {
   const [id,inputId]=map[field];const el=unique(id);if(!(el instanceof HTMLSelectElement)||el.name!==id||!own(el)||el.multiple||el.disabled)return null;
   const input=unique(inputId);const custom=input instanceof HTMLInputElement&&input.type==='text'&&input.form===el.form&&input.classList.contains('ui-autocomplete-input')&&input.parentElement===el.nextElementSibling&&input.parentElement.classList.contains('custom-combobox')&&visible(input)?input:null;
   if(!custom&&!visible(el))return null;
   const labels=new Set([norm(label)]);if(field==='district'&&['jabalpur','जबलपुर'].includes(norm(label))){labels.add('jabalpur');labels.add('जबलपुर');}
   const options=[...el.options].filter(o=>o.value.trim()&&o.value!=='0'&&!o.disabled&&!o.hidden&&!o.closest('optgroup:disabled')&&labels.has(norm(o.text)));
   if(options.length!==1||[...el.options].filter(o=>o.value===options[0].value).length!==1)return null;
   return {el,custom,option:options[0]};
 }
 let busy=false;
 async function run(){
   if(busy||!onPortal())return;busy=true;
   try{
     const claim=await chrome.runtime.sendMessage({type:'GB_CLAIM'});if(!claim?.ok)return;
     const draft=claim.draft,issues=new Set(),checks=new Map(),touched=new Set();
     const observe=e=>{if(e.isTrusted&&e.target?.id)touched.add(e.target.id);};
     for(const type of ['input','change','keydown','pointerdown'])document.addEventListener(type,observe,true);
     try{
       if(!['madhya pradesh','mp','m.p.','मध्य प्रदेश','मध्यप्रदेश'].includes(norm(draft.state)))issues.add('STATE_UNSUPPORTED');
       else {
         const end=Math.min(claim.deadline-700,Date.now()+12000);
         const text=draft.description.replace(/\r\n?/g,'\n');
         while(onPortal()&&Date.now()<end){
           for(const field of ['department','district']){
             if(checks.has(field)||!draft[field]||map[field].some(id=>touched.has(id)))continue;
             const d=dropdown(field,draft[field]);if(!d)continue;
             const {el,custom,option}=d;const selected=el.selectedOptions[0];
             if((selected&&selected.value&&selected.value!=='0'&&!placeholder(selected.text)&&selected!==option)||(custom&&!placeholder(custom.value)&&norm(custom.value)!==norm(option.text))){issues.add('FIELD_CONFLICT');continue;}
             if(selected!==option){el.selectedIndex=option.index;if(custom)custom.value=option.text;el.dispatchEvent(new Event('change',{bubbles:true}));}else if(custom&&placeholder(custom.value))custom.value=option.text;
             checks.set(field,()=>{const cur=dropdown(field,draft[field]);return !!cur&&cur.el.selectedOptions[0]===cur.option&&(!cur.custom||norm(cur.custom.value)===norm(cur.option.text));});
           }
           const el=description();
           if(el&&!touched.has('txtRemarks')&&!checks.has('description')){
             if(el.maxLength>=0&&text.length>el.maxLength)issues.add('DESCRIPTION_LENGTH');
             else if(el.value.trim()&&el.value!==text)issues.add('FIELD_CONFLICT');
             else {el.value=text;checks.set('description',()=>description()?.value===text);if(text.trim().length<200)issues.add('DESCRIPTION_LENGTH');}
           }
           if(checks.has('description')&&['department','district'].every(f=>!draft[f]||checks.has(f)))break;
           await sleep(250);
         }
         if(!description())issues.add('FORM_INCOMPATIBLE');
         if(['department','district'].some(f=>draft[f]&&!checks.has(f)))issues.add('OPTIONS_UNAVAILABLE');
         if(touched.size&&[...touched].some(id=>['txtRemarks',...Object.values(map).flat()].includes(id)))issues.add('USER_INTERACTION');
       }
       await sleep(350);
       const filledFields=[...checks].filter(([,verify])=>verify()).map(([field])=>field);
       if(filledFields.length!==checks.size)issues.add('FIELD_CONFLICT');
       await chrome.runtime.sendMessage({type:'GB_FINISH',handoffId:claim.handoffId,result:{filledFields,issues:[...issues]}});
     }finally{for(const type of ['input','change','keydown','pointerdown'])document.removeEventListener(type,observe,true);}
   }catch(e){console.warn('Grievance Bridge could not complete autofill',e?.name||'Error');}finally{busy=false;}
 }
 chrome.runtime.onMessage.addListener((message,sender,reply)=>{if(sender.id===chrome.runtime.id&&message?.type==='GB_RETRY_FILL'&&onPortal()){reply({ok:true});void run();}});
 void run();
})();
