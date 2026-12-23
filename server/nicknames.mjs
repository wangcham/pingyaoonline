// Registration and renaming share the same format check. Keep the original
// spelling, including full-width text and spaces inside the nickname.
export function reviewNickname(input,manual=false){
  const value=typeof input==='string'?input.trim():'';
  if(!value)return {error:'请填写昵称'};
  if(value.length>32)return {error:'昵称最多 32 个字符'};
  if(/[<>\x00-\x1f\x7f]/u.test(input))return {error:'昵称不能含尖括号或控制字符'};
  return manual?{pending:value}:{approved:value,pending:null};
}
