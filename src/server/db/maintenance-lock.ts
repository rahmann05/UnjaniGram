let maintenanceQueue: Promise<unknown> = Promise.resolve();

// Process-wide FIFO mutex so seed, benchmark (drop/restore indexes), and collection inspection never race.
export function withDbMaintenanceLock<T>(task: () => Promise<T>): Promise<T> {
  const next = maintenanceQueue.then(task, task);
  maintenanceQueue = next.catch(() => undefined);
  return next;
}
