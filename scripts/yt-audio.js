/* ==========================================================================
   yt-audio.js — toca a música pelo player oficial do YouTube (IFrame API)
   e se comporta como um <audio> (paused, currentTime, volume, muted, play(),
   pause() e os eventos play/pause/timeupdate/volumechange...), então o resto
   do site usa como se fosse um elemento de áudio normal.

   <div id="yt-player" data-video="ID" data-start="296"></div>
   data-start: segundo onde a música começa (e para onde volta no loop).
   ========================================================================== */

(() => {
  "use strict";

  let apiReady = null;
  function loadApi() {
    if (apiReady) return apiReady;
    apiReady = new Promise((resolve) => {
      if (window.YT?.Player) return resolve(window.YT);
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      document.head.append(s);
    });
    return apiReady;
  }

  class YTAudio extends EventTarget {
    constructor(host) {
      super();
      this.videoId = host.dataset.video;
      this.start = parseFloat(host.dataset.start) || 0;
      this.error = null;
      this._ready = false;
      this._want = false;          // alguém pediu play antes do player ficar pronto
      this._paused = true;
      this._volume = 0.35;
      this._muted = false;
      this._duration = NaN;
      this._time = this.start;
      this._timer = 0;
      // fade-in: a música entra do silêncio até o volume escolhido na 1ª vez que toca
      this.fadeMs = parseFloat(host.dataset.fade) || 5000;
      this._gain = 0;
      this._faded = false;
      this._fadeTimer = 0;

      const mount = document.createElement("div");
      host.append(mount);
      loadApi().then((YT) => {
        this.player = new YT.Player(mount, {
          videoId: this.videoId,
          width: 200, height: 200,
          host: "https://www.youtube.com",
          playerVars: {
            autoplay: 1, start: Math.floor(this.start), controls: 0, disablekb: 1,
            playsinline: 1, rel: 0, iv_load_policy: 3, fs: 0, origin: location.origin,
          },
          events: {
            onReady: () => this._onReady(),
            onStateChange: (e) => this._onState(e.data),
            onError: (e) => { this.error = { code: e.data }; this._emit("error"); },
          },
        });
        const iframe = this.player.getIframe?.();
        iframe?.setAttribute("allow", "autoplay; encrypted-media");
        iframe?.setAttribute("title", "Player da música (YouTube)");
      });
    }

    _emit(type) { this.dispatchEvent(new Event(type)); }

    // volume real do YouTube = volume escolhido × ganho do fade
    _apply() {
      if (this._ready) this.player.setVolume(Math.round(this._volume * this._gain * 100));
    }

    _fadeIn() {
      if (this._faded) return;
      this._faded = true;
      const t0 = performance.now();
      clearInterval(this._fadeTimer);
      this._fadeTimer = setInterval(() => {
        const p = Math.min(1, (performance.now() - t0) / this.fadeMs);
        this._gain = p * p; // curva suave: começa bem baixinho e cresce devagar
        this._apply();
        if (p >= 1) clearInterval(this._fadeTimer);
      }, 40);
    }

    _onReady() {
      this._ready = true;
      this._apply();
      this._muted ? this.player.mute() : this.player.unMute();
      this._readDuration();
      // tenta tocar já ao abrir; se o navegador bloquear, toca no primeiro clique
      this.player.playVideo();
      if (this._want) this.play();
    }

    _readDuration() {
      const d = this.player?.getDuration?.();
      if (d > 0 && d !== this._duration) {
        this._duration = d;
        this._emit("loadedmetadata");
        this._emit("durationchange");
      }
    }

    _onState(s) {
      const YTS = window.YT.PlayerState;
      this._readDuration();
      if (s === YTS.PLAYING) {
        this._want = false;
        if (this._paused) { this._paused = false; this._emit("play"); }
        this._fadeIn();
        clearInterval(this._timer);
        this._timer = setInterval(() => {
          this._time = this.player.getCurrentTime();
          this._emit("timeupdate");
        }, 250);
      } else if (s === YTS.PAUSED || s === YTS.ENDED) {
        clearInterval(this._timer);
        if (s === YTS.ENDED) { // loop: volta para o ponto de início escolhido
          this.player.seekTo(this.start, true);
          this.player.playVideo();
          return;
        }
        if (!this._paused) { this._paused = true; this._emit("pause"); }
      }
    }

    get paused() { return this._paused; }
    get duration() { return this._duration; }
    get currentTime() { return this._ready ? this.player.getCurrentTime() : this._time; }
    set currentTime(t) {
      this._time = t;
      if (this._ready) this.player.seekTo(t, true);
      this._emit("timeupdate");
    }
    get volume() { return this._volume; }
    set volume(v) {
      this._volume = Math.min(1, Math.max(0, v));
      this._apply();
      this._emit("volumechange");
    }
    get muted() { return this._muted; }
    set muted(m) {
      this._muted = !!m;
      if (this._ready) this._muted ? this.player.mute() : this.player.unMute();
      this._emit("volumechange");
    }

    play() {
      this._want = true;
      if (this._ready) {
        // o YouTube às vezes aplica o mute do autoplay bloqueado: reaplica a preferência
        this._muted ? this.player.mute() : this.player.unMute();
        this._apply();
        this.player.playVideo();
      }
      return Promise.resolve();
    }
    pause() {
      this._want = false;
      if (this._ready) this.player.pauseVideo();
    }
  }

  window.YTAudio = YTAudio;
})();
