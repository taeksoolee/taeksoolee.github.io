import { ChessEngine } from './engine.js';
import { getBestAIMove } from './ai.js';
import { ChessUI } from './ui.js';

/* ── 진행 ──
   사람(백)의 클릭 → 엔진에 수를 두고 → 흑 AI 차례면 잠깐 뒤 AI 가 둔다.
   AI 예약은 판마다 번호(gameToken)를 붙여, 다시 시작·무르기 뒤에 지난 판의 AI 수가 섞이지 않게 한다.
   미리보기: 말을 고른 뒤 갈 칸에 마우스를 올리면(휴대폰은 한 번 누르면) 그 칸에 말이 연하게 보이고,
   거기로 가면 나를 잡을 수 있는 상대 말에 '!' 가 뜬다. 휴대폰은 같은 칸을 한 번 더 눌러야 이동한다.
   기보 되짚기: viewPly 가 숫자면 그 수까지 둔 판(state.view)을 보여 주기만 한다. '여기서 다시 두기'는 그 수까지 무른다.
   탑승: 말을 누르면 고르기만 하고(설명이 뜸), 같은 말을 한 번 더 누르거나 '이 말에 타기'를 누르면 탄다. */

const AI_DELAY = 450;
const engine = new ChessEngine();

const state = { selected: null, hints: [], preview: null, mountChoice: null, viewPly: null, view: null, aiThinking: false, aiTimer: 0, gameToken: 0 };
const canHover = window.matchMedia('(hover: hover)').matches;

const ui = new ChessUI({
  onCellClick: handleCellClick,
  onReset: resetGame,
  onUndo: undoTurn,
  onMountConfirm: confirmMount,
  onViewPly: viewPly,
  onNav: navigate,
  onReviewLive: () => viewPly(null),
  onReviewRewind: rewindHere,
  onCellHover: (r, c) => setPreview(r, c),
  onBoardLeave: () => setPreview(null),
});

function render() {
  ui.render(engine, state);
}

function clearSelection() {
  state.viewPly = null;
  state.view = null;
  state.selected = null;
  state.hints = [];
  state.preview = null;
  state.mountChoice = null;
}

/* 갈 수 있는 칸이면 미리보기(그 칸을 노리는 상대 말)를 계산한다 */
function setPreview(r, c) {
  if (state.view) return;
  const hint = r != null && state.selected && state.hints.find((h) => h.r === r && h.c === c && h.legal);
  const next = hint ? { r, c, threats: engine.threatsIfMoved(state.selected.r, state.selected.c, r, c) } : null;
  const same = (a, b) => (!a && !b) || (a && b && a.r === b.r && a.c === b.c);
  if (same(next, state.preview)) return;
  state.preview = next;
  render();
}

async function handleCellClick(r, c) {
  if (state.view || state.aiThinking || engine.phase === 'gameover') return;

  if (engine.phase === 'mount') {
    const piece = engine.pieceAt(r, c);
    const same = state.mountChoice && state.mountChoice.r === r && state.mountChoice.c === c;
    if (same) return confirmMount();
    state.mountChoice = piece && piece.color === 'w' && ChessEngine.canMount(piece) ? { r, c } : null;
    render();
    return;
  }
  if (engine.turn !== 'w') return;

  const hint = state.selected && state.hints.find((h) => h.r === r && h.c === c && h.legal);
  // 휴대폰: 처음 누르면 미리보기만, 같은 칸을 한 번 더 누르면 이동
  if (hint && !canHover && !(state.preview && state.preview.r === r && state.preview.c === c)) {
    setPreview(r, c);
    return;
  }
  if (hint) {
    const { r: fr, c: fc } = state.selected;
    const promo = hint.promo ? await ui.askPromotion() : 'Q';
    if (!promo) return; // 승격 고르기를 취소함
    clearSelection();
    const res = engine.movePiece(fr, fc, r, c, promo);
    render();
    if (res.success && engine.phase === 'play' && engine.turn === 'b') runAITurn();
    return;
  }

  const piece = engine.pieceAt(r, c);
  if (piece && piece.color === 'w' && !(state.selected && state.selected.r === r && state.selected.c === c)) {
    state.selected = { r, c };
    state.hints = engine.getMoveHints(r, c);
  } else {
    clearSelection();
  }
  render();
}

