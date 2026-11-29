/**
 * SOL pool mode for the market screen (feature-flagged: VITE_SOL_ENABLED=true).
 * Demo (play-credits) stays the default and is always one tap away.
 *
 * Flow: pick side + stake → confirm sheet (payout preview, fee, rules, 18+,
 * "Not financial advice.") → server builds the exact transfer → Cherry wallet
 * shows it with our label → signature → server verifies the FINALIZED tx →
 * stake enters the pool. Settlement proof (Coinbase lock/settle prints,
 * outcome, payout/refund tx) is shown in History.
 */
import type { Asset } from '../config/pairs';
import { PAIRS } from '../config/pairs';
import { signAndSendServerTx } from '../cherry';
import { endgamePhase } from '../engine/windows';
import { renderStakeFloats } from '../ui/market';
import { solApi, SolApiError, type History, type RoundView, type SolPublicConfig } from './api';
import { fmtSol, poolPercents, previewPayout, shortWallet, solToLamports } from './preview';

type Mode = 'demo' | 'sol';
const STAKES = ['0.01', '0.05', '0.1', '0.25', '0.5', '1'];
const AGE_KEY = 'uod.sol.age18';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function fmtPrint(p: { price: string; expo: number } | null, decimals: number): string {
  if (!p) return '—';
  const v = Number(p.price) * 10 ** p.expo;
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}
function mmss(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function explorer(sig: string, cluster: string): string {
  return `https://solscan.io/tx/${sig}${cluster === 'devnet' ? '?cluster=devnet' : ''}`;
}

export function mountSol(opts: { getAsset: () => Asset; onMode: (m: Mode) => void; toast: (msg: string) => void }): void {
  const market = document.getElementById('view-market');
  const tickets = document.getElementById('tickets');
  if (!market || !tickets) return;

  let mode: Mode = 'demo';
  let cfg: SolPublicConfig | null = null;
  let view: RoundView | null = null;
  let hist: History | null = null;
  let stake = solToLamports('0.05')!;
  let busy = false;
  let lastFetch = 0;

  const sw = el('div', 'mode-switch', `<button type="button" data-mode="demo" class="is-on">Demo · free</button><button type="button" data-mode="sol">SOL pool</button>`);
  market.insertBefore(sw, document.querySelector('.also-rail-wrap'));
  const panel = el('section', 'sol-panel');
  panel.hidden = true;
  panel.innerHTML = `
    <div class="sol-round">
      <svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="ring-bg"/><circle cx="22" cy="22" r="19" class="ring-fg" id="sol-ring"/></svg>
      <div class="sol-round-text"><div class="sol-phase" id="sol-phase">—</div><div class="sol-clock" id="sol-clock">--:--</div></div>
      <div class="sol-beat"><div class="sol-k">Price to beat</div><div class="sol-v" id="sol-beat">set at lock</div></div>
    </div>
    <div class="pool-legend"><span class="up" id="pool-up-l">Up 0 SOL</span><span id="pool-players">0 players</span><span class="down" id="pool-down-l">Down 0 SOL</span></div>
    <div class="tickets sol-stakes" id="sol-stakes"></div>
    <div class="action-row">
      <div class="action"><button class="bet-btn up" id="sol-up" type="button">Up · 50%</button><div class="mult" id="sol-up-m">—</div></div>
      <div class="action"><button class="bet-btn down" id="sol-down" type="button">Down · 50%</button><div class="mult" id="sol-down-m">—</div></div>
    </div>
    <div class="sol-mine" id="sol-mine" hidden></div>
    <details class="sol-hist"><summary>History &amp; settlement proof</summary><div id="sol-hist"></div></details>
    <p class="disclaimer" id="sol-disc">Real SOL · parimutuel pool · 18+ · Not financial advice.</p>`;
  market.insertBefore(panel, tickets);

  const sheet = el('div', 'sol-sheet');
  sheet.hidden = true;
  document.getElementById('app')!.appendChild(sheet);

  const $ = (id: string) => document.getElementById(id)!;
  const creditsEls = () => [tickets, document.querySelector<HTMLElement>('#view-market > .action-row'), document.querySelector<HTMLElement>('#view-market > .disclaimer'), document.querySelector<HTMLElement>('.econ-bar')];

  function setMode(m: Mode): void {
    mode = m;
    sw.querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b.dataset.mode === m));
    panel.hidden = m !== 'sol';
    // SOL pool strike is the Coinbase print at lock (shown in the panel); hide the demo's open-mark "TO BEAT" and rails to avoid two different targets.
    market!.classList.toggle('sol-mode', m === 'sol');
    for (const e of creditsEls()) if (e) e.hidden = m === 'sol';
    opts.onMode(m);
    if (m === 'sol') void refresh(true);
  }
  sw.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (b?.dataset.mode) setMode(b.dataset.mode as Mode);
  });

  function renderStakes(): void {
    const box = $('sol-stakes');
    box.innerHTML = '';
    if (!cfg) return;
    const min = BigInt(cfg.minBetLamports), max = BigInt(cfg.maxBetLamports);
    for (const s of STAKES) {
      const l = solToLamports(s)!;
      if (l < min || l > max) continue;
      const b = el('button', `ticket${l === stake ? ' is-on' : ''}`, `${s}`);
      b.type = 'button';
      b.addEventListener('click', () => {
        stake = l;
        renderStakes();
        paint();
      });
      box.appendChild(b);
    }
  }

  async function refresh(force = false): Promise<void> {
    if (mode !== 'sol') return;
    const now = Date.now();
    if (!force && now - lastFetch < 4000) return;
    lastFetch = now;
    try {
      if (!cfg) {
        cfg = await solApi.config();
        const min = BigInt(cfg.minBetLamports);
        if (stake < min) stake = min;
        renderStakes();
      }
      const asset = opts.getAsset();
      if (!cfg.assets.includes(asset)) {
        view = null;
        $('sol-phase').textContent = `${asset} pool not open yet`;
        return;
      }
      view = await solApi.round(asset);
      hist = await solApi.me().catch(() => hist);
      paint();
    } catch (e) {
      $('sol-phase').textContent = e instanceof SolApiError && e.status === 401 ? 'Open inside Cherry to use the SOL pool' : 'SOL pool unavailable';
    }
  }

  function paint(): void {
    if (!cfg || !view) return;
    const c = view.current;
    const now = Date.now() + (view.nowMs - lastFetch); // server-aligned clock
    const betting = now < c.lockMs - cfg.lockGuardSec * 1000;
    const target = now < c.lockMs ? c.lockMs : c.endMs;
    const span = now < c.lockMs ? c.lockMs - c.startMs : c.endMs - c.lockMs;
    $('sol-phase').textContent = betting ? 'Betting closes in' : now < c.lockMs ? 'Closing…' : now < c.endMs ? 'Locked · settles in' : 'Settling';
    $('sol-clock').textContent = mmss(target - now);
    const ring = $('sol-ring') as unknown as SVGCircleElement;
    const C = 2 * Math.PI * 19;
    ring.style.strokeDasharray = `${C}`;
    ring.style.strokeDashoffset = `${C * (1 - Math.max(0, Math.min(1, (target - now) / span)))}`;
    const dec = PAIRS[opts.getAsset()].decimals;
    $('sol-beat').textContent = c.lockPrice ? fmtPrint(c.lockPrice, dec) : 'set at lock (Coinbase)';
    const up = BigInt(c.upLamports), down = BigInt(c.downLamports);
    $('pool-up-l').textContent = `Up ${fmtSol(up)}`;
    $('pool-down-l').textContent = `Down ${fmtSol(down)}`;
    $('pool-players').textContent = `${c.players} player${c.players === 1 ? '' : 's'}`;
    // The bet buttons ARE the pool bar (spec 5g): live pool share in the
    // button, live pool multiplier under it — both from the real pool.
    const pcts = poolPercents(up, down);
    for (const side of ['up', 'down'] as const) {
      const bps = side === 'up' ? c.upMultBps : c.downMultBps;
      $(`sol-${side}-m`).textContent = bps != null && bps > 0 ? `×${(bps / 10_000).toFixed(2)} if you win` : 'needs the other side';
      const btn = $(`sol-${side}`) as HTMLButtonElement;
      btn.disabled = !betting || !!c.mine || busy;
      btn.textContent = `${side === 'up' ? 'Up' : 'Down'} · ${side === 'up' ? pcts.upPct : pcts.downPct}%`;
    }
    // ENDGAME zoom from the SERVER round clock (presentation only).
    const eg = endgamePhase(c.endMs - now);
    if (eg.phase === 'none') delete market!.dataset.endgame;
    else market!.dataset.endgame = eg.phase;
    // Other players' stakes float over the chart — the server's real bets
    // (newest first), wallet truncated (no profile names server-side).
    renderStakeFloats($('win-stream'), c.recentStakes.map((s) => ({
      side: s.side,
      label: `${s.side === 'up' ? '▲' : '▼'} ${fmtSol(s.lamports)} · ${shortWallet(s.wallet)}`,
    })));
    const mine = $('sol-mine');
    mine.hidden = !c.mine;
    if (c.mine) mine.innerHTML = `Your stake: <strong class="${c.mine.side}">${c.mine.side.toUpperCase()}</strong> ${fmtSol(c.mine.lamports)} · one stake per window`;
    renderHistory();
  }

  function renderHistory(): void {
    if (!cfg || !view) return;
    const p = view.previous;
    const dec = PAIRS[opts.getAsset()].decimals;
    const proof = `<div class="proof"><div>Last window <code>${esc(p.roundId)}</code></div>
      <div>Lock ${fmtPrint(p.lockPrice, dec)} → Close ${fmtPrint(p.settlePrice, dec)} · <strong>${esc(p.outcome ?? p.phase)}</strong>${p.reason && p.reason !== 'settled' ? ` (${esc(p.reason)})` : ''}</div>
      <div class="muted">Prices: Coinbase Exchange prints, sampled and stored at lock and close (spread-gated). Rules: fee ${(cfg.feeBps / 100).toFixed(2)}% of the pool${cfg.winnerNeverLoses ? ' (never more than the losing side)' : ''}; tie → ${cfg.tiePolicy}; fewer than ${cfg.minPlayers} players or a one-sided pool → full refund; missing or wide-spread price → full refund.</div></div>`;
    const rows = (hist?.bets ?? []).map((b) => {
      const job = hist!.jobs.find((j) => j.intent_id === b.id);
      const res = job ? `${job.kind} ${fmtSol(job.lamports)} · ${job.status}${job.signature ? ` · <a href="${explorer(job.signature, cfg!.cluster)}" target="_blank" rel="noopener">tx</a>` : ''}` : b.status === 'open' ? 'open' : b.outcome === b.side ? 'won' : 'lost';
      return `<li><span class="${b.side}">${b.side.toUpperCase()}</span> ${fmtSol(b.lamports)} · <code>${esc(b.round_id)}</code> · ${res} · <a href="${explorer(b.signature, cfg!.cluster)}" target="_blank" rel="noopener">stake tx</a></li>`;
    });
    const extra = (hist?.jobs ?? []).filter((j) => j.id.startsWith('refund:') && !(hist?.bets ?? []).some((b) => b.id === j.intent_id))
      .map((j) => `<li>refund ${fmtSol(j.lamports)} (${esc(j.reason)}) · ${j.status}</li>`);
    $('sol-hist').innerHTML = proof + `<ul>${[...rows, ...extra].join('') || '<li class="muted">No SOL stakes yet</li>'}</ul>`;
  }

  function openSheet(side: 'up' | 'down'): void {
    if (!cfg || !view) return;
    const c = view.current;
    const up = BigInt(c.upLamports), down = BigInt(c.downLamports);
    const p = previewPayout({ stake, side, upPool: up, downPool: down, feeBps: cfg.feeBps, winnerNeverLoses: cfg.winnerNeverLoses });
    const asset = opts.getAsset();
    const ageOk = localStorage.getItem(AGE_KEY) === '1';
    const usdCents = (c: string) => `$${(Number(BigInt(c)) / 100).toFixed(2)}`;
    const tierRow = BigInt(cfg.tierUsdTxCapCents) > 0n || BigInt(cfg.tierUsdDailyCapCents) > 0n
      ? `<dt>Listing tier limit</dt><dd>${usdCents(cfg.tierUsdTxCapCents)} per stake · ${usdCents(cfg.tierUsdDailyCapCents)} per wallet/day (unverified tier, valued at the live SOL price)</dd>`
      : '';
    sheet.innerHTML = `<div class="sheet-card" role="dialog" aria-modal="true" aria-label="Confirm stake">
      <h3>${esc(PAIRS[asset].symbol)} ${side === 'up' ? 'Up' : 'Down'} · ${fmtSol(stake)}</h3>
      <dl>
        <dt>You pay</dt><dd>${fmtSol(stake, 9)} + network fee</dd>
        <dt>Pool now</dt><dd>Up ${fmtSol(up)} · Down ${fmtSol(down)}</dd>
        <dt>If ${side} wins (pool as of now)</dt><dd>${p === null ? 'refund unless the other side gets a stake' : `≈ ${fmtSol(p)}`}</dd>
        <dt>Fee</dt><dd>${(cfg.feeBps / 100).toFixed(2)}% of the pool, only when a window settles</dd>
        ${tierRow}
        <dt>Window</dt><dd>bets close ${new Date(c.lockMs).toLocaleTimeString()} · settles ${new Date(c.endMs).toLocaleTimeString()}</dd>
      </dl>
      <p class="muted">Estimate only: the pool changes until lock. Refunded in full if the price feed is stale, fewer than ${cfg.minPlayers} players join, nobody takes the other side${cfg.tiePolicy === 'refund' ? ', or the price closes flat' : ''}. Your Cherry wallet shows the exact amount before you sign. Not financial advice.</p>
      <label class="age"><input type="checkbox" id="sol-age" ${ageOk ? 'checked' : ''}/> I am 18+ and allowed to play where I am.</label>
      <div class="sheet-actions"><button type="button" class="ghost" id="sol-cancel">Cancel</button><button type="button" class="bet-btn ${side}" id="sol-go">Stake ${fmtSol(stake, 3)}</button></div>
    </div>`;
    sheet.hidden = false;
    $('sol-cancel').addEventListener('click', () => (sheet.hidden = true));
    $('sol-go').addEventListener('click', () => {
      if (!($('sol-age') as HTMLInputElement).checked) {
        opts.toast('Confirm you are 18+ first.');
        return;
      }
      localStorage.setItem(AGE_KEY, '1');
      sheet.hidden = true;
      void place(side);
    });
  }

  async function place(side: 'up' | 'down'): Promise<void> {
    if (busy) return;
    busy = true;
    paint();
    try {
      const intent = await solApi.intent(opts.getAsset(), side, stake);
      opts.toast(`Approve ${fmtSol(intent.lamports)} in your Cherry wallet`);
      const sig = await signAndSendServerTx(intent.transaction, intent.label);
      opts.toast('Sent — waiting for finality (~15s)…');
      for (let i = 0; ; i++) {
        try {
          const r = await solApi.confirm(intent.intentId, sig);
          if (r.status === 'accepted') opts.toast(`You're in: ${side.toUpperCase()} ${fmtSol(intent.lamports)}`);
          else if (r.status === 'refund_queued') opts.toast(`Could not enter this window (${r.reason}); ${fmtSol(r.lamports ?? intent.lamports)} will be refunded`);
          else opts.toast(`Payment not accepted (${r.reason})`);
          break;
        } catch (e) {
          if (e instanceof SolApiError && e.status === 202 && i < 24) {
            await new Promise((res) => setTimeout(res, 2500));
            continue;
          }
          throw e;
        }
      }
    } catch (e) {
      const err = e as { code?: string; policyCode?: string; message?: string };
      if (err.code === 'USER_REJECTED') opts.toast('Cancelled');
      else if (err.code === 'POLICY_DENIED' && err.policyCode === 'TX_LIMIT') opts.toast('Above this app’s per-transaction limit — pick a smaller stake');
      else if (err.code === 'POLICY_DENIED' && err.policyCode === 'DAILY_LIMIT') opts.toast('Daily limit reached, try again tomorrow');
      else opts.toast(err.message ?? 'Stake failed. If your wallet was charged, it is reconciled automatically by its reference.');
    } finally {
      busy = false;
      await refresh(true);
    }
  }

  $('sol-up').addEventListener('click', () => openSheet('up'));
  $('sol-down').addEventListener('click', () => openSheet('down'));
  setInterval(() => {
    if (mode !== 'sol') return;
    paint();
    void refresh();
  }, 1000);
  setMode('demo');
}
