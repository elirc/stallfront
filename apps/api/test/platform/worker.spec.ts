import { Module } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { openTestDatabase, type TestDatabase } from '@stallfront/testing';
import { EventConsumer, OnEvent, Outbox, type DomainEvent } from '../../src/platform/events';
import { PlatformModule } from '../../src/platform/platform.module';
import { WorkerRuntime } from '../../src/platform/worker-runtime';

const seen: DomainEvent[] = [];
let failuresLeft = 0;

@EventConsumer('probe')
class ProbeConsumer {
  @OnEvent('user.registered')
  async registered(event: DomainEvent<'user.registered'>) {
    if (failuresLeft > 0) {
      failuresLeft -= 1;
      throw new Error('try again');
    }
    seen.push(event);
  }
}

@Module({ imports: [PlatformModule], providers: [ProbeConsumer, WorkerRuntime] })
class ProbeWorkerModule {}

async function until(done: () => boolean, ms = 10_000) {
  const deadline = Date.now() + ms;
  while (!done()) {
    if (Date.now() > deadline) throw new Error('timed out waiting for the worker');
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

describe('outbox relay', () => {
  let db: TestDatabase;
  let worker: TestingModule;
  const outbox = new Outbox();
  const userId = '0197a5b0-0000-7000-8000-000000000001';

  beforeAll(async () => {
    db = await openTestDatabase();
    worker = await Test.createTestingModule({ imports: [ProbeWorkerModule] }).compile();
    await worker.init();
  });
  beforeEach(async () => {
    await db.reset();
    seen.length = 0;
  });
  afterAll(async () => {
    await worker.close();
    await db.close();
  });

  it('delivers an event once its transaction commits', async () => {
    await db.prisma.$transaction((tx) => outbox.publish(tx, 'user.registered', { userId }));
    await until(() => seen.length === 1);
    expect(seen[0]).toMatchObject({ type: 'user.registered', payload: { userId } });
  });

  it('never delivers an event whose transaction rolled back', async () => {
    const work = db.prisma.$transaction(async (tx) => {
      await outbox.publish(tx, 'user.registered', { userId });
      throw new Error('changed my mind');
    });
    await expect(work).rejects.toThrow('changed my mind');
    expect(await db.prisma.outboxEvent.count()).toBe(0);
  });

  it('retries a consumer that fails', async () => {
    failuresLeft = 1;
    await db.prisma.$transaction((tx) => outbox.publish(tx, 'user.registered', { userId }));
    await until(() => seen.length === 1);
    expect(failuresLeft).toBe(0);
  });
});
