import cron from 'node-cron';
import { prisma } from '../config/database.js';
import { log } from '../shared/index.js';
import { getIO } from '../socket.js';

export const scheduleOrderAutoCancel = () => {
  const enabled = process.env['ORDER_AUTO_CANCEL_ENABLED'] === 'true';
  const windowMinutes = Number(process.env['ORDER_AUTO_CANCEL_MINUTES'] ?? 120);

  if (!enabled) {
    log.info('Order auto-cancellation is disabled. Set ORDER_AUTO_CANCEL_ENABLED=true to enable it.');
    return;
  }

  // Run every 5 minutes when explicitly enabled.
  cron.schedule('*/5 * * * *', async () => {
    try {
      const staleBefore = new Date(Date.now() - windowMinutes * 60 * 1000);

      const staleOrders = await prisma.order.findMany({
        where: {
          status: 'PENDING',
          createdAt: {
            lt: staleBefore,
          },
        },
      });

      if (staleOrders.length === 0) return;

      log.info(`Found ${staleOrders.length} stale pending orders older than ${windowMinutes} minutes. Auto-cancelling...`);

      for (const order of staleOrders) {
        await prisma.$transaction(async (tx) => {
          await tx.order.update({
            where: { id: order.id },
            data: {
              status: 'CANCELLED',
              cancellationReason: 'Auto-cancelled due to restaurant inactivity',
              cancelledAt: new Date(),
            },
          });

          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: 'CANCELLED',
              note: 'Auto-cancelled due to restaurant inactivity',
              createdBy: 'SYSTEM',
            },
          });
        });

        // Notify user via Socket.io
        try {
          const io = getIO();
          io.to(order.userId).emit('orderStatusUpdated', { orderId: order.id, status: 'CANCELLED' });
        } catch (e) {
          log.warn(`Could not emit socket event for auto-canceled order ${order.id}`);
        }
      }

      log.info(`Successfully auto-cancelled ${staleOrders.length} orders.`);
    } catch (error) {
      log.error('Error running order auto-cancellation cron', error);
    }
  });
};
