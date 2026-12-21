(()=>{
'use strict';
const input=document.getElementById('q'),form=document.getElementById('searchForm'),status=document.getElementById('status'),results=document.getElementById('results');
const items=[];
const norm=s=>String(s||'').normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g,'').toLocaleLowerCase().replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const add=(title,detail,url,type,extra='')=>{if(title&&url)items.push({title:String(title).trim(),detail:String(detail||''),url,type,search:norm([title,detail,extra].join(' '))})};
function safeUrl(url){try{const u=new URL(url,location.href);return u.protocol==='https:'||u.origin===location.origin?u.href:null}catch{return null}}
function scanPage(html,selector,titleSelector,detailSelector,urlFor,type){
const doc=new DOMParser().parseFromString(html,'text/html');
doc.querySelectorAll(selector).forEach(el=>{const title=el.querySelector(titleSelector)?.textContent?.trim()||el.textContent.trim().slice(0,110);const detail=detailSelector?(el.querySelector(detailSelector)?.textContent||''):'';const url=safeUrl(urlFor(el,title));if(title&&url)add(title,detail,url,type,el.getAttribute('data-search')||'')});
}
async function load(){
try{
const tasks=[];
const teachers=window.ZM_LESSONS||[];
teachers.forEach(([teacher,lessons])=>lessons.forEach(x=>add(x[0],teacher,'teachers.html?q='+encodeURIComponent(x[0]),'ደርስ',String(x[1]))));
add('የመምህራን ዝርዝር','ሁሉም መምህራን','teachers.html','መምህራን');
tasks.push(fetch('library.html').then(r=>r.ok?r.text():Promise.reject()).then(html=>scanPage(html,'.book-card','h3','p',()=> 'library.html','ኪታብ')));
tasks.push(fetch('videos.html').then(r=>r.ok?r.text():Promise.reject()).then(html=>scanPage(html,'.video-card','h3, h2, strong','p',el=>el.querySelector('a[href]')?.getAttribute('href')||el.querySelector('iframe[src]')?.getAttribute('src')||'videos.html','ቪዲዮ')));
tasks.push(fetch('index.html').then(r=>r.ok?r.text():Promise.reject()).then(html=>scanPage(html,'.cards .card','h3','p',el=>el.querySelector('a[href]')?.getAttribute('href')||'index.html','የትምህርት ዘርፍ')));
tasks.push(fetch('amharic-books.html').then(r=>r.ok?r.text():Promise.reject()).then(html=>scanPage(html,'article.book','h2','.desc',el=>'amharic-books.html?q='+encodeURIComponent(el.querySelector('h2')?.textContent||''),'የአማርኛ መጽሐፍ')));
await Promise.allSettled(tasks);
status.textContent='የተዘጋጁ ይዘቶች፦ '+items.length+'። ለመፈለግ ይጻፉ።';
const initial=new URLSearchParams(location.search).get('q');if(initial){input.value=initial;run()}
}catch(e){status.textContent='የይዘት ዝርዝሩን ማምጣት አልተቻለም። እባክዎ ገጹን ያድሱ።'}
}
function run(){
const q=norm(input.value),terms=q.split(' ').filter(Boolean);
results.replaceChildren();
if(terms.length){add('HDith ላይ ይህን ሐዲስ ፈልግ', 'የሐዲስ ጽሑፍ፣ ምንጭና ደረጃ በHDith ይመልከቱ','hadith-center.html?q='+encodeURIComponent(input.value.trim()),'የሐዲስ ፍለጋ',input.value.trim());}
if(!terms.length){status.textContent='ለመፈለግ ቃል ያስገቡ።';return}
const matches=items.map((x,i)=>({...x,i,score:terms.reduce((n,t)=>n+(x.search.includes(t)?(x.search.startsWith(t)?3:1):0),0)})).filter(x=>x.score===terms.length||x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,60);
status.textContent='የተገኙ ውጤቶች፦ '+matches.length+(matches.length===60?' (ከ60 በላይ ካሉ የተመረጡት ብቻ)':'');
if(!matches.length){const p=document.createElement('p');p.className='empty';p.textContent='የሚዛመድ ውጤት አልተገኘም። ሌላ ቃል ይሞክሩ።';results.append(p);return}
matches.forEach(x=>{const a=document.createElement('a');a.className='result';a.href=x.url;const strong=document.createElement('strong');strong.textContent=x.title;const small=document.createElement('small');small.textContent=x.type+(x.detail?' • '+x.detail:'');a.append(strong,small);results.append(a)});
}
form.addEventListener('submit',e=>{e.preventDefault();run()});
let timer;input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(run,130)});
load();
})();