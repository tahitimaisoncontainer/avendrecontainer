'use strict';
// Envois avec les services et modèles déjà utilisés par le site officiel TMC.
let requestSending=false;
function requestDeliveryState(signature){
 try{const stored=JSON.parse(sessionStorage.getItem('tmc-mail-'+state.reference)||'null');if(stored?.signature===signature)return stored;}catch{}
 return {signature,tmc:false,client:false,accepted:false,pending:false};
}
function rememberDelivery(delivery){try{sessionStorage.setItem('tmc-mail-'+state.reference,JSON.stringify(delivery));}catch{}}
async function postExistingEmailTemplate(payload){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),25000);
 try{
  const response=await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,user_id:'au3T6ceaeV1ANEIkp'}),signal:controller.signal});
  if(!response.ok){const error=new Error('Le service d’envoi a répondu '+response.status+'.');error.httpStatus=response.status;throw error;}
 }finally{clearTimeout(timeout);}
}
async function sendRequest(){
 if(onDemand())return sendCustomRequest(false);
 if(requestSending)return;
 for(let step=0;step<3;step++){const error=validate(step);if(error){state.step=step;setStepRoute();render();showError(...error);return;}}
 const status=document.querySelector('#send-status'),button=document.querySelector('#send-request'),previous=document.querySelector('#previous');
 const signature=JSON.stringify({mode:state.mode,product:state.product,offer:state.offer,qty:state.qty,nom:state.nom,prenom:state.prenom,email:state.email,tel:state.tel,answers:answers(),total:result.total});
 const delivery=requestDeliveryState(signature);status.hidden=false;
 if(delivery.accepted){status.textContent='Cette demande a déjà été envoyée. Consultez votre boîte mail avec la référence '+state.reference+'.';return;}
 if(delivery.pending){status.textContent='Le résultat du précédent envoi est incertain. Vérifiez votre boîte mail avant tout nouvel essai. Contactez TMC au 87 22 65 55 avec la référence '+state.reference+'. Vos réponses sont conservées.';return;}
 requestSending=true;button.disabled=true;previous.disabled=true;button.setAttribute('aria-busy','true');
 const send=async(payload)=>{delivery.pending=true;rememberDelivery(delivery);try{await postExistingEmailTemplate(payload);delivery.pending=false;}catch(error){if(error.httpStatus)delivery.pending=false;rememberDelivery(delivery);throw error;}};
 try{
  if(state.mode==='amenagement'){
   syncAm();
   if(!delivery.tmc){status.textContent='Transmission de votre projet à TMC…';await send({service_id:'service_i0e49ke',template_id:'template_u84704l',template_params:{to_email:'tahitimaisoncontainer@gmail.com',subject:(state.intention==='curieux'?'[INFORMATION — CURIEUX] ':'[PROJET] ')+AW.objetEmailTmc(),message_html:intentionBanner()+AW.courrierHtml(true),reply_to:state.email}});delivery.tmc=true;rememberDelivery(delivery);await new Promise(resolve=>setTimeout(resolve,1200));}
   if(!delivery.client){status.textContent='Envoi de votre récapitulatif…';await send({service_id:'service_i0e49ke',template_id:'template_u84704l',template_params:{to_email:state.email,subject:'Votre projet d’aménagement TMC · '+state.reference,message_html:intentionBanner()+AW.courrierHtml(false),reply_to:'tahitimaisoncontainer@gmail.com'}});delivery.client=true;}
  }else{
   const payload=prepareEmailPayload();if(!payload)throw new Error('La préparation du devis a échoué.');
   payload.template_params.message='Intention : '+intentionLabel()+'\n'+(payload.template_params.message||'');payload.template_params.msg_row='Intention : '+intentionLabel()+' — '+(payload.template_params.msg_row||'');
   BW.switchProduct(state.product);payload.template_params.detail_html=intentionBanner()+(payload.template_params.detail_html||'')+BW.devisResponseButtons(payload.template_params);
   status.textContent='Envoi de votre demande et du devis…';await send(payload);
  }
  delivery.accepted=true;rememberDelivery(delivery);status.textContent='Votre demande a été envoyée. Retrouvez votre récapitulatif dans votre boîte mail, y compris les courriers indésirables. Référence : '+state.reference+'.';button.textContent='Demande envoyée';
 }catch(error){
  status.textContent=(delivery.tmc?'TMC a reçu votre projet, mais l’envoi de votre récapitulatif reste à confirmer. ':'L’envoi n’a pas pu être confirmé. ')+(delivery.pending?'Vérifiez votre boîte mail avant tout nouvel essai. ':'Vous pouvez réessayer. ')+'Vos réponses sont conservées. Contactez TMC au 87 22 65 55 avec la référence '+state.reference+'.';
  button.textContent=delivery.tmc?'Réessayer le récapitulatif':'Réessayer l’envoi';button.disabled=false;
 }finally{requestSending=false;previous.disabled=false;button.removeAttribute('aria-busy');}
}

