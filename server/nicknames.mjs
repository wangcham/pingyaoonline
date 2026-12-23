// The pinned package's barrel uses extensionless ESM imports. Import the data
// module directly and match bounded nickname substrings, not arbitrary text.
const {zhCN}=await import(new URL('./dict/zhCN.js',import.meta.resolve('sensitive-words-js')));
const traditional={習:'习',國:'国',產:'产',黨:'党',總:'总',書:'书',記:'记',領:'领',導:'导',長:'长',縣:'县',軍:'军',臺:'台',獨:'独',統:'统',體:'体',華:'华',東:'东',鄧:'邓',澤:'泽',錦:'锦',濤:'涛',會:'会',聯:'联',網:'网',監:'监',聞:'闻',報:'报',門:'门',權:'权',員:'员',組:'组',區:'区',議:'议',務:'务',辦:'办',輪:'轮',評:'评'};
const normalize=text=>text.normalize('NFKC').toLowerCase().replace(/./gu,ch=>traditional[ch]??ch);
const words=new Set(zhCN.map(normalize).filter(word=>word.length>=2&&word.length<=10));
if(!words.size)throw Error('Missing nickname dictionary');
const reserved=/官方|官服|平遥(二中|中学|县人民政府)$|管理[员員組组]|客服|系[统統]|网警|公安|政府|新[闻聞]|[报報]道|游戏运营|admin|system|moderator|^gm|^玩家[0-9]+$/i;
const contact=/微[信芯]|加[微v群]|[联聯]系我|代充|刷单|返利|博彩|兼职|招代理|qq|wechat|weixin|[v微]信|vx\d/i;
// Additional house rules for player names, independent of the generic dictionary.
const political=/政治|政党|政权|中央军委|党中央|共产党|中共|共青团|国民党|国务院|人大代表|政协|纪检委|纪检监察|[省市县区乡镇村]委|书记|主席|总统|总理|国家领导|[省市县区乡镇]长|解放军|武警|检察院|人民法院|公安局|派出所|网信办|宣传部|独立建国|[台港藏疆]独|六四事件|法轮功|习近[平评萍瓶]|毛泽东|邓小平|江泽民|胡锦涛|李克强|xijinping|maozedong|dengxiaoping|^ccp$|^cpc$/;
const reject={error:'昵称不符合使用规则，请换一个'};
function flagged(text){
  if(political.test(text)||reserved.test(text)||contact.test(text))return true;
  for(let start=0;start<text.length;start++)
    for(let end=start+2;end<=text.length;end++)
      if(words.has(text.slice(start,end)))return true;
  return false;
}
export function reviewNickname(input,manual=false){
  if(typeof input!=='string')return reject;
  const value=input.normalize('NFKC').trim();
  if(!/^[\u3400-\u4dbf\u4e00-\u9fffA-Za-z0-9]{2,10}$/u.test(value)||/^\d+$|\d{5}/.test(value))
    return {error:'请自定义 2–10 位昵称，可用汉字、字母和数字，不能纯数字或连续 5 位数字'};
  const lower=normalize(value);
  const forms=[lower,lower.replace(/[a-z0-9]/g,''),lower.replace(/\d/g,''),lower.replace(/(.)\1+/gu,'$1')];
  if(forms.some(flagged))return reject;
  return manual?{pending:value}:{approved:value,pending:null};
}
