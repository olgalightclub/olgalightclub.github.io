const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../analytics-consent.js'),'utf8');
const storage=new Map();
function start(){
 let nodes=new Map(),listeners={},loads=[],reloads=0;
 const document={readyState:'loading',cookie:'_ga=sample; _ga_SAMPLE=sample',
  getElementById:id=>nodes.get(id),addEventListener:(name,fn)=>listeners[name]=fn,
  createElement:tag=>({tag,style:{},setAttribute(){},addEventListener(name,fn){this[name]=fn},remove(){nodes.delete(this.id)}}),
  head:{appendChild:el=>loads.push(el.src)},body:{appendChild:el=>nodes.set(el.id,el)}};
 const context={document,window:{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},location:{hostname:'olgalightclub.com',reload:()=>reloads++}};
 vm.runInNewContext(source,context);listeners.DOMContentLoaded();
 return {loads,nodes,context,reloads:()=>reloads,choose:value=>nodes.get('analytics-consent-banner').click({target:{closest:()=>({getAttribute:()=>value})}}),reopen:()=>listeners.click({target:{closest:()=>true}})};
}
let s=start();assert.equal(s.loads.length,0);s.choose('rejected');assert.equal(s.loads.length,0);s=start();assert.equal(s.loads.length,0);assert.equal(s.nodes.size,0);
s.reopen();s.choose('accepted');assert.equal(s.loads.length,1);assert.match(s.loads[0],/G-J9XCBEVC17/);s.reopen();s.choose('accepted');assert.equal(s.loads.length,1);
s.reopen();s.choose('rejected');assert.equal(s.reloads(),1);assert.equal(s.context.window['ga-disable-G-J9XCBEVC17'],true);s=start();assert.equal(s.loads.length,0);
console.log('PASS: no GA before consent or after refusal; single GA tag after acceptance; settings reopen; consent withdrawal and reload; reload stays refused. No network requests sent.');
