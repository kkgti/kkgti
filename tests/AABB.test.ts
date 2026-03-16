/**
 * AABB 单元测试
 */
import { AABB } from '../assets/scripts/utils/AABB';

function assert(condition: boolean, msg: string) { if (!condition) throw new Error(`FAIL: ${msg}`); }
function assertEq(a: any, b: any, msg: string) { assert(a === b, `${msg}: expected ${b}, got ${a}`); }

// 基础创建
const a = new AABB(100, 50, 30, 20); // center(100,50) halfW=30 halfH=20
assertEq(a.left, 70, 'left');
assertEq(a.right, 130, 'right');
assertEq(a.top, 30, 'top');
assertEq(a.bottom, 70, 'bottom');

// overlaps
const b = new AABB(120, 50, 30, 20); // overlapping
assert(a.overlaps(b), 'a and b should overlap');
assert(b.overlaps(a), 'b and a should overlap');

const c = new AABB(200, 50, 30, 20); // not overlapping
assert(!a.overlaps(c), 'a and c should not overlap');

// edge touching
const d = new AABB(160, 50, 30, 20); // d.left=130 == a.right=130
assert(!a.overlaps(d), 'edge touching should not overlap');

// getOverlap
const overlap = a.getOverlap(b);
assert(overlap !== null, 'overlap should exist');
assertEq(overlap!.x, 40, 'overlap x'); // (30+30) - |100-120| = 60-20 = 40
assertEq(overlap!.y, 40, 'overlap y'); // (20+20) - |50-50| = 40

// contains
const inner = new AABB(100, 50, 10, 10);
assert(a.contains(inner), 'a should contain inner');
assert(!inner.contains(a), 'inner should not contain a');

// clone
const cloned = a.clone();
assertEq(cloned.centerX, 100, 'clone centerX');
assertEq(cloned.halfWidth, 30, 'clone halfWidth');
assert(!Object.is(a, cloned), 'clone should be a different object');

// fromMinMax
const e = AABB.fromMinMax(10, 20, 50, 80);
assertEq(e.centerX, 30, 'fromMinMax centerX');
assertEq(e.centerY, 50, 'fromMinMax centerY');
assertEq(e.halfWidth, 20, 'fromMinMax halfWidth');
assertEq(e.halfHeight, 30, 'fromMinMax halfHeight');

console.log('AABB: All tests passed!');
