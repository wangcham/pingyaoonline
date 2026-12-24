import {states,moves,angles,kinds,maxImages,perBatch,messageRequired} from './photo-rules.js';

const root='/api/photos';
const stamp=ms=>new Date(ms).toLocaleString('zh-CN',{hour12:false});
function add(parent,tag,text='',cls=''){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  parent.append(node);return node;
}
function button(parent,text,click,cls){
  const b=add(parent,'button',text,cls);b.type='button';b.onclick=click;return b;
}
function choose(parent,label,values){
  const select=add(parent,'select');select.setAttribute('aria-label',label);
  for(const [key,text] of values)select.add(new Option(text,key));
  return select;
}
function field(parent,label,tag,max,placeholder){
  const input=add(add(parent,'label',label),tag);
  input.maxLength=max;input.placeholder=placeholder;input.required=true;return input;
}
async function api(path,body){
  const r=await fetch(root+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  const data=await r.json().catch(()=>null);
  if(!r.ok||!data)throw Error(data?.error||'请求失败，请检查网络后重试');
  return data;
}
export function frameJPEG(source,max=1600){
  const c=document.createElement('canvas');
  const scale=Math.min(1,max/Math.max(source.width,source.height));
  c.width=Math.max(1,Math.round(source.width*scale));c.height=Math.max(1,Math.round(source.height*scale));
  c.getContext('2d').drawImage(source,0,0,c.width,c.height);
  const data=c.toDataURL('image/jpeg',.87);
  if(data.length>=2*1024*1024)return c.toDataURL('image/jpeg',.68);
  return data;
}
async function resize(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)
    throw Error('请选择 12 MB 以内的 JPG、PNG 或 WebP 照片');
  const url=URL.createObjectURL(file),img=new Image();
  try{
    img.src=url;await img.decode();
    if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>64000000)throw Error();
    return frameJPEG(img);
  }catch{throw Error('图片无法读取或分辨率过高，请换一张');}
  finally{URL.revokeObjectURL(url);}
}
function viewText({x,z,heading}){
  return '游戏机位  X '+x+'  /  Z '+z+'  ·  朝向 '+heading+'°';
}
function photoPicker(form,capacity,submit,error){
  const photos=[],limit=Math.min(capacity,perBatch);
  if(!limit){add(form,'p','实拍照片已达上限，可继续补充文字。');return photos;}
  const label=add(form,'label','实拍照片（本次最多 '+limit+' 张）','picker');
  const input=add(label,'input');
  input.type='file';input.accept='image/jpeg,image/png,image/webp';input.multiple=true;
  const grid=add(form,'div','','photo-grid');
  input.onchange=async()=>{
    const files=Array.from(input.files);input.value='';error.textContent='';
    if(files.length+photos.length>limit){error.textContent='本次最多选择 '+limit+' 张照片';return;}
    submit.disabled=input.disabled=true;
    try{
      for(const file of files){
        const data=await resize(file),photo={data,label:angles[0]};
        photos.push(photo);
        const card=add(grid,'figure'),img=add(card,'img');
        img.src=data;img.alt='实拍预览';
        const select=choose(card,'拍摄角度',angles.map(a=>[a,a]));
        select.onchange=()=>{photo.label=select.value;};
        button(card,'移除',()=>{photos.splice(photos.indexOf(photo),1);card.remove();},'remove');
      }
    }catch(e){error.textContent=e.message;}
    finally{input.disabled=submit.disabled=false;}
  };
  return photos;
}

