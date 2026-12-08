'use strict';
const D=window.DATA;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topicById=new Map(D.topics.map(t=>[t.id,t]));
let activeView='focus';
let done={};
try{const v=JSON.parse(localStorage.getItem('thumbtack-done-v1')||'{}');if(v&&typeof v==='object'&&!Array.isArray(v))done=v}catch(e){}
const $=s=>document.querySelector(s);
const evidenceName={recent:'近一年一手面经',historical:'历史一手面经（窗口外，标注日期）',catalog:'仅题库收录，无一手面经',unknown:'有一手报告，但题目未披露'};
const isLocal=u=>/^http:\/\/localhost/.test(u);
function sourceLinks(t){
  if(!t.sources.length)return '';
  const rows=t.sources.map(s=>`<a class="source" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}">${esc(s.date)} · ${esc(s.stage)} · ${esc(s.track)} · ${s.kind==='1p3a'?'#'+esc(s.id):esc(s.kind)} ↗</a>`).join('');
  return `<details class="source-details"><summary>证据 / 原帖 · ${t.sources.length} 篇</summary><p>${rows}</p><small>日期是原帖发布日期（1p3a 以帖子本身为准，不是最后回复时间）。</small></details>`;
}
function card(t,item){
 const origin=item?`<span class="origin">#${item.number} · ${esc(item.originLabel)}</span>`:'';
 const links=t.links.map(l=>`<a class="link${isLocal(l.url)?' local':''}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.title)} ↗<small>${esc(l.note)}</small></a>`).join('');
 return `<article id="${t.id}" data-topic="${t.id}" class="card ${done[t.id]?'done':''}">${origin}<div class="top"><div><span class="tag">${esc(t.round)} · ${esc(t.stage)}</span><span class="level">${esc(t.match)}</span><h2>${esc(t.title)}</h2></div><label class="check"><input type="checkbox" data-done="${t.id}" ${done[t.id]?'checked':''}> 已练习</label></div><div class="patterns">${t.patterns.map(p=>`<span>${esc(p)}</span>`).join('')}</div><p class="evidence ${t.evidence}">${esc(evidenceName[t.evidence])}${t.sources.length?` · ${t.sources.length} 篇`:''}${t.latest?` · 最近 ${esc(t.latest)}`:''}</p><p>${esc(t.summary)}</p><div class="links">${links||'<p class="muted">没有可靠的同题练习链接，按原帖题意自己练。</p>'}</div>${t.ask?`<div class="ask"><b>开头 10 分钟先问：</b><ul>${t.ask.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div>`:''}<p><b>怎么练：</b>${esc(t.drill)}</p>${t.follow?`<p class="follow"><b>追问 / 变体：</b>${esc(t.follow)}</p>`:''}${sourceLinks(t)}</article>`;
}
function setView(v){activeView=v;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));render()}
function clearFilters(){ $('#query').value='';$('#round').value='';$('#evidence').value='';$('#only').checked=false }
const help={
 focus:'按 recruiter 邮件定的重点：开放式模拟、日常业务函数、60 分钟、前 10 分钟问需求、不能用 AI。先练这 5 道，每道计时 60 分钟。其余主题都折叠在最下面。',
 phone:'你这次是直接电面。排序：近一年有信号的（2026 新形式、N-gram）在前，其余按电面一手篇数降序。历史题都标了日期，不代表近期还在出。',
 onsite:'Onsite：SD 在前（按一手篇数），然后 coding、BQ；“题库补充”没有一手面经，放在各组末尾。',
 all:'全部主题，含 OA（这次不考）和只出现一两次的题。',
 sources:'全部原帖，按发布日期倒序。灰色的是不在范围内的帖子（求助帖、HR 面、只有附件、Data Engineer）。'};
function render(){
 const q=$('#query').value.trim().toLowerCase(),round=$('#round').value,ev=$('#evidence').value,only=$('#only').checked;
 $('#view-help').textContent=help[activeView];
 if(activeView==='sources'){
  const sources=D.sources.filter(s=>!q||JSON.stringify(s).toLowerCase().includes(q));
  $('#status').textContent=`${sources.length} / ${D.sources.length} 篇原始来源 · 范围内 ${D.meta.in_scope_count} · 近一年 ${D.meta.recent_count}`;
  $('#cards').innerHTML=sources.map(s=>`<article class="card src ${s.inScope?'':'out'}"><span class="tag">${esc(s.date)} · ${esc(s.stage)} · ${esc(s.track)}</span><h2><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a></h2><p class="muted small">${esc(s.kind==='1p3a'?'1Point3Acres #'+s.id:s.kind)}${s.note?' · '+esc(s.note):''}${s.topics.length?' · 主题：'+s.topics.map(id=>`<a href="#${id}">${esc(topicById.get(id).title)}</a>`).join(' / '):''}</p></article>`).join('');
  return;
 }
 const entries=(activeView==='focus'||activeView==='phone'||activeView==='onsite')?D.checklist.filter(x=>x.view===activeView).map(x=>({topic:topicById.get(x.topic),item:x})):D.topics.map(t=>({topic:t,item:null}));
 const shown=entries.filter(({topic:t,item})=>(!q||JSON.stringify({t,item}).toLowerCase().includes(q))&&(!round||t.round===round)&&(!ev||t.evidence===ev)&&(!only||!done[t.id]));
 const completed=entries.filter(e=>done[e.topic.id]).length;
 $('#status').textContent=`显示 ${shown.length} / ${entries.length} 项 · 本视图 ${completed} 已练习`;
 let htmlOut=shown.map(({topic,item})=>card(topic,item)).join('')||'<p class="empty">没有匹配项目，试试清除筛选。</p>';
 if(activeView==='focus'){
  const fset=new Set(entries.map(e=>e.topic.id));
  const rest=D.topics.filter(t=>!fset.has(t.id));
  htmlOut+=`<details class="rest"><summary>其余 ${rest.length} 个主题（可选，点开展开）</summary>${rest.map(t=>card(t,null)).join('')}</details>`;
 }
 $('#cards').innerHTML=htmlOut;
 document.querySelectorAll('[data-done]').forEach(e=>e.onchange=()=>{done[e.dataset.done]=e.checked;if(window.WN_mark)window.WN_mark(e.dataset.done,e.checked);else try{localStorage.setItem('thumbtack-done-v1',JSON.stringify(done))}catch(x){}render()});
}
function openHash(){const id=decodeURIComponent(location.hash.slice(1));if(!topicById.has(id))return;clearFilters();setView(D.checklist.some(x=>x.topic===id&&x.view==='focus')?'focus':D.checklist.some(x=>x.topic===id&&x.view==='phone')?'phone':D.checklist.some(x=>x.topic===id&&x.view==='onsite')?'onsite':'all');document.getElementById(id)?.scrollIntoView({block:'start'})}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{clearFilters();setView(b.dataset.view)});
$('#query').oninput=render;$('#round').onchange=render;$('#evidence').onchange=render;$('#only').onchange=render;$('#clear').onclick=()=>{clearFilters();render()};
window.addEventListener('hashchange',openHash);render();openHash();
window.WN_setDone=function(d){const y=window.scrollY;done=d;render();window.scrollTo(0,y)};
