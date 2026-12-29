import React from 'react';

export default function Scores() {
  return (
    <main id="app">
      <section id="scores-screen" className="finish-screen harbor-finish" aria-labelledby="ranking-title">
        <div className="harbor-layout">
          <div className="finish-card ranking-card">
            <header className="ranking-heading">
              <div>
                <h1 id="ranking-title">ตารางคะแนน</h1>
                <p id="ranking-rule" hidden></p>
              </div>
              <nav className="round-nav" aria-label="หน้ารอบแข่งขัน">
                <a id="ranking-qr" className="button-link" href="./round.html" hidden>หน้า QR</a>
                <a id="ranking-teams" className="button-link" href="./round.html" hidden>รายชื่อทีม</a>
              </nav>
            </header>
            <div className="ranking-results">
              <p id="ranking-status" role="status">กำลังโหลดตารางคะแนน…</p>
              <div id="ranking-table" className="ranking-table" hidden>
                <table aria-label="ผลการแข่งขันในรอบนี้">
                  <thead>
                    <tr>
                      <th scope="col">อันดับ</th>
                      <th scope="col">ทีม</th>
                      <th scope="col">ดาวที่ได้</th>
                      <th id="ranking-time-label" scope="col" title="นาที:วินาที.มิลลิวินาที">เวลารวม</th>
                    </tr>
                  </thead>
                  <tbody id="ranked-teams"></tbody>
                </table>
              </div>
            </div>
            <a className="button-link" href="./round.html">สร้างรอบใหม่</a>
          </div>
          <div className="harbor-crew" aria-hidden="true">
            <img className="score-captain" src="/assets/play-pirate-red.webp" alt="" width="640" height="640" decoding="async" />
            <img className="score-mate" src="/assets/play-pirate-pink.webp" alt="" width="640" height="640" decoding="async" />
            <img className="score-treasure" src="/assets/reward-chest.webp" alt="" width="420" height="294" decoding="async" />
          </div>
        </div>
      </section>
    </main>
  );
}
