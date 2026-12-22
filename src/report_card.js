/**
 * report_card.js — 《저승창구 49번》 v0.2 Viral Shareable PNG Card Generator (720×960)
 * Styled as an authentic Hanji clipboard settlement report (zero legacy dark-gold RPG chrome).
 */

import { BAIL_TARGET, PALETTE } from './data.js';
import { getAccuracy, getBailProgress, getEndingInfo } from './engine.js';

const FONT_SANS = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const FONT_SERIF = '"AppleMyungjo", "Batang", "Noto Serif KR", Georgia, serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx, txt, maxW, maxLines = 3) {
  const words = String(txt || '').split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = t;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

export function generateReportCardDataUrl(state, isMidPreview = false) {
  const W = 720;
  const H = 960;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Outer pine clipboard frame
  ctx.fillStyle = PALETTE.desk;
  ctx.fillRect(0, 0, W, H);

  // Subtle top clip bar
  roundRect(ctx, W / 2 - 96, 12, 192, 34, 6);
  ctx.fillStyle = PALETTE.woodBorder;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Hanji paper sheet
  const pad = 32;
  roundRect(ctx, pad, pad + 6, W - pad * 2, H - pad * 2 - 6, 8);
  const bgGrad = ctx.createLinearGradient(0, pad, 0, H - pad);
  bgGrad.addColorStop(0, PALETTE.hanjiLight);
  bgGrad.addColorStop(0.5, PALETTE.hanji);
  bgGrad.addColorStop(1, PALETTE.hanjiShade);
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Inner traditional ink double border
  roundRect(ctx, pad + 16, pad + 22, W - (pad + 16) * 2, H - (pad + 16) * 2 - 10, 4);
  ctx.strokeStyle = PALETTE.woodBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  const acc = getAccuracy(state);
  const bp = getBailProgress(state);
  const endInfo = isMidPreview
    ? {
      id: 'mid',
      grade: acc >= 90 ? 'S' : (acc >= 75 ? 'A' : (acc >= 60 ? 'B' : 'C')),
      badge: `${state.day}일차 근무 중 · 보석금 ${Math.round(bp.ratio * 100)}%`,
      title: state.mistakes.length > 0 ? '수습 차사 중간 시말서' : '무결점 중간 보고서',
      col: state.mistakes.length > 0 ? PALETTE.sealRed : PALETTE.jade,
    }
    : getEndingInfo(state.ending || (state.trust <= 0 ? 'fired' : 'permanent'));

  // Header rules (clean Hanji bureaucracy style)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.woodBorder;
  ctx.font = `800 20px ${FONT_SERIF}`;
  ctx.fillText('삼도천 출입국 관리사무소 · 제49번 창구', W / 2, 102);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `900 42px ${FONT_SERIF}`;
  ctx.fillText(
    isMidPreview ? '중간 근무 평가서' : (endInfo.id === 'fired' ? '오판 시말서 · 파면장' : '염라국 귀환 정산서'),
    W / 2,
    152,
  );

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(76, 188);
  ctx.lineTo(W - 76, 188);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(76, 195);
  ctx.lineTo(W - 76, 195);
  ctx.stroke();

  // Official Grade Ink Seal
  ctx.save();
  ctx.translate(W / 2, 290);
  ctx.rotate(-0.08);
  ctx.fillStyle = 'rgba(248, 242, 228, 0.72)';
  ctx.strokeStyle = endInfo.col;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 60, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = endInfo.col;
  ctx.font = `900 72px ${FONT_SERIF}`;
  ctx.fillText(endInfo.grade, 0, 4);
  ctx.restore();

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `900 32px ${FONT_SERIF}`;
  ctx.fillText(endInfo.title, W / 2, 396);
  ctx.fillStyle = PALETTE.woodBorder;
  ctx.font = `800 18px ${FONT_SANS}`;
  const titleBadge = state?.metaBonuses?.title ? ` · 칭호 [${state.metaBonuses.title}]` : '';
  ctx.fillText(`${endInfo.badge}${titleBadge}`, W / 2, 432);

  // Bail progress bar on parchment
  const barX = 76;
  const barY = 468;
  const barW = W - 152;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 18px ${FONT_SERIF}`;
  ctx.fillText('이승 귀환 보석금', barX, barY);
  ctx.textAlign = 'right';
  ctx.fillStyle = bp.met ? PALETTE.jade : PALETTE.sealRed;
  ctx.font = `900 18px ${FONT_SANS}`;
  ctx.fillText(`${state.nyang.toLocaleString()} / ${(bp.target || BAIL_TARGET).toLocaleString()}냥 (${Math.round(bp.ratio * 100)}%)`, barX + barW, barY);

  roundRect(ctx, barX, barY + 18, barW, 20, 4);
  ctx.fillStyle = PALETTE.hanjiShade;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const fillW = Math.max(8, Math.round((barW - 4) * bp.ratio));
  roundRect(ctx, barX + 2, barY + 20, fillW, 16, 2);
  ctx.fillStyle = bp.met ? PALETTE.jade : PALETTE.brass;
  ctx.fill();

  // 2x2 Stats Grid
  const stats = [
    { label: '근무 일수', val: `${state.day}일차` },
    { label: '판정 정확도', val: `${acc}% (${state.totalCorrect}/${state.totalJudged})` },
    { label: '감식 / 최고 연속', val: `${state.scanVerifiedCount || 0}건 / ${state.bestStreak || 0}연속` },
    { label: '뇌물 / 적발', val: `${state.bribesAccepted}회 / ${state.bribesCaught}회` },
  ];
  const gx0 = 76;
  const gy0 = 532;
  const gw = (W - 176) / 2;
  const gh = 100;
  stats.forEach((st, i) => {
    const cx = gx0 + (i % 2) * (gw + 24);
    const cy = gy0 + Math.floor(i / 2) * (gh + 16);
    roundRect(ctx, cx, cy, gw, gh, 6);
    ctx.fillStyle = PALETTE.hanjiLight;
    ctx.fill();
    ctx.strokeStyle = PALETTE.woodBorder;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.woodBorder;
    ctx.font = `800 17px ${FONT_SERIF}`;
    ctx.fillText(st.label, cx + gw / 2, cy + 32);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `900 28px ${FONT_SANS}`;
    ctx.fillText(st.val, cx + gw / 2, cy + 70);
  });

  // Worst Mistake / Highlight Box
  const highlightTitle = state.mistakes.length > 0 ? '가장 치명적인 오판 / 비리 기록' : '대표 악귀 · 오발송 적발 기록';
  const highlightBody = state.mistakes.length > 0
    ? `[${state.mistakes[0].day}일차] ${state.mistakes[0].note}`
    : (state.caughtHighlights.length > 0
      ? `[${state.caughtHighlights[0].day}일차] ${state.caughtHighlights[0].name} — ${state.caughtHighlights[0].tag}`
      : '단 한 건의 오판도 없는 무결점 근무 기록!');

  roundRect(ctx, 76, 764, W - 152, 108, 6);
  ctx.fillStyle = PALETTE.hanjiLight;
  ctx.fill();
  ctx.strokeStyle = state.mistakes.length > 0 ? PALETTE.sealRed : PALETTE.jade;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = state.mistakes.length > 0 ? PALETTE.sealRed : PALETTE.jade;
  ctx.font = `900 18px ${FONT_SERIF}`;
  ctx.fillText(highlightTitle, W / 2, 792);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 20px ${FONT_SANS}`;
  const hLines = wrapLines(ctx, highlightBody, W - 196, 2);
  hLines.forEach((ln, idx) => ctx.fillText(ln, W / 2, 826 + idx * 27));

  // Bottom Yama Seal Stamp
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.woodBorder;
  ctx.font = `700 17px ${FONT_SERIF}`;
  ctx.fillText('《저승창구 49번》 · 염라국 공식 발급', 78, 898);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.sealRed;
  ctx.font = `900 21px ${FONT_SERIF}`;
  ctx.fillText('[염라대왕 직인 印]', W - 78, 898);

  return c.toDataURL('image/png');
}
