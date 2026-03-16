/**
 * CoinManager 单元测试
 */
import { CoinManager } from '../assets/scripts/progression/CoinManager';

function assert(condition: boolean, msg: string) { if (!condition) throw new Error(`FAIL: ${msg}`); }
function assertEq(a: any, b: any, msg: string) { assert(a === b, `${msg}: expected ${b}, got ${a}`); }

const cm = new CoinManager();
cm.init(100);
assertEq(cm.balance, 100, 'initial balance');

// addCoins
cm.addCoins(50, 'test');
assertEq(cm.balance, 150, 'after add 50');

// addCoins zero/negative
cm.addCoins(0, 'test');
assertEq(cm.balance, 150, 'add 0 no change');
cm.addCoins(-10, 'test');
assertEq(cm.balance, 150, 'add negative no change');

// canAfford
assert(cm.canAfford(150), 'can afford 150');
assert(cm.canAfford(100), 'can afford 100');
assert(!cm.canAfford(151), 'cant afford 151');

// spendCoins
const spent = cm.spendCoins(50, 'test');
assert(spent, 'spend should succeed');
assertEq(cm.balance, 100, 'after spend 50');

// 不够花
const failed = cm.spendCoins(200, 'test');
assert(!failed, 'spend should fail');
assertEq(cm.balance, 100, 'balance unchanged after failed spend');

// rewardFight - 胜利
const winReward = cm.rewardFight(true, false);
assertEq(winReward, 40, 'win reward = 40');
assertEq(cm.balance, 140, 'balance after win');

// rewardFight - 失败
const loseReward = cm.rewardFight(false, false);
assertEq(loseReward, 15, 'lose reward = 15');
assertEq(cm.balance, 155, 'balance after lose');

// rewardFight - 看广告双倍
const doubleReward = cm.rewardFight(true, true);
assertEq(doubleReward, 80, 'double win reward = 80');

// 回调测试
let lastBalance = 0;
let lastDelta = 0;
cm.onChange = (b, d) => { lastBalance = b; lastDelta = d; };
cm.addCoins(10, 'test');
assertEq(lastDelta, 10, 'callback delta');
assert(lastBalance > 0, 'callback balance');

console.log('CoinManager: All tests passed!');
