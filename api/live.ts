import type { IncomingMessage, ServerResponse } from 'node:http';
import { getLivePowerData } from '../lib/solarmanLive';

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');

  const payload = await getLivePowerData();
  res.statusCode = 200;
  res.end(JSON.stringify(payload));
}
