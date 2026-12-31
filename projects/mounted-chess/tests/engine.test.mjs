// 실행: node --test projects/mounted-chess/tests/engine.test.mjs  (빌드 없이 node 만으로)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ChessEngine, OUTCOME } from '../js/engine.js';

// 수 생성 검증(perft) — 표준 체스 규칙에서 알려진 값과 비교한다. 탑승이 없으면 표준 체스와 같다.
const PERFT = [
  ['시작 위치', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902]],
  ['캐슬링·앙파상·승격이 섞인 위치(Kiwipete)', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039]],
  ['앙파상·핀', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812]],
  ['승격·캐슬링', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
];
for (const [name, fen, counts] of PERFT) {
  test(`perft: ${name}`, () => {
    const e = new ChessEngine().loadFEN(fen);
    counts.forEach((n, i) => assert.equal(e.perft(i + 1), n, `깊이 ${i + 1}`));
  });
}

const seeded = (seed) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

test('탑승: 백 기물만, 폰은 못 타고, 흑은 킹·폰이 아닌 기물을 탄다', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const e = new ChessEngine({ random: seeded(seed) });
    assert.equal(e.mountPiece(0, 0).success, false); // 흑 기물
    assert.equal(e.mountPiece(4, 4).success, false); // 빈 칸
    assert.equal(e.mountPiece(6, 4).success, false); // 백 폰
    assert.equal(e.mountPiece(7, 1).success, true);  // 백 나이트
    assert.equal(e.phase, 'play');
    const black = e.findMounted('b');
    assert.ok(black && !['K', 'P'].includes(black.piece.type), `씨앗 ${seed}: ${black && black.piece.type}`);
  }
});

test('미리보기: 그 칸으로 가면 누구한테 잡히는지', () => {
  // 백 나이트 b1, 흑 폰 b4(a3·c3 공격), 흑 비숍 h8(대각선으로 c3 공격)
  const e = new ChessEngine().loadFEN('4k2b/8/8/8/1p6/8/8/1N2K3 w - - 0 1');
  const at = (list) => list.map(({ r, c }) => `${r},${c}`).sort();
  assert.deepEqual(at(e.threatsIfMoved(7, 1, 5, 2)), ['0,7', '4,1']); // Nc3 → 폰·비숍
  assert.deepEqual(at(e.threatsIfMoved(7, 1, 5, 0)), ['4,1']);        // Na3 → 폰
  assert.deepEqual(at(e.threatsIfMoved(7, 1, 6, 3)), []);             // Nd2 → 안전
  assert.equal(e.pieceAt(7, 1).type, 'N');                            // 판은 그대로
});

test('탑승: 탄 기물은 체크 대상이 아니라 공격받는 칸으로도 갈 수 있다', () => {
  // f3 백 나이트, f6 흑 폰(e5·g5 를 공격)
  const e = new ChessEngine().loadFEN('4k3/8/5p2/8/8/5N2/8/4K3 w - - 0 1');
  e.mountedPieceIds.w = e.pieceAt(5, 5).id;
  const e5 = e.getMoveHints(5, 5).find((m) => m.r === 3 && m.c === 4);
  assert.equal(e5.legal, true);
  assert.equal(e.isInCheck('w'), false);
  e.movePiece(5, 5, 3, 4);                 // Ne5 — 일부러 위험한 칸으로
  assert.equal(e.isMountedInDanger('w'), true);
  e.movePiece(2, 5, 3, 4);                 // fxe5 — 탄 나이트를 잡는다
  assert.equal(e.phase, 'gameover');
  assert.equal(e.gameOverReason, 'MOUNT_DESTROYED_LOSE');
  assert.equal(e.winner, 'b');
});

test('탑승: 상대 탄 기물을 잡으면 그 자리에서 이긴다', () => {
  // 앙파상 틈 — 흑이 탄 폰이 두 칸 전진한 직후 백 폰이 앙파상으로 잡는다
  const e = new ChessEngine().loadFEN('4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1');
  e.mountedPieceIds.b = e.pieceAt(1, 3).id;
  assert.equal(e.movePiece(1, 3, 3, 3).success, true); // d7-d5
  assert.equal(e.movePiece(3, 4, 2, 3).success, true); // exd6 앙파상
  assert.equal(e.gameOverReason, 'MOUNT_DESTROYED_WIN');
});

test('무르기: 몇 수를 두고 되돌리면 처음 판과 같아진다', () => {
  const e = new ChessEngine({ random: seeded(7) });
  e.mountPiece(7, 6);
  const start = e.positionKey();
  for (let i = 0; i < 20 && e.phase === 'play'; i++) {
    const moves = e.legalMoves();
    const m = moves[i % moves.length];
    e.movePiece(m.fr, m.fc, m.tr, m.tc, m.promo || 'Q');
  }
  while (e.undo());
  assert.equal(e.positionKey(), start);
});

