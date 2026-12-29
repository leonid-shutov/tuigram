const { BaseSqliteStorage, BaseSqliteStorageDriver } = npm['@mtcute/node'];

// node:sqlite's database with the two things mtcute expects of better-sqlite3's: `transaction`, and
// a second `close` that does nothing, as mtcute closes it twice when the process ends.
class Database extends node.sqlite.DatabaseSync {
  /** @param {(...args: any[]) => any} fn @returns {(...args: any[]) => any} */
  transaction(fn) {
    return (...args) => {
      this.exec('begin');
      try {
        const result = fn(...args);
        this.exec('commit');
        return result;
      } catch (error) {
        // Some errors, like a full disk, have sqlite roll back by itself.
        if (this.isTransaction) this.exec('rollback');
        throw error;
      }
    };
  }

  close() {
    if (this.isOpen) super.close();
  }
}

class Driver extends BaseSqliteStorageDriver {
  // eslint-disable-next-line class-methods-use-this -- mtcute calls it on the driver
  _createDatabase() {
    // The timeout is better-sqlite3's: how long to wait for a second tuigram on the same session.
    /** @type {any} -- mtcute's type lets a statement take any value, node:sqlite's does not */
    const db = new Database(config.paths.session, { timeout: 5000 });
    db.exec('pragma journal_mode = wal');
    return db;
  }
}

// mtcute's own storage is better-sqlite3, a native addon its install script downloads, and npm 12
// and mise don't run install scripts unless told to: tuigram installed fine and died at its first
// start. Node's built-in sqlite has nothing to install, and the file is the same either way.
/** @type {AccountSelf['openStorage']} */
() => new BaseSqliteStorage(new Driver());
