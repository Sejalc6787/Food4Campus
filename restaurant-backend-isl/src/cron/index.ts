import { scheduleOrderAutoCancel } from './order.cron.js';

export const initCrons = () => {
  scheduleOrderAutoCancel();
};
