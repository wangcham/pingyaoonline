import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewNickname} from '../server/nicknames.mjs';

test('political names, mixed scripts, impersonation and contact advertising are rejected',()=>{
  for(const value of ['习近评','習近平','习1近平','習a近平','国務院','中共中央','台獨','六四事件','平遥县长','市長','总書記','政治宣传','党中央信息','中央军委','毛泽东','法轮功','XIJINPING','ＡＤＭＩＮ','官1方客服','系统管理员','加微信','傻逼','毒品批发','赌博网站','平遥公安','\u200b小麦','<玩家>','123','a','12345小麦','']){
    assert.ok(reviewNickname(value).error,value);
  }
});

test('user-defined names keep their spelling and an optional manual review never pre-approves',()=>{
  for(const value of ['奶蛙','平遥小麦','晚风吹过','小镇青年','和平小雨','山西王小强','古城春风','小李同学','过路人','风吹麦浪','二中小张','爱吃油糕','小麦骑手','小松鼠','麦芽糖']){
    assert.equal(reviewNickname(value).approved,value,value);
    assert.deepEqual(reviewNickname(value,true),{pending:value});
  }
});
