import test from 'node:test';
import assert from 'node:assert/strict';
import {min,leaveAt,alertType,validPush,validStart} from './core.mjs';
const push={endpoint:'https://web.push.apple.com/example',keys:{p256dh:'A'.repeat(87),auth:'A'.repeat(22)}};
test('arrival buffer is subtracted',()=>assert.equal(leaveAt(min(120),10,20*60),min(90)));
test('delay and leave thresholds',()=>{assert.equal(alertType(min(20),min(14),0),'delay');assert.equal(alertType(min(20),min(19),0),'');assert.equal(alertType(min(20),min(2),0),'leave');});
test('blocks invalid push endpoints',()=>{assert.equal(validPush(push),true);for (const endpoint of ['http://web.push.apple.com/example','https://127.0.0.1/example','https://web.push.apple.com.example.org/example','https://user@web.push.apple.com/example'])assert.equal(validPush({...push,endpoint}),false);});
test('test window is bounded',()=>{assert.equal(validStart({arrival:min(20),early:10,subscription:push},0),true);assert.equal(validStart({arrival:min(121),early:10,subscription:push},0),false);});
