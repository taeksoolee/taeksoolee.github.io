/* ── 한 수 ──
   출발·도착 칸과 움직인 기물, 잡은 기물, 특수 수 표시(두 칸 전진·앙파상·캐슬링·승격)를 담는다.
   3D 화면은 이 객체를 받아 '누가 어디로 가서 무엇을 잡았는지'를 연출한다. */
export class Move {
  constructor({ fr, fc, tr, tc, piece, captured = null, double = false, ep = false, castle = null, promo = null }) {
    Object.assign(this, { fr, fc, tr, tc, piece, captured, double, ep, castle, promo });
  }

  get isCapture() {
    return !!this.captured;
  }

  /* 같은 칸으로 가는 수인가(승격은 고른 기물까지 맞아야 같은 수) */
  matches(fr, fc, tr, tc, promo) {
    return this.fr === fr && this.fc === fc && this.tr === tr && this.tc === tc && (!this.promo || this.promo === promo);
  }

  /* 간단한 기보 표기 — 예: Ng1-f3, e7xd8=Q, O-O */
  toString() {
    if (this.castle) return this.castle === 'k' ? 'O-O' : 'O-O-O';
    const sq = (r, c) => String.fromCharCode(97 + c) + (8 - r);
    const head = this.piece.type === 'P' ? '' : this.piece.type;
    return `${head}${sq(this.fr, this.fc)}${this.captured ? 'x' : '-'}${sq(this.tr, this.tc)}${this.promo ? '=' + this.promo : ''}`;
  }
}
