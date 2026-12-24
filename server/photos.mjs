import sharp from 'sharp';
import {zipSync,strToU8} from 'fflate';
import {angles,kinds,states,messageRequired,perBatch,maxImages} from '../dist/photo-rules.js';
import {PhotoError,check} from './photo-store.mjs';

function field(value,max,optional=false){
  if(optional&&value==null)return '';
  check(typeof value==='string'&&value.length<=max&&(optional||value.trim())&&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value),400,'请检查文字内容和长度');
  return value.trim();
}
function position(v){
  if(v==null)return null;
  const {x,z,heading}=v;
  check([x,z,heading].every(Number.isFinite)&&Math.abs(x)<=100000&&Math.abs(z)<=100000&&
    heading>=0&&heading<360,400,'游戏位置无效');
  return {x,z,heading};
}
async function image(data,label){
  check(typeof data==='string'&&data.length<2*1024*1024&&data.startsWith('data:image/jpeg;base64,'),400,'请选择有效的照片');
  const bytes=Buffer.from(data.slice(23),'base64');
  check(bytes[0]===255&&bytes[1]===216&&bytes[2]===255,400,'照片格式无效');
  try{
    // Decode and encode anew. Never save original file names, embedded GPS or camera metadata.
    const jpeg=await sharp(bytes,{limitInputPixels:5000000,failOn:'warning'}).rotate()
      .resize(1600,1600,{fit:'inside',withoutEnlargement:true}).jpeg({quality:86}).toBuffer();
    return {jpeg,label};
  }catch{throw new PhotoError(400,'照片损坏或尺寸过大，请重新选择');}
}
async function readBody(req,limit){
  const length=Number(req.headers['content-length']);
  check(Number.isInteger(length)&&length>0&&length<=limit,413,'提交内容过大，请减少照片数量');
  const chunks=[];
  for await(const chunk of req)chunks.push(chunk);
  let data;
  try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{}
  check(data&&typeof data==='object'&&!Array.isArray(data),400,'提交内容无效');
  return data;
}
async function upload(data,creating){
  const message=field(data.message,800,!creating);
  const list=data.photos??[];
  check(Array.isArray(list)&&list.length<=perBatch&&(creating?list.length:message||list.length),400,
    creating?'请上传 1–4 张实拍照片':'请补充文字或照片');
  const result={message,photos:[]};
  if(creating){
    check(kinds.includes(data.kind),400,'请选择反馈类型');
    result.kind=data.kind;
    result.place=field(data.place,80);
    result.viewpoint=position(data.viewpoint);
    if(data.shot){
      check(result.viewpoint,400,'游戏截图需要附带游戏机位');
      result.shot=await image(data.shot,'游戏视角');
    }
  }
  for(const photo of list){
    check(angles.includes(photo?.label),400,'请选择照片角度');
    result.photos.push(await image(photo.data,photo.label));
  }
  return result;
}
function archive({item,images}){
  const files={};
  const manifest={id:item.id,place:item.place,kind:item.kind,viewpoint:item.viewpoint,
    status:states[item.status],timeline:item.timeline,images:[]};
  for(const {slot,label,jpeg} of images){
    const file=slot?'photo-'+slot+'.jpg':'view.jpg';
    manifest.images.push({file,label});files[file]=jpeg;
  }
  files['report.json']=strToU8(JSON.stringify(manifest,null,2));
  return Buffer.from(zipSync(files,{level:0}));
}

export function photoRoutes(auth,store){
  const busy=new Set(),recent=new Map();
  const service=store.photos;
  return async function handle(req,res,end,origin,path){
    const json=(status,body)=>end(status,JSON.stringify(body),'application/json; charset=utf-8');
    try{
      const match=/^\/api\/photos(?:\/([1-9]\d{0,9})(?:\/(supplement|status|bundle|images\/[0-8]))?)?$/.exec(path);
      check(match,404,'地址无效');
      const id=Number(match[1]||0),action=match[2];
      check(id<=2147483647,404,'编号无效');
      const user=await auth.identify(req);
      check(user?.name,401,'请使用联机账号登录');
      const actor=user.id;
      if(req.method==='GET'){
        if(!id){
          const params=new URL(req.url,origin).searchParams;
          const status=params.get('status')||'',before=Number(params.get('before')??2147483648);
          check((!status||Object.hasOwn(states,status))&&Number.isInteger(before)&&before>0&&before<=2147483648,400,'筛选条件无效');
          return json(200,await service.list(actor,{all:params.get('scope')==='all',status,before}));
        }
        if(!action)return json(200,await service.detail(actor,id));
        if(action==='bundle'){
          const files=await service.bundle(actor,id);
          return end(200,archive(files),'application/zip');
        }
        if(action.startsWith('images/')){
          const slot=Number(action.slice(7));
          check(slot<=maxImages,404,'照片不存在');
          return end(200,await service.image(actor,id,slot),'image/jpeg');
        }
      }
      check(req.method==='POST'&&(!id||['status','supplement'].includes(action)),405,'请求方式无效');
      check(req.headers.origin===origin&&req.headers['content-type']==='application/json',403,'请求来源无效');
      const now=Date.now();
      for(const [key,v] of recent)if(v.until<=now)recent.delete(key);
      if(!recent.has(actor))recent.set(actor,{count:0,until:now+60000});
      check(++recent.get(actor).count<=20&&!busy.has(actor)&&busy.size<4,429,'提交过于频繁，请稍后重试');
      busy.add(actor);
      try{
        const data=await readBody(req,action==='status'?8192:8*1024*1024);
        const revision=data.revision;
        if(id)check(Number.isSafeInteger(revision)&&revision>0&&revision<2147483647,400,'请刷新工单');
        if(action==='status'){
          check((await auth.identify(req))?.id===actor,401,'请重新登录后处理');
          const status=data.status;
          check(typeof status==='string'&&Object.hasOwn(states,status)&&status!=='submitted',400,'无效的审核状态');
          const message=field(data.message,800,!messageRequired.includes(status));
          return json(200,await service.change(actor,id,{revision,status,message}));
        }
        const payload=await upload(data,!id);
        check((await auth.identify(req))?.id===actor,401,'请重新登录后提交');
        if(!id)return json(201,await service.create(actor,payload));
        return json(200,await service.change(actor,id,{...payload,revision,status:'submitted'}));
      }finally{busy.delete(actor);}
    }catch(err){
      if(err instanceof PhotoError)return json(err.status,{error:err.message});
      throw err;
    }
  };
}
