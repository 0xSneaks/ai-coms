/**
 * SOL stake server + settlement worker. Start: `npm run sol:server`.
 * With UOD_SOL_ENABLED unset this serves only 404s for /api/sol/* (credits mode).
 * Holds no private key and sends no transaction; payouts are executed by the
 * separate signer service against /internal/sol/* (docs/PAYOUT-SIGNER.md).
 */
import { createServer } from 'node:http';
import { readSolConfig } from './config';
import { openPg } from './db';
import { CoinbasePriceSource, COINBASE_PRODUCTS, DbPricePrintStore } from './coinbase';
import { HermesPriceSource, type PriceSource } from './pyth';
import { HttpSolanaRpc } from './solana';
import { SolGame } from './service';
import { createHandler } from './http';

async function main(): Promise<void> {
  const cfg = readSolConfig(process.env);
  const signerToken = process.env.UOD_SIGNER_TOKEN;
  let game: SolGame | null = null;
  let prices: PriceSource | null = null;
  if (cfg.enabled) {
    if (!signerToken || signerToken.trim() !== signerToken || signerToken.length < 32) {
      throw new Error('UOD_SIGNER_TOKEN of at least 32 characters is required to run the SOL server');
    }
    if (!cfg.databaseUrl) throw new Error('DATABASE_URL is required to run the SOL server');
    const rpc = new HttpSolanaRpc(cfg.rpcUrl);
    await rpc.assertCluster(cfg.cluster);
    const db = await openPg(cfg.databaseUrl);
    // Coinbase is the default settlement source: keyless, sampled + stored.
    // Hermes stays available behind UOD_PRICE_SOURCE=hermes.
    if (cfg.priceSource === 'coinbase') {
      const cb = new CoinbasePriceSource(new DbPricePrintStore(db), {
        sampleMs: cfg.priceSampleMs,
        onError: (e) => console.error('[uod-sol] price sample failed', e instanceof Error ? e.message : e),
      });
      // Always sample SOL-USD too: the tier USD clamp values stakes with it,
      // even when SOL is not one of the open pairs.
      const products = [...new Set([...cfg.assets.map((a) => COINBASE_PRODUCTS[a]), COINBASE_PRODUCTS.SOL])];
      cb.start(products);
      prices = cb;
    } else {
      prices = new HermesPriceSource(cfg.pythApiKey ?? '');
    }
    game = new SolGame(db, cfg, {
      rpc,
      prices,
      now: Date.now,
    });
    let ticking = false;
    const tick = async () => {
      if (ticking) return;
      ticking = true;
      try {
        await game!.sweepIntents();
        const settled = await game!.settleDue();
        if (settled.length) console.log('[uod-sol] settled', settled.join(', '));
      } catch (e) {
        console.error('[uod-sol] worker error', e instanceof Error ? e.message : e);
      } finally {
        ticking = false;
      }
    };
    setInterval(tick, 15_000);
    void tick();
    console.log(`[uod-sol] SOL stakes ON (${cfg.cluster}) assets=${cfg.assets.join(',')} treasury=${cfg.treasury}`);
  } else {
    console.log(`[uod-sol] SOL stakes OFF: ${cfg.reason}`);
  }
  const handle = createHandler({
    game,
    signerToken,
    allowedOrigins: (process.env.UOD_ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    health: {
      cluster: process.env.SOLANA_CLUSTER ?? 'devnet',
      assets: (process.env.UOD_SOL_ASSETS ?? 'BTC').split(',').map((s) => s.trim()).filter(Boolean),
      priceSource: process.env.UOD_PRICE_SOURCE ?? 'coinbase',
    },
  });
  const port = Number(process.env.PORT ?? 8787);
  createServer((req, res) => {
    void handle(req, res).then((handled) => {
      if (!handled) {
        res.writeHead(404, { 'content-type': 'application/json' });
        res.end('{"error":"not_found"}');
      }
    });
  }).listen(port, () => console.log(`[uod-sol] listening on :${port}`));
}

void main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
