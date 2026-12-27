'use strict';
if('scrollRestoration' in history)history.scrollRestoration='manual';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fmt=n=>Math.round(n).toLocaleString('fr-FR'),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const headerObserver=new ResizeObserver(entries=>{document.documentElement.style.setProperty('--tmc-header-height',entries[0].target.offsetHeight+'px');});
headerObserver.observe(document.querySelector('header'));
const siteHeader=document.querySelector('header'),menuToggle=document.getElementById('menu-toggle');
function closeMobileMenu(restoreFocus=false){siteHeader.classList.remove('menu-open');menuToggle.setAttribute('aria-expanded','false');menuToggle.querySelector('.menu-label').textContent='Menu';if(restoreFocus)menuToggle.focus();}
menuToggle.addEventListener('click',()=>{const open=menuToggle.getAttribute('aria-expanded')!=='true';siteHeader.classList.toggle('menu-open',open);menuToggle.setAttribute('aria-expanded',String(open));menuToggle.querySelector('.menu-label').textContent=open?'Fermer':'Menu';});
document.getElementById('main-navigation').addEventListener('click',e=>{if(e.target.closest('a'))closeMobileMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuToggle.getAttribute('aria-expanded')==='true')closeMobileMenu(true);});
document.addEventListener('click',e=>{if(!siteHeader.contains(e.target))closeMobileMenu();});
window.matchMedia('(max-width:800px)').addEventListener('change',()=>closeMobileMenu());
const KEY='tmc-project-v1';
const stepLabels=['Votre besoin','Votre livraison','Vos coordonnées','Votre récapitulatif'];
function focusStep(){const el=$('#step-content');el.focus({preventScroll:true});el.scrollIntoView({block:'start',behavior:'auto'});}
function clearFieldError(){$('#field-error')?.remove();$$('#config-form [aria-invalid]').forEach(x=>{x.removeAttribute('aria-invalid');x.removeAttribute('aria-errormessage');});}
function showError(message,key){
 clearFieldError();const el=$('#error'),input=key&&$('#config-form [data-key="'+key+'"]');
 if(!input){el.textContent=message;el.focus({preventScroll:true});el.scrollIntoView({block:'center'});return;}
 el.textContent='';
 const note=document.createElement('span');note.id='field-error';note.className='field-error';note.setAttribute('role','alert');note.textContent=message;
 input.after(note);input.setAttribute('aria-invalid','true');input.setAttribute('aria-errormessage','field-error');
 input.focus({preventScroll:true});input.scrollIntoView({block:'center'});
}
function setStepRoute(){const hash='#'+flowRoute()+'/'+(state.step+1);if(location.hash!==hash)history.pushState(null,'',hash);}

