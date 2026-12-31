import { MOUNTED_BONUS } from './constants.js';

/* ── 흑 AI ──
   미니맥스 + 알파베타로 depth 수 앞까지 본다(기본 3수: 내 수 → 상대 응수 → 내 수).
   평가는 기물 점수 + 중앙·전진 보너스 + 탄 기물 보너스(지키고 노리게). 같은 점수의 수가 여럿이면 무작위로 고른다. */

const MATE = 100000;

// 중앙에 가까울수록 조금 더(나이트·비숍·퀸), 폰은 앞으로 나갈수록
const center = (r, c) => 3.5 - Math.max(Math.abs(r - 3.5), Math.abs(c - 3.5)); // 0(가장자리) ~ 3
function positional(piece, r, c) {
  const advance = piece.color === 'w' ? 6 - r : r - 1; // 출발 칸에서 몇 칸 나갔나
  switch (piece.type) {
    case 'P': return advance * 4 + (c >= 2 && c <= 5 ? center(r, c) * 2 : 0);
    case 'N': return center(r, c) * 8;
    case 'B': return center(r, c) * 4;
    case 'Q': return center(r, c) * 2;
    case 'K': return 0;
    default: return 0;
  }
}

function evaluate(engine, color) {
  let score = 0;
  for (const { r, c, piece } of engine.board.pieces()) {
    let v = piece.value + positional(piece, r, c);
    if (engine.isMounted(piece)) v += MOUNTED_BONUS;
    score += piece.color === color ? v : -v;
  }
  return score;
}

// 잡는 수 먼저(값싼 기물로 비싼 기물을 잡는 순) — 가지치기가 잘 되게
function ordered(moves) {
  const key = (m) => (m.captured ? m.captured.value * 10 - m.piece.value : 0) + (m.promo ? 800 : 0);
  return moves.sort((a, b) => key(b) - key(a));
}

function search(engine, depth, alpha, beta, color, ply) {
  const moves = engine.legalMoves(engine.turn);
  if (!moves.length) {
    // 둘 수가 없으면 체크메이트 또는 스테일메이트. 빨리 이기고 늦게 지는 쪽을 고르게 ply 를 섞는다.
    if (!engine.isInCheck(engine.turn)) return 0;
    return engine.turn === color ? -MATE + ply : MATE - ply;
  }
  if (depth === 0) return evaluate(engine, color);

  const maximizing = engine.turn === color;
  let best = maximizing ? -Infinity : Infinity;
  for (const m of ordered(moves)) {
    const undo = engine.makeMove(m);
    // 탄 기물을 잡는 수는 그 자리에서 끝
    const v = engine.isMounted(m.captured)
      ? (m.piece.color === color ? MATE - ply : -MATE + ply)
      : search(engine, depth - 1, alpha, beta, color, ply + 1);
    engine.unmakeMove(undo);
    if (maximizing) { best = Math.max(best, v); alpha = Math.max(alpha, v); }
    else { best = Math.min(best, v); beta = Math.min(beta, v); }
    if (beta <= alpha) break;
  }
  return best;
}

export function getBestAIMove(engine, aiColor = 'b', depth = 3) {
  if (engine.phase !== 'play' || engine.turn !== aiColor) return null;
  const moves = ordered(engine.legalMoves(aiColor));
  if (!moves.length) return null;

  let bestScore = -Infinity;
  let best = [];
  for (const m of moves) {
    const undo = engine.makeMove(m);
    const v = engine.isMounted(m.captured)
      ? MATE
      : search(engine, depth - 1, bestScore - 1, Infinity, aiColor, 1);
    engine.unmakeMove(undo);
    if (v > bestScore) { bestScore = v; best = [m]; }
    else if (v === bestScore) best.push(m);
  }
  const m = best[Math.floor(engine.random() * best.length)];
  return { fr: m.fr, fc: m.fc, tr: m.tr, tc: m.tc, promo: m.promo || 'Q', score: bestScore };
}
