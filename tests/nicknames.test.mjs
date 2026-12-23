import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewNickname} from '../server/nicknames.mjs';

test('昵称只校验格式，保留原有字形、内部空格和标点',()=>{
  for(const name of ['王强','王刚','王伟','王','7','12345','ＡＤＭＩＮ','县委书记','小麦·同学','王 强','小雨🌧️','👩‍🚀','名'.repeat(32),'🌙'.repeat(16)]){
    assert.deepEqual(reviewNickname('  '+name+'  '),{approved:name,pending:null});
    assert.deepEqual(reviewNickname(name,true),{pending:name});
  }
});

test('非字符串、空白、超过 32 位、尖括号及 ASCII 控制字符均被拒绝',()=>{
  for(const name of [null,{},1,undefined,'','  ','名'.repeat(33),'🌙'.repeat(17),'<玩家','玩家>','\t王强','王\n强','王强\u007f','王\u0000强']){
    assert.ok(reviewNickname(name).error,String(name));
    assert.ok(reviewNickname(name,true).error,String(name));
  }
});
