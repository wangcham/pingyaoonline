// Operator-only CLI. Require the exact text as well as the ID so a newer
// submission cannot be approved in place of the one the operator inspected.
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
const [action='list',id,expected]=process.argv.slice(2);
const db=new DatabaseSync(join(process.env.DATA_DIR||'.game-data','players.sqlite'),{readOnly:action==='list'});
try{
  db.exec('PRAGMA busy_timeout=3000');
  if(action==='list'){
    console.table(db.prepare('SELECT player,approved,pending FROM nicknames WHERE pending IS NOT NULL').all());
  }else{
    const operation={
      approve:'UPDATE OR IGNORE nicknames SET approved=pending,pending=NULL WHERE player=? AND pending=?',
      reject:'UPDATE nicknames SET pending=NULL WHERE player=? AND pending=?',
      revoke:'UPDATE nicknames SET approved=NULL WHERE player=? AND approved=?'
    }[action];
    if(typeof operation!=='string'||!Number.isSafeInteger(Number(id))||!expected)throw Error('请指定 approve、reject 或 revoke，以及玩家编号和完整昵称');
    if(!db.prepare(operation).run(Number(id),expected).changes)throw Error('昵称已被占用或申请已改变，请重新核对');
    console.log('已处理，下次进入街区生效');
  }
}finally{db.close();}
