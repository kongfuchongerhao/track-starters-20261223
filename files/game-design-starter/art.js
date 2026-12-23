// Art layer: three value clusters + 2D lighting. Theme placeholder is a
// retro night lighthouse — REPLACE the theme per contest (anti-template
// rule: one distinctive aesthetic, no generic blue-purple gradient).

export function drawBackground(ctx, W, H) {
  // Background cluster: low saturation, low contrast, parallax bands.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#101826"); sky.addColorStop(0.6, "#1b2a3a"); sky.addColorStop(1, "#24384a");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(220,230,240,0.85)";
  for (let i = 0; i < 90; i++) { // deterministic starfield
    const x = (i * 173) % W, y = (i * 97) % 300;
    ctx.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
  }
  // Far headland (parallax layer 1) and sea (layer 2).
  ctx.fillStyle = "#16222e";
  ctx.beginPath(); ctx.moveTo(0, 380);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 380 - 40 * Math.sin(x / 140));
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.fillStyle = "#1d3448"; ctx.fillRect(0, 440, W, H - 440);
  ctx.strokeStyle = "rgba(160,200,220,0.25)";
  for (let i = 0; i < 14; i++) {
    const y = 455 + i * 9, off = (i * 61) % 120;
    ctx.beginPath(); ctx.moveTo(off, y); ctx.lineTo(off + 90, y); ctx.stroke();
  }
}

export function drawLighthouse(ctx, x, y, lit) {
  // Midground interactive cluster: medium contrast, clear silhouette.
  ctx.fillStyle = "#0c1218"; // rock
  ctx.beginPath(); ctx.moveTo(x - 90, y + 150); ctx.lineTo(x - 30, y + 60);
  ctx.lineTo(x + 50, y + 60); ctx.lineTo(x + 100, y + 150); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 5; i++) { // tapered striped tower
    const wTop = 34 - i * 2, yy = y + 60 - i * 34;
    ctx.fillStyle = i % 2 ? "#c8bfae" : "#8e3b32";
    ctx.beginPath();
    ctx.moveTo(x - wTop - 4, yy); ctx.lineTo(x + wTop + 4, yy);
    ctx.lineTo(x + wTop, yy - 34); ctx.lineTo(x - wTop, yy - 34);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#0c1218"; ctx.fillRect(x - 20, y - 128, 40, 26); // lamp room
  ctx.beginPath(); ctx.moveTo(x - 26, y - 128); ctx.lineTo(x, y - 152); ctx.lineTo(x + 26, y - 128); ctx.fill();
  if (lit) {
    ctx.fillStyle = "#ffd98a"; ctx.beginPath(); ctx.arc(x, y - 115, 9, 0, 7); ctx.fill();
    const beam = ctx.createLinearGradient(x, y - 115, x + 420, y - 60);
    beam.addColorStop(0, "rgba(255,217,138,0.35)"); beam.addColorStop(1, "rgba(255,217,138,0)");
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(x, y - 115); ctx.lineTo(x + 420, y - 130); ctx.lineTo(x + 420, y - 10); ctx.closePath(); ctx.fill();
  }
}

export function drawKeeper(ctx, x, y) {
  // Foreground hero: highest contrast, asymmetric silhouette (hat brim,
  // raised lantern arm, coat tail) — passes the blackout test.
  ctx.fillStyle = "#05080c";
  ctx.beginPath(); // coat with asymmetric tail
  ctx.moveTo(x - 14, y); ctx.lineTo(x - 10, y - 52); ctx.lineTo(x + 12, y - 52);
  ctx.lineTo(x + 16, y); ctx.lineTo(x + 30, y + 6); ctx.lineTo(x - 4, y + 4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 62, 11, 0, 7); ctx.fill();          // head
  ctx.fillRect(x - 20, y - 70, 40, 5);                                  // hat brim
  ctx.fillRect(x - 11, y - 84, 22, 15);                                 // hat crown
  ctx.strokeStyle = "#05080c"; ctx.lineWidth = 7;                       // raised arm
  ctx.beginPath(); ctx.moveTo(x + 10, y - 46); ctx.lineTo(x + 36, y - 66); ctx.stroke();
  ctx.fillStyle = "#ffb84d"; ctx.fillRect(x + 32, y - 62, 10, 13);      // lantern (warm accent)
  ctx.strokeStyle = "rgba(255,184,77,0.9)"; ctx.lineWidth = 2;
  ctx.strokeRect(x + 32, y - 62, 10, 13);
}

export function applyLighting(ctx, W, H, lights) {
  // Offscreen dark layer, destination-out holes at light sources, then
  // additive warm glow. This is the visual-gap move vs flat canvas work.
  const dark = document.createElement("canvas"); dark.width = W; dark.height = H;
  const d = dark.getContext("2d");
  d.fillStyle = "rgba(5,5,15,0.55)"; d.fillRect(0, 0, W, H);
  d.globalCompositeOperation = "destination-out";
  for (const L of lights) {
    const g = d.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r);
    g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
    d.fillStyle = g; d.beginPath(); d.arc(L.x, L.y, L.r, 0, 7); d.fill();
  }
  ctx.drawImage(dark, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  for (const L of lights) {
    const g = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r);
    g.addColorStop(0, "rgba(255,180,80,0.28)"); g.addColorStop(1, "rgba(255,180,80,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, 7); ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
}
