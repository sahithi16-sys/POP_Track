import net from 'node:net';

/**
 * Find the first TCP port >= startPort that is free to bind.
 * @param {number} startPort
 * @param {number} maxAttempts how many ports to try (startPort, startPort+1, …)
 * @returns {Promise<number>}
 */
export function findFreePort(startPort, maxAttempts = 40) {
  return new Promise((resolve, reject) => {
    const begin = Number(startPort);
    if (!Number.isFinite(begin) || begin < 1) {
      reject(new Error('Invalid start port'));
      return;
    }

    const tryBind = (port, attemptsLeft) => {
      if (attemptsLeft <= 0) {
        reject(
          new Error(`No free TCP port found in range ${begin}–${begin + maxAttempts - 1}`)
        );
        return;
      }

      const probe = net.createServer();
      probe.unref();

      probe.once('error', (err) => {
        probe.close();
        if (err.code === 'EADDRINUSE') {
          tryBind(port + 1, attemptsLeft - 1);
        } else {
          reject(err);
        }
      });

      probe.listen(port, () => {
        const addr = probe.address();
        const chosen = typeof addr === 'object' && addr ? addr.port : port;
        probe.close(() => resolve(chosen));
      });
    };

    tryBind(begin, maxAttempts);
  });
}
