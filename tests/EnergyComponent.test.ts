/**
 * EnergyComponent 单元测试
 */
import { EnergyComponent } from '../assets/scripts/fighter/components/EnergyComponent';

function assert(condition: boolean, msg: string) { if (!condition) throw new Error(`FAIL: ${msg}`); }
function assertEq(a: any, b: any, msg: string) { assert(a === b, `${msg}: expected ${b}, got ${a}`); }

const energy = new EnergyComponent(100);

// 初始状态
assertEq(energy.currentEnergy, 0, 'initial energy');
assertEq(energy.maxEnergy, 100, 'max energy');
assert(!energy.canUseEX(), 'cant EX at 0');
assert(!energy.canUseSuper(), 'cant super at 0');

// 添加能量
energy.addEnergy(30);
assertEq(energy.currentEnergy, 30, 'after add 30');
assert(!energy.canUseEX(), 'cant EX at 30');

energy.addEnergy(25);
assertEq(energy.currentEnergy, 55, 'after add 25');
assert(energy.canUseEX(), 'can EX at 55');
assert(!energy.canUseSuper(), 'cant super at 55');

// 使用EX
const used = energy.useEX();
assert(used, 'useEX should succeed');
assertEq(energy.currentEnergy, 5, 'after EX: 55-50=5');

// 不能使用EX（不够）
assert(!energy.canUseEX(), 'cant EX at 5');
assert(!energy.useEX(), 'useEX should fail');
assertEq(energy.currentEnergy, 5, 'energy unchanged after failed EX');

// 满能量
energy.addEnergy(200); // 超过上限
assertEq(energy.currentEnergy, 100, 'capped at max');
assert(energy.canUseSuper(), 'can super at 100');

// 使用Super
const usedSuper = energy.useSuper();
assert(usedSuper, 'useSuper should succeed');
assertEq(energy.currentEnergy, 0, 'after super: 100-100=0');

// 防御取消
energy.addEnergy(50);
const usedGC = energy.useGuardCancel();
assert(usedGC, 'useGuardCancel should succeed');
assertEq(energy.currentEnergy, 0, 'after GC: 50-50=0');

// getFilledBars
energy.reset();
energy.addEnergy(0);
assertEq(energy.getFilledBars(), 0, '0 bars at 0');
energy.addEnergy(50);
assertEq(energy.getFilledBars(), 1, '1 bar at 50');
energy.addEnergy(50);
assertEq(energy.getFilledBars(), 2, '2 bars at 100');

// reset
energy.reset();
assertEq(energy.currentEnergy, 0, 'reset to 0');

console.log('EnergyComponent: All tests passed!');
