// Prisma returns BigInt columns (e.g. Organization.storageUsed) as BigInt,
// which JSON.stringify cannot serialize: API responses, Temporal payloads and
// MCP auth would throw. Exact values become numbers, larger ones strings so
// they are never rounded.
(BigInt.prototype as any).toJSON = function () {
  const value = Number(this);
  return Number.isSafeInteger(value) ? value : this.toString();
};
import { initializeSentry } from '@gitroom/nestjs-libraries/sentry/initialize.sentry';
initializeSentry('orchestrator', true);
import 'source-map-support/register';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
dayjs.extend(utc);

import { NestFactory } from '@nestjs/core';
import { AppModule } from '@gitroom/orchestrator/app.module';
import * as dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  const port = process.env.ORCHESTRATOR_PORT || 3002;
  await app.listen(port, process.env.BACKEND_HOST || '0.0.0.0');
  console.log(`Orchestrator health check listening on port ${port}`);
}


bootstrap();
