/**
 * ComboTracker 单元测试
 */
import { ComboTracker } from '../assets/scripts/fighter/components/ComboTracker';

function assert(condition: boolean, msg: string) { if (!condition) throw new Error(`FAIL: ${msg}`); }
function assertEq(a: any, b: any, msg: string) { assert(a === b, `${msg}: expected ${b}, got ${a}`); }

const combo = new ComboTracker(2.0, 0.08, 0.20);

// 初始状态
assertEq(combo.currentCombo, 0, 'initial combo');
assertEq(combo.bestCombo, 0, 'initial bestCombo');

// 注册命中（传入实际伤害，不再内部缩放）
combo.registerHit(30);
assertEq(combo.currentCombo, 1, 'after 1 hit');
assertEq(combo.totalComboDamage, 30, 'damage after 1 hit');

combo.registerHit(28);
assertEq(combo.currentCombo, 2, 'after 2 hits');
assertEq(combo.totalComboDamage, 58, 'total damage after 2 hits');

combo.registerHit(25);
assertEq(combo.currentCombo, 3, 'after 3 hits');
assertEq(combo.bestCombo, 3, 'bestCombo tracks max');

// 超时重置
combo.update(1.0); // 1秒，未超时
assertEq(combo.currentCombo, 3, 'not reset yet');
combo.update(1.1); // 总共2.1秒，超时
assertEq(combo.currentCombo, 0, 'reset after timeout');
assertEq(combo.totalComboDamage, 0, 'damage reset');
assertEq(combo.bestCombo, 3, 'bestCombo preserved after reset');

// getScalingFactor
combo.reset();
// combo=0 → scaling = max(0.20, 1.0 - 0*0.08) = 1.0
assert(combo.getScalingFactor() === 1.0, 'scaling at combo 0');

combo.registerHit(10);
// combo=1 → scaling = max(0.20, 1.0 - 1*0.08) = 0.92
assert(Math.abs(combo.getScalingFactor() - 0.92) < 0.001, 'scaling at combo 1');

// bestCombo 跨重置
combo.resetAll();
assertEq(combo.bestCombo, 0, 'resetAll clears bestCombo');

// 回调测试
let lastCount = 0;
let lastDamage = 0;
combo.onComboUpdate = (count, damage) => { lastCount = count; lastDamage = damage; };
combo.registerHit(50);
assertEq(lastCount, 1, 'callback count');
assertEq(lastDamage, 50, 'callback damage');

// 结束回调
let endCount = 0;
combo.onComboEnd = (count) => { endCount = count; };
combo.update(2.1);
assertEq(endCount, 1, 'end callback fired');

console.log('ComboTracker: All tests passed!');
