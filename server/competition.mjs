import { randomInt } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import api from './game-api.mjs';

function openDatabase(root) {
  const configured = process.env.PIRATE_DATABASE;
  const file = configured === ':memory:' ? configured : resolve(root,configured || 'data/competition.sqlite');
  if (file !== ':memory:') mkdirSync(dirname(file),{recursive:true});

  const database = new DatabaseSync(file);
  database.exec('PRAGMA foreign_keys = ON');
  database.exec('PRAGMA busy_timeout = 5000');
  database.exec('CREATE TABLE IF NOT EXISTS applied_migrations (name TEXT PRIMARY KEY)');

  const migrations = join(root,'drizzle');
  const { entries } = JSON.parse(readFileSync(join(migrations,'meta','_journal.json'),'utf8'));
  const applied = database.prepare('SELECT name FROM applied_migrations WHERE name = ?');
  const record = database.prepare('INSERT INTO applied_migrations (name) VALUES (?)');
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const { tag } of entries) {
      if (applied.get(tag)) continue;
      database.exec(readFileSync(join(migrations,tag + '.sql'),'utf8'));
      record.run(tag);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    database.close();
    throw error;
  }

  return database;
}

function createAdmin() {
  const configured = process.env.ADMIN_PIN?.trim();
  const pin = configured || String(randomInt(1_000_000)).padStart(6,'0');
  if (!configured) console.log('Admin PIN: ' + pin + ' (set ADMIN_PIN to choose your own)');
  return {pin,tokens:new Set(),failures:0,lockedUntil:0};
}

export function createCompetitionApi(root) {
  const database = openDatabase(root);
  const env = {
    ADMIN:createAdmin(),
    DB:{
      prepare(sql) {
        const statement = database.prepare(sql);
        return {
          bind(...values) {
            return {
              run:() => statement.run(...values),
              first:() => statement.get(...values),
              all:() => ({results:statement.all(...values)})
            };
          }
        };
      }
    }
  };

  async function middleware(incoming,outgoing,next) {
    if (!incoming.url?.startsWith('/api/')) return next();
    try {
      const { method, headers } = incoming;
      const protocol = incoming.socket.encrypted ? 'https' : 'http';
      const url = new URL(incoming.url,protocol + '://' + headers.host);
      const options = {method,headers};
      if (method !== 'GET' && method !== 'HEAD') {
        options.body = incoming;
        options.duplex = 'half';
      }
      const response = await api.fetch(new Request(url,options),env);
      outgoing.writeHead(response.status,Object.fromEntries(response.headers));
      outgoing.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      console.error('Competition request failed',error?.name ?? 'Error');
      outgoing.writeHead(500,{'Content-Type':'application/json'});
      outgoing.end(JSON.stringify({error:'Could not handle the competition request'}));
    }
  }

  return {middleware,close:() => database.close()};
}
