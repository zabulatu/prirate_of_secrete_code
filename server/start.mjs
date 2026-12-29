import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createCompetitionApi } from './competition.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const { values } = parseArgs({
  options:{
    host:{type:'string',default:'0.0.0.0'},
    port:{type:'string',default:process.env.PORT || '4173'}
  }
});
const port = Number(values.port);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Use a port from 0 to 65535.');

let web;
try {
  web = await realpath(resolve(root,'dist'));
  await realpath(resolve(web,'index.html'));
} catch {
  console.error('Run npm run build before starting the game server.');
  process.exit(1);
}

const types = {
  '.html':'text/html; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8',
  '.webp':'image/webp',
  '.mp3':'audio/mpeg',
  '.m4a':'audio/mp4'
};

async function servePage(request,response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405,{Allow:'GET, HEAD'}).end();
    return;
  }
  try {
    const url = new URL(request.url,'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    const file = await realpath(resolve(web,'.' + (pathname === '/' ? '/index.html' : pathname)));
    if (!file.startsWith(web + sep)) {
      response.writeHead(404).end('Not found');
      return;
    }
    const content = await readFile(file);
    response.writeHead(200,{
      'Content-Type':types[extname(file)] ?? 'application/octet-stream',
      'Content-Length':content.length,
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':'no-cache'
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    response.writeHead(error instanceof URIError ? 400 : 404).end('Not found');
  }
}

const { middleware, close } = createCompetitionApi(root);
const server = createServer((request,response) => {
  void middleware(request,response,() => servePage(request,response));
});
server.once('close',close);
server.listen(port,values.host,() => {
  const host = values.host === '0.0.0.0' ? 'localhost' : values.host;
  console.log('The Pirate of Secrets is ready at http://' + host + ':' + server.address().port + '/');
});
