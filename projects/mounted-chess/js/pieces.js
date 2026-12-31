import { Board } from './board.js';
import { Move } from './move.js';

/* ── 기물 ──
   기물마다 클래스 하나. 자기 이동 방향과 '자기 진영 안전을 따지지 않은 수(pseudoMoves)'를 스스로 만든다.
   합법 수 걸러내기(킹이 공격받지 않는지)와 승패 판정은 ChessEngine 이 맡는다.
   새 기물을 더하려면 Piece 를 상속하고 PIECE_CLASSES 에 등록하면 된다. */

export const other = (color) => (color === 'w' ? 'b' : 'w');
export const homeRow = (color) => (color === 'w' ? 7 : 0);
export const forward = (color) => (color === 'w' ? -1 : 1);

const DIAGONAL = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const STRAIGHT = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const AROUND = [...DIAGONAL, ...STRAIGHT];
const L_SHAPE = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];

export class Piece {
  static type = '?';
  static value = 0;
  static symbols = { w: '?', b: '?' };

  constructor(color, id) {
    this.color = color;
    this.id = id;
  }

  get type() { return this.constructor.type; }
  get value() { return this.constructor.value; }
  get symbol() { return this.constructor.symbols[this.color]; }

  /* game: ChessEngine(판·앙파상 칸·캐슬링 권리·공격 판정을 읽는다) */
  pseudoMoves(game, r, c) {
    return [];
  }

  move(game, r, c, tr, tc, extra = {}) {
    return new Move({ fr: r, fc: c, tr, tc, piece: this, captured: game.board.at(tr, tc), ...extra });
  }

  /* 한 칸 — 비었으면 이동, 상대 기물이면 잡기. 계속 미끄러질 수 있으면 true */
  step(game, r, c, tr, tc, out) {
    if (!Board.inside(tr, tc)) return false;
    const target = game.board.at(tr, tc);
    if (!target) { out.push(this.move(game, r, c, tr, tc)); return true; }
    if (target.color !== this.color) out.push(this.move(game, r, c, tr, tc));
    return false;
  }
}

/* 정해진 칸으로 한 번 뛰는 기물(나이트·킹) */
class LeaperPiece extends Piece {
  static offsets = [];
  pseudoMoves(game, r, c) {
    const out = [];
    for (const [dr, dc] of this.constructor.offsets) this.step(game, r, c, r + dr, c + dc, out);
    return out;
  }
}

/* 막힐 때까지 미끄러지는 기물(비숍·룩·퀸) */
class SliderPiece extends Piece {
  static directions = [];
  pseudoMoves(game, r, c) {
    const out = [];
    for (const [dr, dc] of this.constructor.directions) {
      let nr = r + dr, nc = c + dc;
      while (this.step(game, r, c, nr, nc, out)) { nr += dr; nc += dc; }
    }
    return out;
  }
}

export class Knight extends LeaperPiece {
  static type = 'N';
  static value = 320;
  static symbols = { w: '♘', b: '♞' };
  static offsets = L_SHAPE;
}

export class Bishop extends SliderPiece {
  static type = 'B';
  static value = 330;
  static symbols = { w: '♗', b: '♝' };
  static directions = DIAGONAL;
}

export class Rook extends SliderPiece {
  static type = 'R';
  static value = 500;
  static symbols = { w: '♖', b: '♜' };
  static directions = STRAIGHT;
}

export class Queen extends SliderPiece {
  static type = 'Q';
  static value = 900;
  static symbols = { w: '♕', b: '♛' };
  static directions = AROUND;
}

export class King extends LeaperPiece {
  static type = 'K';
  static value = 0; // 잡히지 않으므로 점수 없음
  static symbols = { w: '♔', b: '♚' };
  static offsets = AROUND;

  pseudoMoves(game, r, c) {
    const out = super.pseudoMoves(game, r, c);
    // 캐슬링 — 킹·룩이 제자리, 사이가 비고, 킹이 지금·지나는 칸·도착 칸에서 공격받지 않을 때
    const row = homeRow(this.color), enemy = other(this.color);
    const rights = game.castling[this.color];
    if (r !== row || c !== 4 || game.isSquareAttacked(row, 4, enemy)) return out;
    const rookAt = (cc) => { const p = game.board.at(row, cc); return p instanceof Rook && p.color === this.color; };
    const clear = (...cols) => cols.every((cc) => game.board.isEmpty(row, cc));
    const safe = (...cols) => cols.every((cc) => !game.isSquareAttacked(row, cc, enemy));
    if (rights.k && rookAt(7) && clear(5, 6) && safe(5, 6)) out.push(this.move(game, r, c, row, 6, { castle: 'k' }));
    if (rights.q && rookAt(0) && clear(1, 2, 3) && safe(2, 3)) out.push(this.move(game, r, c, row, 2, { castle: 'q' }));
    return out;
  }
}

export class Pawn extends Piece {
  static type = 'P';
  static value = 100;
  static symbols = { w: '♙', b: '♟' };
  static PROMOTIONS = ['Q', 'R', 'B', 'N'];

  /* 이 색의 폰이 (r, c) 를 공격하려면 서 있어야 하는 칸들 */
  static attackersOf(color, r, c) {
    const pr = r - forward(color);
    return [[pr, c - 1], [pr, c + 1]];
  }

  pseudoMoves(game, r, c) {
    const out = [];
    const dir = forward(this.color);
    const lastRow = homeRow(other(this.color));
    const push = (tr, tc, extra = {}) => {
      if (tr === lastRow) Pawn.PROMOTIONS.forEach((promo) => out.push(this.move(game, r, c, tr, tc, { ...extra, promo })));
      else out.push(this.move(game, r, c, tr, tc, extra));
    };

    if (game.board.isEmpty(r + dir, c)) {
      push(r + dir, c);
      const startRow = homeRow(this.color) + dir;
      if (r === startRow && game.board.isEmpty(r + dir * 2, c)) out.push(this.move(game, r, c, r + dir * 2, c, { double: true }));
    }
    for (const dc of [-1, 1]) {
      const tr = r + dir, tc = c + dc;
      if (!Board.inside(tr, tc)) continue;
      const target = game.board.at(tr, tc);
      if (target && target.color !== this.color) push(tr, tc);
      else if (!target && game.epSquare && game.epSquare.r === tr && game.epSquare.c === tc) {
        out.push(this.move(game, r, c, tr, tc, { ep: true, captured: game.board.at(r, tc) }));
      }
    }
    return out;
  }
}

export const PIECE_CLASSES = { P: Pawn, N: Knight, B: Bishop, R: Rook, Q: Queen, K: King };

export function createPiece(type, color, id) {
  const Cls = PIECE_CLASSES[type];
  if (!Cls) throw new Error(`모르는 기물: ${type}`);
  return new Cls(color, id);
}

export { DIAGONAL, STRAIGHT, AROUND, L_SHAPE };
