/**
 * RankManager 单元测试
 */
import { RankManager } from '../assets/scripts/progression/RankManager';
import { RankTier } from '../assets/scripts/data/RankConfig';

function assert(condition: boolean, msg: string) { if (!condition) throw new Error(`FAIL: ${msg}`); }
function assertEq(a: any, b: any, msg: string) { assert(a === b, `${msg}: expected ${b}, got ${a}`); }

// 基础初始化
const rm = new RankManager();
rm.init();
assertEq(rm.tierIndex, 0, 'starts at bronze');
assertEq(rm.division, 2, 'starts at division III');
assertEq(rm.stars, 0, 'starts with 0 stars');
assertEq(rm.currentTier, RankTier.BRONZE, 'current tier is bronze');

// 胜利加星
let result = rm.reportWin();
assertEq(rm.stars, 1, 'win adds 1 star');
assert(!result.promoted, 'not promoted yet');

rm.reportWin();
rm.reportWin(); // 3星=晋级（青铜每小段3星）
assertEq(rm.division, 1, 'promoted to bronze II');
assertEq(rm.stars, 0, 'stars reset after promotion');

// 青铜失败不扣星
rm.reportLoss();
assertEq(rm.stars, 0, 'bronze loss does not deduct stars');

// 快速升到白银
for (let i = 0; i < 6; i++) rm.reportWin(); // 需要2个小段×3星=6胜
assertEq(rm.tierIndex, 1, 'promoted to silver');
assertEq(rm.currentTier, RankTier.SILVER, 'current tier is silver');

// 检查首达奖励
const rm2 = new RankManager();
rm2.init();
let reward: any = null;
rm2.onRankChange = (r) => { reward = r; };

// 升到白银（3小段×3星=9胜）
for (let i = 0; i < 9; i++) rm2.reportWin();
assertEq(rm2.currentTier, RankTier.SILVER, 'rm2 at silver');
assert(reward !== null, 'rank change callback fired');
assert(reward.tierChanged, 'tier changed flag');
assert(reward.firstTimeReward !== null, 'first time reward given');
assertEq(reward.firstTimeReward.coins, 200, 'silver reward is 200 coins');

// 白银失败扣星
rm2.reportWin(); // 1 star
rm2.reportLoss(); // 0 stars
assertEq(rm2.stars, 0, 'silver loss deducts star');

// 白银不会掉回青铜
for (let i = 0; i < 5; i++) rm2.reportLoss();
assertEq(rm2.tierIndex, 1, 'silver cannot demote to bronze');

// displayText 格式
assert(rm2.displayText.includes('白银'), 'display includes tier name');

console.log('RankManager: All tests passed!');
