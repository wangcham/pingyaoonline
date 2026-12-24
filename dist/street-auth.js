// Each page owns its submit action, including the browser's Enter key behavior.
export function streetAuth(el,request,preview){
  const login=el('login-form'),register=el('register-form');
  let busy=false;
  function showPage(){
    if(el('auth').hidden)return;
    const creating=location.hash==='#/register';
    const from=creating?login:register,to=creating?register:login;
    if(!from.hidden){
      to.elements.code.value=from.elements.code.value;
      from.reset();
    }
    from.hidden=true;to.hidden=false;
    to.querySelector('.auth-error').textContent='';
    el('auth').scrollTop=0;
    preview();
  }
  window.addEventListener('hashchange',showPage);
  for(const form of [login,register]){
    const error=form.querySelector('.auth-error');
    form.onsubmit=async event=>{
      event.preventDefault();
      if(busy||form.hidden||el('auth').hidden)return;
      const fields=form.elements,password=fields.password.value;
      const data={action:form===login?'login':'register',name:fields.username.value.trim().toLowerCase(),
        password,code:fields.code.value.trim()};
      error.textContent='';
      if(form===register){
        if(password!==fields.confirmation.value){
          error.textContent='两次输入的密码不一致';fields.confirmation.focus();return;
        }
        data.nickname=fields.nickname.value.trim();
        if(!fields.adminCode.disabled&&fields.adminCode.value)data.adminCode=fields.adminCode.value;
      }
      busy=true;el('register').disabled=el('login').disabled=true;
      try{await request(data);}
      catch(e){
        error.textContent=e.message;
        error.scrollIntoView({block:'nearest'});
        preview();
      }finally{
        busy=false;el('register').disabled=el('login').disabled=false;
      }
    };
  }
  return account=>{
    const needsLogin=account.production&&!account.user;
    el('loading').hidden=true;
    el('auth').hidden=!needsLogin;
    el('wardrobe').hidden=el('zoom').hidden=needsLogin;
    if(needsLogin){
      register.elements.adminCode.parentElement.hidden=register.elements.adminCode.disabled=!account.canApply;
      for(const form of [login,register]){
        form.elements.code.required=account.inviteRequired;
        form.elements.code.parentElement.hidden=!account.inviteRequired;
        form.elements.code.value=el('invite').value;
      }
      showPage();
    }else if(account.user){
      login.reset();register.reset();
      el('invite').value='';
      if(location.hash)history.replaceState(null,'',location.pathname+location.search);
    }
  };
}
