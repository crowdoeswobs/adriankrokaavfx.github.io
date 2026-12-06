// Mark JS as available so reveal styles apply (content stays visible if JS fails)
document.documentElement.classList.add('js');

// Scroll-triggered reveal
const reveals = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting){
      entry.target.classList.add('is-visible');
      io.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
reveals.forEach(el => io.observe(el));

// Subtle shadow on the top bar once the page is scrolled
const topbar = document.getElementById('topbar');
function updateTopbar(){
  if (topbar) topbar.classList.toggle('is-scrolled', window.scrollY > 4);
}
window.addEventListener('scroll', updateTopbar, { passive: true });
updateTopbar();

// ============ Custom showreel player ============
(function(){
  const player = document.getElementById('reelPlayer');
  const video  = document.getElementById('reelVideo');
  if (!player || !video) return;

  const bigPlay = document.getElementById('rpBigPlay');
  const playBtn = document.getElementById('rpPlay');
  const muteBtn = document.getElementById('rpMute');
  const fsBtn   = document.getElementById('rpFs');
  const bar     = document.getElementById('rpBar');
  const prog    = document.getElementById('rpProg');
  const buf     = document.getElementById('rpBuf');
  const curEl   = document.getElementById('rpCur');
  const durEl   = document.getElementById('rpDur');

  const fmt = t => {
    if (!isFinite(t)) return '0:00';
    t = Math.max(0, Math.floor(t));
    const m = Math.floor(t / 60), s = t % 60;
    return m + ':' + String(s).padStart(2, '0');
  };

  const togglePlay = () => { video.paused ? video.play() : video.pause(); };

  video.addEventListener('play',  () => player.dataset.state = 'playing');
  video.addEventListener('pause', () => player.dataset.state = 'paused');
  bigPlay.addEventListener('click', togglePlay);
  playBtn.addEventListener('click', togglePlay);
  video.addEventListener('click', togglePlay);

  video.addEventListener('loadedmetadata', () => durEl.textContent = fmt(video.duration));
  video.addEventListener('timeupdate', () => {
    const pct = video.duration ? (video.currentTime / video.duration) * 100 : 0;
    prog.style.width = pct + '%';
    curEl.textContent = fmt(video.currentTime);
  });
  video.addEventListener('progress', () => {
    if (video.buffered.length && video.duration){
      buf.style.width = (video.buffered.end(video.buffered.length - 1) / video.duration) * 100 + '%';
    }
  });

  // Seek
  const seekTo = clientX => {
    const r = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    if (video.duration) video.currentTime = ratio * video.duration;
  };
  let scrubbing = false;
  const onScrubMove = e => { if (scrubbing){ seekTo(e.clientX); e.preventDefault(); } };
  const endScrub = () => { scrubbing = false; };
  bar.addEventListener('pointerdown', e => { scrubbing = true; seekTo(e.clientX); e.preventDefault(); });
  // Track on window so dragging outside the bar still scrubs (more robust than pointer capture)
  window.addEventListener('pointermove', onScrubMove, { passive: false });
  window.addEventListener('pointerup', endScrub);
  window.addEventListener('pointercancel', endScrub);
  bar.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight'){ video.currentTime += 5; e.preventDefault(); }
    else if (e.key === 'ArrowLeft'){ video.currentTime -= 5; e.preventDefault(); }
  });

  // Volume + mute
  const volBar  = document.getElementById('rpVol');
  const volFill = document.getElementById('rpVolFill');
  const syncVolUI = () => {
    const level = video.muted ? 0 : video.volume;
    player.classList.toggle('rp-muted', level === 0);
    if (volFill) volFill.style.width = (level * 100) + '%';
  };
  video.addEventListener('volumechange', syncVolUI);
  muteBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) video.volume = 1;
  });
  if (volBar){
    const setVol = clientX => {
      const r = volBar.getBoundingClientRect();
      video.volume = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      video.muted = video.volume === 0;
    };
    let draggingVol = false;
    volBar.addEventListener('pointerdown', e => { draggingVol = true; setVol(e.clientX); e.preventDefault(); });
    window.addEventListener('pointermove', e => { if (draggingVol){ setVol(e.clientX); e.preventDefault(); } }, { passive: false });
    window.addEventListener('pointerup', () => { draggingVol = false; });
    volBar.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight'){ video.muted = false; video.volume = Math.min(1, video.volume + 0.1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft'){ video.volume = Math.max(0, video.volume - 0.1); e.preventDefault(); }
    });
  }
  syncVolUI();

  // Fullscreen
  fsBtn.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (player.requestFullscreen) player.requestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); // iOS
  });

  // Keep controls visible briefly after pointer activity
  let hideTimer;
  player.addEventListener('pointermove', () => {
    player.classList.add('rp-active');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => player.classList.remove('rp-active'), 2200);
  });

  // Space toggles play when the player is focused/hovered
  player.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key === 'k'){ togglePlay(); e.preventDefault(); }
  });
})();
