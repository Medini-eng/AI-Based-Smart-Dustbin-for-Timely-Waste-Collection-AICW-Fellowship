(() => {
  const C = window.DUSTBIN_CONFIG;
  const $ = (id) => document.getElementById(id);
  const video = $("video"), preview = $("preview");
  let model, labels = [], stream = null, timer = null, facing = "environment";
  let fullStreak = 0, emptyStreak = 0, alerted = false, lastAlertAt = 0;

  // ---------- UI setup ----------
  $("locName").textContent = C.locationName;
  $("binName").textContent = C.binName;
  const dutyIndex = () => Math.floor(Date.now() / 86400000) % C.apartments.length;
  function renderApts() {
    $("apts").innerHTML = C.apartments.map((a, i) =>
      `<li><span>${a}</span>${i === dutyIndex() ? "<em>on duty</em>" : ""}</li>`).join("");
  }
  renderApts();
  setInterval(() => { $("clock").textContent = new Date().toLocaleString(); }, 1000);

  function setState(s, text) {
    document.body.dataset.state = s;
    $("badge").textContent = s.toUpperCase();
    if (text) $("statusText").textContent = text;
  }
  const msg = (t) => ($("msg").textContent = t);

  // ---------- Log ----------
  const LOG_KEY = "dustbin-log";
  const getLog = () => { try { return JSON.parse(localStorage.getItem(LOG_KEY)) || []; } catch { return []; } };
  function addLog(text) {
    const l = getLog(); l.unshift(`${new Date().toLocaleString()} – ${text}`);
    try { localStorage.setItem(LOG_KEY, JSON.stringify(l.slice(0, 30))); } catch {}
    renderLog();
  }
  function renderLog() {
    const l = getLog();
    $("log").innerHTML = l.length ? l.map((x) => `<li>${x}</li>`).join("") : "<li>No alerts yet</li>";
  }
  $("btnClear").onclick = () => { localStorage.removeItem(LOG_KEY); renderLog(); };
  renderLog();

  // ---------- Model ----------
  async function loadModel() {
    try {
      model = await tmImage.load("model/model.json", "model/metadata.json");
      labels = model.getClassLabels();
      msg("Model ready. Start the camera or test with a photo.");
    } catch (e) {
      console.error(e);
      msg("Could not load model. Serve via http(s) (not file://) and check the /model folder.");
    }
  }

  async function classify(el) {
    if (!model) return null;
    const preds = await model.predict(el);
    const get = (re) => (preds.find((p) => re.test(p.className)) || { probability: 0 }).probability;
    return { full: get(/full/i), empty: get(/empty/i) };
  }

  function show({ full, empty }) {
    $("pFull").textContent = (full * 100).toFixed(0) + "%";
    $("pEmpty").textContent = (empty * 100).toFixed(0) + "%";
    $("barFull").style.width = full * 100 + "%";
  }

  // ---------- Detection loop ----------
  async function tick() {
    if (!stream || video.readyState < 2) return;
    const r = await classify(video);
    if (!r) return;
    show(r);
    if (r.full >= C.fullThreshold) {
      fullStreak++; emptyStreak = 0;
      setState("full", "Dustbin is FULL");
      const cooled = Date.now() - lastAlertAt > C.cooldownMinutes * 60000;
      if (fullStreak >= C.confirmReads && (!alerted || cooled)) { alerted = true; lastAlertAt = Date.now(); raiseAlert(r.full); }
    } else if (r.empty >= C.fullThreshold) {
      emptyStreak++; fullStreak = 0;
      setState("empty", "Dustbin is empty");
      if (emptyStreak >= C.rearmEmptyReads && alerted) { alerted = false; addLog("Bin emptied – alert re-armed"); }
    } else {
      setState("checking", "Not sure – checking…");
    }
  }

  // ---------- Alerts ----------
  function raiseAlert(conf) {
    const duty = C.apartments[dutyIndex()];
    const text = `Dustbin at ${C.locationName} is FULL. On duty today: ${duty}.`;
    addLog(`FULL detected (${(conf * 100).toFixed(0)}%) → notified all apartments`);
    toast(text);
    beep();
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("🗑️ Dustbin is full", { body: text });
    }
    sendNtfy(text);
  }

  function toast(t) {
    const el = $("toast"); el.textContent = "🗑️ " + t; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 12000);
  }
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.15;
      o.start(); o.stop(ctx.currentTime + 0.4);
    } catch {}
  }
  async function sendNtfy(text) {
    if (!C.ntfyTopic) return;
    try {
      await fetch(C.ntfyServer, {
        method: "POST",
        body: JSON.stringify({ topic: C.ntfyTopic, title: "Dustbin is full", message: text, priority: 4, tags: ["wastebasket"] })
      });
      addLog("Phone notification sent");
    } catch (e) { addLog("Phone notification failed (check internet)"); }
  }
  $("btnNotif").onclick = async () => {
    if (!("Notification" in window)) return msg("This browser doesn't support notifications.");
    const p = await Notification.requestPermission();
    msg(p === "granted" ? "Browser alerts enabled." : "Browser alerts blocked.");
  };

  // ---------- Camera ----------
  async function startCamera() {
    if (!model) return msg("Model still loading…");
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: 640, height: 480 }, audio: false });
    } catch (e) { return msg("Camera error: " + e.message + " (needs HTTPS + permission)"); }
    preview.hidden = true; video.hidden = false;
    video.srcObject = stream; await video.play();
    $("placeholder").hidden = true;
    $("btnStart").disabled = true; $("btnStop").disabled = false; $("btnSwitch").disabled = false;
    msg("Monitoring…");
    clearInterval(timer); timer = setInterval(tick, C.checkEverySeconds * 1000);
  }
  function stopCamera() {
    clearInterval(timer);
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null; video.srcObject = null;
    $("placeholder").hidden = false;
    $("btnStart").disabled = false; $("btnStop").disabled = true; $("btnSwitch").disabled = true;
    fullStreak = emptyStreak = 0; setState("idle", "Waiting for camera"); msg("Camera stopped.");
  }
  $("btnStart").onclick = startCamera;
  $("btnStop").onclick = stopCamera;
  $("btnSwitch").onclick = () => { facing = facing === "environment" ? "user" : "environment"; stopCamera(); startCamera(); };

  // ---------- Photo test ----------
  $("fileInput").onchange = async (e) => {
    const f = e.target.files[0]; if (!f || !model) return;
    stopCamera();
    preview.src = URL.createObjectURL(f); preview.hidden = false; video.hidden = true; $("placeholder").hidden = true;
    await preview.decode();
    const r = await classify(preview); show(r);
    setState(r.full > r.empty ? "full" : "empty", r.full > r.empty ? "Dustbin is FULL (photo)" : "Dustbin is empty (photo)");
    msg("Photo test only – no alert sent.");
  };

  loadModel();
})();
