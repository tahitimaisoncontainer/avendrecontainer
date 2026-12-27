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
