export function setupPedestrianDialogue(){
  const bySituation={
    greeting:['嗨，好久不见。','你也刚到？','嘿，在这儿呢。','回头见啊。'],
    chat:['后来呢？他怎么说？','周六？我还以为是周日。','昨晚那场球你看了吗？',
      '行，你把位置发我。','我在路口等你。','这事我还真没听说过。'],
    car:['这车挺好看。','你看那辆车，什么型号的？','这个颜色还挺少见的。'],
    traffic:['慢点开！','小心，车过来了！'],
  };
  const examples=Object.values(bySituation).flat();
  const previousExamples=['这条能用吗？我已经路过四遍了。','别暂停，我这只脚还悬着呢。','刚才，我的影子先走了一步。'];
  const storageKey='pingyao.pedestrianDialogue.v2';
  const get=id=>document.getElementById(id);
  const open=get('dialogue-open'),editor=get('dialogue-editor'),input=get('dialogue-input');
  const error=get('dialogue-error'),status=get('dialogue-status');
  const parse=text=>text.split('\n').map(line=>line.trim()).filter(Boolean);
  const tooLong=line=>Array.from(line).length>32;
  let lines=examples;
  try{
    const stored=localStorage.getItem(storageKey);
    if(stored!==null&&stored.length<=input.maxLength){
      const saved=parse(stored);
      if(!saved.some(tooLong)){
        const retained=saved.filter(line=>!previousExamples.includes(line));
        lines=saved.length&&!retained.length?examples:retained;
      }
    }else if(stored===null&&localStorage.getItem('pingyao.pedestrianDialogue.v1')===''){
      lines=[];
    }
  }catch{
    status.hidden=false;
  }
  open.disabled=false;
  open.addEventListener('click',()=>{
    input.value=lines.join('\n');
    error.textContent='';
    editor.showModal();
  });
  editor.addEventListener('keydown',event=>event.stopPropagation());
  get('dialogue-cancel').addEventListener('click',()=>editor.close());
  get('dialogue-reset').addEventListener('click',()=>{
    input.value=examples.join('\n');
    error.textContent='';
    input.focus();
  });
  input.addEventListener('input',()=>{error.textContent='';});
  get('dialogue-save').addEventListener('click',()=>{
    const invalid=input.value.split('\n').findIndex(line=>tooLong(line.trim()));
    if(invalid!==-1){
      error.textContent=`第 ${invalid+1} 行超过 32 个字，请缩短或换行。`;
      input.focus();
      return;
    }
    lines=parse(input.value);
    try{
      localStorage.setItem(storageKey,lines.join('\n'));
      status.hidden=true;
    }catch{
      status.hidden=false;
    }
    editor.close();
  });
  return situation=>situation
    ?lines.filter(line=>bySituation[situation].includes(line)||!examples.includes(line))
    :lines;
}
