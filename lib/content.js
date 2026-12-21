import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import initial from '../data/initial.json';

let connection;
function database() {
  if (!connection) {
    const db = new DatabaseSync(process.env.DATABASE_PATH || path.join(process.cwd(),'data','site.sqlite'));
    db.exec('PRAGMA busy_timeout = 5000');
    db.exec('CREATE TABLE IF NOT EXISTS site_content (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, content TEXT NOT NULL)');
    db.prepare('INSERT OR IGNORE INTO site_content VALUES (1,1,?)').run(JSON.stringify(initial));
    connection = db;
  }
  return connection;
}

export function load() {
  const row = database().prepare('SELECT revision, content FROM site_content WHERE id=1').get();
  return { revision: row.revision, content: JSON.parse(row.content) };
}

export function save(revision, content) {
  const update = database().prepare('UPDATE site_content SET content=?, revision=revision+1 WHERE id=1 AND revision=?');
  return update.run(JSON.stringify(content),revision).changes === 1;
}
