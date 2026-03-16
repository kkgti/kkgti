/**
 * GuardComponent 单元测试
 */
import { GuardComponent } from '../assets/scripts/fighter/components/GuardComponent';

function assert(condition: boolean, msg: string) { if (!condition) throw new Error(`FAIL: ${msg}`); }
function assertEq(a: any, b: any, msg: string) { assert(a === b, `${msg}: expected ${b}, got ${a}`); }
function assertClose(a: number, b: number, eps: number, msg: string) {
    assert(Math.abs(a - b) <= eps, `${msg}: expected ~${b}, got ${a}`);
}

// maxGuard=100, recovery=12/s, delay=1.5s, breakStun=1.0s, breakRecover=30
const guard = new GuardComponent(100, 12, 1.5, 1.0, 30);

assertEq(guard.currentGuard, 100, 'initial guard');
assertEq(guard.maxGuard, 100, 'max guard');
assert(!guard.isBroken, 'not broken initially');

// 受到架势伤害
guard.takeGuardDamage(40);
assertEq(guard.currentGuard, 60, 'after 40 guard damage');

// 防御中不恢复
guard.startBlocking();
guard.update(2.0); // 2秒
assertEq(guard.currentGuard, 60, 'no recovery while blocking');
guard.stopBlocking();

// 恢复延迟: 1.5秒后开始恢复
guard.update(1.0); // 1s < 1.5s delay
assertEq(guard.currentGuard, 60, 'no recovery during delay');

guard.update(0.6); // total 1.6s > 1.5s delay → 0.1s of recovery
assertClose(guard.currentGuard, 60 + 12 * 0.1, 1, 'recovery starts after delay');

// 继续恢复
guard.update(1.0); // 1s more recovery at 12/s
assertClose(guard.currentGuard, 60 + 12 * 1.1, 1, 'continued recovery');

// 架势崩溃
guard.reset();
guard.takeGuardDamage(100); // guard = 0
assert(guard.isBroken, 'should be broken at 0');
assertEq(guard.currentGuard, 0, 'guard is 0 when broken');

// 崩溃恢复: 1.0s 后恢复到30
guard.update(0.5);
assert(guard.isBroken, 'still broken at 0.5s');
guard.update(0.6); // total 1.1s > breakStun 1.0s
assert(!guard.isBroken, 'recovered from break');
assertEq(guard.currentGuard, 30, 'guard recovered to breakRecover');

console.log('GuardComponent: All tests passed!');
