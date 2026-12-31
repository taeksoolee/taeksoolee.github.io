import { OUTCOME, ChessEngine } from './engine.js';

/* ── 2D 화면 ──
   엔진 상태를 그리기만 한다(규칙은 모른다). 나중에 3D 화면도 같은 엔진 상태를 받아 그린다.
   마크업은 index.html 에만 둔다. 여기서는 <template> 을 복제하고 글자·data-속성·클래스만 바꾼다.
   말 모양은 CSS 가 data-type·data-color 를 보고 그린다. */

const PIECE_INFO = {
  K: { name: '킹', desc: '어느 쪽으로든 한 칸. 원래 체스처럼 체크메이트되면 집니다.' },
  Q: { name: '퀸', desc: '가로·세로·대각선으로 멀리. 가장 강하지만 가장 큰 표적입니다.' },
  R: { name: '룩', desc: '가로·세로로 멀리 미끄러집니다. 캐슬링도 함께합니다.' },
  B: { name: '비숍', desc: '대각선으로 멀리. 처음 선 색의 칸만 다닙니다.' },
  N: { name: '나이트', desc: 'L자로 다른 말을 뛰어넘습니다. 막히지 않는 대신 멀리 못 갑니다.' },
  P: { name: '폰', desc: '' },
};

const RESULT_TEXT = {
  [OUTCOME.MOUNT_DESTROYED_LOSE]: ['패배', '당신이 탄 말이 부서졌습니다.', 'lose'],
  [OUTCOME.MOUNT_DESTROYED_WIN]: ['승리', '상대가 탄 말을 부쉈습니다.', 'win'],
  [OUTCOME.CHECKMATE_LOSE]: ['패배 · 체크메이트', '킹을 더 이상 지킬 수 없습니다.', 'lose'],
  [OUTCOME.CHECKMATE_WIN]: ['승리 · 체크메이트', '상대 킹을 완전히 가두었습니다.', 'win'],
  [OUTCOME.STALEMATE]: ['무승부 · 스테일메이트', '둘 수 있는 수가 없습니다.', 'draw'],
  [OUTCOME.DRAW_MATERIAL]: ['무승부', '남은 말로는 체크메이트할 수 없습니다.', 'draw'],
  [OUTCOME.DRAW_FIFTY]: ['무승부 · 50수 규칙', '50수 동안 폰 이동도 잡기도 없었습니다.', 'draw'],
  [OUTCOME.DRAW_REPETITION]: ['무승부 · 같은 국면 3회', '같은 국면이 세 번 나왔습니다.', 'draw'],
};
const RESULT_MARK = { win: '♛', lose: '♚', draw: '½' };

const $ = (id) => document.getElementById(id);
const squareName = (r, c) => String.fromCharCode(97 + c) + (8 - r);
const clone = (id) => $(id).content.firstElementChild.cloneNode(true);

/* 말 표시 요소에 종류·색을 붙인다(빈 칸이면 지운다) */
function setPiece(el, piece) {
  if (piece) { el.dataset.type = piece.type; el.dataset.color = piece.color; }
  else { delete el.dataset.type; delete el.dataset.color; }
}

/* 숫자로 끝나는 칸 이름(일·이·삼…)에 맞는 조사 */
const josa = (rank, withBatchim, without) => ([1, 3, 6, 7, 8].includes(rank) ? withBatchim : without);

