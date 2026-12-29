import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { createCompetitionApi } from './server/competition.mjs';

const root = fileURLToPath(new URL('.',import.meta.url));

function connectCompetition(server) {
  const { middleware, close } = createCompetitionApi(root);
  server.middlewares.use(middleware);
  server.httpServer?.once('close',close);
}

export default defineConfig({
  root,
  plugins:[
    react(),
    {
      name:'pirate-competition',
      configureServer:connectCompetition
    }
  ],
  server:{host:'0.0.0.0'},
  build:{
    rolldownOptions:{
      input:{
        game:resolve(root,'index.html'),
        round:resolve(root,'round.html'),
        scores:resolve(root,'scores.html')
      }
    }
  }
});
