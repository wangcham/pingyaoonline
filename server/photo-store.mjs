import {states,moves,maxImages} from '../dist/photo-rules.js';

export class PhotoError extends Error{
  constructor(status,message){super(message);this.status=status;}
}
export function check(ok,status,message){
  if(!ok)throw new PhotoError(status,message);
}
const stale='工单已更新，请重新打开后再操作';
async function admin(q,actor){
  check((await q('SELECT 1 FROM administrators WHERE player=?',actor)).length,403,'需要管理员权限');
}
async function reportFor(q,actor,id){
  const [item]=await q('SELECT * FROM photo_reports WHERE id=?',id);
  check(item,404,'工单不存在');
  if(item.player!==actor)await admin(q,actor);
  return {...item,viewpoint:JSON.parse(item.viewpoint),timeline:JSON.parse(item.timeline)};
}
async function insertImages(q,id,start,photos){
  for(const [index,{jpeg,label}] of photos.entries()){
    await q('INSERT INTO photo_images(report,slot,label,jpeg) VALUES(?,?,?,?)',id,start+index,label,jpeg);
  }
}
export function photoStore(run,accounts,audit){
  return {
    list:(actor,{all,status,before})=>run(async q=>{
      if(all)await admin(q,actor);
      const params=[before-1];
      let where='id<=?';
      if(!all){where+=' AND player=?';params.push(actor);}
      if(status){where+=' AND status=?';params.push(status);}
      const items=await q('SELECT id,player,place,kind,status,updated FROM photo_reports WHERE '+where+' ORDER BY id DESC LIMIT 21',...params);
      return {items:items.slice(0,20),next:items.length>20?items[19].id:null};
    }),
    detail:(actor,id)=>run(async q=>{
      const item=await reportFor(q,actor,id);
      const images=await q('SELECT slot,label FROM photo_images WHERE report=? ORDER BY slot',id);
      return {...item,images,mine:item.player===actor};
    }),
    image:(actor,id,slot)=>run(async q=>{
      await reportFor(q,actor,id);
      const [row]=await q('SELECT jpeg FROM photo_images WHERE report=? AND slot=?',id,slot);
      check(row,404,'图片不存在');
      return Buffer.from(row.jpeg);
    }),
    bundle:(actor,id)=>accounts([actor],async q=>{
      await admin(q,actor);
      const item=await reportFor(q,actor,id);
      const images=await q('SELECT slot,label,jpeg FROM photo_images WHERE report=? ORDER BY slot',id);
      await audit(q,actor,'导出地图资料 #'+id,item.player);
      return {item,images};
    }),
    create:(actor,{place,kind,viewpoint,message,photos,shot})=>accounts([actor],async q=>{
      const now=Date.now();
      const [{n}]=await q('SELECT count(*) AS n FROM photo_reports WHERE player=? AND created>?',actor,now-86400000);
      check(n<5,429,'每 24 小时最多提交 5 条地图反馈');
      const timeline=[{status:'submitted',message,at:now,from:'player',added:photos.length}];
      const [{id}]=await q(`INSERT INTO photo_reports(player,place,kind,viewpoint,status,revision,timeline,created,updated)
        VALUES(?,?,?,?,?,1,?,?,?) RETURNING id`,actor,place,kind,viewpoint?JSON.stringify(viewpoint):null,
        'submitted',JSON.stringify(timeline),now,now);
      if(shot)await insertImages(q,id,0,[shot]);
      await insertImages(q,id,1,photos);
      return {id};
    }),
    change:(actor,id,{revision,status,message,photos=[]})=>accounts([actor],async q=>{
      const item=await reportFor(q,actor,id);
      check(item.revision===revision,409,stale);
      const supplement=status==='submitted';
      let n=0;
      if(supplement){
        check(item.player===actor,403,'仅提交者能补充资料');
        check(item.status==='more',409,'当前无需补充资料');
        [{n}]=await q('SELECT count(*) AS n FROM photo_images WHERE report=? AND slot>0',id);
        check(n+photos.length<=maxImages,400,'每条工单最多保留 '+maxImages+' 张实拍照片');
      }else{
        await admin(q,actor);
        check(item.player!==actor,403,'不能审核自己的反馈');
        check(moves[item.status]?.includes(status),409,'当前状态不支持此操作');
      }
      const now=Date.now();
      item.timeline.push({status,message,at:now,from:supplement?'player':'admin',added:photos.length});
      // A stale reviewer must not overwrite another decision or duplicate a supplement.
      const updated=await q(`UPDATE photo_reports SET status=?,timeline=?,updated=?,revision=revision+1
        WHERE id=? AND revision=? RETURNING id`,status,JSON.stringify(item.timeline),now,id,revision);
      check(updated.length,409,stale);
      if(supplement)await insertImages(q,id,n+1,photos);
      else await audit(q,actor,'地图反馈 #'+id+' · '+states[status],item.player);
      return {id};
    })
  };
}
