import { BACK_RANK } from './constants.js';
import { Board } from './board.js';
import { Pawn, Knight, King, Bishop, Rook, Queen, createPiece, other, homeRow } from './pieces.js';

/* ── Mounted Chess 게임 엔진 ──
   화면과 따로 동작하는 순수 모듈(브라우저·node 둘 다). 규칙과 상태만 다룬다.
   - 기물별 이동은 pieces.js 의 각 클래스가, 판은 Board, 한 수는 Move 가 맡는다.
   - 엔진은 탑승, 합법 수 걸러내기, 놓기·되돌리기, 승패·무승부 판정을 맡는다.

   탑승 규칙: 탄 기물은 보통 기물처럼 자유롭게 움직인다(체크 대상이 아님). 대신 실제로 잡히면 그 자리에서 진다.
   킹은 원래 체스처럼 체크·체크메이트 규칙을 따른다. 탄 기물이 킹이면 킹 규칙이 곧 탑승 규칙이 된다.
   수를 두면 Move 객체를 돌려준다 — 3D 화면이 '누가 어디로 가서 무엇을 잡았는지'를 그대로 연출에 쓴다. */

export const OUTCOME = {
  CHECKMATE_WIN: 'CHECKMATE_WIN',
  CHECKMATE_LOSE: 'CHECKMATE_LOSE',
  MOUNT_DESTROYED_WIN: 'MOUNT_DESTROYED_WIN',
  MOUNT_DESTROYED_LOSE: 'MOUNT_DESTROYED_LOSE',
  STALEMATE: 'STALEMATE',
  DRAW_MATERIAL: 'DRAW_MATERIAL',
  DRAW_FIFTY: 'DRAW_FIFTY',
  DRAW_REPETITION: 'DRAW_REPETITION',
};

export class ChessEngine {
  constructor({ random = Math.random } = {}) {
    this.random = random; // 씨앗값을 넣은 난수로 바꾸면 같은 판을 다시 재현할 수 있다
    this.reset();
  }

  /* ── 시작·불러오기 ── */

