'use strict';
// Formulaire de l'onglet sur mesure, d'après la maquette validée par JB (décembre 2026).
// Chargé avant app.js ; utilise ses fonctions (state, esc, fmt, field, textarea, syncAm…) au moment de l'affichage.
// Les prix viennent toujours du moteur engine/amenagement.html : aucun tarif ici.
const SURMESURE=(()=>{
 const demo=()=>!!document.querySelector('meta[name="tmc-test-version"]');
 const steps=['Projet','Taille','Terrain','Budget','Contact'],FORM_STEPS=steps.length,SENT=5,EXTRA=6,DONE=7;
 const titles=['Votre projet','La taille','Le lieu et le terrain','Le budget et la date','Vos coordonnées'];
 // Aucune réponse cochée d'avance. « sm » repère les brouillons créés avec ce formulaire.
 const blank=()=>({sm:1,profile:'',usage:'',formule:'',prestations:[],details:'',besoin:'',n20:0,n40:0,surface:0,surfaceManual:false,implantation:'',commune:'',ile:'',livraison:'',acces:'',terrain:'',adresse:'',parcelle:'',intention:'',demarche:'',secteur:'',recherche:'',indivision:'',budget:'',financement:'',delai:'',plan:'',decision:'',envoye:false,envois:0});

 const PERSO='Je choisis mes prestations',SANS='Clé en main sans assainissement',AVEC='Clé en main avec assainissement',ATELIER='Atelier ou stockage aménagé',BUREAU='Bureau ou activité professionnelle';
 const SPECIAL=['Local spécialisé','Autre projet'],PLOMBERIE=['Logement','Hébergement ou tourisme','Sanitaires ou vestiaires'];
 const OUI="Oui, l'accès est dégagé",TERRE='Jusqu’au terrain, avec déchargement et pose',DEFINIR='À définir ensemble';
 // Mêmes libellés que le moteur, qui les reconnaît.
 const LAND={own:"Il m'appartient ou je le loue",sign:'Achat ou bail en cours de signature',seen:"Je l'ai repéré, il n'est pas encore à moi",none:"Je n'ai pas encore de terrain"};
 const SITE={own:'Oui, l’emplacement est disponible',seen:'Un emplacement est identifié, mais sa mise à disposition reste à confirmer',none:'Non, nous recherchons encore un emplacement',other:'Je ne sais pas, ce point est géré par un autre service'};
 const SEUL='Non, je suis seul propriétaire ou titulaire du bail',REGLEE="Oui, et l'indivision est réglée",NONREGLEE="Oui, et elle n'est pas réglée",ACCORD='Oui, l’accord de la structure ou du gestionnaire est obtenu',NSP='Je ne sais pas';
 const SANSDATE='Pas de date, je me renseigne',LOIN='Dans plus de 6 mois',DATENSP='Je ne sais pas encore';
 const PLANS=['Oui, un plan coté','Un croquis à main levée',"Non, rien pour l'instant"];
 const BUDGETS=['2 à 3 millions XPF','3 à 5 millions XPF','5 à 10 millions XPF','10 à 20 millions XPF','20 à 30 millions XPF','30 à 50 millions XPF','50 millions XPF et plus',["Je ne sais pas encore, j'ai besoin d'être conseillé",'Je ne sais pas encore']];
 const USAGES=[['Logement','','Studio, chambre, maison, logement locatif'],['Hébergement ou tourisme','','Bungalow, unité locative'],[BUREAU,'','Bureau, commerce, cabinet, kiosque'],[ATELIER,'','Atelier, stockage, local isolé'],['Sanitaires ou vestiaires','','WC, douches, vestiaires'],['Local spécialisé','','Chambre froide, laboratoire, local technique'],['Autre projet']];
 // [besoin, nombre de 20 pieds, nombre de 40 pieds] : correspondance validée par JB.
 const KNOWN='Je connais déjà mes conteneurs';
 const HOME={q:'Combien de chambres souhaitez-vous ?',list:[['Un studio',1,0],['1 chambre',0,1],['2 chambres',1,1],['3 chambres',0,2],['4 chambres',0,3]]};
 const OFFICE={q:'Combien de personnes y travailleront ?',list:[['1 à 2 personnes',1,0],['3 à 5 personnes',0,1],['6 à 10 personnes',0,2]]};
 const OTHER={q:'De quelle place avez-vous besoin ?',list:[['Petite, environ 13 m²',1,0],['Moyenne, environ 28 m²',0,1],['Grande, environ 56 m²',0,2]]};
 const sizes=usage=>['Logement','Hébergement ou tourisme'].includes(usage)?HOME:usage===BUREAU?OFFICE:OTHER;

 const person=()=>state.profile==='particulier',units=()=>Number(state.n20)+Number(state.n40);
 const tahiti=()=>AW.COM.slice(0,22).map(c=>c[0]),islands=()=>AW.COM.slice(22).map(c=>c[0]);
 const island=()=>islands().includes(state.commune);
 const land=()=>Object.keys(person()?LAND:SITE).find(k=>(person()?LAND:SITE)[k]===state.terrain)||'';
 const located=()=>['own','sign','seen'].includes(land()),needsRight=()=>['own','sign'].includes(land()),needsAccess=()=>located()&&!island();
 const place=()=>state.commune==='Autre île'?state.ile:String(state.commune).replace(' (au quai)','');

 /* ---- Champs ---- */
 const error=k=>`<p class="sm-error" id="sm-error-${k}" role="alert"></p>`;
 // Une option : valeur, ou [valeur, libellé affiché, précision].
 function choices(key,title,list,{hint='',two=false,multi=false}={}){
  const chosen=multi?String(state[key]||'').split(' · '):[state[key]];
  return `<fieldset class="sm-question" data-group="${key}"><legend>${title.replace(' ?','\u00a0?')}</legend>${hint?`<p class="sm-hint">${hint}</p>`:''}<div class="sm-options${two?' two':''}">`+list.map((o,i)=>{
   const [value,label,detail]=Array.isArray(o)?o:[o];
   return `<label class="sm-option"><input type="${multi?'checkbox':'radio'}" id="sm-${key}-${i}" name="sm-${key}" ${multi?`data-financement="${esc(value)}"`:`data-choice="${key}" value="${esc(value)}"`} ${chosen.includes(value)?'checked':''}><span><b>${esc(label||value)}</b>${detail?`<small>${esc(detail)}</small>`:''}</span></label>`;
  }).join('')+'</div>'+error(key)+'</fieldset>';
 }
 const text=(key,label,{hint='',placeholder=''}={})=>`<div class="sm-field" data-group="${key}">${field(label,key,'text','full').replace('<input ',`<input id="sm-${key}" maxlength="240" placeholder="${esc(placeholder)}" `)}${hint?`<p class="sm-hint">${hint}</p>`:''}${error(key)}</div>`;

 /* ---- Étapes ---- */
 function included(){
  if(!state.usage||!state.formule||state.formule===PERSO||SPECIAL.includes(state.usage))return '';
  const workshop=state.usage===ATELIER,drain=state.formule===AVEC;
  return `<div class="sm-included"><div><h3>Compris</h3><p>Conteneurs, isolation et habillage intérieur, électricité, ouvertures et plots standard${PLOMBERIE.includes(state.usage)?', plomberie et sanitaires de base':''}${workshop?', toiture standard':''}${drain?', provision d’assainissement':''}.</p></div><div><h3>Non compris</h3><p>${drain?'Cuisine':'Assainissement, cuisine'} équipée, mobilier, ${workshop||state.usage===BUREAU?'machines et équipements professionnels, ':''}climatisation, terrasse, raccordements extérieurs${workshop?'':', toiture de protection'}, travaux particuliers du terrain, étude et plan 2D.</p></div></div>`;
 }
 function stepProject(){
  let h=choices('profile','Vous êtes',Object.entries(profileLabels),{two:true})+choices('usage','Pour quel usage ?',USAGES);
  if(SPECIAL.includes(state.usage))h+=`<div class="sm-field" data-group="details">${textarea('Décrivez le local et les équipements souhaités','details')}${error('details')}</div>`;
  h+=choices('formule','Quelle formule ?',[[SANS,'','TMC aménage tout, hors assainissement'],[AVEC,'','Même aménagement, avec une provision d’assainissement'],[PERSO,'','Vous sélectionnez seulement les travaux à confier à TMC']]);
  if(state.formule===PERSO){
   h+=`<fieldset class="sm-question" data-group="prestations"><legend>Quels travaux nous confiez-vous ?</legend><p class="sm-hint">Plusieurs choix possibles. Seuls la toiture, les plots et l’assainissement modifient le prix affiché ; TMC ajustera les autres postes.</p><div class="sm-options two">${prestations.map((p,i)=>`<label class="sm-option"><input type="checkbox" id="sm-prestations-${i}" data-prestation="${esc(p)}" ${state.prestations.includes(p)?'checked':''}><span><b>${esc(p)}</b></span></label>`).join('')}</div>${error('prestations')}</fieldset>`;
   if(!SPECIAL.includes(state.usage))h+=`<div class="sm-field" data-group="details">${textarea('Précisions sur les travaux (facultatif)','details')}${error('details')}</div>`;
  }
  return h+included();
 }
 function stepSize(){
  const size=sizes(state.usage);
  let h='<p class="hint">Dites-nous votre besoin, nous proposons les conteneurs. Vous pouvez tout modifier.</p>'+choices('besoin',size.q,[...size.list.map(x=>x[0]),KNOWN],{two:true});
  if(!state.besoin)return h;
  const counter=(key,label,area)=>`<div class="sm-counter"><span><b>${label}</b><small>environ ${area} m²</small></span><span class="sm-plusminus"><button type="button" id="sm-less-${key}" data-unit="${key}" data-delta="-1" aria-label="Retirer un conteneur de ${label}" ${state[key]>0?'':'disabled'}>−</button><output>${state[key]}</output><button type="button" id="sm-more-${key}" data-unit="${key}" data-delta="1" aria-label="Ajouter un conteneur de ${label}">+</button></span></div>`;
  h+=`<div class="sm-question" data-group="units"><h3>${state.besoin===KNOWN?'Vos conteneurs':'Notre proposition'}</h3>${counter('n20','20 pieds',13)}${counter('n40','40 pieds',28)}${error('units')}</div>`;
  if(units())h+=`<div class="sm-field" data-group="surface">${field('Surface à aménager, en m²','surface','number','full')}${error('surface')}</div>`;
  if(units()>1)h+=choices('implantation','Comment seront-ils installés ?',[['Assemblés en un seul bâtiment','','Un seul volume, avec des ouvertures entre les conteneurs'],['Séparés, posés indépendamment','','Chaque conteneur fonctionne seul'],['Superposés, avec un étage','',units()===2?'Escalier extérieur et coursive à l’étage':'Escaliers extérieur et intérieur, coursive à l’étage'],['Je ne sais pas encore','','Nous le verrons ensemble']]);
  return h;
 }
 function stepLand(){
  const option=c=>`<option value="${esc(c)}" ${state.commune===c?'selected':''}>${esc(islands().includes(c)?c.replace(' (au quai)','')+' (hors fret)':c)}</option>`;
  let h=`<div class="sm-field" data-group="commune"><label class="field full">Où le projet sera-t-il installé ?<select id="sm-commune" data-key="commune"><option value="">Choisir une commune ou une île</option><optgroup label="Tahiti">${tahiti().map(option).join('')}</optgroup><optgroup label="Autres îles, prix hors fret">${islands().map(option).join('')}</optgroup></select></label>${error('commune')}</div>`;
  if(!state.commune)return h;
  if(state.commune==='Autre île')h+=text('ile','Quelle île et quelle commune ?');
  if(island())h+='<div class="note">Prix au départ de Papeete. Le fret, la livraison et le grutage sur l’île font l’objet d’un devis séparé.</div>';
  h+=choices('terrain',person()?'Où en êtes-vous avec le terrain ?':'Avez-vous déjà un emplacement ?',Object.values(person()?LAND:SITE));
  if(located())h+=`<div class="sm-question"><h3>Où se trouve ${person()?'le terrain':'l’emplacement'} ?</h3>${text('adresse','Adresse ou repère',{placeholder:'PK, côté mer ou montagne, quartier',hint:'Vous pouvez aussi coller un lien Google Maps.'})}${text('parcelle','N° de parcelle (facultatif)',{placeholder:'Section et numéro'})}</div>`;
  if(land()==='seen')h+=choices('demarche','Où en est la démarche ?',person()?['J’ai fait une offre ou une demande','Je discute avec le propriétaire','Je ne l’ai pas encore contacté']:['La demande de mise à disposition est déposée','Les discussions sont engagées','Aucune démarche pour le moment']);
  if(land()==='none')h+=`<div class="sm-question"><h3>Où cherchez-vous ?</h3>${text('secteur','Secteur recherché',{placeholder:'Quartier, PK ou communes voisines'})}</div>`+choices('recherche','Où en est la recherche ?',person()?['Je visite déjà des terrains','Je cherche, sans visite pour le moment','Je n’ai pas encore commencé']:['Plusieurs emplacements sont à l’étude','La recherche est en cours','La recherche n’a pas commencé']);
  if(land()==='other')h+=text('secteur','Secteur envisagé, ou service à contacter');
  if(needsRight())h+=person()?choices('indivision','Le terrain est-il en indivision ?',[SEUL,[REGLEE,'','J’ai l’accord écrit des indivisaires'],NONREGLEE,NSP]):choices('indivision','L’emplacement est-il autorisé pour ce projet ?',[[ACCORD,'Oui, l’accord est obtenu'],'L’accord est en cours',NSP]);
  if(needsAccess())h+=choices('acces','Un camion-grue peut-il accéder au terrain ?',[[OUI,'','Transport vers la commune compté ; déchargement et pose en conditions standard'],["Non, l'accès est difficile",'','Transport vers la commune compté ; moyens supplémentaires de grutage et de pose à chiffrer'],[NSP,'','Transport vers la commune compté ; accès et moyens de pose à vérifier']]);
  return h;
 }
 function lowBudget(){const max=AW.plafondEnveloppe();return max!==null&&!!result&&result.total!==null&&max<result.total;}
 function stepBudget(){
  let h=choices('budget','Quel budget total avez-vous prévu ?',BUDGETS,{two:true,hint:'Tout compris : conteneurs, aménagement, étude et plans.'});
  if(lowBudget())h+=`<div class="sm-low" role="status"><h3>Votre budget est en dessous du prix de départ</h3><p>Ce projet démarre autour de ${fmt(result.total)} XPF. Vous pouvez l’adapter, ou continuer : TMC en parlera avec vous.</p><div class="doc-actions"><button type="button" class="btn secondary" data-step="1">Réduire la taille</button><a class="btn secondary" href="#maisons">Voir le Studio</a><a class="btn secondary" href="#contact">Être rappelé</a></div></div>`;
  const funding=financingOptions[state.profile]||financingOptions.particulier,labels=funding.options.map(o=>o.label);
  h+=choices('financement',person()?'Comment financez-vous le projet ?':esc(funding.q),labels,{multi:funding.multi,hint:funding.multi?'Plusieurs réponses possibles.':''});
  return h+choices('delai','Pour quand ?',['Dans le mois','Dans 1 à 3 mois','Dans 3 à 6 mois',LOIN,DATENSP,SANSDATE]);
 }
 function priceBox(){
  if(!ready())return '';
  if(result.total===null)return `<div class="sm-price"><span>Votre estimation</span><strong>Sur étude</strong><p>${esc(result.warnings[0]||'TMC établira un premier repère adapté.')}</p></div>`;
  const delivery=island()?'Au départ de Papeete, fret non compris.':delivered()?(state.acces===OUI?'Transport vers la commune, déchargement et pose standard compris.':'Transport vers la commune compris. Moyens supplémentaires de grutage et de pose à confirmer.'):'Choisissez la commune pour ajouter le transport.';
  return `<div class="sm-price"><span>${result.personal?'Repère indicatif TTC':'À partir de, TTC'}</span><strong>${result.personal?fmt(result.low)+' à ':''}${fmt(result.total)} XPF</strong><p>${delivery} Hors étude et plan 2D.</p>${result.personal?'':`<ul>${result.lines.map(l=>`<li><span>${esc(l.poste)}</span><b>${fmt(l.value)}</b></li>`).join('')}</ul>`}</div>`;
 }
 function recap(){
  const rows=[['Intention',intentionLabel(),4],['Profil',profileLabels[state.profile],0],['Usage',state.usage,0],['Formule',state.formule,0],['Travaux',state.formule===PERSO?state.prestations.join(', '):'',0],['Précisions',state.details,0],['Conteneurs',AW.libelleMod()+', '+state.surface+' m²',1],['Installation',units()>1?state.implantation:'',1],['Lieu',place(),2],['Terrain',state.terrain,2],['Adresse',state.adresse,2],['Parcelle',state.parcelle,2],['Démarche',state.demarche,2],['Secteur',state.secteur,2],['Recherche',state.recherche,2],[person()?'Indivision':'Autorisation',state.indivision,2],['Accès',state.acces,2],['Budget',state.budget,3],['Financement',state.financement,3],['Échéance',state.delai,3]];
  return `<div class="sm-question"><h3>Votre demande</h3><dl class="sm-recap">${rows.filter(r=>String(r[1]||'').trim()).map(([label,value,step])=>`<div><dt>${label}</dt><dd>${esc(value)}</dd><button type="button" class="text-btn" data-step="${step}" aria-label="Modifier : ${label}">Modifier</button></div>`).join('')}</dl></div>`;
 }
 function stepContact(){
  const structure={entreprise:'Nom de l’entreprise',association:'Nom de l’association',public:'Nom de l’administration'}[state.profile];
  const contact=(key,label,type='text')=>`<div class="sm-field" data-group="${key}">${field(label,key,type,'full')}${error(key)}</div>`;
  return choices('intention','Où en êtes-vous ?',[['projet','J’ai un projet à chiffrer'],['curieux','Je suis juste curieux']])+`<p class="hint">Pour recevoir votre récapitulatif et un premier retour sous un jour ouvré.${demo()?' <strong>Site test : aucun email ne sera envoyé.</strong>':''}</p>`+(structure?contact('structure',structure+' *'):'')+contact('nom','Nom *')+contact('prenom','Prénom')+contact('tel','Téléphone *','tel')+contact('email','Email *','email')+textarea('Une précision ? (facultatif)','message')+priceBox()+recap();
 }
 function whatsapp(){return `<a class="btn secondary" target="_blank" rel="noopener" href="https://wa.me/68989785166?text=${encodeURIComponent('Bonjour, voici les photos de mon projet '+state.reference+' ('+state.usage+', '+place()+').')}">Envoyer mes photos par WhatsApp</a>`;}
 function pageSent(){
  return `<h2>${demo()?'Votre demande est prête (démonstration)':'Votre demande est transmise'}</h2><p class="hint">Référence <strong>${esc(state.reference)}</strong>. ${demo()?'Site test : aucun email n’a été envoyé.':'Votre récapitulatif arrive par email. Pensez à vérifier les courriers indésirables.'}</p>${priceBox()}<div class="sm-question"><h3>Et maintenant ?</h3><ol class="sm-next"><li>TMC lit votre demande.</li><li>TMC vous fait un premier retour sous un jour ouvré pour préciser le projet.</li><li>Si vous confirmez, l’étude démarre et le prix devient définitif après étude.</li></ol></div><div class="sm-question"><h3>Gagnez du temps</h3><p>Un plan ou un croquis, même fait à la main, permet à TMC d’avancer plus vite sur votre dossier.</p><div class="doc-actions"><button type="button" class="btn primary" data-step="${EXTRA}">Compléter mon dossier</button>${whatsapp()}</div></div>${preview(false)}`;
 }
 function pageExtra(){
  let h=`<h2>Compléter mon dossier</h2><p class="hint">Référence <strong>${esc(state.reference)}</strong>. Répondez seulement à ce que vous savez.</p>`+choices('plan','Avez-vous un plan ou un croquis ?',PLANS);
  if(state.plan===PLANS[2])h+=`<div class="sm-included"><div><h3>Plan 2D coté</h3><p>${result.plans?fmt(result.plans[0])+' XPF pour vos conteneurs':'À préciser'}</p></div><div><h3>Étude</h3><p>${esc(result.study||'À préciser')} pour ${esc(state.surface)} m²</p></div></div>`;
  if(island())h+=choices('livraison','Jusqu’où faut-il livrer ?',['Au quai uniquement',TERRE,DEFINIR]);
  return h+choices('decision',person()?'Qui décide du projet ?':'Le projet est-il validé en interne ?',decisionChoices[person()?'particulier':'structure']);
 }
 function pageDone(){
  const rows=[['Plan',state.plan],...(island()?[['Livraison',state.livraison]]:[]),['Décision',state.decision]];
  return `<h2>Votre dossier est complété</h2><p class="hint">Référence <strong>${esc(state.reference)}</strong>. Les précisions rejoignent votre première demande.${demo()?' Site test : aucun email n’a été envoyé.':''}</p><dl class="sm-recap">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v||'À préciser')}</dd><span></span></div>`).join('')}</dl><div class="doc-actions">${whatsapp()}</div>${preview(true)}`;
 }
 function render(step){
  if(!enginesReady)return '<p>Chargement du calculateur…</p>';
  if(step<FORM_STEPS)return `<h2>${titles[step]}</h2>`+[stepProject,stepSize,stepLand,stepBudget,stepContact][step]();
  return {[SENT]:pageSent,[EXTRA]:pageExtra,[DONE]:pageDone}[step]();
 }

 /* ---- Prix affiché ---- */
 const ready=()=>!!result&&!!state.usage&&!!state.formule&&units()>0&&(units()<2||!!state.implantation);
 const delivered=()=>!island()&&!!state.commune;
 function price(){
  if(!ready())return {value:'Après la taille',note:'Prix en direct'};
  if(result.total===null)return {value:'Sur étude',note:'Premier repère par TMC'};
  return {value:(result.personal?fmt(result.low)+' à ':'')+fmt(result.total)+' XPF',prefix:result.personal?'Repère TTC':'À partir de, TTC',note:island()?'hors fret':delivered()?'transport vers la commune compris':'hors transport'};
 }

 /* ---- Contrôles ---- */
 function errors(step){
  const e={},need=(k,message='Choisissez une réponse.')=>{if(!String(state[k]||'').trim())e[k]=message;},short=(k,n,message)=>{if(String(state[k]||'').trim().length<n)e[k]=message;};
  if(step===0){
   ['profile','usage','formule'].forEach(k=>need(k));
   if(SPECIAL.includes(state.usage))short('details',5,'Décrivez brièvement le local et les équipements.');
   if(state.formule===PERSO&&!state.prestations.length)e.prestations='Sélectionnez au moins un poste.';
   if(state.formule===PERSO&&state.prestations.includes('Autres prestations'))short('details',3,'Précisez les autres travaux souhaités.');
  }
  if(step===1){
   need('besoin');
   if(state.besoin&&!units())e.units='Ajoutez au moins un conteneur.';
   if(units()){if(!(Number(state.surface)>0))e.surface='Indiquez une surface en m².';if(units()>1)need('implantation');}
  }
  if(step===2){
   need('commune','Choisissez le lieu.');
   if(state.commune){
    if(state.commune==='Autre île')short('ile',2,'Précisez l’île et la commune.');
    need('terrain');
    if(located())short('adresse',3,'Indiquez une adresse ou un repère.');
    if(land()==='seen')need('demarche');
    if(['none','other'].includes(land()))short('secteur',3,'Indiquez au moins un secteur ou un service.');
    if(land()==='none')need('recherche');
    if(needsRight())need('indivision');
    if(needsAccess())need('acces');
   }
  }
  if(step===3)['budget','financement','delai'].forEach(k=>need(k));
  if(step===4){
   if(!['projet','curieux'].includes(state.intention))e.intention='Choisissez une réponse.';
   if(!person())short('structure',2,'Indiquez le nom de la structure.');
   short('nom',2,'Indiquez votre nom.');
   if(String(state.tel||'').replace(/\D/g,'').length<6)e.tel='Indiquez un numéro de téléphone valide.';
   if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(state.email||''))e.email='Indiquez une adresse email valide.';
  }
  return e;
 }
 function validate(step){const first=Object.entries(errors(step))[0];return first?[first[1],first[0]]:null;}
 function showErrors(step){
  const list=Object.entries(errors(step));
  for(const [key,message] of list){const p=document.getElementById('sm-error-'+key);if(p)p.textContent=message;}
  const group=list.length&&document.querySelector('#step-content [data-group="'+list[0][0]+'"]');
  if(group){group.querySelector('input,select,textarea,button:not(:disabled)')?.focus({preventScroll:true});group.scrollIntoView({block:'start'});}
 }
 function clearError(key){const p=document.getElementById('sm-error-'+key);if(p)p.textContent='';}

 /* ---- Réponses : une réponse modifiée efface celles qui n'ont plus de sens ---- */
 function change(key,value){
  const before=state[key];if(before===value)return;
  if(key==='usage'&&sizes(before)!==sizes(value)&&state.besoin!==KNOWN)Object.assign(state,{besoin:'',n20:0,n40:0,surface:0,surfaceManual:false,implantation:''});
  state[key]=value;
  const clear=keys=>keys.forEach(k=>{state[k]='';});
  if(key==='profile')clear(['terrain','adresse','parcelle','demarche','secteur','recherche','indivision','acces','financement','decision','structure']);
  if(key==='formule'&&value!==PERSO)state.prestations=[];
  if(key==='terrain'){clear(['demarche','secteur','recherche','indivision']);if(!located())clear(['adresse','parcelle','acces']);}
  if(key==='commune'){clear(['adresse','parcelle','secteur','ile']);if(island())state.acces='';state.livraison=!value?'':island()?DEFINIR:TERRE;}
  if(key==='besoin'){const s=sizes(state.usage).list.find(x=>x[0]===value);if(s)setUnits(s[1],s[2]);}
  if(state.envoye&&!['plan','livraison','decision'].includes(key))state.envoye=false;
 }
 function setUnits(n20,n40){
  const limit=n=>Math.min(60,Math.max(0,n));
  Object.assign(state,{n20:limit(n20),n40:limit(n40),surfaceManual:false,envoye:false});
  state.surface=state.n20*13+state.n40*28;if(units()<2)state.implantation='';
 }

 /* ---- Classement interne : jamais montré au client ---- */
 function rank(){
  syncAm();
  const block=[],missing=[],good=[],max=AW.plafondEnveloppe(),where=land();
  if(state.intention==='curieux')block.push('Le demandeur indique : Je suis juste curieux');
  if(where==='none')block.push('Pas encore de terrain'+(state.recherche?' : '+state.recherche:''));
  else if(where==='own'){
   if([SEUL,REGLEE,ACCORD].includes(state.indivision))good.push('Terrain disponible, droits clairs');
   else missing.push(state.indivision===NONREGLEE?'Indivision non réglée':person()?'Indivision à vérifier':'Autorisation de l’emplacement à confirmer');
  }else{missing.push('Terrain à confirmer : '+[state.terrain,state.demarche].filter(Boolean).join('. '));if(state.indivision===NONREGLEE)missing.push('Indivision non réglée');}
  if(state.acces&&state.acces!==OUI)missing.push(state.acces===NSP?'Accès du camion-grue à vérifier':'Accès du camion-grue difficile');
  if(max===null)missing.push('Budget non précisé');
  else if(result.total===null)missing.push('Budget à comparer après chiffrage par TMC');
  else if(max<result.total)(state.profile==='public'?missing:block).push('Budget de '+state.budget+' pour un prix de départ de '+fmt(result.total)+' XPF');
  else good.push('Budget suffisant pour le prix de départ');
  if(state.financement.split(' · ').every(f=>/disponible|déjà|bancaire accordé/.test(f)))good.push('Financement disponible : '+state.financement.replaceAll(' · ',', '));
  else missing.push('Financement à confirmer : '+state.financement.replaceAll(' · ',', '));
  if(state.delai===SANSDATE)block.push('Se renseigne, sans date');
  else if(state.delai===DATENSP)missing.push('Échéance à préciser : '+state.delai);
  else if(state.delai===LOIN)missing.push('Échéance à plus de 6 mois');
  else good.push('Échéance : '+state.delai.toLowerCase());
  if(state.decision&&!['Je décide seul','Nous décidons en couple ou en famille','Oui'].includes(state.decision))missing.push('Décision à confirmer : '+state.decision);
  const level=block.length?'PEU AVANCÉE':missing.length?'À COMPLÉTER':'PRIORITAIRE';
  // Sans effet sur le classement : le client peut justement demander un plan à TMC.
  const plan={[PLANS[0]]:'plan coté annoncé',[PLANS[1]]:'croquis à main levée annoncé',[PLANS[2]]:'non fourni, plan 2D et étude à proposer'}[state.plan]||'à préciser';
  return {level,plan,block,missing,good};
 }
 // Email pour TMC : à envoyer séparément de l'email du client, qui ne doit jamais contenir le classement.
 function emailTmc(extra){
  const r=rank(),clean=v=>String(v||'').replace(/[\r\n<>]+/g,' ').trim(),color={'PEU AVANCÉE':'#5c6664','À COMPLÉTER':'#8a5a00',PRIORITAIRE:'#1c6b4c'}[r.level];
  const line=(label,value)=>value?`<p style="margin:4px 0"><b>${label} :</b> ${esc(value)}</p>`:'',list=(label,items)=>items.length?`<p style="margin:12px 0 2px"><b>${label}</b></p><ul style="margin:0;padding-left:20px">${items.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul>`:'';
  const head='<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;margin-bottom:20px">'
   +line(['none','other'].includes(land())?'Secteur':'Où',[place(),state.adresse||state.secteur].filter(Boolean).join(', ')+(state.parcelle?', parcelle '+state.parcelle:''))
   +line(person()?'Terrain':'Emplacement',[state.terrain,state.demarche,state.recherche].filter(Boolean).join('. '))
   +line(person()?'Indivision':'Autorisation',state.indivision)+line('Camion-grue',state.acces)
   +`<p style="margin:14px 0 6px"><span style="display:inline-block;padding:5px 12px;border-radius:6px;background:${color};color:#fff;font-weight:bold">${r.level}</span></p>`
   +list('Ce qui bloque',r.block)+list('À obtenir',r.missing)+list('Points favorables',r.good)+line('Plan/croquis',r.plan)+line('Téléphone',state.tel)+'</div>';
  const kind=extra?'Complément ':state.envois>0?'Demande modifiée ':'';
  return {to_email:'tahitimaisoncontainer@gmail.com',subject:`[${r.level}] ${kind}${state.reference}, ${clean(state.usage)}, ${clean(place())}, ${clean(state.nom+' '+state.prenom)}`,message_html:head+AW.courrierHtml(true),reply_to:state.email,head};
 }
 function preview(extra){
  if(!demo())return '';
  const mail=emailTmc(extra);
  return `<section class="sm-internal"><h3>L’email que TMC recevrait</h3><p>Visible sur le site test seulement. Le client ne voit jamais ce classement.</p><div><p><b>Objet :</b> ${esc(mail.subject)}</p>${mail.head}</div></section>`;
 }
 function answers(){
  return [['Intention',intentionLabel()],['Profil',profileLabels[state.profile]],['Structure',structureName()],['Usage principal',state.usage],['Formule',state.formule],['Travaux souhaités',state.formule===PERSO?state.prestations.join(', '):''],['Implantation',units()>1?state.implantation:''],['Précisions',state.details],['Destination',place()],['Livraison',state.livraison],['Terrain',state.terrain],['Adresse ou repère',state.adresse],['Parcelle',state.parcelle],['Démarche',state.demarche],['Secteur',state.secteur],['Recherche',state.recherche],[person()?'Indivision':'Autorisation',state.indivision],['Accès camion-grue',state.acces],['Budget prévu',state.budget],['Financement',state.financement],['Échéance',state.delai],['Plan ou croquis',state.plan||'À préciser'],[person()?'Décision':'Validation interne',state.decision||'À préciser'],['Message',state.message]];
 }
 return {steps,titles,FORM_STEPS,SENT,EXTRA,DONE,demo,blank,render,price,errors,validate,showErrors,clearError,change,setUnits,rank,emailTmc,answers,place};
})();