// Five-step custom requests: independent internal qualification, customer recap,
// and optional later complement under the same reference. No demo transition.
async function sendCustomRequest(extra=false){
 if(requestSending)return;
 for(let step=0;step<SURMESURE.FORM_STEPS;step++){
  if(validate(step)){state.step=step;setStepRoute();render();SURMESURE.showErrors(step);return;}
 }
 if(extra&&!state.envoye){goStep(SURMESURE.FORM_STEPS-1);return;}
 syncAm();
 const status=document.querySelector('#sm-send-status');status.hidden=false;
 const signature=JSON.stringify({kind:extra?'complement':'initial',email:state.email,tel:state.tel,nom:state.nom,prenom:state.prenom,answers:answers(),total:result.total});
 const key='tmc-mail-'+state.reference+(extra?'-complement':'-surmesure');
 let delivery;
 try{delivery=JSON.parse(sessionStorage.getItem(key)||'null');}catch{}
 if(!delivery||delivery.signature!==signature)delivery={signature,tmc:false,client:false,accepted:false,pending:false};
 const remember=()=>{try{sessionStorage.setItem(key,JSON.stringify(delivery));}catch{}};
 const finish=()=>{state.envoye=true;persist();goStep(extra?SURMESURE.DONE:SURMESURE.SENT);};
 if(delivery.accepted){finish();return;}
 if(delivery.pending){status.textContent='Le résultat du précédent envoi est incertain. Vérifiez votre boîte mail avant de réessayer. Vos réponses sont conservées. Contactez TMC au 87 22 65 55 avec la référence '+state.reference+'.';return;}
 const controls=[...document.querySelectorAll('#config-form input,#config-form select,#config-form textarea,#config-form button,.steps button,#reset')].filter(el=>!el.disabled);
 controls.forEach(el=>el.disabled=true);requestSending=true;
 const send=async params=>{
  delivery.pending=true;remember();
  try{await postExistingEmailTemplate({service_id:'service_i0e49ke',template_id:'template_u84704l',template_params:params});delivery.pending=false;}
  catch(error){if(error.httpStatus)delivery.pending=false;remember();throw error;}
 };
 let complete=false;
 try{
  if(!delivery.tmc){
   status.textContent=extra?'Transmission de votre complément à TMC…':'Transmission de votre projet à TMC…';
   const internal=SURMESURE.emailTmc(extra);
   await send({to_email:internal.to_email,subject:(state.intention==='curieux'?'[INFORMATION — CURIEUX] ':'[PROJET] ')+internal.subject,message_html:intentionBanner()+internal.message_html,reply_to:state.email});
   delivery.tmc=true;remember();
   if(!extra)await new Promise(resolve=>setTimeout(resolve,1200));
  }
  if(!extra&&!delivery.client){
   status.textContent='Envoi de votre récapitulatif…';
   const rows=answers().map(([k,v])=>'<tr><th style="text-align:left;padding:8px;border-bottom:1px solid #ddd">'+esc(k)+'</th><td style="padding:8px;border-bottom:1px solid #ddd">'+esc(v)+'</td></tr>').join('');
   await send({to_email:state.email,subject:'Votre projet d’aménagement TMC · '+state.reference,message_html:intentionBanner()+AW.courrierHtml(false)+'<h3>Vos réponses</h3><table style="border-collapse:collapse;width:100%">'+rows+'</table>',reply_to:'tahitimaisoncontainer@gmail.com'});
   delivery.client=true;remember();
  }
  delivery.accepted=true;remember();complete=true;
  if(!extra)state.envois=(state.envois||0)+1;
 }catch(error){
  status.textContent=(delivery.tmc&&!extra?'TMC a reçu votre projet, mais l’envoi de votre récapitulatif reste à confirmer. ':'L’envoi n’a pas pu être confirmé. ')+(delivery.pending?'Vérifiez votre boîte mail avant tout nouvel essai. ':'Vous pouvez réessayer. ')+'Vos réponses sont conservées. Référence : '+state.reference+'. En cas de difficulté, appelez TMC au 87 22 65 55.';
 }finally{
  requestSending=false;controls.forEach(el=>el.disabled=false);
 }
 if(complete)finish();
}