  reset() {
    this.#clear();
    for (let c = 0; c < 8; c++) {
      this.board.set(0, c, this.#newPiece(BACK_RANK[c], 'b'));
      this.board.set(1, c, this.#newPiece('P', 'b'));
      this.board.set(6, c, this.#newPiece('P', 'w'));
      this.board.set(7, c, this.#newPiece(BACK_RANK[c], 'w'));
    }
  }

  #clear() {
    this.board = new Board();
    this.nextId = 1;
    this.turn = 'w';
    this.phase = 'mount'; // 'mount' | 'play' | 'gameover'
    this.mountedPieceIds = { w: null, b: null };
    this.castling = { w: { k: true, q: true }, b: { k: true, q: true } };
    this.epSquare = null; // 앙파상으로 잡을 수 있는 칸 { r, c }
    this.halfmove = 0;    // 50수 규칙용(폰 이동·잡기 뒤로 센 반수)
    this.fullmove = 1;
    this.history = [];
    this.positionCounts = new Map();
    this.winner = null;
    this.gameOverReason = null;
    this.startFEN = null; // 처음 판(FEN 으로 시작했을 때만) — 기보 되짚기에 쓴다
  }

  #newPiece(type, color) {
    return createPiece(type, color, this.nextId++);
  }

  /* 판 불러오기(FEN) — 테스트와 버그 재현용. 탑승은 없이 바로 'play' 로 시작한다. */
  loadFEN(fen) {
    const [placement, turn = 'w', castle = '-', ep = '-', half = '0', full = '1'] = fen.trim().split(/\s+/);
    this.#clear();
    placement.split('/').forEach((row, r) => {
      let c = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) { c += Number(ch); continue; }
        this.board.set(r, c++, this.#newPiece(ch.toUpperCase(), ch === ch.toUpperCase() ? 'w' : 'b'));
      }
    });
    this.turn = turn;
    this.castling = { w: { k: castle.includes('K'), q: castle.includes('Q') }, b: { k: castle.includes('k'), q: castle.includes('q') } };
    this.epSquare = ep === '-' ? null : { r: 8 - Number(ep[1]), c: ep.charCodeAt(0) - 97 };
    this.halfmove = Number(half);
    this.fullmove = Number(full);
    this.phase = 'play';
    this.startFEN = fen;
    this.#countPosition(1);
    return this;
  }

  /* ── 탑승 ── */

  /* 탈 수 있는 기물인가 — 폰은 탈 수 없다 */
  static canMount(piece) {
    return !!piece && !(piece instanceof Pawn);
  }

  mountPiece(r, c) {
    if (this.phase !== 'mount') return { success: false };
    const piece = this.board.at(r, c);
    if (!piece || piece.color !== 'w' || !ChessEngine.canMount(piece)) return { success: false };

    this.mountedPieceIds.w = piece.id;
    // 흑은 킹·폰이 아닌 기물 중 하나에 무작위로 탄다
    const candidates = this.board.pieces('b').filter(({ piece: p }) => ChessEngine.canMount(p) && !(p instanceof King));
    if (candidates.length) {
      this.mountedPieceIds.b = candidates[Math.floor(this.random() * candidates.length)].piece.id;
    }
    this.phase = 'play';
    this.#countPosition(1);
    return { success: true, piece };
  }

  pieceAt(r, c) {
    return this.board.at(r, c);
  }

  isMounted(piece) {
    return !!piece && piece.id === this.mountedPieceIds[piece.color];
  }

  findKings(color) {
    return this.board.pieces(color).filter(({ piece }) => piece instanceof King);
  }

  findMounted(color) {
    return this.board.find((p) => p.color === color && this.isMounted(p));
  }

  /* 탄 기물이 지금 공격받고 있는가 — 화면 경고용 */
  isMountedInDanger(color) {
    const m = this.findMounted(color);
    return !!m && this.isSquareAttacked(m.r, m.c, other(color));
  }

  /* ── 공격·체크 ── */

  /* (r, c) 를 byColor 가 공격하는가 — 그 칸에서 거꾸로 기물별 이동 방향을 따라가 본다 */
  isSquareAttacked(r, c, byColor) {
    const is = (rr, cc, ...classes) => {
      const p = this.board.at(rr, cc);
      return !!p && p.color === byColor && classes.some((Cls) => p instanceof Cls);
    };
    if (Pawn.attackersOf(byColor, r, c).some(([rr, cc]) => is(rr, cc, Pawn))) return true;
    if (Knight.offsets.some(([dr, dc]) => is(r + dr, c + dc, Knight))) return true;
    if (King.offsets.some(([dr, dc]) => is(r + dr, c + dc, King))) return true;
    const ray = (dirs, ...classes) => dirs.some(([dr, dc]) => {
      let nr = r + dr, nc = c + dc;
      while (Board.inside(nr, nc)) {
        if (this.board.at(nr, nc)) return is(nr, nc, ...classes);
        nr += dr; nc += dc;
      }
      return false;
    });
    return ray(Bishop.directions, Bishop, Queen) || ray(Rook.directions, Rook, Queen);
  }

  /* (r, c) 를 공격하는 byColor 기물들의 위치 — 미리보기에서 '누구한테 잡히는지' 표시용 */
  attackersOf(r, c, byColor) {
    const out = [];
    const take = (rr, cc, ...classes) => {
      const p = this.board.at(rr, cc);
      if (p && p.color === byColor && classes.some((Cls) => p instanceof Cls)) out.push({ r: rr, c: cc, piece: p });
    };
    Pawn.attackersOf(byColor, r, c).forEach(([rr, cc]) => take(rr, cc, Pawn));
    Knight.offsets.forEach(([dr, dc]) => take(r + dr, c + dc, Knight));
    King.offsets.forEach(([dr, dc]) => take(r + dr, c + dc, King));
    const ray = (dirs, ...classes) => dirs.forEach(([dr, dc]) => {
      let nr = r + dr, nc = c + dc;
      while (Board.inside(nr, nc)) {
        if (this.board.at(nr, nc)) { take(nr, nc, ...classes); return; }
        nr += dr; nc += dc;
      }
    });
    ray(Bishop.directions, Bishop, Queen);
    ray(Rook.directions, Rook, Queen);
    return out;
  }

  /* (fr, fc) → (tr, tc) 로 두면 도착 칸을 노리는 상대 기물들 — 놓아 보고 세고 되돌린다 */
  threatsIfMoved(fr, fc, tr, tc, promo = 'Q') {
    const piece = this.board.at(fr, fc);
    if (!piece) return [];
    const m = this.pseudoMoves(fr, fc).find((x) => x.matches(fr, fc, tr, tc, promo));
    if (!m) return [];
    const undo = this.makeMove(m);
    try {
      return this.attackersOf(tr, tc, other(piece.color));
    } finally {
      this.unmakeMove(undo);
    }
  }

  isInCheck(color) {
    return this.findKings(color).some(({ r, c }) => this.isSquareAttacked(r, c, other(color)));
  }

  /* ── 수 만들기·놓기·되돌리기 ── */

  pseudoMoves(r, c) {
    const piece = this.board.at(r, c);
    return piece ? piece.pseudoMoves(this, r, c) : [];
  }

  /* 수를 놓는다 — 되돌리기에 필요한 것을 담아 돌려준다 */
  makeMove(m) {
    const color = m.piece.color;
    const undo = {
      move: m,
      castling: { w: { ...this.castling.w }, b: { ...this.castling.b } },
      epSquare: this.epSquare, halfmove: this.halfmove, fullmove: this.fullmove, turn: this.turn,
    };
    if (m.ep) this.board.set(m.fr, m.tc, null);
    // 승격은 같은 id 의 새 기물로 바꿔 놓는다(탑승도 이어진다). 원래 폰은 m.piece 에 남아 되돌릴 때 쓴다.
    this.board.set(m.tr, m.tc, m.promo ? createPiece(m.promo, color, m.piece.id) : m.piece);
    this.board.set(m.fr, m.fc, null);
    if (m.castle) {
      const [from, to] = m.castle === 'k' ? [7, 5] : [0, 3];
      this.board.set(m.fr, to, this.board.at(m.fr, from));
      this.board.set(m.fr, from, null);
    }

    // 캐슬링 권리 — 킹·룩이 움직이거나 귀퉁이 룩이 잡히면 사라진다
    if (m.piece instanceof King) this.castling[color] = { k: false, q: false };
    for (const [r, c] of [[m.fr, m.fc], [m.tr, m.tc]]) {
      for (const col of ['w', 'b']) {
        if (r === homeRow(col) && c === 0) this.castling[col].q = false;
        if (r === homeRow(col) && c === 7) this.castling[col].k = false;
      }
    }
    this.epSquare = m.double ? { r: (m.fr + m.tr) / 2, c: m.fc } : null;
    this.halfmove = m.piece instanceof Pawn || m.captured ? 0 : this.halfmove + 1;
    if (color === 'b') this.fullmove += 1;
    this.turn = other(color);
    return undo;
  }

  unmakeMove(undo) {
    const m = undo.move;
    if (m.castle) {
      const [from, to] = m.castle === 'k' ? [7, 5] : [0, 3];
      this.board.set(m.fr, from, this.board.at(m.fr, to));
      this.board.set(m.fr, to, null);
    }
    this.board.set(m.fr, m.fc, m.piece);
    if (m.ep) { this.board.set(m.tr, m.tc, null); this.board.set(m.fr, m.tc, m.captured); }
    else this.board.set(m.tr, m.tc, m.captured);
    Object.assign(this, { castling: undo.castling, epSquare: undo.epSquare, halfmove: undo.halfmove, fullmove: undo.fullmove, turn: undo.turn });
  }

  /* 놓아 보고 내 킹이 공격받지 않으면 합법 */
  isLegal(m) {
    const undo = this.makeMove(m);
    try {
      return !this.isInCheck(m.piece.color);
    } finally {
      this.unmakeMove(undo);
    }
  }

  legalMoves(color = this.turn) {
    return this.board.pieces(color).flatMap(({ r, c }) => this.pseudoMoves(r, c).filter((m) => this.isLegal(m)));
  }

  hasAnyLegalMove(color) {
    return this.board.pieces(color).some(({ r, c }) => this.pseudoMoves(r, c).some((m) => this.isLegal(m)));
  }

  /* 화면 표시용 — 그 기물이 갈 수 있는 칸마다 legal(체크 때문에 막혔는지). 승격 네 가지는 칸 하나로 묶는다. */
  getMoveHints(r, c) {
    const seen = new Map();
    for (const m of this.pseudoMoves(r, c)) {
      const key = m.tr * 8 + m.tc;
      if (!seen.has(key)) seen.set(key, { r: m.tr, c: m.tc, capture: m.isCapture, promo: !!m.promo, legal: this.isLegal(m) });
    }
    return [...seen.values()];
  }

  getValidMoves(r, c) {
    return this.getMoveHints(r, c).filter((h) => h.legal);
  }

  /* ── 실제로 두기 ── 화면·AI 가 부르는 입구. promo 는 승격할 기물(기본 퀸). */
  movePiece(fr, fc, tr, tc, promo = 'Q') {
    if (this.phase !== 'play') return { success: false };
    const piece = this.board.at(fr, fc);
    if (!piece || piece.color !== this.turn) return { success: false };

    const m = this.pseudoMoves(fr, fc).find((x) => x.matches(fr, fc, tr, tc, promo) && this.isLegal(x));
    if (!m) return { success: false };

    const mover = this.turn;
    this.history.push(this.makeMove(m));
    const repeats = this.#countPosition(1);
    this.#judge(m, mover, repeats);
    return { success: true, move: m, moved: piece, captured: m.captured, phase: this.phase, winner: this.winner, reason: this.gameOverReason };
  }

  /* 둔 뒤 승패·무승부 판정 */
  #judge(m, mover, repeats) {
    const win = mover === 'w';
    if (m.captured && this.isMounted(m.captured)) return this.#end(mover, win ? OUTCOME.MOUNT_DESTROYED_WIN : OUTCOME.MOUNT_DESTROYED_LOSE);
    if (!this.hasAnyLegalMove(this.turn)) {
      return this.isInCheck(this.turn)
        ? this.#end(mover, win ? OUTCOME.CHECKMATE_WIN : OUTCOME.CHECKMATE_LOSE)
        : this.#end(null, OUTCOME.STALEMATE);
    }
    if (this.isInsufficientMaterial()) return this.#end(null, OUTCOME.DRAW_MATERIAL);
    if (this.halfmove >= 100) return this.#end(null, OUTCOME.DRAW_FIFTY);
    if (repeats >= 3) return this.#end(null, OUTCOME.DRAW_REPETITION);
  }

