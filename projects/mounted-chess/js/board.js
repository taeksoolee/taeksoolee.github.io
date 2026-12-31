/* ── 판 ──
   8×8 칸. 0행이 흑 진영(8랭크), 7행이 백 진영(1랭크). 칸에는 Piece 또는 null. */
export class Board {
  static SIZE = 8;

  static inside(r, c) {
    return r >= 0 && r < Board.SIZE && c >= 0 && c < Board.SIZE;
  }

  constructor() {
    this.grid = Array.from({ length: Board.SIZE }, () => Array(Board.SIZE).fill(null));
  }

  at(r, c) {
    return Board.inside(r, c) ? this.grid[r][c] : null;
  }

  set(r, c, piece) {
    this.grid[r][c] = piece;
  }

  isEmpty(r, c) {
    return Board.inside(r, c) && !this.grid[r][c];
  }

  /* 놓인 기물 전부(색을 주면 그 색만) — [{ r, c, piece }] */
  pieces(color) {
    const list = [];
    for (let r = 0; r < Board.SIZE; r++) {
      for (let c = 0; c < Board.SIZE; c++) {
        const piece = this.grid[r][c];
        if (piece && (!color || piece.color === color)) list.push({ r, c, piece });
      }
    }
    return list;
  }

  find(predicate) {
    return this.pieces().find(({ piece }) => predicate(piece)) || null;
  }
}
