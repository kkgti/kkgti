/**
 * StateMachine 单元测试
 */
import { State } from '../assets/scripts/core/State';
import { StateMachine } from '../assets/scripts/core/StateMachine';

function assert(condition: boolean, msg: string) { if (!condition) throw new Error(`FAIL: ${msg}`); }
function assertEq(a: any, b: any, msg: string) { assert(a === b, `${msg}: expected ${b}, got ${a}`); }

// 测试上下文
interface TestCtx { value: number; }

// 测试状态
class IdleTestState extends State<TestCtx> {
    entered = false;
    exited = false;
    constructor() { super('idle'); }
    onEnter(): void { super.onEnter(); this.entered = true; }
    onExit(): void { this.exited = true; }
}

class RunTestState extends State<TestCtx> {
    constructor() { super('run'); }
}

class LockedState extends State<TestCtx> {
    constructor() { super('locked'); }
    canExit(): boolean { return false; }
}

class BlockedState extends State<TestCtx> {
    constructor() { super('blocked'); }
    canEnter(): boolean { return false; }
}

const ctx: TestCtx = { value: 42 };
const sm = new StateMachine<TestCtx>(ctx);

const idle = new IdleTestState();
const run = new RunTestState();
const locked = new LockedState();
const blocked = new BlockedState();

sm.addState(idle);
sm.addState(run);
sm.addState(locked);
sm.addState(blocked);

// 初始无状态
assertEq(sm.currentStateId, '', 'no initial state');

// changeState to idle
sm.changeState('idle');
assertEq(sm.currentStateId, 'idle', 'changed to idle');
assert(idle.entered, 'idle onEnter called');
assertEq(sm.currentState, idle, 'currentState reference');

// changeState to run
sm.changeState('run');
assertEq(sm.currentStateId, 'run', 'changed to run');
assert(idle.exited, 'idle onExit called');
assertEq(sm.previousStateId, 'idle', 'previous state tracked');

// isInState
assert(sm.isInState('run'), 'isInState run');
assert(!sm.isInState('idle'), 'not isInState idle');

// getState
assertEq(sm.getState('idle'), idle, 'getState returns idle');
assertEq(sm.getState('nonexistent'), undefined, 'getState returns undefined for missing');

// canExit guard
sm.changeState('locked');
assertEq(sm.currentStateId, 'locked', 'in locked state');
sm.changeState('idle'); // locked canExit = false
assertEq(sm.currentStateId, 'locked', 'cant exit locked state');

// canEnter guard (need to be in a state that allows exit first)
sm.addState(new (class extends State<TestCtx> {
    constructor() { super('temp'); }
})());
// 强制回到 temp 用于测试
(sm as any)._currentState = sm.getState('temp');
(sm as any)._currentState?.setContext(ctx);
sm.changeState('blocked'); // blocked canEnter = false
assertEq(sm.currentStateId, 'temp', 'cant enter blocked state');

// logicUpdate forwarding
sm.changeState('idle');
sm.logicUpdate(0.016);
assertEq(idle.elapsed > 0, true, 'logicUpdate forwarded');
assertEq(idle.frameCount, 1, 'frameCount incremented');

// renderUpdate (should not throw)
sm.renderUpdate(0.5);

console.log('StateMachine: All tests passed!');
