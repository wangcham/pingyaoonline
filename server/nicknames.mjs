const traditional={習:'习',國:'国',產:'产',黨:'党',總:'总',書:'书',記:'记',領:'领',導:'导',長:'长',縣:'县',軍:'军',臺:'台',獨:'独',統:'统',體:'体',華:'华',東:'东',鄧:'邓',澤:'泽',錦:'锦',濤:'涛',會:'会',聯:'联',網:'网',監:'监',聞:'闻',報:'报',門:'门',權:'权',員:'员',組:'组',區:'区',議:'议',務:'务',辦:'办',輪:'轮',評:'评',媽:'妈',賤:'贱',滾:'滚',廢:'废',腦:'脑',殘:'残',兒:'儿',孫:'孙',鄉:'乡',鎮:'镇',雜:'杂',種:'种',幹:'干',豬:'猪'};
const normalize=text=>text.normalize('NFKC').toLowerCase().replace(/./gu,ch=>traditional[ch]??ch);
// Only explicit phrases match inside a name. Short titles and abbreviations
// require a full match so names like 小镇长大 and USB音乐 are unaffected.
const exact=new Set(['市长','县长','省长','镇长','乡长','区长','书记','主席','总统','总理','ccp','cpc','sb','nmsl']);
const political=/政治宣传|中央军委|党中央|共产党|中共中央|国民党|国务院|总书记|[省市县区乡镇村]委书记|[省市县区乡镇]长$|国家主席|独立建国|[台港藏疆]独|六四事件|法轮功|习近[平评萍瓶]|毛泽东|邓小平|江泽民|胡锦涛|李克强|xijinping|maozedong|dengxiaoping/;
const abusive=/傻[逼比毙屄叉狗缺吊b]|[煞沙]逼|蠢[货猪狗]|白痴|脑残|智障|废物|贱[人货种]|杂种|王八蛋|狗娘养|[操艹草肏干日]你[妈娘]|[你尼]妈[死逼]|去死吧|滚蛋|[操艹草肏]他妈|fuck|bitch|asshole/;
const invalid={error:'昵称请填 2–10 个字符，不能含尖括号、控制符或隐藏字符'};
export function reviewNickname(input,manual=false){
  if(typeof input!=='string')return invalid;
  const value=input.normalize('NFKC').trim();
  if(value.length<2||value.length>10||/[<>\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/u.test(input.normalize('NFKC')))return invalid;
  const compact=normalize(value).replace(/[\p{P}\p{Z}\p{S}]/gu,'');
  const forms=[compact,compact.replace(/\d/g,''),compact.replace(/[a-z0-9]/g,'')];
  for(const form of forms){
    const simple=form.replace(/(.)\1+/gu,'$1');
    if(exact.has(form)||political.test(form)||abusive.test(form)||political.test(simple)||abusive.test(simple))
      return {error:'昵称含政治敏感或辱骂内容，请换一个'};
  }
  return manual?{pending:value}:{approved:value,pending:null};
}