function confirmMount() {
  if (!state.mountChoice) return;
  const { r, c } = state.mountChoice;
  if (engine.mountPiece(r, c).success) clearSelection();
  render();
}

/* 기보 되짚기 — ply 수까지 둔 판을 본다(null 또는 마지막 수면 지금 판으로) */
function viewPly(ply) {
  const total = engine.history.length;
  if (ply == null || ply >= total) { state.viewPly = null; state.view = null; }
  else {
    state.viewPly = Math.max(0, ply);
    state.view = engine.positionAt(state.viewPly);
  }
  state.selected = null;
  state.hints = [];
  state.preview = null;
  render();
}

function navigate(where) {
  if (engine.phase === 'mount') return;
  const total = engine.history.length;
  const at = state.viewPly ?? total;
  const next = { start: 0, prev: at - 1, next: at + 1, end: total }[where];
  if (next != null && next >= 0 && next !== at) viewPly(next);
}

/* 보고 있던 수까지 무르고 거기서부터 다시 둔다(흑 차례면 AI 가 이어서 둔다) */
function rewindHere() {
  if (state.viewPly == null) return;
  cancelAI();
  while (engine.history.length > state.viewPly) engine.undo();
  clearSelection();
  state.viewPly = null;
  state.view = null;
  ui.hideModal();
  render();
  if (engine.phase === 'play' && engine.turn === 'b') runAITurn();
}

// ← → 로 기보 넘기기(Home·End 는 처음·현재)
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('.overlay.show')) return;
  const where = { ArrowLeft: 'prev', ArrowRight: 'next', Home: 'start', End: 'end' }[e.key];
  if (!where || engine.phase === 'mount' || !engine.history.length) return;
  e.preventDefault();
  navigate(where);
});

function runAITurn() {
  state.aiThinking = true;
  render();
  const token = state.gameToken;
  state.aiTimer = setTimeout(() => {
    if (token !== state.gameToken) return; // 그 사이 다시 시작·무르기를 했다
    const move = getBestAIMove(engine, 'b');
    if (move) engine.movePiece(move.fr, move.fc, move.tr, move.tc, move.promo);
    state.aiThinking = false;
    render();
  }, AI_DELAY);
}

function cancelAI() {
  clearTimeout(state.aiTimer);
  state.gameToken += 1;
  state.aiThinking = false;
}

function resetGame() {
  cancelAI();
  clearFenQuery();
  engine.reset();
  clearSelection();
  ui.hideModal();
  render();
}

/* 무르기 — 내 차례로 돌아오도록 AI 수와 내 수를 함께 되돌린다 */
function undoTurn() {
  if (engine.phase === 'mount' || !engine.history.length) return;
  cancelAI();
  engine.undo();
  if (engine.turn === 'b' && engine.history.length) engine.undo();
  clearSelection();
  ui.hideModal();
  render();
}

/* 새 게임은 보통 시작 판이므로 주소의 ?fen= 도 지운다(새로고침해도 시험용 판으로 돌아가지 않게) */
function clearFenQuery() {
  const url = new URL(location.href);
  if (!url.searchParams.has('fen')) return;
  url.searchParams.delete('fen');
  history.replaceState(null, '', url.pathname + url.search + url.hash);
}

// 시험용: 주소에 ?fen=... 을 붙이면 그 판에서 탑승 없이 바로 시작한다(체크·체크메이트·승격 화면 확인용)
const fen = new URLSearchParams(location.search).get('fen');
if (fen) engine.loadFEN(fen);

render();
