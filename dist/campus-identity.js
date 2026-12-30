import {campuses,validCampus} from './exploration.js';

export function campusIdentity(el,submit){
  const sheet=el('campus-sheet'),list=el('campus-list'),visible=el('campus-visible');
  const save=el('campus-save'),hint=el('campus-hint'),clear=el('campus-clear');
  let saved=null,choice=null,selected,immediate=false,pending=false;
  function display(value){
    choice=value;
    const text=value?campuses.get(value.id)+' · '+(value.visible?'公开':'仅自己'):'选择学校';
    el('campus-value').textContent=el('book-campus-value').textContent=text;
  }
  function refresh(){
    for(const button of list.children){
      button.setAttribute('aria-pressed',button.value===selected);
      button.disabled=pending;
    }
    visible.disabled=!selected||pending;
    clear.disabled=!selected||pending;
    save.disabled=pending;
    save.textContent=pending?'保存中…':immediate?'保存身份':'确认选择';
    hint.textContent=!selected?'暂不加入任何学校。':visible.checked?
      '同一街区的玩家可以在名牌和同伴名单中看到校名。':'仅你自己能看到所选学校。';
  }
  function select(id){
    selected=id;
    // Sharing is opt-in again when switching to a different school.
    visible.checked=choice?.id===id&&choice.visible;
    refresh();
  }
  for(const [id,name] of campuses){
    const button=document.createElement('button');
    button.value=id;button.textContent=name;
    button.onclick=()=>{if(selected!==id)select(id);};
    list.append(button);
  }
  function open(live){
    immediate=live;
    select(choice?.id??'');
    sheet.showModal();
    sheet.scrollTop=0;
    (list.querySelector('[aria-pressed=true]')??list.firstElementChild).focus({preventScroll:true});
  }
  el('campus-open').onclick=()=>open(false);
  el('book-campus').onclick=()=>open(true);
  el('campus-close').onclick=()=>sheet.close();
  clear.onclick=()=>select('');
  visible.onchange=refresh;
  save.onclick=()=>{
    const value=selected?{id:selected,visible:visible.checked}:null;
    if(!immediate){
      display(value);
      sheet.close();
      return;
    }
    pending=true;
    refresh();
    submit(value);
  };
  function sync(value){
    saved=validCampus(value)?value:null;
    display(saved);
    if(pending){pending=false;sheet.close();}
  }
  function error(message){
    pending=false;refresh();hint.textContent=message;
  }
  function close(){
    pending=false;sheet.close();display(saved);
  }
  function changed(){
    return choice?.id!==saved?.id||choice?.visible!==saved?.visible;
  }
  return {sync,close,error,changed,get value(){return choice;},cancel:()=>display(saved)};
}