  /* 게임 끝. 3D 계획: 승패가 정해지면 진 쪽(winner 의 반대 색) 말을 board.pieces(color) 로 모아
     모두 부서지게 연출한다. 무승부(winner = null)는 부수지 않는다. — README '앞으로: 3D' 참고 */
  #end(winner, reason) {
    this.phase = 'gameover';
    this.winner = winner;
    this.gameOverReason = reason;
  }

  /* 마지막 한 수 무르기 */
  undo() {
    const last = this.history.pop();
    if (!last) return false;
    this.#countPosition(-1);
    this.unmakeMove(last);
    this.phase = 'play';
    this.winner = null;
    this.gameOverReason = null;
    return true;
  }

  get lastMove() {
    const last = this.history[this.history.length - 1];
    return last ? last.move : null;
  }

  /* ── 무승부 판정용 ── */

  /* 킹 말고 남은 기물로 체크메이트가 불가능한가(킹 대 킹, 킹+비숍/나이트 하나 대 킹) */
  isInsufficientMaterial() {
    const rest = this.board.pieces().filter(({ piece }) => !(piece instanceof King));
    return rest.length === 0 || (rest.length === 1 && (rest[0].piece instanceof Bishop || rest[0].piece instanceof Knight));
  }

  positionKey() {
    let s = '';
    for (const row of this.board.grid) for (const p of row) {
      s += p ? (p.color === 'w' ? p.type : p.type.toLowerCase()) + (this.isMounted(p) ? '*' : '') : '.';
    }
    const cr = this.castling;
    const ep = this.epSquare ? this.epSquare.r * 8 + this.epSquare.c : '-';
    return `${s} ${this.turn} ${cr.w.k ? 'K' : ''}${cr.w.q ? 'Q' : ''}${cr.b.k ? 'k' : ''}${cr.b.q ? 'q' : ''} ${ep}`;
  }

  #countPosition(delta) {
    const key = this.positionKey();
    const n = (this.positionCounts.get(key) || 0) + delta;
    if (n > 0) this.positionCounts.set(key, n); else this.positionCounts.delete(key);
    return n;
  }

  /* 기보 되짚기 — ply 수까지 둔 판을 새 엔진으로 만들어 돌려준다(지금 판은 건드리지 않는다).
     처음 판에서 같은 순서로 기물을 만들면 id 도 같으니 탑승 정보를 그대로 옮길 수 있다. */
  positionAt(ply) {
    const e = new ChessEngine({ random: this.random });
    if (this.startFEN) e.loadFEN(this.startFEN);
    else { e.phase = 'play'; e.#countPosition(1); }
    e.mountedPieceIds = { ...this.mountedPieceIds };
    for (const { move: m } of this.history.slice(0, ply)) e.movePiece(m.fr, m.fc, m.tr, m.tc, m.promo || 'Q');
    return e;
  }

  /* 수 생성 검증용(perft) — 깊이마다 가능한 수의 개수를 센다 */
  perft(depth) {
    if (depth === 0) return 1;
    let n = 0;
    for (const m of this.legalMoves(this.turn)) {
      const undo = this.makeMove(m);
      n += this.perft(depth - 1);
      this.unmakeMove(undo);
    }
    return n;
  }
}
