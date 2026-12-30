const FACTOR={rupees:1e-5,lakhs:1,crores:100};
const money=l=>(l<0?'−':'')+'₹'+(Math.abs(l)>=100?(Math.abs(l)/100).toLocaleString('en-IN',{maximumFractionDigits:2})+' cr':Math.abs(l).toLocaleString('en-IN',{maximumFractionDigits:1})+' L');
function date(s){let m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);if(m)s=`${m[3]}-${m[2]}-${m[1]}`;if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const d=new Date(s+'T00:00Z');return !isNaN(d)&&d.toISOString().startsWith(s)?s:null}
const fy=d=>{const y=+d.slice(0,4)-(+d.slice(5,7)<4);return y+'-'+String(y+1).slice(2)};
const nice=d=>new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

function analyse(data){
 if(!data||!Array.isArray(data.filings))throw Error('This file has no "filings" list.');
 if(!data.filings.length)throw Error('The filings list is empty. Add at least one filing.');
 if(data.filings.length>5000)throw Error('This file has more than 5,000 filings. Split it into smaller files.');
 const issues=[],seen=new Map,list=[];
 const flag=(title,detail,year)=>issues.push({title,detail,year});
 for(const [i,raw] of data.filings.entries()){
  const d=raw&&date(raw.filed);
  if(!d||!raw.form){flag('Unreadable filing left out',`Entry ${i+1} has no form name or a valid filing date.`);continue}
  const f={...raw,filed:d,year:/^\d{4}-\d{2}$/.test(raw.financial_year)?raw.financial_year:fy(d)};
  const {id,...rest}=f,key=JSON.stringify([id,Object.entries(rest).sort()]);
  if(seen.has(key)){flag('Same filing listed twice',`${id} appears more than once. It is counted once, even if the date was written differently.`,f.year);continue}
  seen.set(key,1);list.push(f)
 }
 if(!list.length)throw Error('No readable filings found. Each filing needs a form name and a filing date.');
 list.sort((a,b)=>a.filed.localeCompare(b.filed));
 const acc={};
 for(const f of list.filter(f=>f.form==='Accounts')){
  const k=FACTOR[f.unit];
  if(!k||!Number.isFinite(f.revenue)||!Number.isFinite(f.profit)){flag('Accounts could not be read',`${f.id} has a missing number or unknown unit, so it is not charted.`,f.year);continue}
  const a={id:f.id,year:f.year,rev:f.revenue*k,pro:f.profit*k,unit:f.unit,filed:f.filed},old=acc[f.year];
  if(old)flag('Accounts were filed again',`${f.year}: ${f.id} replaces ${old.id}. Revenue ${money(old.rev)} → ${money(a.rev)}, profit ${money(old.pro)} → ${money(a.pro)}. The later filing is used.`,f.year);
  if(f.filed>(+f.year.slice(0,4)+1)+'-12-31')flag('Accounts filed later than usual',`${f.year} accounts (${f.id}) were filed on ${nice(f.filed)}. This is a timing note, not a finding of a legal breach.`,f.year);
  acc[f.year]=a
 }
 const years=Object.values(acc).sort((a,b)=>a.year.localeCompare(b.year));
 if(new Set(years.map(a=>a.unit)).size>1)flag('Figures use different units','Accounts mix '+[...new Set(years.map(a=>a.unit))].join(', ')+'. All are converted before comparing.');
 years.forEach((a,i)=>{const p=years[i-1],n=years[i+1];
  if(p&&n&&a.rev>0&&a.rev<p.rev/10&&a.rev<n.rev/10&&a.rev*100>p.rev/2&&a.rev*100<n.rev*2){
   flag('Likely wrong unit (our assumption)',`${a.id} says revenue ${money(a.rev)} for ${a.year}, far below the years around it. We show it as crores (${money(a.rev*100)}, profit ${money(a.pro*100)}). Confirm with the original filing.`,a.year);
   a.rev*=100;a.pro*=100;a.assumed=true}});
 if(years.length>1)for(const [i,j] of [[0,1],[years.length-1,years.length-2]]){const a=years[i],n=years[j];
  if(!a.assumed&&a.rev>0&&a.rev<n.rev/20&&a.rev*100>n.rev/2&&a.rev*100<n.rev*2){
   flag('Likely wrong unit (our assumption)',`${a.id} says revenue ${money(a.rev)} for ${a.year}, far below the year next to it. We show it as ${money(a.rev*100)} (profit ${money(a.pro*100)}). Confirm with the original filing.`,a.year);
   a.rev*=100;a.pro*=100;a.assumed=true}}
 const all=[];
 if(years.length){for(let y=+years[0].year.slice(0,4);y<=+years.at(-1).year.slice(0,4);y++){const n=y+'-'+String(y+1).slice(2);all.push(acc[n]||{year:n,missing:true});if(!acc[n])flag('Accounts missing',`No accounts for ${n}. The gap is left empty, not estimated.`,n)}}
 const noReturn=years.filter(a=>!list.some(f=>f.form==='Annual return'&&f.year===a.year)).map(a=>a.year);
 if(noReturn.length)flag('Annual returns not found','This file has accounts but no annual return for '+noReturn.join(', ')+'.');
 const num=f=>+String(f.id).replace(/\D/g,'');
 const clue=r=>{const before=list.filter(f=>num(f)&&num(f)<num(r)).sort((a,b)=>num(b)-num(a))[0];return num(r)&&before&&Date.parse(before.filed)-Date.parse(r.filed)>365*864e5?` Clue: its filing number follows ${before.id}, filed on ${nice(before.filed)}, so the repayment date may be the wrong one. Numbers do not always follow dates, so this is not proof.`:''};
 for(const r of list.filter(f=>f.form==='Loan repaid'))if(!list.some(f=>f.form==='Loan registered'&&f.lender===r.lender&&f.amount_inr===r.amount_inr&&f.filed<=r.filed))
  flag('Loan repaid before it appears',`${r.id}: repayment to ${r.lender} is dated ${nice(r.filed)}, with no earlier matching loan. Check both filings; we have not changed either date.${clue(r)}`,r.year);
 return {name:data.company||'Unnamed company',note:data.note,list,years:all,known:years,issues}
}
