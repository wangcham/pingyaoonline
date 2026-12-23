import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewNickname} from '../server/nicknames.mjs';

test('普通姓名、数字和未涉及辱骂或政治敏感内容的昵称可以使用',()=>{
  for(const name of ['王强','王刚','王伟','王芳','张磊','刘伟','王强88','王强12345','123','官方客服','加微信','admin','平遥公安','系统管理员','小镇长大','USB音乐','小麦·同学','阿强_01','李-雷','A B']){
    assert.equal(reviewNickname(name).approved,name);
    assert.deepEqual(reviewNickname(name,true),{pending:name});
  }
});

test('昵称黑名单检查整名和片段，格式和内容分开提示',()=>{
  for(const name of ['王强·傻逼','傻_3_逼','習-近-平','ＳＢ','王强操你妈'])
    assert.match(reviewNickname(name).error,/辱骂/);
  for(const name of ['＜王强＞','王\u202e强','王\n强','王强\u0000'])
    assert.match(reviewNickname(name).error,/控制符/);
});

test('political content, abuse and invalid formats are rejected',()=>{
  for(const value of ['习近评','習近平','习1近平','習a近平','国務院','中共中央','台獨','六四事件','平遥县长','市長','总書記','政治宣传','党中央信息','中央军委','毛泽东','李克强','法轮功','XIJINPING','王强傻逼','傻3逼','腦殘','操你媽','贱人','ＦＵＣＫ','\u200b小麦','<玩家>','a','01234567890','']){
    assert.ok(reviewNickname(value).error,value);
  }
});

test('user-defined names keep their spelling and an optional manual review never pre-approves',()=>{
  for(const value of ['奶蛙','平遥小麦','晚风吹过','小镇青年','和平小雨','山西王小强','古城春风','小李同学','过路人','风吹麦浪','二中小张','爱吃油糕','小麦骑手','小松鼠','麦芽糖']){
    assert.equal(reviewNickname(value).approved,value,value);
    assert.deepEqual(reviewNickname(value,true),{pending:value});
  }
});
