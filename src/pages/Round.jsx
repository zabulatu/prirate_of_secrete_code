import React from 'react';

export default function Round() {
  return (
    <main id="app">
      <section id="round-setup" className="finish-screen map-scene" aria-labelledby="setup-title">
        <div className="finish-card">
          <h1 id="setup-title">รอบแข่งขัน</h1>
          <p>ให้ทุกทีมสแกน QR แล้วเปิดรายชื่อทีมเพื่อกดเริ่มรอบ</p>
          <div className="finish-actions">
            <a className="button-link" href="./">‹ กลับหน้าเกม</a>
            <button id="create-round" className="primary" type="button">สร้างรอบแข่งขัน</button>
          </div>
          <p id="setup-status" role="status" hidden></p>
        </div>
      </section>

      <section id="round-room" className="finish-screen harbor-finish" aria-labelledby="room-title" hidden>
        <div className="harbor-layout">
          <div className="finish-card qr-card">
            <h1 id="room-title" tabIndex="-1">QR เข้ารอบแข่งขัน</h1>
            <p id="round-room-status" role="status">กำลังโหลดรอบแข่งขัน…</p>
            <figure id="round-share" className="round-share" hidden>
              <img id="round-qr" alt="QR สำหรับเปิดหน้าใส่ชื่อทีมของรอบนี้" />
              <figcaption>เปิดกล้อง iPad แล้วแตะลิงก์ที่ขึ้นมา</figcaption>
            </figure>
            <a id="round-team-list" className="button-link primary" href="./round.html" hidden>รายชื่อทีม ›</a>
            <div className="finish-actions">
              <a className="button-link" href="./round.html">สร้างรอบใหม่</a>
              <a id="round-play" className="button-link" href="./" hidden>เข้าร่วมเป็นทีม</a>
              <a id="round-scores" className="button-link" href="./scores.html" hidden>ตารางคะแนน</a>
            </div>
          </div>
          <div className="harbor-crew" aria-hidden="true">
            <img className="qr-scout" src="/assets/play-pirate-blue.webp" alt="" width="640" height="640" decoding="async" />
            <img className="qr-mate" src="/assets/play-pirate-green.webp" alt="" width="640" height="640" decoding="async" />
          </div>
        </div>
      </section>

      <section id="round-lobby-screen" className="lobby-screen" aria-labelledby="round-lobby-title" hidden>
        <div className="lobby-layout">
          <header className="lobby-heading">
            <span className="lobby-flag" aria-hidden="true"><span className="flat-icon" data-icon="flag"></span></span>
            <h1 id="round-lobby-title" tabIndex="-1">ห้องรอแข่งขัน</h1>
            <a id="round-back-qr" className="button-link" href="./round.html">‹ หน้า QR</a>
          </header>
          <div className="lobby-welcome">
            <div className="lobby-harbor" aria-hidden="true">
              <img className="lobby-pirate" src="/assets/pirate-front.webp" alt="" width="393" height="438" decoding="async" />
              <img className="lobby-lemur" src="/assets/lemur.webp" alt="" width="512" height="512" decoding="async" />
            </div>
            <div className="lobby-welcome-info round-nav">
              <button id="round-music" type="button" hidden>♫ เปิดเพลง</button>
              <a id="team-scores" className="button-link" href="./scores.html" hidden>ตารางคะแนน ›</a>
            </div>
          </div>
          <div className="lobby-roster">
            <p id="round-lobby-status" className="lobby-status" role="status">กำลังโหลดรายชื่อทีม…</p>
            <section id="round-lobby" aria-labelledby="round-roster-title" hidden>
              <header className="lobby-roster-heading">
                <h2 id="round-roster-title">รายชื่อทีม</h2>
                <p id="round-team-count" className="team-count" role="status"></p>
              </header>
              <ul id="round-teams" className="team-roster" role="list" aria-label="รายชื่อทีมที่เข้าร่วม" hidden></ul>
              <p id="round-lobby-empty" className="lobby-empty" hidden>ให้ทีมสแกน QR เพื่อเข้าร่วม</p>
              <p id="round-start-status" className="lobby-status" role="status"></p>
              <button id="start-round" className="primary icon-button" type="button" hidden disabled><span className="flat-icon" data-icon="play" aria-hidden="true"></span> เริ่มรอบแข่งขัน</button>
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}
