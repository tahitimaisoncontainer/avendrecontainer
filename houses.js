'use strict';
(() => {
 const form=document.querySelector('#house-form');
 form.insertAdjacentHTML('afterbegin',renderIntention('house'));
 document.querySelector('#request-paid-plan').addEventListener('click',()=>{form.elements.demande.value='plan';document.querySelector('#house-request-result').hidden=true;});
 document.querySelector('#request-studio-quote').addEventListener('click',()=>{form.elements.demande.value='studio';document.querySelector('#house-request-result').hidden=true;});
 const variantName=()=>document.querySelector('[name="house-variant"]:checked')?.value==='canape-lit'?'Canapé-lit':'Lit fixe';
 function updateVariant(){
  const sofa=variantName()==='Canapé-lit',file=sofa?'vue-dessus-canape-lit.webp':'vue-dessus-lit-fixe.webp';
  const src='assets/studio-20hc/'+file;
  const image=document.querySelector('#house-variant-image');image.src=src;image.alt='Vue de dessus du Studio 20 HC · Variante '+variantName();
  const zoom=document.querySelector('#house-variant-zoom');zoom.dataset.photo=src;zoom.dataset.caption='Studio 20 HC · Variante '+variantName()+' · Illustration';
  document.querySelector('#house-variant-caption').textContent='Variante '+variantName().toLowerCase()+' · Agrandir';
  document.querySelector('#house-request-result').hidden=true;
 }
 document.querySelectorAll('[name="house-variant"]').forEach(radio=>radio.addEventListener('change',updateVariant));
 form.addEventListener('input',()=>{document.querySelector('#house-request-result').hidden=true;});
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const values=new FormData(form),planOnly=values.get('demande')==='plan';
  const destination=String(values.get('destination')||'').trim()||'À préciser';
  const message=[
   'Bonjour TMC,',
   'Intention : '+intentionLabel(values.get('intention')),
   '',
   planOnly?'Je souhaite recevoir les modalités d’achat du plan coté standard du Studio 20 HC en PDF, au tarif affiché de 45 000 F CFP TTC.':'Je souhaite un devis pour le Studio 20 HC présenté dans la rubrique Maisons sur plan.',
   'Base : 1 conteneur 20 pieds High Cube (6,06 × 2,44 × 2,90 m).',
   planOnly?'Plan standard proposé : variante lit fixe (PC02).':'Variante souhaitée : '+variantName()+'.',
   'Destination : '+destination+'.',
   'Terrasse : '+values.get('terrasse')+'.',
   '',
   String(values.get('message')||'').trim(),
   '',
   planOnly?'Je comprends que l’adaptation au terrain et le dossier complet de permis sont des prestations distinctes.':'Merci de préciser les prestations, le prix et les conditions de livraison et de réalisation.',
   '',
   'Mes coordonnées : [à compléter avant envoi]',
  ].join('\n');
  document.querySelector('#house-prepared-message').value=message;
  document.querySelector('#house-mail-link').href='mailto:tahitimaisoncontainer@gmail.com?subject='+encodeURIComponent((values.get('intention')==='curieux'?'[INFORMATION — CURIEUX] ':'[PROJET] ')+(planOnly?'Achat du plan payant':'Demande de devis')+' · Studio 20 HC · '+variantName())+'&body='+encodeURIComponent(message);
  const result=document.querySelector('#house-request-result');result.hidden=false;result.scrollIntoView({block:'start'});
 });
})();