export class ChessUI {
  constructor({ onCellClick, onCellHover, onBoardLeave, onMountConfirm, onReset, onUndo, onViewPly, onNav, onReviewLive, onReviewRewind }) {
    this.gameEl = document.querySelector('.game');
    this.boardEl = $('board');
    this.alertEl = $('alert');
    this.overlayEl = $('overlay');
    this.promoEl = $('promo');
    this.shownResultAt = -1; // 결과 창을 이미 띄운 기보 길이(판 살펴보기 뒤 다시 뜨지 않게)

    // 칸 64개를 템플릿에서 한 번만 만든다
    this.cells = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = clone('tpl-cell');
        cell.classList.add((r + c) % 2 === 0 ? 'light' : 'dark');
        cell.dataset.r = r;
        cell.dataset.c = c;
        this.boardEl.append(cell);
        this.cells.push({
          r, c, el: cell,
          piece: cell.querySelector('.cell__piece'),
          ghost: cell.querySelector('.cell__ghost'),
        });
      }
    }

    const cellOf = (e) => e.target.closest('.cell');
    this.boardEl.addEventListener('click', (e) => {
      const cell = cellOf(e);
      if (cell) onCellClick(Number(cell.dataset.r), Number(cell.dataset.c));
    });
    // 마우스·펜만 미리보기(터치는 main.js 가 '한 번 누르면 미리보기'로 처리)
    this.boardEl.addEventListener('pointerover', (e) => {
      const cell = cellOf(e);
      if (cell && e.pointerType !== 'touch') onCellHover(Number(cell.dataset.r), Number(cell.dataset.c));
    });
    this.boardEl.addEventListener('pointerleave', () => onBoardLeave());

    $('mountConfirm').addEventListener('click', onMountConfirm);
    $('resetBtn').addEventListener('click', onReset);
    $('modalResetBtn').addEventListener('click', onReset);
    $('modalUndoBtn').addEventListener('click', onUndo);
    $('undoBtn').addEventListener('click', onUndo);
    $('modalCloseBtn').addEventListener('click', () => this.hideModal());

    // 기보: 수를 누르면 그 수를 둔 뒤의 판(data-ply = 그때까지 둔 수)
    $('moves').addEventListener('click', (e) => {
      const btn = e.target.closest('.moves__btn');
      if (btn && btn.dataset.ply) onViewPly(Number(btn.dataset.ply));
    });
    $('movesNav').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-nav]');
      if (btn) onNav(btn.dataset.nav);
    });
    $('reviewLive').addEventListener('click', onReviewLive);
    $('reviewRewind').addEventListener('click', onReviewRewind);
  }

  render(engine, state) {
    const { phase } = engine;
    this.gameEl.dataset.phase = phase;
    $('mountPanel').hidden = phase !== 'mount';
    $('playPanel').hidden = phase === 'mount';

    // 기보를 되짚는 중이면 판은 그때 판(state.view)을, 기보·결과는 지금 판을 쓴다
    const shown = state.view || engine;
    this.gameEl.classList.toggle('is-reviewing', !!state.view);
    this.#board(shown, state);
    if (phase === 'mount') this.#mountPanel(engine, state);
    else this.#playPanel(engine, shown, state);
    this.#alert(this.#pickAlert(engine, state));
    this.#result(engine);
  }

  /* ── 판 ── */
  #board(engine, { selected, hints, preview, mountChoice }) {
    const last = engine.lastMove;
    const playing = engine.phase === 'play';
    const danger = playing && engine.isMountedInDanger('w');
    // 체크당한 킹 — 끝난 판(체크메이트)에서도 보여 준다
    const checked = engine.phase !== 'mount' ? ['w', 'b'].filter((col) => engine.isInCheck(col)).flatMap((col) => engine.findKings(col)) : [];
    const selPiece = selected && engine.pieceAt(selected.r, selected.c);
    const at = (list, r, c) => !!list && list.some((x) => x.r === r && x.c === c);

    for (const { r, c, el, piece: pieceEl, ghost } of this.cells) {
      const piece = engine.pieceAt(r, c);
      const hint = hints.find((h) => h.r === r && h.c === c);
      const mounted = !!piece && engine.isMounted(piece);
      const isPreview = !!preview && preview.r === r && preview.c === c;
      const mine = !!piece && piece.color === 'w';

      setPiece(pieceEl, piece);
      setPiece(ghost, isPreview ? selPiece : null);

      const on = {
        selected: !!selected && selected.r === r && selected.c === c,
        valid: !!hint && hint.legal && !hint.capture,
        capture: !!hint && hint.legal && hint.capture,
        illegal: !!hint && !hint.legal,
        last: !!last && ((last.fr === r && last.fc === c) || (last.tr === r && last.tc === c)),
        'in-check': at(checked, r, c),
        mounted: mounted && mine,
        'enemy-mounted': mounted && !mine,
        danger: danger && mounted && mine,
        pickable: engine.phase === 'mount' && mine && ChessEngine.canMount(piece),
        unpickable: engine.phase === 'mount' && !!piece && !(mine && ChessEngine.canMount(piece)),
        chosen: !!mountChoice && mountChoice.r === r && mountChoice.c === c,
        preview: isPreview,
        risky: isPreview && preview.threats.length > 0,
        threat: !!preview && at(preview.threats, r, c),
      };
      for (const [name, value] of Object.entries(on)) el.classList.toggle(name, value);

      const label = [squareName(r, c)];
      if (piece) label.push(`${mine ? '백' : '흑'} ${PIECE_INFO[piece.type].name}`);
      if (mounted) label.push(mine ? '내가 탄 말' : '상대가 탄 말');
      if (on.valid || on.capture) label.push(on.capture ? '잡을 수 있음' : '갈 수 있음');
      el.setAttribute('aria-label', label.join(', '));
    }
  }

  /* ── 탑승 패널 ── */
  #mountPanel(engine, { mountChoice }) {
    const piece = mountChoice && engine.pieceAt(mountChoice.r, mountChoice.c);
    $('mountPick').classList.toggle('is-empty', !piece);
    setPiece($('mountGlyph'), piece || { type: 'N', color: 'w' });
    $('mountName').textContent = piece ? `${PIECE_INFO[piece.type].name} · ${squareName(mountChoice.r, mountChoice.c)}` : '아직 고르지 않았어요';
    $('mountDesc').textContent = piece ? PIECE_INFO[piece.type].desc : '빛나는 말 중 하나를 누르세요.';
    $('mountConfirm').disabled = !piece;
  }

  /* ── 대국 패널: 차례·탄 말·잡은 말·기보 ── */
  #playPanel(engine, shown, { aiThinking, viewPly }) {
    const playing = engine.phase === 'play';
    for (const color of ['w', 'b']) {
      const key = color.toUpperCase();
      $(`player${key}`).classList.toggle('is-turn', playing && engine.turn === color);
      const m = shown.findMounted(color);
      $(`mount${key}`).textContent = m ? `${PIECE_INFO[m.piece.type].name} · ${squareName(m.r, m.c)}` : (engine.mountedPieceIds[color] ? '부서짐' : '없음');
    }
    if (engine.phase === 'gameover') {
      // 결과 창을 닫아도 패널에 승패가 남게
      const result = (color) => (!engine.winner ? '무승부' : engine.winner === color ? '승리' : '패배');
      $('stateW').textContent = result('w');
      $('stateB').textContent = result('b');
    } else {
      $('stateW').textContent = engine.turn === 'w' ? '당신 차례' : '';
      $('stateB').textContent = engine.turn === 'b' ? (aiThinking ? '생각하는 중…' : '차례') : '';
    }

    // 잡은 말(값 큰 순)
    const taken = { w: [], b: [] };
    for (const { move } of shown.history) if (move.captured) taken[move.piece.color].push(move.captured);
    for (const color of ['w', 'b']) {
      const box = $(`captured${color.toUpperCase()}`);
      box.replaceChildren(...taken[color].sort((a, b) => b.value - a.value).map((p) => {
        const el = clone('tpl-captured');
        setPiece(el, p);
        return el;
      }));
    }

    // 기보 — 한 줄에 백·흑 한 수씩. 지금 보고 있는 수를 표시한다.
    const moves = engine.history.map((u) => u.move);
    const total = moves.length;
    const at = viewPly ?? total;
    const rows = [];
    for (let i = 0; i < total; i += 2) {
      const row = clone('tpl-move');
      row.querySelector('.moves__no').textContent = `${i / 2 + 1}.`;
      [row.querySelector('.moves__w'), row.querySelector('.moves__b')].forEach((btn, k) => {
        const move = moves[i + k];
        btn.textContent = move ? move.toString() : '';
        btn.disabled = !move;
        if (move) btn.dataset.ply = i + k + 1;
        btn.classList.toggle('is-current', !!move && i + k + 1 === at);
      });
      rows.push(row);
    }
    const list = $('moves');
    list.replaceChildren(...rows);
    const current = list.querySelector('.is-current');
    if (viewPly == null || !current) list.scrollTop = list.scrollHeight;
    else if (current.offsetTop < list.scrollTop || current.offsetTop > list.scrollTop + list.clientHeight - 24) list.scrollTop = current.offsetTop - list.clientHeight / 2;
    $('movesEmpty').hidden = total > 0;
    $('undoBtn').disabled = !total;

    // 넘기기 버튼·되짚기 막대
    $('movesNav').hidden = total === 0;
    $('movesPos').textContent = `${at} / ${total}`;
    const nav = (name) => $('movesNav').querySelector(`[data-nav="${name}"]`);
    nav('start').disabled = nav('prev').disabled = at === 0;
    nav('next').disabled = nav('end').disabled = at === total;
    $('review').hidden = viewPly == null;
    if (viewPly != null) {
      const last = shown.lastMove;
      $('reviewText').textContent = at === 0
        ? '처음 판을 보는 중이에요.'
        : `${Math.ceil(at / 2)}수째 ${last.piece.color === 'w' ? '백' : '흑'} ${last} 직후 판을 보는 중이에요.`;
    }
  }

  /* ── 경고 한 줄 — 겹치면 중요한 것 하나만 ── */
  #pickAlert(engine, state) {
    const { preview, mountChoice } = state;
    if (engine.phase === 'mount') {
      return mountChoice ? null : { level: 'info', text: '탈 말을 고르세요. 빛나는 백 말 중 하나입니다.' };
    }
    if (state.view) return { level: 'info', text: '지난 판을 보는 중이에요. 이 상태에서는 둘 수 없어요.' };
    if (engine.phase !== 'play') return null;
    if (engine.turn === 'w' && engine.isInCheck('w')) return { level: 'danger', text: '체크! 킹을 지켜야 합니다' };
    if (engine.turn === 'w' && engine.isMountedInDanger('w')) return { level: 'danger', text: '탄 말이 노려지고 있어요' };
    if (preview) {
      const rank = 8 - preview.r;
      const sq = squareName(preview.r, preview.c);
      return preview.threats.length
        ? { level: 'warn', text: `${sq}${[3, 6].includes(rank) ? '으로' : '로'} 가면 ${preview.threats.length}개가 노려요` }
        : { level: 'ok', text: `${sq}${josa(rank, '은', '는')} 안전해요` };
    }
    if (!engine.history.length) {
      const enemy = engine.findMounted('b');
      if (enemy) return { level: 'info', text: `흑은 ${PIECE_INFO[enemy.piece.type].name}(${squareName(enemy.r, enemy.c)})에 탔습니다. 저 말을 잡으면 이깁니다.` };
    }
    return null;
  }

  #alert(a) {
    this.alertEl.className = a ? `alert alert--${a.level} show` : 'alert';
    this.alertEl.textContent = a ? a.text : '';
  }

  /* ── 결과 창 ── 같은 결과는 한 번만 띄운다(판 살펴보기로 닫을 수 있게) */
  #result(engine) {
    if (engine.phase !== 'gameover') { this.shownResultAt = -1; return; }
    if (this.shownResultAt === engine.history.length) return;
    this.shownResultAt = engine.history.length;
    const [title, desc, kind] = RESULT_TEXT[engine.gameOverReason] || ['게임 종료', '', 'draw'];
    this.overlayEl.dataset.kind = kind;
    $('modalMark').textContent = RESULT_MARK[kind];
    $('modalTitle').textContent = title;
    $('modalDesc').textContent = desc;
    $('modalMeta').textContent = `${Math.ceil(engine.history.length / 2)}수 만에`;
    this.overlayEl.classList.add('show');
    $('modalResetBtn').focus();
  }

  /* 승격할 말 고르기 — 고르면 'Q'|'R'|'B'|'N', 취소하면 null */
  askPromotion() {
    return new Promise((resolve) => {
      const stop = new AbortController();
      const done = (v) => { stop.abort(); this.promoEl.classList.remove('show'); resolve(v); };
      const { signal } = stop;
      this.promoEl.querySelectorAll('.promo__btn').forEach((b) => b.addEventListener('click', () => done(b.dataset.type), { signal }));
      this.promoEl.querySelector('.promo__cancel').addEventListener('click', () => done(null), { signal });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') done(null); }, { signal });
      this.promoEl.classList.add('show');
      this.promoEl.querySelector('.promo__btn').focus();
    });
  }

  hideModal() {
    this.overlayEl.classList.remove('show');
  }
}