const defaults=()=>({mode:'achat',product:'20',profile:'particulier',qty:1,n20:1,n40:0,usage:'Logement',formule:'Clé en main sans assainissement',prestations:[],surface:13,surfaceManual:false,implantation:'Assemblés en un seul bâtiment',commune:'Papeete',ile:'',acces:"Oui, l'accès est dégagé",livraison:'Jusqu’au terrain, avec déchargement et pose',terrain:'',indivision:'',plan:'',budget:'',financement:'',decision:'',delai:'',nom:'',prenom:'',email:'',tel:'',structure:'',message:'',details:'',parcelle:'',step:0,reference:'TMC-'+new Date().toLocaleDateString('fr-CA',{timeZone:'Pacific/Tahiti'}).replaceAll('-','')+'-'+Array.from(crypto.getRandomValues(new Uint8Array(4)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase()});
let state=defaults(),enginesReady=false,result=null;
const onDemand=()=>state.mode==='amenagement';
// L'onglet sur mesure a son propre formulaire (surmesure.js) : partir sans réponse cochée d'avance.
function prepareOnDemand(){if(onDemand()&&!state.sm)state={...state,...SURMESURE.blank(),step:0};}
const lastStep=()=>onDemand()?SURMESURE.DONE:3;

try{const saved=JSON.parse(sessionStorage.getItem(KEY)||'null');if(saved)state={...state,...saved};}catch{}
let drafts={};
try{drafts=JSON.parse(sessionStorage.getItem(KEY+'-drafts')||'{}')||{};}catch{}
function flowRoute(){return state.mode==='achat'?'achat':state.mode==='offre'?'devis-occasion':'configurateur';}
const contactKeys=['nom','prenom','email','tel'];
function structureName(){return state.profile==='particulier'?'':state.structure;}
function selectFlow(mode){
 if(state.mode!==mode){
  const previous=state;drafts[state.mode]=structuredClone(state);state={...defaults(),...(drafts[mode]||{}),mode};
  // Reprendre les coordonnées déjà saisies dans l'autre parcours, sans remplacer une réponse existante.
  if(contactKeys.every(k=>!state[k]))contactKeys.forEach(k=>state[k]=previous[k]);
 }
 prepareOnDemand();
 if(mode==='offre'){
  const offer=offerCurrent()||TMC_DATA.offers[0];state.offer=offer.ref;state.product=offer.type;
  if(!offer.communes.some(c=>c[0]===state.commune))state.commune=offer.communes[0][0];
 }else if(!onDemand()&&!getCommunes().includes(state.commune))state.commune='Papeete';
}
let BW,AW;
// Liens de comparaison : seuls les choix publics sont transportés dans l’URL.
// Les coordonnées et le message restent dans la session, sans être exposés.
const openingChoices=new URLSearchParams(location.search);
if(['achat','amenagement','offre'].includes(openingChoices.get('mode'))){
 state.mode=openingChoices.get('mode');state.step=0;prepareOnDemand();
 if(['20','40'].includes(openingChoices.get('produit')))state.product=openingChoices.get('produit');
 const selectedOffer=TMC_DATA.offers.find(o=>o.ref===openingChoices.get('offre'));
 if(state.mode==='offre'){
  const o=selectedOffer||TMC_DATA.offers.find(o=>o.ref===state.offer)||TMC_DATA.offers[0];
  state.offer=o.ref;state.product=o.type;state.commune=o.communes[0][0];
 }
 const publicPlaces=[...TMC_DATA.communes.flat().map(c=>c.name.replace(' (livraison incluse)','')),...TMC_DATA.offers.flatMap(o=>o.communes.map(c=>c[0])),'Autre île'];
 if(publicPlaces.includes(openingChoices.get('commune')))state.commune=openingChoices.get('commune');
 const quantity=Number(openingChoices.get('quantite'));
 if(Number.isInteger(quantity)&&quantity>=1&&quantity<=5)state.qty=quantity;
 if(['particulier','entreprise','public','association'].includes(openingChoices.get('profil')))state.profile=openingChoices.get('profil');
}
function syncDisplayLink(){
 const url=new URL(location.href);
 if(!['achat','configurateur','devis-occasion'].includes(url.hash.slice(1).split('/')[0])||!url.searchParams.has('mode'))return;
 url.searchParams.delete('v');url.searchParams.set('rev','OFFICIEL-6');
 url.searchParams.set('mode',state.mode);url.searchParams.set('produit',state.product);
 url.searchParams.set('commune',state.commune);url.searchParams.set('quantite',String(state.qty));url.searchParams.set('profil',state.profile);
 if(state.mode==='offre')url.searchParams.set('offre',state.offer);else url.searchParams.delete('offre');
 history.replaceState(null,'',url);
}
const profileLabels={particulier:'Un particulier',entreprise:'Une entreprise',public:'Une administration publique',association:'Une association'};
const usages=['Logement','Hébergement ou tourisme','Bureau ou activité professionnelle','Atelier ou stockage aménagé','Sanitaires ou vestiaires','Local spécialisé','Autre projet'];
const prestations=['Isolation et habillage intérieur','Électricité et éclairage','Plomberie et sanitaires','Cuisine','Portes, fenêtres et baies vitrées','Ventilation ou climatisation','Toiture de protection','Terrasse et accès','Fondations ou plots','Assainissement et raccordements','Autres prestations','À définir ensemble'];
function persist(){try{drafts[state.mode]=structuredClone(state);sessionStorage.setItem(KEY,JSON.stringify(state));sessionStorage.setItem(KEY+'-drafts',JSON.stringify(drafts));syncDisplayLink();}catch{}}
function toast(t){$('#toast').textContent=t;$('#toast').style.display='block';setTimeout(()=>$('#toast').style.display='none',5000);}
function options(vals,value){return vals.map(x=>{const [v,t]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}" ${String(value)===String(v)?'selected':''}>${esc(t)}</option>`;}).join('');}
function field(label,key,type='text',extra=''){return `<label class="field ${extra}">${label}<input data-key="${key}" type="${type}" value="${esc(state[key])}" ${label.includes('*')?'required aria-required="true"':''} ${['nom','prenom','email','tel'].includes(key)?'autocomplete="'+({nom:'family-name',prenom:'given-name',email:'email',tel:'tel'}[key])+'"':''} ${type==='number'?(key==='surface'?'min="0.1" step="0.1"':'min="0" max="60" step="1"'):''}></label>`;}
function select(label,key,vals,extra=''){return `<label class="field ${extra}">${label}<select data-key="${key}" ${label.includes('*')?'required aria-required="true"':''}>${options(vals,state[key])}</select></label>`;}
function textarea(label,key,extra='full'){return `<label class="field ${extra}">${label}<textarea data-key="${key}">${esc(state[key])}</textarea></label>`;}
function offerCurrent(){return TMC_DATA.offers.find(o=>o.ref===state.offer);}
function getCommunes(){if(state.mode==='offre')return offerCurrent().communes.map(x=>x[0]);if(state.mode==='achat')return TMC_DATA.communes[state.product==='20'?0:1].map(x=>x.name.replace(' (livraison incluse)',''));return AW?AW.COM.map(x=>x[0]):TMC_DATA.communes[0].map(x=>x.name.replace(' (livraison incluse)',''));}
function isOther(){return /^Autre/.test(state.commune);}
function syncBuy(){
 BW.switchProduct(state.product);
 const d=BW.document;
 for(const k of ['nom','prenom','tel','email','message'])d.getElementById(k).value=state[k];
 d.getElementById('entreprise').value=structureName();
 d.getElementById('quantite').value=Number(state.qty)===5?'5+':String(state.qty);
 const cs=d.getElementById('commune');cs.selectedIndex=Math.max(0,TMC_DATA.communes[state.product==='20'?0:1].findIndex(c=>c.name.replace(' (livraison incluse)','')===state.commune));
 d.getElementById('ile').value=state.ile;
 BW.TMCBridge.profile(state.profile==='association'?'entreprise':state.profile);
 return BW.TMCBridge.data();
}
function syncAm(){
 AW.S={besoin:'Aménager un conteneur',reference:state.reference,profil:profileLabels[state.profile],usage:state.usage,n20:state.n20,n40:state.n40,surface:String(state.surface),implantation:state.implantation,commune:state.commune,ile:state.ile,livraison:state.livraison,acces:state.acces,emplacement:state.adresse||state.secteur||'',formule:state.formule,prestationsPerso:state.prestations.join(' · '),prestationsDetailsPerso:state.details,nom:[state.nom,state.prenom].filter(Boolean).join(' '),mail:state.email,tel:state.tel,structure:structureName(),msg:state.message,terrain:state.terrain,indivision:state.indivision,droitUsage:state.indivision,parcelle:state.parcelle,plan:state.plan,enveloppe:state.budget,financement:state.financement,decision:state.decision,delai:state.delai,detailsProjet:state.details};
 AW.S.modules=AW.libelleMod();AW.appliquerFormule();
 return AW.estimationProjet();
}
function calculate(){
 if(!enginesReady)return null;
 if(state.mode==='achat'){
  const d=syncBuy(),c=BW.TMCBridge.constants()[state.product==='20'?0:1],q=Number(state.qty),dest=TMC_DATA.communes[state.product==='20'?0:1].find(x=>x.name.replace(' (livraison incluse)','')===state.commune),delivery=Number(dest?.value)||0,rate=/au quai/.test(state.commune)?0:c.TVA_RATE,dh=Math.round(delivery/(1+rate))*q,oh=c.COUT_OP_HT*q;
  const lines=[{poste:`${q} × conteneur ${state.product==='20'?'20 DRY':'40 HC'} · HT`,value:c.CONTENEUR_HT*q},{poste:'Coûts opérationnels · HT',value:oh},{poste:isOther()?'Fret maritime · à chiffrer':`Transport ${state.commune} · HT`,value:isOther()?null:dh},{poste:'TVA sur les opérations et le transport',value:Math.round(oh*c.COUT_OP_TVA_RATE)+Math.round(dh*rate)}];
  if(state.profile==='public'&&!isOther()){const ht=Math.round((c.CONTENEUR_HT*q+oh+dh)*.15);lines.push({poste:'Gestion commande publique · TTC',value:ht+Math.round(ht*0.16)});}
  return {total:BW.TMCBridge.total(),lines,data:d,partial:isOther(),warnings:isOther()?['Fret maritime et livraison à destination à chiffrer. Le montant affiché est une base départ Papeete.']:[]};
 }
 if(state.mode==='offre'){
  const of=offerCurrent(),cost=of.communes.find(x=>x[0]===state.commune)?.[1]||0,tva=Math.round(of.margin*.16);
  return {total:of.price+of.margin+tva+cost,lines:[{poste:'Conteneur occasion · '+of.ref,value:of.price},{poste:'Frais opérationnels · HT',value:of.margin},{poste:'TVA opérations · 16 %',value:tva},{poste:'Transport · '+state.commune,value:cost}],warnings:[...(of.type==='40'?['État du 40 HC : trous au plafond à reboucher et joints des portes à reprendre. Un grand volume à valoriser pour votre prochain projet.']:[]),'Une seule unité par offre. Vérifiez la disponibilité auprès de TMC au moment de conclure l’achat.']};
 }
 const e=syncAm(),lines=e.lignes.map(l=>({poste:l.poste,value:l.haut,low:l.bas}));
 if(e.haut!==null){const subtotal=lines.reduce((s,l)=>s+l.value,0),rounded=e.transportSepare?subtotal:AW.arrondiHaut(subtotal,100000);if(rounded!==subtotal)lines.push({poste:'Arrondi global du barème existant',value:rounded-subtotal});if(state.profile==='public')lines.push({poste:'Coefficient commande publique du barème existant',value:e.haut-rounded});}
 return {total:e.haut,low:e.bas,lines,warnings:e.manquants,am:e,partial:true,study:AW.tarifEtude(),plans:AW.prixPlan(),personal:AW.formulePersonnalisee()};
}
function renderProject(){
 const mode=state.mode;
 const headings={achat:['Choisissez votre conteneur','Sélectionnez le format et la quantité. Le prix livré sera calculé à l’étape suivante.'],amenagement:['Décrivez votre aménagement','Précisez l’usage, les modules et les prestations souhaitées pour votre projet sur mesure.'],offre:['Votre conteneur d’occasion','Retrouvez l’offre sélectionnée, puis précisez sa destination.']};
 let html='<h2>'+headings[mode][0]+'</h2><p class="hint">'+headings[mode][1]+'</p>';
 if(mode==='achat')html+=`<div class="product-choices">${['20','40'].map(p=>`<button type="button" class="product ${state.product===p?'selected':''}" aria-pressed="${state.product===p}" data-product="${p}"><img src="assets/${p==='20'?'conteneur-20dry.png':'conteneur-40HC.png'}" alt=""><div><strong>${p==='20'?'20 pieds DRY':'40 pieds HC'}</strong><span>${p==='20'?'6,06 × 2,44 × 2,59 m':'12,19 × 2,44 × 2,90 m'}</span><span>${p==='20'?'623 451':'832 451'} XPF TTC · Papeete</span></div></button>`).join('')}</div>`;
 if(mode==='offre')html+=select('Choisissez votre occasion','offer',TMC_DATA.offers.map(o=>[o.ref,o.ref+' · '+o.type+' pieds']),'full')+'<div class="note warning">Chaque offre correspond à un conteneur unique. <a href="#offres">Consultez ses photos dans la rubrique Occasions</a> et vérifiez sa disponibilité avec TMC au moment de conclure l’achat.</div>';
 html+='<div class="fields">'+select('Vous êtes','profile',[['particulier','Particulier'],['entreprise','Entreprise'],['public','Organisme public'],['association','Association']],mode==='achat'?'':'full');
 if(mode==='achat')html+=select('Nombre de conteneurs','qty',Array.from({length:5},(_,i)=>[i+1,(i+1)+' conteneur'+(i?'s':'')]));
 if(mode==='amenagement')html+=select('Usage principal','usage',usages,'full')+field('Nombre de 20 pieds DRY','n20','number')+field('Nombre de 40 pieds HC','n40','number')+field('Surface intérieure indicative (m²)','surface','number')+select('Implantation des modules','implantation',['Assemblés en un seul bâtiment','Séparés, posés indépendamment','Superposés, avec un étage','Je ne sais pas encore'])+select('Formule d’aménagement','formule',['Clé en main sans assainissement','Clé en main avec assainissement','Je choisis mes prestations'],'full');
 html+='</div>';
 if(mode==='amenagement'&&state.formule==='Je choisis mes prestations')html+='<div class="checks">'+prestations.map(p=>`<label class="check"><input type="checkbox" data-prestation="${esc(p)}" ${state.prestations.includes(p)?'checked':''}>${esc(p)}</label>`).join('')+'</div>';
 if(mode==='amenagement')html+='<div class="note">Surface indicative : 13 m² par 20 pieds et 28 m² par 40 pieds, selon les repères existants. La surface réelle et les options seront précisées pendant l’étude.</div>'+textarea('Précisions sur les travaux ou équipements','details');
 return html;
}
function renderDelivery(){
 let html='<h2>Où installer votre conteneur ?</h2><p class="hint">Le lieu et l’accès conditionnent la livraison et la pose.</p><div class="fields">'+select('Commune de livraison','commune',getCommunes(),'full');
 if(isOther())html+=field('Île et commune précises','ile','text','full');
 if(state.mode==='amenagement')html+=select('Livraison souhaitée','livraison',['Jusqu’au terrain, avec déchargement et pose','Au quai uniquement','À définir ensemble'],'full')+select('Accès camion-grue','acces',["Oui, l'accès est dégagé","Non, l'accès est difficile","Je ne sais pas"],'full');
  if(state.mode==='amenagement')html+='</div><details class="optional-details"><summary>Terrain et accès : précisions complémentaires</summary><div class="fields">'+select('Situation du terrain ou de l’emplacement','terrain',['',"Il m'appartient ou je le loue","Achat ou bail en cours de signature","Je l'ai repéré, il n'est pas encore à moi","Je n'ai pas encore de terrain"],'full')+select('Droits d’usage ou accord des propriétaires','indivision',['','Non, je suis seul propriétaire ou titulaire du bail',"Oui, et l'indivision est réglée","Oui, et elle n'est pas réglée","Je ne sais pas"],'full')+field('N° de parcelle (facultatif)','parcelle','text','full');
 if(state.mode==='amenagement')html+='</div></details><div class="fields">';
 html+=state.mode==='amenagement'?field('Date de livraison souhaitée (facultatif)','delai','text','full').replace('<input ','<input placeholder="Ex. : mars 2027, 15 mars 2027 ou 2027" aria-describedby="delivery-date-hint" ')+'<p class="hint full" id="delivery-date-hint">Saisie libre : indiquez un mois, un jour/mois/année ou simplement une année.</p></div>':field('Échéance souhaitée (facultatif)','delai','text','full')+'</div>';
 if(state.mode==='achat'&&/au quai/.test(state.commune))html+='<div class="note warning">Tarif au quai : transport final et pose sur l’île exclus. Desserte Taporo à confirmer. En cas de remplacement par Hawaiki Nui, le tarif source indique 145 000 XPF pour un 20 DRY vide et 235 000 XPF pour un 40 HC vide ; le complément est facturé en sus.</div>';
 if(isOther())html+='<div class="note warning">Le fret maritime n’est pas compris dans le montant affiché. TMC établira un chiffrage séparé.</div>';
 return html;
}
const financingOptions={"particulier":{"q":"Comment envisagez-vous de financer ce projet ?","sub":"Plusieurs réponses possibles si vous combinez plusieurs sources de financement.","multi":true,"options":[{"label":"Fonds propres disponibles","exclusive":false},{"label":"Prêt bancaire déjà accordé","exclusive":false},{"label":"Aide ou subvention déjà versée","exclusive":false},{"label":"Aide ou subvention notifiée, versement à venir","exclusive":false},{"label":"Prêt en cours d'instruction","exclusive":false},{"label":"Le financement reste à monter","exclusive":false},{"label":"Je ne sais pas encore","exclusive":true}]},"public":{"q":"Où en est le budget prévu pour ce projet ?","sub":"Indiquez la situation actuelle du budget de votre administration publique.","multi":false,"options":[{"label":"Budget voté et crédits disponibles","exclusive":false},{"label":"Budget voté, crédits à mobiliser","exclusive":false},{"label":"Budget en cours de validation","exclusive":false},{"label":"Demande de financement ou de subvention en cours","exclusive":false},{"label":"Nous nous renseignons pour préparer le budget","exclusive":false},{"label":"Je ne sais pas, ce point est suivi par un autre service","exclusive":true}]},"association":{"q":"Comment l’association prévoit-elle de financer ce projet ?","sub":"Plusieurs réponses possibles si le projet combine trésorerie, subventions et participations.","multi":true,"options":[{"label":"Trésorerie de l’association disponible","exclusive":false},{"label":"Subvention déjà versée","exclusive":false},{"label":"Subvention accordée, versement à venir","exclusive":false},{"label":"Demande de subvention en cours","exclusive":false},{"label":"Participation de partenaires ou mécènes déjà reçue","exclusive":false},{"label":"Financement en cours de recherche","exclusive":false},{"label":"Je ne sais pas encore","exclusive":true}]},"entreprise":{"q":"Comment l’entreprise prévoit-elle de financer ce projet ?","sub":"Plusieurs réponses possibles si l’entreprise combine plusieurs sources de financement.","multi":true,"options":[{"label":"Trésorerie de l’entreprise disponible","exclusive":false},{"label":"Financement bancaire accordé","exclusive":false},{"label":"Demande de financement bancaire en cours","exclusive":false},{"label":"Apport d’associés disponible","exclusive":false},{"label":"Aide ou subvention déjà versée","exclusive":false},{"label":"Aide ou subvention accordée, versement à venir","exclusive":false},{"label":"Budget d’investissement en cours de validation","exclusive":false},{"label":"Financement à rechercher","exclusive":false},{"label":"Je ne sais pas encore","exclusive":true}]}};
function renderFinancing(){
 const config=financingOptions[state.profile]||financingOptions.particulier,values=config.options.map(o=>o.label),selected=String(state.financement||'').split(' · ').filter(Boolean);
 if(!config.multi)return select('Situation du budget public (facultatif)','financement',[['','Choisir une situation'],...values,...selected.filter(v=>!values.includes(v))],'full');
 const choices=[...config.options,...selected.filter(v=>!values.includes(v)).map(label=>({label,exclusive:false}))];
 return '<fieldset class="funding-choices full"><legend>Financement envisagé (facultatif)</legend><p>'+esc(config.sub)+'</p>'+choices.map(o=>`<label><input type="checkbox" data-financement="${esc(o.label)}" ${selected.includes(o.label)?'checked':''}><span>${esc(o.label)}</span></label>`).join('')+'</fieldset>';
}
const decisionChoices={"particulier":["Je décide seul","Nous décidons en couple ou en famille","Nous n'en avons pas encore parlé","Je décide avec un associé ou ma hiérarchie","Je fais la demande pour quelqu'un d'autre"],"structure":["Oui","Validation en cours","Je me renseigne seulement"]};
function renderDecision(){
 const values=decisionChoices[state.profile==='particulier'?'particulier':'structure'];
 const question=state.profile==='particulier'?'Qui décide du projet avec vous ? (facultatif)':'Le projet est-il déjà validé en interne ? (facultatif)';
 const previous=state.decision&&!values.includes(state.decision)?[[state.decision,'Réponse déjà saisie : '+state.decision]]:[];
 return select(question,'decision',[['','Choisir une réponse'],...values,...previous],'full');
}
function intentionLabel(value=state.intention){return value==='curieux'?'Je suis juste curieux':value==='projet'?'J’ai un projet à chiffrer':'À préciser';}
function intentionBanner(){return '<p style="padding:14px;border:2px solid #c75126"><strong>Intention : '+esc(intentionLabel())+'</strong>'+(state.intention==='curieux'?'<br>Demande d’information, sans projet défini.':'')+'</p>';}
function renderIntention(scope='project'){const value=scope==='project'?state.intention:'';return '<fieldset class="intention-choice"><legend>Où en êtes-vous ? *</legend><p>Pour adapter notre réponse à votre besoin.</p>'+[['projet','J’ai un projet à chiffrer'],['curieux','Je suis juste curieux']].map(([v,label])=>'<label><input type="radio" required name="intention" data-key="intention" value="'+v+'" '+(value===v?'checked':'')+'><span>'+label+'</span></label>').join('')+'</fieldset>';}

function renderContact(){
 let html=renderIntention()+'<h2>Personnaliser votre récapitulatif</h2><p class="profile-reminder">Profil retenu : <strong>'+esc(profileLabels[state.profile])+'</strong>. <a href="#'+flowRoute()+'/1">Modifier dans Besoin</a></p><p class="hint">Vos coordonnées servent à préparer votre récapitulatif et à vous l’envoyer si vous transmettez votre demande. Les champs marqués * sont obligatoires.</p><div class="fields">'+field('Nom *','nom')+field('Prénom','prenom');
 if(state.profile!=='particulier')html+=field(({entreprise:'Nom de votre entreprise *',association:'Nom de votre association *',public:'Nom de votre organisme public *'}[state.profile]),'structure','text','full');
 html+=field('Email *','email','email')+field('Téléphone *','tel','tel');
 if(state.mode==='amenagement')html+=select('Plan ou croquis disponible *','plan',[['','Choisir une réponse'],"Oui, un plan coté","Un croquis à main levée","Non, rien pour l'instant"],'full')+select('Budget prévu pour l’ensemble du projet *','budget',[['','Choisir un budget'],'2 à 3 millions XPF','3 à 5 millions XPF','5 à 10 millions XPF','10 à 20 millions XPF','20 à 30 millions XPF','30 à 50 millions XPF','50 millions XPF et plus',"Je ne sais pas encore, j'ai besoin d'être conseillé"],'full')+'</div><details class="optional-details"><summary>Financement et validation (facultatif)</summary><div class="fields">'+renderFinancing()+renderDecision()+'</div></details><div class="fields">';
 return html+textarea('Message, contraintes ou questions','message')+'</div>';
}
// Réponses saisies aux étapes précédentes, reprises au récapitulatif et dans le PDF.
function answers(){
 if(onDemand())return SURMESURE.answers().filter(([,v])=>String(v??'').trim());
 const list=[['Intention',intentionLabel()],['Profil',profileLabels[state.profile]],['Structure',structureName()]];
 list.push(['Destination',state.commune+(isOther()&&state.ile?' · '+state.ile:'')],['Échéance souhaitée',state.delai]);
 list.push(['Message',state.message]);
 return list.filter(([,v])=>String(v??'').trim());
}
function renderQuote(){
 if(!result)return '<p>Chargement du calculateur…</p>';
 const isAm=state.mode==='amenagement',title=isAm?'Estimation d’aménagement':'Devis d’achat',noPrice=result.total===null;
 let h=`<div class="recap-title"><h2>${title}</h2><span class="quote-ref">${esc(state.reference)}</span></div><p class="hint">${esc(state.nom+' '+state.prenom)} · ${esc(state.commune)}<br>${esc(state.email)} · ${esc(state.tel)}</p><div class="note warning"><strong>DOCUMENT SANS ENGAGEMENT.</strong> ${isAm?'Estimation indicative, hors étude et plan 2D. Le devis final dépend de la validation technique.':'Disponibilité et conditions de livraison à confirmer auprès de TMC.'}</div><table class="quote-lines"><thead><tr><th>Poste</th><th>Montant ${isAm?'indicatif TTC':''}</th></tr></thead><tbody>`;
 h+=result.lines.map(l=>`<tr><td>${esc(l.poste)}</td><td>${l.value===null?'Sur étude':fmt(l.value)+' XPF'}</td></tr>`).join('')+'</tbody></table>';
 h+=`<div class="quote-total">${noPrice?'À chiffrer avec TMC':isAm?(result.personal?'Repère standard : '+fmt(result.low)+' à '+fmt(result.total):'À partir de '+fmt(result.total))+' XPF TTC':fmt(result.total)+' XPF TTC'+(result.partial?' · hors fret':'')}</div>`;
 if(isAm){if(state.profile==='public')h+='<p class="hint">Le coefficient commande publique du barème existant est détaillé dans les lignes et inclus dans le total.</p>';h+=`<div class="note"><b>Étude et plans, facturés séparément</b><br>Étude : ${esc(result.study||'à préciser')}.<br>Plan 2D : ${state.plan==='Oui, un plan coté'?'plan fourni à vérifier':result.plans?fmt(result.plans[0])+' XPF':'à préciser'}. Visuel 3D optionnel : ${result.plans?fmt(result.plans[1])+' XPF':'à préciser'}.<br>Ces prestations nécessitent un accord distinct.</div>`;}
 if(result.warnings?.length)h+='<details open><summary>À préciser avant confirmation</summary><ul class="details-list">'+result.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></details>';
 h+='<details class="answers" open><summary>Vos réponses</summary><dl>'+answers().map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl></details>';
 return h+'<div class="quote-finish"><h3>Votre récapitulatif est prêt</h3><p>Envoyez votre demande à TMC et recevez votre récapitulatif par email.</p></div><p id="send-status" class="note full" role="status" hidden></p><div class="doc-actions"><button type="button" class="btn primary" id="send-request">Envoyer ma demande par email</button><button type="button" class="btn secondary" data-step="0">Modifier mes choix</button></div><p class="hint" style="margin-top:15px">Cette demande ne confirme ni commande ni réservation. TMC précisera la disponibilité, les conditions et la suite du projet.</p>';
}
function renderSummary(){
 const am=onDemand(),live=am&&enginesReady?SURMESURE.price():null,of=offerCurrent(),title=am?'Votre espace aménagé':state.mode==='offre'?of.ref:state.product==='20'?'Conteneur 20 DRY':'Conteneur 40 HC';
 const photo=am?'10-amenagement-cuisine.jpg':state.mode==='offre'?of.folder+'/'+of.photos[0]:state.product==='20'?'conteneur-20dry.png':'conteneur-40HC.png';
 const value=live?live.value.replace(' XPF',''):!result?'Chargement…':result.total===null?'À chiffrer':fmt(result.total);
 const illustration=am?`<div class="plan-preview static-illustration"><img src="assets/illustration-amenagement-coupe.png" alt="Illustration en coupe d’un conteneur aménagé avec chambre, salle d’eau et séjour-cuisine"><span>Illustration d’aménagement · visuel non contractuel</span></div>`:state.mode==='achat'?`<div class="catalog-visual"><img src="assets/${photo}" alt="${esc(title)} · visuel à fond transparent"><span>Visuel illustratif · ${state.product==='20'?'20 pieds DRY':'40 pieds HC'}</span></div>`:`<img src="assets/${photo}" alt="${esc(title)}">`;
 $('#summary').innerHTML=`${illustration}<div class="summary-inner"><small>VOTRE PROJET EN DIRECT</small><h3>${title}</h3><div class="sum-row"><span>Conteneurs</span><b>${am?(+state.n20+ +state.n40?state.n20+' × 20’ + '+state.n40+' × 40’':'À préciser'):state.mode==='offre'?'1 unité':state.qty+' unité'+(state.qty>1?'s':'')}</b></div>${am?'<div class="sum-row"><span>Surface indicative</span><b>'+(state.surface?esc(state.surface)+' m²':'À préciser')+'</b></div>':''}<div class="sum-row"><span>Destination</span><b>${esc((am?SURMESURE.place():state.commune)||'À préciser')}</b></div><div class="sum-row"><span>Profil</span><b>${esc({particulier:'Particulier',entreprise:'Entreprise',public:'Public',association:'Association'}[state.profile]||'À préciser')}</b></div><div style="margin-top:22px"><small>${am?'PRIX INDICATIF'+(live&&!live.prefix?'':result?.personal?' · REPÈRE STANDARD':' · À PARTIR DE'):'TOTAL ESTIMÉ TTC'}</small><div class="sum-total">${value}${(live?live.value.endsWith('XPF'):result?.total!==null&&result)?' <em>XPF</em>':''}</div></div><p>${am?'Hors étude et plan 2D. Options et contraintes à préciser.':result?.partial?'Base départ Papeete · fret à chiffrer.':state.mode==='offre'?'Transport selon la commune. Disponibilité à confirmer.':'Coûts opérationnels et transport calculés selon la commune.'}</p>${am&&result?.study?'<div class="summary-details"><p>Étude séparée : <b>'+esc(result.study)+'</b></p></div>':''}<div class="summary-details">Disponibilité et conditions à confirmer auprès de TMC.</div></div>`;
}
function render(){
 const copy={achat:['Acheter un conteneur','Vente de conteneurs bruts','Choisissez votre conteneur, sa livraison et vos coordonnées pour préparer le devis.'],amenagement:['Estimer mon projet','Aménagement sur mesure','Répondez à quelques questions. Le prix indicatif se met à jour à chaque réponse.'],offre:['Devis pour une occasion','Conteneur d’occasion','Vérifiez l’offre choisie, sa destination et vos coordonnées pour préparer le devis.']}[state.mode];
 const onDemandFlow=onDemand(),labels=onDemandFlow?SURMESURE.titles:stepLabels;
 $('#configurateur').classList.toggle('sm-flow',onDemandFlow);
 $('#flow-title').textContent=copy[0];$('#flow-eyebrow').textContent=copy[1];$('#flow-intro').textContent=copy[2];
 if(enginesReady)result=calculate();
 $('#step-content').innerHTML=onDemandFlow?SURMESURE.render(state.step)+'<p id="sm-send-status" class="note" role="status" hidden></p>':[renderProject,renderDelivery,renderContact,renderQuote][state.step]();
 renderSteps(onDemandFlow);
 $$('.steps button').forEach(b=>{b.classList.toggle('current',+b.dataset.step===state.step);b.setAttribute('aria-current',+b.dataset.step===state.step?'step':'false');});
 $('#step-progress').textContent=state.step<labels.length?'Étape '+(state.step+1)+' sur '+labels.length+' · '+labels[state.step]:'';
 $('#previous').hidden=onDemandFlow?[0,SURMESURE.SENT,SURMESURE.DONE].includes(state.step):state.step===0;
 $('#next').hidden=onDemandFlow?[SURMESURE.SENT,SURMESURE.DONE].includes(state.step):state.step===3;
 $('#next').textContent=onDemandFlow?(state.step===SURMESURE.EXTRA?'Terminer':state.step===SURMESURE.FORM_STEPS-1?'Envoyer':'Continuer'):['Choisir la livraison','Renseigner mes coordonnées','Voir mon récapitulatif',''][state.step];
 $('#previous').textContent=onDemandFlow?'Retour':'Étape précédente';
 $('.step-actions').classList.toggle('empty',$('#previous').hidden&&$('#next').hidden);$('#next').disabled=!enginesReady;$('#error').textContent='';renderSummary();renderProjectStatus();persist();
}
// Quatre étapes pour l'achat et les occasions, cinq pour le sur mesure.
const buySteps=$('.steps').innerHTML;
function renderSteps(onDemandFlow){
 const nav=$('.steps'),flow=onDemandFlow?'sm':'achat';
 if((nav.dataset.flow||'achat')!==flow){nav.innerHTML=onDemandFlow?SURMESURE.steps.map((label,i)=>`<button type="button" data-step="${i}">${i+1} <span>${label}</span></button>`).join(''):buySteps;nav.dataset.flow=flow;}
}
function renderProjectStatus(){
 if(onDemand()){
  const p=enginesReady?SURMESURE.price():{value:'Calcul en cours…',note:''};
  $('#live-price').innerHTML=esc(p.prefix||p.note)+'<b>'+esc(p.value)+'</b>'+(p.prefix?esc(p.note):'');
  $('#project-status').innerHTML='<div><strong>Aménagement sur mesure</strong><span>'+esc(SURMESURE.place()||'Lieu à préciser')+'</span></div><div class="status-price"><strong>'+esc(p.value)+'</strong><span>'+esc(p.prefix?p.prefix+', '+p.note+', hors étude':p.note)+'</span></div>';
  return;
 }
 const label=state.mode==='offre'?'Occasion':'Conteneur brut';
 const price=!result?'Calcul en cours…':result.total===null?'Sur étude':fmt(result.total)+' XPF TTC';
 $('#project-status').innerHTML='<div><strong>'+label+'</strong><span>'+esc(state.commune)+'</span></div><div class="status-price"><strong>'+price+'</strong><span>'+(result?.partial?'Fret à chiffrer séparément':'Selon vos choix et la livraison')+'</span></div>';
}
function validate(step){
 // Les communes viennent du moteur : pas de contrôle avant son chargement (voir init).
 if(onDemand())return enginesReady?SURMESURE.validate(step):null;
 if(step===1&&isOther()&&!state.ile.trim())return ['Précisez l’île et la commune de destination.','ile'];
 if(step===2){if(!['projet','curieux'].includes(state.intention))return ['Choisissez si vous avez un projet ou souhaitez simplement vous renseigner.','intention'];if(!state.nom.trim())return ['Indiquez votre nom.','nom'];if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(state.email))return ['Indiquez une adresse email valide.','email'];if(state.tel.replace(/\D/g,'').length<6)return ['Indiquez un numéro de téléphone valide.','tel'];if(state.profile!=='particulier'&&!state.structure.trim())return ['Indiquez le nom de votre structure.','structure'];}
 return null;
}
function goStep(step){
 if(typeof requestSending!=='undefined'&&requestSending)return;
 if(!Number.isInteger(step)||step<0||step>lastStep())return;
 if(onDemand()&&step>=SURMESURE.SENT&&!state.envoye)step=SURMESURE.FORM_STEPS-1;
 if(step>state.step){for(let i=0;i<Math.min(step,onDemand()?SURMESURE.FORM_STEPS:step);i++){const err=validate(i);if(err){state.step=i;setStepRoute();render();if(onDemand())SURMESURE.showErrors(i);else showError(...err);return;}}}
 state.step=step;setStepRoute();render();focusStep();
}
function submitOnDemand(extra=false){return sendCustomRequest(extra);}
function changeMode(mode){selectFlow(mode);state.step=0;render();}
document.addEventListener('click',e=>{
 if(e.target.closest('.skip-link')){e.preventDefault();$('#contenu').focus();return;}
 const b=e.target.closest('button');if(!b)return;
 if(typeof requestSending!=='undefined'&&requestSending)return;
 if(b.id==='choose-offer'){const target=$('#home-choice-title');target.focus({preventScroll:true});$('#choix-offres').scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
 if(b.dataset.mode)changeMode(b.dataset.mode);
 if(b.dataset.product){state.product=b.dataset.product;if(!getCommunes().includes(state.commune))state.commune=getCommunes()[0];render();}
 if(b.dataset.step!==undefined)goStep(+b.dataset.step);
 if(b.dataset.unit){SURMESURE.setUnits(+state.n20+(b.dataset.unit==='n20'?+b.dataset.delta:0),+state.n40+(b.dataset.unit==='n40'?+b.dataset.delta:0));const id=b.id;render();document.getElementById(id)?.focus({preventScroll:true});}
 if(b.dataset.start){
  selectFlow(b.dataset.start==='amenagement'?'amenagement':'achat');
  if(state.mode==='achat')state.product=b.dataset.start;
  if(!onDemand()&&!getCommunes().includes(state.commune))state.commune='Papeete';
  state.step=0;render();location.hash=flowRoute()+'/1';
 }
 if(b.dataset.offer){selectFlow('offre');state.offer=b.dataset.offer;state.product=offerCurrent().type;state.commune=offerCurrent().communes[0][0];state.step=0;render();location.hash='devis-occasion/1';}
 if(b.id==='previous')goStep(state.step-1);
 if(b.id==='reset')$('#reset-dialog').showModal();
  if(b.id==='cancel-reset')$('#reset-dialog').close();
  if(b.id==='confirm-reset'){$('#reset-dialog').close();const mode=state.mode,offer=state.offer;state={...defaults(),mode,offer};prepareOnDemand();selectFlow(mode);setStepRoute();render();focusStep();}
 if(b.id==='send-request')sendRequest();
 if(b.dataset.filter){$$('[data-filter]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b));});renderGallery(b.dataset.filter);}
 if(b.dataset.photo){const d=$('#lightbox');d.querySelector('img').src=b.dataset.photo;d.querySelector('img').alt=b.dataset.caption;d.querySelector('p').textContent=b.dataset.caption;d.showModal();}
 if(b.id==='legal')$('#legal-dialog').showModal();if(b.classList.contains('close'))b.closest('dialog').close();
});
// Fermer une fenêtre par un clic en dehors de son contenu.
$$('#lightbox,#legal-dialog').forEach(d=>d.addEventListener('click',e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();}));
// Reconstruire l'étape en gardant les rubriques ouvertes et la position du clavier.
function renderKeepingPlace(target){
 const attr=['data-key','data-prestation','data-financement'].find(a=>target.hasAttribute(a)),value=attr&&target.getAttribute(attr);
 if(target.id){const id=target.id;render();document.getElementById(id)?.focus({preventScroll:true});return;}
 const open=$$('.optional-details').map(d=>d.open);render();$$('.optional-details').forEach((d,i)=>d.open=!!open[i]);
 $$('#config-form ['+attr+']').find(x=>x.getAttribute(attr)===value)?.focus({preventScroll:true});
}
$('#config-form').addEventListener('submit',e=>{e.preventDefault();if(!enginesReady)return;
 if(onDemand()){if(state.step===SURMESURE.FORM_STEPS-1)submitOnDemand();else if(state.step===SURMESURE.EXTRA)submitOnDemand(true);else if(state.step<SURMESURE.FORM_STEPS)goStep(state.step+1);return;}
 if(state.step<3)goStep(state.step+1);});
$('#config-form').addEventListener('input',e=>{
 const k=e.target.dataset.key;if(!k)return;
 if(e.target.hasAttribute('aria-invalid'))clearFieldError();
 if(k==='profile'&&state.profile!==e.target.value){state.financement='';state.decision='';}
 const value=e.target.type==='number'?Number(e.target.value):e.target.value;
 if(onDemand()){SURMESURE.change(k,value);SURMESURE.clearError(k);}else state[k]=value;
 if(k==='surface')state.surfaceManual=true;
 if(['n20','n40'].includes(k)&&!state.surfaceManual){state.surface=+state.n20*13+ +state.n40*28;const surfaceInput=$('[data-key=surface]');if(surfaceInput)surfaceInput.value=state.surface;}
 if(enginesReady){result=calculate();renderSummary();renderProjectStatus();}persist();
});
$('#config-form').addEventListener('change',e=>{
 if(e.target.dataset.choice){SURMESURE.change(e.target.dataset.choice,e.target.value);renderKeepingPlace(e.target);return;}
 if(e.target.dataset.financement){
  if(onDemand())state.envoye=false;
  const config=financingOptions[state.profile],v=e.target.dataset.financement,exclusive=config.options.find(o=>o.label===v)?.exclusive;
  let chosen=String(state.financement||'').split(' · ').filter(x=>x&&x!==v);
  if(e.target.checked){chosen=exclusive?[]:chosen.filter(x=>!config.options.find(o=>o.label===x)?.exclusive);chosen.push(v);}
  state.financement=chosen.join(' · ');renderKeepingPlace(e.target);return;
 }
 const k=e.target.dataset.key;
 if(e.target.dataset.prestation){if(onDemand())state.envoye=false;const v=e.target.dataset.prestation;state.prestations=state.prestations.filter(x=>x!==v&&x!=='À définir ensemble');if(e.target.checked){if(v==='À définir ensemble')state.prestations=[];state.prestations.push(v);}}
 if(k==='offer'){state.product=offerCurrent().type;state.commune=offerCurrent().communes[0][0];}
 if(k==='commune'&&!isOther())state.ile='';
 if(['offer','commune','formule','profile'].includes(k)||e.target.dataset.prestation)renderKeepingPlace(e.target);
});
// Revenir à la première étape incomplète si l'adresse demande une étape plus lointaine.
function limitStep(){
 if(onDemand()&&state.step>=SURMESURE.SENT&&!state.envoye)state.step=SURMESURE.FORM_STEPS-1;
 const count=Math.min(state.step,onDemand()?SURMESURE.FORM_STEPS:3);
 for(let i=0;i<count;i++)if(validate(i)){state.step=i;history.replaceState(null,'','#'+flowRoute()+'/'+(i+1));break;}
}
function route(){
 if(typeof requestSending!=='undefined'&&requestSending){history.replaceState(null,'','#'+flowRoute()+'/'+(state.step+1));return;}
 closeMobileMenu();
 const [requested,rawStep]=location.hash.slice(1).split('/');
 const flowModes={configurateur:'amenagement',achat:'achat','devis-occasion':'offre'};
 const isFlow=Object.hasOwn(flowModes,requested);
 const id=isFlow?'configurateur':document.getElementById(requested)?.classList.contains('view')?requested:'accueil';
 if(isFlow)selectFlow(flowModes[requested]);
 $$('.view').forEach(v=>v.hidden=v.id!==id);
 const activeRoute=requested==='devis-occasion'?'offres':isFlow?requested:id;
 $$('header nav a').forEach(a=>{const active=a.hash==='#'+activeRoute;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 if(isFlow){
  const step=Number(rawStep)-1;
  if(rawStep&&Number.isInteger(step)&&step>=0&&step<=lastStep()){
   state.step=step;limitStep();
  }
  render();
 }
 const titleLabel=isFlow?$('#flow-title').textContent:({accueil:'Accueil',maisons:'Maisons sur plan',realisations:'Réalisations',offres:'Occasions',contact:'Contact'}[id]);
 document.title='TMC · '+titleLabel+' · Tahiti Maison Container';
 window.scrollTo(0,0);
 const title=$('#'+id+' h1');if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
 if(id==='maisons'&&['plan','demande'].includes(rawStep)){const target=$(rawStep==='plan'?'#house-plan':'#house-request');requestAnimationFrame(()=>{target.scrollIntoView({block:'start'});});}
}
window.addEventListener('hashchange',route);
window.addEventListener('popstate',route);
function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
function downloadPDF(){
 try{
  if(!window.jspdf)throw new Error('Le générateur PDF est indisponible.');
  const {jsPDF}=window.jspdf;const doc=new jsPDF();let y=24;
  const add=(text,size=10,bold=false)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);const ls=doc.splitTextToSize(String(text).replaceAll('’',"'").replaceAll('−','-').replaceAll('–','-').replaceAll('—','-').replaceAll('\u202f',' ').replaceAll('\u00a0',' '),174);for(const l of ls){if(y>270){doc.addPage();y=24;}doc.text(l,18,y);y+=size*.45+2;}y+=2;};
  doc.setTextColor(24,63,56);add('TAHITI MAISON CONTAINER',19,true);add('DEVIS / ESTIMATION - '+(state.mode==='amenagement'?'ESTIMATION D’AMÉNAGEMENT':'DEVIS D’ACHAT'),12,true);add(state.reference+' - '+new Date().toLocaleDateString('fr-FR',{timeZone:'Pacific/Tahiti'}));add('TMC - Domaine Vaitarua, Afaahiti - NT 710194 - RCS 15 1603 A');add('87 22 65 55 - tahitimaisoncontainer@gmail.com');y+=4;
  add('Client : '+state.nom+' '+state.prenom,11,true);if(structureName())add(structureName());add(state.email+' - '+state.tel);add('Destination : '+state.commune+(isOther()?' - '+state.ile:''));
  if(state.mode==='amenagement'){add('Projet : '+state.n20+' x 20 DRY + '+state.n40+' x 40 HC - '+state.surface+' m²');add(state.usage+' - '+state.formule);add('Implantation : '+state.implantation);}
  y+=4;for(const l of result.lines){add(l.poste,10,true);add(l.value===null?'A chiffrer':fmt(l.value)+' XPF');}
  y+=4;add(result.total===null?'PRIX A PRECISER':(state.mode==='amenagement'?(result.personal?'REPERE STANDARD : '+fmt(result.low)+' a ':'A PARTIR DE '):'TOTAL TTC : ')+fmt(result.total)+' XPF'+(state.mode==='achat'&&result.partial?' - HORS FRET':''),14,true);
  if(state.mode==='amenagement'){if(state.profile==='public')add('Coefficient commande publique du bareme existant inclus dans le total.');add('Etude separee : '+(result.study||'a preciser'));add('Plan 2D : '+(state.plan==='Oui, un plan coté'?'plan fourni a verifier':result.plans?fmt(result.plans[0])+' XPF':'a preciser')+' ; 3D optionnelle : '+(result.plans?fmt(result.plans[1])+' XPF':'a preciser'));add('Estimation indicative non contractuelle. Prestations, quantites et contraintes a valider par etude.');}
  for(const w of result.warnings||[])add('- '+w,9);
  const printed=['Structure','Destination',...(state.mode==='amenagement'?['Usage principal','Formule','Implantation']:[])];
  y+=2;add('VOS REPONSES',11,true);for(const [k,v] of answers())if(!printed.includes(k))add(k+' : '+v);
  add('DOCUMENT SANS ENGAGEMENT : aucune commande ni paiement. Disponibilite et conditions a confirmer avec TMC.',10,true);
  for(let i=1;i<=doc.getNumberOfPages();i++){doc.setPage(i);doc.setFontSize(9);doc.setTextColor(130);doc.text('TMC - '+state.reference+' | '+i+'/'+doc.getNumberOfPages(),18,288);}
  const blob=doc.output('blob');download(blob,state.reference+'.pdf');toast('PDF généré.');return doc;
 }catch(e){toast('PDF non généré : '+e.message);return null;}
}
function prepareEmailPayload(){
 try{let payload;if(state.mode==='achat'){const d=syncBuy();payload={service_id:'service_i0e49ke',template_id:'template_wmeo81k',template_params:{...d,devis_num:state.reference,message:state.message}};}else if(state.mode==='amenagement'){syncAm();payload={service_id:'service_i0e49ke',template_id:'template_u84704l',template_params:{to_email:state.email,subject:'Votre projet TMC - '+state.reference,message_html:AW.courrierHtml(false),reply_to:'tahitimaisoncontainer@gmail.com'}};}else{const totalText=fmt(result.total)+' XPF TTC',rows=result.lines.map(l=>'<tr><td>'+esc(l.poste)+'</td><td>'+fmt(l.value)+' XPF</td></tr>').join('');payload={service_id:'service_i0e49ke',template_id:'template_wmeo81k',template_params:{devis_num:state.reference,devis_date:new Date().toLocaleDateString('fr-FR',{timeZone:'Pacific/Tahiti'}),client_nom:state.nom+' '+state.prenom,client_type:'Offre spéciale',client_entreprise:structureName()||'—',client_tel:state.tel,client_email:state.email,email:state.email,commune:state.commune,commune_val:'',delivery_cost:0,quantite:'1',quantite_num:1,rows_html:rows,detail_html:'',lettres_html:BW.montantEnLettres20(result.total),msg_row:result.warnings.join(' ')+' '+state.message,message:offerCurrent().ref+' - '+result.warnings.join(' ')+' '+state.message,total:totalText,total_ttc:totalText,total_ht:'—',total_tva:'—',prix_unitaire:totalText,livraison:'Incluse — '+state.commune,cout_operationnel:'Inclus',surcharge:'Non',frais_gestion:'Non',validite:"jusqu'à la vente du conteneur",cond_validite:"Offre sous réserve de disponibilité : l'unité proposée est unique. Confirmation écrite de TMC requise.",paiement_condition:'Règlement à la commande, par virement. Coordonnées bancaires communiquées avec la confirmation.',ile:''}};}
 return payload;
 }catch(e){toast('Préparation du mail impossible : '+e.message);return null;}
}
const photos=[['06-maison-container-exterieur.jpg','Maison conteneur · extérieur','habitat'],['07-maison-container-jardin.jpg','Maison conteneur · côté jardin','habitat'],['08-maison-container-rooftop.jpg','Terrasse et aménagement extérieur','habitat'],['10-amenagement-cuisine.jpg','Aménagement intérieur · cuisine','interieur'],['11-amenagement-salon.jpg','Aménagement intérieur · séjour','interieur'],['16-amenagement-salle-de-bain.jpg','Aménagement · salle de bain','interieur'],['17-amenagement-chambre-bois.jpg','Aménagement · chambre','interieur'],['19-amenagement-chambre.jpg','Chambre aménagée · intérieur','interieur'],['21-upf-bureau-conteneur.jpg','Conteneur aménagé · bureau','pro'],['25-mairie-toahotu-batiment.jpg','Mairie de Toahotu · bâtiment et espace professionnel','pro'],['27-mairie-toahotu-bureau-interieur.jpg','Mairie de Toahotu · intérieur du bureau aménagé','pro'],['12-chantier-pose-conteneurs.jpg','Pose et assemblage des modules','chantier'],['13-chantier-decoupe-ouvertures.jpg','Découpe des ouvertures','chantier'],['14-chantier-structure-terrasse.jpg','Structure et terrasse','chantier']];
function renderGallery(filter='all'){$('#gallery').innerHTML=photos.filter(p=>filter==='all'||p[2]===filter).map(([src,t])=>`<button data-photo="assets/${src}" data-caption="${esc(t)}"><img loading="lazy" src="assets/${src}" alt="${esc(t)}"><span>${t}</span></button>`).join('');}
function renderOffers(){$('#offers').innerHTML=TMC_DATA.offers.map(o=>`<article class="offer"><div class="offer-photos">${o.photos.slice(0,2).map((p,i)=>`<button type="button" data-photo="assets/${o.folder}/${p}" data-caption="${o.ref} · photo du conteneur"><img src="assets/${o.folder}/${p}" alt="${o.type} pieds d’occasion ${o.ref} · photo ${i+1}, agrandir"></button>`).join('')}</div><div><small>${o.ref} · UNITÉ UNIQUE</small><h2>Conteneur ${o.type==='20'?'20 DRY':'40 HC'} d’occasion</h2><p>${o.type==='20'?'Extérieur portant la rouille de surface visible sur les photos. Intérieur sec, plancher bois et portes décrits dans l’offre existante.':'Un grand volume à valoriser pour votre prochain projet. Des trous au plafond sont à reboucher et les joints des portes sont à reprendre. Une occasion à remettre en état selon vos besoins.'}</p><div class="thumbs">${o.photos.map(p=>`<button type="button" data-photo="assets/${o.folder}/${p}" data-caption="${o.ref} · photo du conteneur"><img src="assets/${o.folder}/${p}" alt="Voir une photo de ${o.ref}"></button>`).join('')}</div><strong>${fmt(o.price+o.margin+Math.round(o.margin*.16))} <small>XPF TTC</small></strong><p>Hors transport. Le tarif livré dépend de votre commune.</p><p class="offer-availability">Vérifiez la disponibilité auprès de TMC au moment de conclure l’achat.</p><button class="btn primary" data-offer="${o.ref}">Calculer mon prix livré</button></div></article>`).join('');}
async function init(){
 try{await Promise.all(['#buy-engine','#am-engine'].map(s=>new Promise((resolve,reject)=>{const f=$(s),limit=setTimeout(()=>reject(new Error('Le moteur de calcul ne répond pas.')),25000);function ready(){clearTimeout(limit);resolve();}if(f.contentDocument?.readyState==='complete'&&f.contentWindow?.location.href!=='about:blank')ready();else f.addEventListener('load',ready,{once:true});})));BW=$('#buy-engine').contentWindow;AW=$('#am-engine').contentWindow;if(!BW.TMCBridge||!AW.estimationProjet)throw new Error('Moteur de calcul incomplet.');enginesReady=true;if(onDemand()&&!$('#configurateur').hidden)limitStep();render();}
 catch(e){$('#error').textContent='Calculateur indisponible : '+e.message;toast('Le calculateur n’a pas pu charger. Actualisez la page ou contactez TMC.');}
}
renderGallery();renderOffers();route();init();
if(['localhost','127.0.0.1'].includes(location.hostname))window.TMC_TEST_API={ready:()=>enginesReady,run:(patch)=>{state={...defaults(),...patch};render();return {result,state};},get:()=>({result,state}),pdf:downloadPDF,email:prepareEmailPayload};
