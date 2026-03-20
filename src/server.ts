import { initTRPC } from '@trpc/server';
import { fastifyTRPCPlugin } from '@trpc/server/adapters/fastify';
import Fastify from 'fastify';

const t = initTRPC.create();

const appRouter = t.router({
  greet: t.procedure.query(() => {
    // This will throw a TypeError from the JS engine because global is frozen.
    // The error's constructor comes from the VM realm, so
    // `error instanceof Error` is false in tRPC's error handler.
    (global as any).foo = 'bar';
    return 'hello';
  }),
});

export type AppRouter = typeof appRouter;

const server = Fastify();

server.register(fastifyTRPCPlugin, {
  prefix: '/trpc',
  trpcOptions: { router: appRouter },
});

server.listen({ port: 3000 }).then(() => {
  console.log(`Server listening at http://localhost:3000`);
  console.log(`Try:
> curl http://localhost:3000/trpc/greet`);
});
