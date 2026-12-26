#!/usr/bin/env node
// 대표 카드의 "업데이트" 날짜를 각 저장소의 마지막 커밋 시각으로 다시 채운다.
// 사용법: node scripts/project-dates.mjs  (이 저장소 루트에서)
// 카드의 data-repo 는 "저장소 폴더 이름" 또는 "폴더:경로"(그 경로의 마지막 커밋). 저장소는 이 저장소와 같은 상위 폴더에 있다고 본다.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const file = resolve('index.html');
const parent = resolve('..');
let html = readFileSync(file, 'utf8');
const pad = (n) => String(n).padStart(2, '0');
// 서울 시각으로 "2026.12.20 15:13"
const label = (iso) => {
  const k = new Date(new Date(iso).getTime() + 9 * 3600e3);
  return `${k.getUTCFullYear()}.${pad(k.getUTCMonth() + 1)}.${pad(k.getUTCDate())} ${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}`;
};

let n = 0;
html = html.replace(/(<a class="project"[^>]*data-repo="([^"]+)"[^>]*data-updated=")([^"]*)("[\s\S]*?<time class="project__time" datetime=")([^"]*)(">)([^<]*)(<\/time>)/g,
  (all, a, repo, _old, b, _dt, c, _txt, d) => {
    const [dir, path] = repo.split(':');
    const args = ['-C', resolve(parent, dir), 'log', '-1', '--format=%cI'];
    if (path) args.push('--', path);
    let iso;
    try { iso = execFileSync('git', args, { encoding: 'utf8' }).trim(); } catch { iso = ''; }
    if (!iso) { console.warn('건너뜀(저장소 없음):', repo); return all; }
    n++;
    console.log(repo.padEnd(34), label(iso));
    return `${a}${iso}${b}${iso}${c}${label(iso)}${d}`;
  });
writeFileSync(file, html);
console.log(`${n}개 카드 날짜를 채웠습니다.`);
