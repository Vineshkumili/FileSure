const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function describe(f){const r=n=>Number.isFinite(n)?money(n/1e5):'an unstated amount';
 switch(f.form){
 case 'Incorporation':return `Company set up. Directors: ${[].concat(f.directors||'not stated').join(', ')}. Capital ${r(f.capital_inr)}.`;
 case 'Accounts':return `Accounts for ${f.year} filed.`;
 case 'Annual return':return `Annual return: ${f.shareholders??'unstated'} shareholders.`;
 case 'Share allotment':return `${Number(f.shares||0).toLocaleString('en-IN')} new shares issued, raising ${r(f.raised_inr)}.`;
 case 'Loan registered':return `Loan of ${r(f.amount_inr)} from ${f.lender}.`;
 case 'Loan repaid':return `Loan of ${r(f.amount_inr)} to ${f.lender} repaid.`;
 case 'Director left':return `${f.name} left as director.`;
 case 'Director joined':return `${f.name} joined as director.`;
 default:return f.form}}

function chart(s,key,title,cls){const max=Math.max(...s.known.map(a=>Math.abs(a[key])),1);
 return `<h2>${title}</h2><div class="box ${cls}">`+s.years.map(a=>a.missing?`<div class="bar"><span>${a.year}</span><span class="tag">No accounts</span></div>`:
 `<div class="bar ${a.assumed?'as':''}"><span>${a.year}</span><div class="track"><div class="fill ${a[key]<0?'neg':''}" style="width:${Math.abs(a[key])/max*100}%"></div></div><span class="num">${money(a[key])}${a.assumed?'*':''}</span></div>`).join('')+
 (s.known.some(a=>a.assumed)?'<p class="mute">* Assumed unit. See “Check before relying on this”.</p>':'')+'</div>'}

function render(s){
 const a=s.known[0],z=s.known.at(-1),loss=s.known.filter(x=>x.pro<0).map(x=>x.year);
 const summary=z?`Revenue ${a===z?'was':`went from ${money(a.rev)} in ${a.year} to`} ${money(z.rev)} in ${z.year}. The latest year shows a ${z.pro<0?'loss':'profit'} of ${money(Math.abs(z.pro))}. ${loss.length?'Loss years: '+loss.join(', ')+'.':'No loss years in the accounts shown.'}`:'There are no readable accounts, so revenue and profit cannot be shown.';
 const years=[...new Set(s.list.map(f=>f.year))].sort().reverse();
 $('out').innerHTML=`<h1>${esc(s.name)}</h1><p>${esc(summary)}</p>${s.note?`<p class="mute">${esc(s.note)}</p>`:''}${z?`<div class="keys"><div><span>Revenue, ${z.year}</span><b>${money(z.rev)}</b></div><div><span>${z.pro<0?'Loss':'Profit'}, ${z.year}</span><b>${money(Math.abs(z.pro))}</b></div><a href="#checks"><span>Before you rely on it</span><b>${s.issues.length} ${s.issues.length===1?'check':'checks'}</b></a></div>`:''}`+
 (z?chart(s,'rev','Revenue','r')+chart(s,'pro','Profit and loss','p'):'')+
 '<h2>Year by year</h2><p class="mute">Latest first. Events without a stated year are placed by filing date (April to March).</p>'+years.map((y,i)=>{const fs=s.list.filter(f=>f.year===y);
  return `<details class="box" ${i<3&&s.list.length<=100?'open':''}><summary>${y}${s.issues.some(x=>x.year===y)?' <span class="tag">Check</span>':''}</summary><ul>`+fs.slice(0,20).map(f=>`<li>${esc(describe(f))} <span class="mute">${nice(f.filed)}, ${esc(f.id)}</span></li>`).join('')+(fs.length>20?`<li>${fs.length-20} more filings not shown.</li>`:'')+'</ul></details>'}).join('')+
 '<h2 id="checks">Check before relying on this</h2>'+group(s,true,'Confirm these')+group(s,false,'Already handled')+(s.issues.length?'':'<p>These checks found no problems. That does not verify the filings.</p>')}
const HANDLED=['Same filing listed twice','Figures use different units','Accounts were filed again','Accounts filed later than usual'];
function group(s,open,title){const g=s.issues.filter(x=>HANDLED.includes(x.title)!==open);
 return g.length?`<h3>${title} (${g.length})</h3>`+g.slice(0,100).map(x=>`<div class="box ${open?'warn':''}"><h3>${esc(x.title)}</h3><p>${esc(x.detail)}</p></div>`).join('')+(g.length>100?`<p>${g.length-100} more not shown.</p>`:''):''}

function load(text){$('err').textContent='';$('ok').textContent='';
 try{if(!text.trim())throw Error('Nothing to read. Paste filings JSON or choose a file.');
  let d;try{d=JSON.parse(text)}catch{throw Error('This is not valid JSON. Check for a missing comma, quote or bracket.')}
  const s=analyse(d);render(s);return s}catch(e){$('err').textContent=e.message+($('out').innerHTML?' The story below has not changed.':'')}}
function show(text,source){const s=load(text);if(s)$('ok').textContent=`Now showing ${source}: ${s.name}, ${s.list.length} filings read.`}
async function showFile(){const f=$('file').files[0];
 if(f.size>2e6){$('ok').textContent='';$('err').textContent='This file is over 2 MB. Choose a smaller one.';return}
 try{show(await f.text(),f.name)}catch{$('err').textContent='The file could not be opened. Try choosing it again.'}}
$('go').onclick=()=>{const t=$('text').value;if(t.trim())show(t,'your pasted text');else if($('file').files[0])showFile();else load('')};
async function loadSample(){
 try{const r=await fetch('filings.json');if(!r.ok)throw 0;return await r.text()}
 catch{$('err').textContent='The sample could not be loaded. Choose a file or paste JSON instead.';return null}}
$('reset').onclick=async()=>{$('file').value='';$('text').value='';const t=await loadSample();if(t!==null)show(t,'the sample')};
$('file').onclick=()=>{$('file').value=''};
$('file').onchange=()=>{if($('file').files[0]){$('text').value='';showFile()}};
loadSample().then(t=>{if(t!==null&&!$('out').innerHTML)load(t)});
