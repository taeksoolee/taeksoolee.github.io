// 실행: node --test projects/mounted-chess/tests/ai.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ChessEngine } from '../js/engine.js';
import { getBestAIMove } from '../js/ai.js';

const seeded = (seed) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

test('AI: 공짜 퀸은 잡는다', () => {
  // 흑 룩 a5, 백 퀸 h5(아무도 지키지 않음)
  const e = new ChessEngine({ random: seeded(3) }).loadFEN('4k3/8/8/r6Q/8/8/8/4K3 b - - 0 1');
  const m = getBestAIMove(e, 'b');
  assert.deepEqual([m.fr, m.fc, m.tr, m.tc], [3, 0, 3, 7]);
});

test('AI: 상대가 탄 기물은 지키는 기물이 있어도 잡는다(잡으면 바로 이김)', () => {
  // 백이 탄 나이트 d4, 백 퀸이 d4 를 지킴. 흑 폰 e5 가 d4 를 칠 수 있다.
  const e = new ChessEngine({ random: seeded(5) }).loadFEN('4k3/8/8/4p3/3N4/8/3Q4/4K3 b - - 0 1');
  e.mountedPieceIds.w = e.pieceAt(4, 3).id;
  const m = getBestAIMove(e, 'b');
  assert.deepEqual([m.fr, m.fc, m.tr, m.tc], [3, 4, 4, 3]);
});

test('AI: 자기가 탄 기물을 잡히는 칸에 두지 않는다', () => {
  // 흑이 탄 나이트 b8. a6·c6 는 백 폰 b5 가 공격한다 → 그 칸으로 가지 않는다
  const e = new ChessEngine({ random: seeded(9) }).loadFEN('1n2k3/8/8/1P6/8/8/8/4K3 b - - 0 1');
  e.mountedPieceIds.b = e.pieceAt(0, 1).id;
  for (let i = 0; i < 5; i++) {
    const m = getBestAIMove(e, 'b');
    if (m.fr === 0 && m.fc === 1) assert.ok(!([2, 0].join() === [m.tr, m.tc].join() || [2, 2].join() === [m.tr, m.tc].join()), '위험한 칸으로 감');
  }
});

test('AI: 시작 위치에서 한 수 생각하는 데 1초 안쪽', () => {
  const e = new ChessEngine({ random: seeded(11) });
  e.mountPiece(7, 6);
  e.movePiece(6, 4, 4, 4); // e4
  const t0 = performance.now();
  const m = getBestAIMove(e, 'b');
  const ms = performance.now() - t0;
  assert.ok(m, '수를 골라야 함');
  assert.ok(ms < 1000, `${Math.round(ms)}ms`);
});

test('AI 대 AI: 끝까지 둬도 판이 깨지지 않고 규칙 안에서 끝난다', () => {
  const e = new ChessEngine({ random: seeded(13) });
  e.mountPiece(7, 3);
  let plies = 0;
  while (e.phase === 'play' && plies < 300) {
    const m = getBestAIMove(e, e.turn, 2);
    assert.ok(m, `${plies}수째 둘 수가 없는데 게임이 안 끝남`);
    assert.equal(e.movePiece(m.fr, m.fc, m.tr, m.tc, m.promo).success, true);
    plies++;
  }
  // 체크메이트·스테일메이트·탑승 기물 파괴·무승부 중 하나로 끝나거나, 300수까지 이상 없이 진행
  assert.ok(e.phase === 'gameover' || plies === 300);
  const kings = e.findKings('w').length + e.findKings('b').length;
  assert.equal(kings, 2, '킹은 잡히지 않는다');
});

test('AI: 한 수로 체크메이트할 수 있으면 한다', () => {
  const e = new ChessEngine().loadFEN('r5k1/8/8/8/8/8/5PPP/6K1 b - - 0 1');
  const m = getBestAIMove(e, 'b');
  const res = e.movePiece(m.fr, m.fc, m.tr, m.tc, m.promo);
  assert.equal(res.reason, 'CHECKMATE_LOSE'); // 흑(AI)이 이김 = 사람 쪽 패배
});

test('AI: 다음 수에 체크메이트당하는 자리는 미리 막는다', () => {
  // 백 룩이 a8 로 오면 백랭크 메이트 — 흑은 숨 쉴 칸을 내거나 막아야 한다
  for (let seed = 1; seed <= 5; seed++) {
    const e = new ChessEngine({ random: seeded(seed) }).loadFEN('6k1/5ppp/8/8/8/8/8/R5K1 b - - 0 1');
    const m = getBestAIMove(e, 'b');
    e.movePiece(m.fr, m.fc, m.tr, m.tc, m.promo);
    const mates = e.legalMoves('w').filter((wm) => {
      const undo = e.makeMove(wm);
      const mate = e.isInCheck('b') && !e.hasAnyLegalMove('b');
      e.unmakeMove(undo);
      return mate;
    });
    assert.deepEqual(mates.map(String), [], `씨앗 ${seed}: 흑이 둔 수 ${m.fr},${m.fc}→${m.tr},${m.tc}`);
  }
});
