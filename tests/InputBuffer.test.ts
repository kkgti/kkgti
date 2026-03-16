/**
 * InputBuffer 单元测试
 */
import { InputBuffer, InputAction } from '../assets/scripts/utils/InputPriority';

function assert(condition: boolean, msg: string) { if (!condition) throw new Error(`FAIL: ${msg}`); }
function assertEq(a: any, b: any, msg: string) { assert(a === b, `${msg}: expected ${b}, got ${a}`); }

const buf = new InputBuffer();

// 空缓冲区
assertEq(buf.consumeBuffer(1000), InputAction.NONE, 'empty buffer returns NONE');

// 缓冲输入并消费
buf.bufferInput(InputAction.LIGHT, 1000);
assertEq(buf.consumeBuffer(1050), InputAction.LIGHT, 'consume within window');

// 消费后清空
assertEq(buf.consumeBuffer(1060), InputAction.NONE, 'consumed already');

// 过期（80ms 窗口）
buf.bufferInput(InputAction.HEAVY, 1000);
assertEq(buf.consumeBuffer(1100), InputAction.NONE, 'expired after 80ms');

// 优先级: SPECIAL > THROW > HEAVY > LIGHT
buf.clear();
buf.bufferInput(InputAction.LIGHT, 2000);
buf.bufferInput(InputAction.HEAVY, 2010);
assertEq(buf.consumeBuffer(2050), InputAction.HEAVY, 'HEAVY > LIGHT priority');

buf.clear();
buf.bufferInput(InputAction.HEAVY, 3000);
buf.bufferInput(InputAction.SPECIAL, 3010);
assertEq(buf.consumeBuffer(3050), InputAction.SPECIAL, 'SPECIAL > HEAVY priority');

buf.clear();
buf.bufferInput(InputAction.LIGHT, 4000);
buf.bufferInput(InputAction.THROW, 4010);
assertEq(buf.consumeBuffer(4050), InputAction.THROW, 'THROW > LIGHT priority');

// resolveSimultaneous
buf.clear();
const resolved = buf.resolveSimultaneous(InputAction.LIGHT, InputAction.HEAVY);
assertEq(resolved, InputAction.HEAVY, 'simultaneous: HEAVY wins');

const resolved2 = buf.resolveSimultaneous(InputAction.THROW, InputAction.SPECIAL);
assertEq(resolved2, InputAction.SPECIAL, 'simultaneous: SPECIAL wins');

// clear
buf.bufferInput(InputAction.SPECIAL, 5000);
buf.clear();
assertEq(buf.consumeBuffer(5010), InputAction.NONE, 'cleared');

console.log('InputBuffer: All tests passed!');