export function photoPanel(admin=false){
  const dialog=add(document.body,'dialog','','photo-panel');
  dialog.id='photo-panel';dialog.setAttribute('aria-labelledby','photo-heading');
  const head=add(dialog,'header'),title=add(head,'h2',admin?'地图反馈':'实拍更新');
  title.id='photo-heading';
  const tools=add(head,'div','','photo-tools');
  const close=button(tools,'×',()=>dialog.close(),'close');
  close.setAttribute('aria-label','关闭实拍更新');
  const body=add(dialog,'section');
  let here,version=0,filter='',pages=[null],saving=false;
  function clear(){
    version++;body.replaceChildren();tools.replaceChildren(close);dialog.scrollTop=0;
  }
  function link(label,action){
    const b=button(tools,label,action);tools.prepend(b);
  }
  function showError(parent,e){
    add(parent,'p',e.message,'photo-error').setAttribute('role','alert');
  }
  function send(form,path,payload,label,submit=add(form,'button')){
    submit.type='submit';submit.className='photo-submit';submit.textContent=label;form.append(submit);
    const error=add(form,'p','','photo-error');error.setAttribute('role','alert');
    form.onsubmit=async event=>{
      event.preventDefault();
      if(saving||submit.disabled)return;
      const current=version;
      try{
        saving=true;error.textContent='';submit.disabled=true;submit.textContent='提交中…';
        for(const b of tools.children)b.disabled=true;
        const result=await api(path,payload());
        if(current===version)await detail(result.id,'已保存，进度已更新');
      }catch(e){error.textContent=e.message;error.scrollIntoView({block:'nearest'});}
      finally{
        saving=false;submit.disabled=false;submit.textContent=label;
        for(const b of tools.children)b.disabled=false;
      }
    };
  }
  function editor(item){
    const form=add(body,'form','','photo-form'),creating=!item;
    const submit=document.createElement('button');
    let place,kind,attach;
    if(creating){
      place=field(form,'具体地点','input',80,'例如 南大街市楼北侧，写明附近门牌');
      place.value=here?.place||'';
      kind=choose(add(form,'label','更新类型'),'更新类型',kinds.map(k=>[k,k]));
      if(here){
        const card=add(form,'div','','photo-view'),img=add(card,'img');
        img.src=here.shot;img.alt='当前游戏视角';
        const label=add(card,'label');
        attach=add(label,'input');attach.type='checkbox';attach.checked=true;
        label.append('附上游戏截图和机位');add(label,'small',viewText(here.viewpoint));
      }else add(form,'p','从街区地图选择「反馈这里」，可自动附上游戏截图和机位。');
    }else add(form,'h3','补充资料');
    const message=field(form,creating?'需要更新的地方':'补充说明','textarea',800,
      creating?'描述实景与游戏的差异，写明拍摄日期或参照物。':'按审核意见补充文字或实拍照片。');
    message.required=creating;
    const error=document.createElement('p');error.className='photo-error';error.setAttribute('role','alert');
    const photos=photoPicker(form,maxImages-(item?.images.filter(i=>i.slot).length||0),submit,error);
    form.append(error);
    add(form,'p','单张不超过 12 MB，上传时会压缩并清除定位信息。仅本人和管理员可查看。请只提交有权用于建模的照片，先遮挡人脸和车牌。');
    send(form,creating?'':'/'+item.id+'/supplement',()=>{
      const data={message:message.value.trim(),photos};
      if(creating){
        if(!photos.length)throw Error('请先选择至少一张实拍照片');
        Object.assign(data,{place:place.value.trim(),kind:kind.value});
        if(attach?.checked)Object.assign(data,{shot:here.shot,viewpoint:here.viewpoint});
      }else{
        if(!data.message&&!photos.length)throw Error('请补充文字或照片');
        data.revision=item.revision;
      }
      return data;
    },creating?'提交地图反馈':'提交补充资料',submit);
  }
  function create(){
    clear();link('我的进度',()=>list(true));editor();
  }
  function review(item){
    const download=button(body,'下载建模资料包 ↓',async()=>{
      download.disabled=true;failure.textContent='';
      try{
        const response=await fetch(root+'/'+item.id+'/bundle');
        if(response.status!==200||response.headers.get('content-type')!=='application/zip')
          throw Error('下载失败，请确认管理员权限和浏览器下载设置后重试');
        const blob=await response.blob();
        if(!blob.size)throw Error('资料包为空，请重新下载');
        const file=URL.createObjectURL(blob);
        const link=add(body,'a');
        link.href=file;link.download='pingyao-'+item.id+'.zip';
        link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(file),60000);
      }catch(e){failure.textContent=e.message;}
      finally{download.disabled=false;}
    },'photo-download');
    const failure=add(body,'p','','photo-error');failure.setAttribute('role','alert');
    if(item.mine){add(body,'p','自己的反馈请交由其他管理员处理。');return;}
    const choices=moves[item.status];
    if(!choices)return;
    const form=add(body,'form','','photo-form');
    const status=choose(add(form,'label','处理结果'),'处理结果',[['','请选择下一步'],...choices.map(k=>[k,states[k]])]);
    status.required=true;
    const message=field(form,'回复提交者','textarea',800,'可写明处理计划或需要补拍的角度');
    status.onchange=()=>{
      message.required=messageRequired.includes(status.value);
      message.placeholder=status.value==='live'?'必填，注明实际发布版本和改动':message.required?'请填写原因或补充要求':'可填写处理进度';
    };
    status.onchange();
    add(form,'p','状态只记录实际进度。请在地图更新已发布后再标记「已上线」。');
    send(form,'/'+item.id+'/status',()=>({status:status.value,message:message.value.trim(),revision:item.revision}),'保存处理结果');
  }
  async function detail(id,notice){
    clear();link('返回列表',()=>list());
    const current=version;
    const loading=add(body,'p','读取工单…');
    try{
      const item=await api('/'+id);
      if(current!==version)return;
      loading.remove();
      if(notice)add(body,'p',notice,'photo-success');
      add(body,'small','#'+id+' · '+item.kind+(admin?' · 玩家 #'+item.player:''));
      add(body,'h3',item.place);
      add(body,'strong',states[item.status],'photo-badge');
      if(item.viewpoint)add(body,'p',viewText(item.viewpoint));
      const grid=add(body,'div','','photo-grid');
      for(const photo of item.images){
        const card=add(grid,'a');card.href=root+'/'+id+'/images/'+photo.slot;
        card.target='_blank';card.rel='noopener';
        const img=add(card,'img');img.alt=photo.label;img.src=card.href;
        add(card,'span',photo.label+' ↗');
      }
      const timeline=add(body,'ol');
      for(const entry of item.timeline){
        const step=add(timeline,'li');
        add(step,'strong',states[entry.status]+(entry.added?' · 新增 '+entry.added+' 张':''));
        add(step,'small',(entry.from==='admin'?'管理员':'提交者')+' · '+stamp(entry.at));
        if(entry.message)add(step,'p',entry.message);
      }
      if(admin)review(item);
      else if(item.status==='more')editor(item);
    }catch(e){loading.remove();if(current===version)showError(body,e);}
  }
  async function list(reset=false){
    if(reset)pages=[null];
    clear();
    if(!admin)link('新建投稿',create);
    const current=version;
    const bar=add(body,'div','','photo-bar');
    const select=choose(bar,'筛选状态',[['','全部进度'],...Object.entries(states)]);
    select.value=filter;select.onchange=()=>{filter=select.value;list(true);};
    button(bar,'刷新',()=>list(true));
    const params=new URLSearchParams({scope:admin?'all':'mine',status:filter});
    if(pages.at(-1))params.set('before',pages.at(-1));
    const loading=add(body,'p','正在读取…');
    try{
      const {items,next}=await api('?'+params);
      if(current!==version)return;
      loading.remove();
      if(!items.length)add(body,'p','这里还没有符合条件的反馈。');
      for(const item of items){
        const row=button(body,'',()=>detail(item.id),'photo-row');
        add(row,'span',states[item.status],'photo-badge');
        add(row,'strong',item.place);
        add(row,'small','#'+item.id+' · '+item.kind+' · '+stamp(item.updated));
      }
      const pager=add(body,'div','','photo-bar');
      if(pages.length>1)button(pager,'上一页',()=>{pages.pop();list();});
      if(next)button(pager,'下一页',()=>{pages.push(next);list();});
    }catch(e){loading.remove();if(current===version)showError(body,e);}
  }
  dialog.oncancel=e=>{if(saving)e.preventDefault();};
  dialog.onclose=()=>{if(!dialog.open){clear();here=null;}};
  return {
    open(location){here=location;filter='';pages=[null];if(admin)list();else create();dialog.showModal();},
    close(){if(dialog.open)dialog.close();}
  };
}
