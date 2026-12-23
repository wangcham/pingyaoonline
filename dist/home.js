import {followEnvironment,describe} from './environment.js';
import {adminEntry} from './admin-entry.js';
const el=id=>document.getElementById(id);
if(/^#[a-zA-Z0-9_-]{4,32}$/.test(location.hash))location.replace('/walk.html'+location.hash);
adminEntry(el('admin-entry'));
fetch('/api/session').then(r=>r.json()).then(user=>{
  if(user.admin)el('admin-entry').querySelector('span').textContent='联机管理';
}).catch(()=>{});
followEnvironment(data=>{
  for(const [key,text] of Object.entries(describe(data)))el(key).textContent=text;
  el('clock').title=data.synced?'北京时间':'北京时间（服务器时钟）';
},()=>{el('weather').textContent='暂时无法同步天气';});