test('같은 국면 3번이면 무승부', () => {
  const e = new ChessEngine().loadFEN('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
  const shuffle = [[7, 0, 6, 0], [0, 4, 0, 3], [6, 0, 7, 0], [0, 3, 0, 4]];
  for (let i = 0; i < 2; i++) for (const mv of shuffle) e.movePiece(...mv);
  assert.equal(e.gameOverReason, 'DRAW_REPETITION');
});

test('킹만 남으면 무승부', () => {
  const e = new ChessEngine().loadFEN('4k3/8/8/8/8/8/3q4/4K3 w - - 0 1');
  e.movePiece(7, 4, 6, 3);
  assert.equal(e.gameOverReason, 'DRAW_MATERIAL');
});

test('승격: 고른 기물로 바뀐다', () => {
  const e = new ChessEngine().loadFEN('7k/P7/8/8/8/8/8/4K3 w - - 0 1');
  e.movePiece(1, 0, 0, 0, 'N');
  assert.equal(e.pieceAt(0, 0).type, 'N');
  e.undo();
  assert.equal(e.pieceAt(1, 0).type, 'P');
});

test('체크메이트: 바보의 메이트 — 흑이 이기면 CHECKMATE_LOSE', () => {
  const e = new ChessEngine();
  e.phase = 'play';
  e.movePiece(6, 5, 5, 5); // f3
  e.movePiece(1, 4, 3, 4); // e5
  e.movePiece(6, 6, 4, 6); // g4
  const res = e.movePiece(0, 3, 4, 7); // Qh4#
  assert.equal(res.reason, OUTCOME.CHECKMATE_LOSE);
  assert.equal(e.winner, 'b');
  assert.equal(e.phase, 'gameover');
  assert.equal(e.movePiece(6, 0, 5, 0).success, false); // 끝난 뒤에는 못 둔다
});

test('체크메이트: 백랭크 메이트 — 백이 이기면 CHECKMATE_WIN', () => {
  const e = new ChessEngine().loadFEN('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
  const res = e.movePiece(7, 0, 0, 0); // Ra8#
  assert.equal(res.reason, OUTCOME.CHECKMATE_WIN);
  assert.equal(e.winner, 'w');
});

test('체크메이트 아님: 체크라도 피할 수가 있으면 계속', () => {
  // 백랭크 체크지만 h7 폰이 비어 있어 킹이 h7 로 피한다
  const e = new ChessEngine().loadFEN('6k1/5pp1/8/8/8/8/8/R5K1 w - - 0 1');
  const res = e.movePiece(7, 0, 0, 0);
  assert.equal(res.phase, 'play');
  assert.ok(e.isInCheck('b'));
  assert.deepEqual(e.legalMoves('b').map(String), ['Kg8-h7']);
});

test('체크메이트 아님: 탄 기물이 막아 주면 계속(탄 기물도 보통 말처럼 막을 수 있다)', () => {
  // 흑 룩이 e 줄로 와서 체크 — 백 비숍(탄 말, d1)이 e2 로 막을 수 있다
  const e = new ChessEngine().loadFEN('3r2k1/8/8/8/8/8/8/R2BK3 b - - 0 1');
  e.mountedPieceIds.w = e.pieceAt(7, 3).id;
  const res = e.movePiece(0, 3, 0, 4); // Re8 → 체크
  assert.equal(res.phase, 'play');
  assert.ok(e.isInCheck('w'));
  assert.ok(e.legalMoves('w').some((m) => m.piece.id === e.mountedPieceIds.w && m.tr === 6 && m.tc === 4));
});

test('스테일메이트: 체크가 아닌데 둘 수가 없으면 무승부', () => {
  const e = new ChessEngine().loadFEN('7k/8/5Q2/8/8/8/8/6K1 w - - 0 1');
  const res = e.movePiece(2, 5, 2, 6); // Qg6 → 흑 킹 h8 갈 곳 없음, 체크 아님
  assert.equal(res.reason, OUTCOME.STALEMATE);
  assert.equal(e.winner, null);
});

test('체크메이트 뒤 무르기: 다시 둘 수 있는 상태로 돌아온다', () => {
  const e = new ChessEngine().loadFEN('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
  e.movePiece(7, 0, 0, 0);
  assert.ok(e.undo());
  assert.equal(e.phase, 'play');
  assert.equal(e.gameOverReason, null);
  assert.equal(e.turn, 'w');
});

test('기보 되짚기: 몇 수째 판이든 그때 판과 같고, 지금 판은 그대로', () => {
  const e = new ChessEngine();
  e.mountPiece(7, 6);
  // 앙파상·캐슬링이 섞인 수순
  const line = [[6, 4, 4, 4], [1, 0, 2, 0], [4, 4, 3, 4], [1, 3, 3, 3], [3, 4, 2, 3], [0, 1, 2, 2], [7, 6, 5, 5], [2, 0, 3, 0], [7, 5, 4, 2], [3, 0, 4, 0], [7, 4, 7, 6]];
  const keys = [e.positionKey()];
  for (const [fr, fc, tr, tc] of line) {
    assert.ok(e.movePiece(fr, fc, tr, tc).success, `${fr},${fc}→${tr},${tc}`);
    keys.push(e.positionKey());
  }
  const now = e.positionKey();
  keys.forEach((key, ply) => assert.equal(e.positionAt(ply).positionKey(), key, `${ply}수째`));
  assert.equal(e.positionKey(), now);
  assert.equal(e.history.length, line.length);
  assert.equal(e.positionAt(3).lastMove.toString(), 'e4-e5');
});

test('기보 되짚기: FEN 으로 시작한 판·승격도 그대로', () => {
  const e = new ChessEngine().loadFEN('8/P5k1/8/8/8/8/6K1/8 w - - 0 1');
  e.mountedPieceIds.w = e.pieceAt(1, 0).id;
  e.movePiece(1, 0, 0, 0, 'N');
  e.movePiece(1, 6, 2, 6);
  const past = e.positionAt(1);
  assert.equal(past.pieceAt(0, 0).type, 'N');
  assert.ok(past.isMounted(past.pieceAt(0, 0))); // 승격해도 탄 말 그대로
  assert.equal(e.positionAt(0).pieceAt(1, 0).type, 'P');
  assert.equal(e.positionAt(2).positionKey(), e.positionKey());
});
