// Operator-only CLI. Require the exact text as well as the ID so a newer
// submission cannot be approved in place of the one the operator inspected.
import {openPostgres} from './store.mjs';
import {postgresConfig} from './database.mjs';
const [action='list',id,expected]=process.argv.slice(2);
const store=await openPostgres(postgresConfig());
try{
  if(action==='list')console.table(await store.pending());
  else{
    if(!Number.isSafeInteger(Number(id))||!expected||!['approve','reject','revoke'].includes(action))
      throw Error('请指定 approve、reject 或 revoke，以及玩家编号和完整昵称');
    if(!await store.review(null,Number(id),expected,action))throw Error('昵称已被占用或申请已改变，请重新核对');
    console.log('已处理，下次进入街区生效');
  }
}finally{await store.close();}
