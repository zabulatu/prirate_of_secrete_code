import React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

export async function mountPage(Page,startGame) {
  const root = createRoot(document.getElementById('root'));
  flushSync(() => root.render(<Page />));
  try {
    // The game engine starts after React has rendered its controls.
    await startGame();
  } catch (error) {
    console.error(error);
    root.render(<main id="app"><p role="alert">เปิดเกมไม่สำเร็จ ลองรีเฟรชหน้าเว็บ</p></main>);
  }
}
