(()=>{
const system=document.querySelector('.llc-system'),dataElement=document.getElementById('llc-code-data');
if(!system||!dataElement)return;
let codes;try{codes=JSON.parse(dataElement.textContent)}catch{return}
const bySlug=new Map(codes.map(c=>[c.slug,c])),dialog=document.querySelector('.llc-dialog'),toggle=system.querySelector('.llc-motion-toggle');
let trigger=null;
system.querySelectorAll('.llc-node').forEach(link=>link.addEventListener('click',event=>{
if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!dialog?.showModal)return;
const code=bySlug.get(link.dataset.code);if(!code)return;
event.preventDefault();trigger=link;
dialog.querySelector('#llc-dialog-title').textContent=code.name;
dialog.querySelector('.llc-dialog-en').textContent=code.en;
dialog.querySelector('.llc-dialog-lead').textContent=code.lead;
dialog.querySelector('.llc-dialog-description').textContent=code.description;
dialog.querySelector('.llc-dialog-link').href=link.getAttribute('href');
dialog.showModal();
}));
dialog?.querySelector('.llc-dialog-close').addEventListener('click',()=>dialog.close());
dialog?.addEventListener('close',()=>trigger?.focus());
const english=document.documentElement.lang==='en';
const preference=matchMedia('(prefers-reduced-motion: reduce)');
function pause(paused){system.classList.toggle('llc-paused',paused);toggle.setAttribute('aria-pressed',String(paused));toggle.textContent=paused?(english?'Resume animation':'Включить движение'):(english?'Pause animation':'Остановить движение')}
pause(preference.matches);
preference.addEventListener('change',event=>pause(event.matches));
toggle.addEventListener('click',()=>pause(!system.classList.contains('llc-paused')));
})();

