/*
 * Acoustic Locator Card
 * Standalone Home Assistant Lovelace card. No server URL, credentials,
 * device identifiers, camera names, or map image are bundled in this file.
 * User configuration (including an optional map image) stays in the HA
 * dashboard configuration and is not uploaded to the card repository.
 */
const ALC_VERSION = "1.1.0";
const ALC_FIELDS = [
  ["detected", "Lyd registreret", "sensor|binary_sensor"],
  ["direction", "Retning", "sensor"],
  ["azimuth", "Azimut i grader", "sensor"],
  ["distance", "Afstand i meter", "sensor"],
  ["sound", "AI-lydtype", "sensor"],
  ["confidence", "AI-sikkerhed", "sensor"],
  ["method", "Beregningsmetode", "sensor"],
  ["reference", "Referencekamera", "sensor"],
  ["uncertainty", "Usikkerhed i meter", "sensor"],
  ["alert_sound", "Alarmlydtype", "sensor"],
  ["priority_alert", "Prioriteret alarm", "binary_sensor"],
  ["mqtt_status", "MQTT-status", "sensor|binary_sensor"],
  ["ai_status", "AI-status", "sensor|binary_sensor"],
  ["latest_event", "Seneste hændelse (JSON, valgfri)", "sensor"],
  ["events", "Hændelseslog (JSON-array/attribut)", "sensor"],
  ["heatmap", "Heatmap-data (JSON, valgfri)", "sensor"],
  ["cameras", "Kamerapositioner (JSON, valgfri)", "sensor"]
];
const ALC_CATEGORIES = [
  ["all", "Alle kategorier"], ["people", "Mennesker"], ["animals", "Dyr"],
  ["vehicles", "Køretøjer"], ["alarms", "Alarmer og signaler"], ["impacts", "Brag, slag og brud"],
  ["tools", "Værktøj og maskiner"], ["weather", "Vejr og natur"], ["music", "Musik"],
  ["household", "Husholdning"], ["other", "Øvrige"], ["unclassified", "Ikke klassificeret"]
];
const ALC_PERIODS = [["1h", "1 time"], ["6h", "6 timer"], ["24h", "24 timer"], ["7d", "7 dage"], ["30d", "1 måned"], ["365d", "1 år"]];
const alcEscape = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const alcNumber = (v) => { if (v === null || v === undefined || v === "unknown" || v === "unavailable" || v === "") return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const alcParse = (v) => { if (typeof v !== "string") return v; try { return JSON.parse(v); } catch (_) { return v; } };
const alcFormatTime = (v) => { const n = alcNumber(v); if (n === null) return String(v ?? "—"); const d = new Date(n < 1e12 ? n * 1000 : n); return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString("da-DK", {day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"}); };
const alcCompass = (az) => {
  const n = alcNumber(az); if (n === null) return "Ukendt";
  const names = ["Nord","Nord-nordøst","Nordøst","Øst-nordøst","Øst","Øst-sydøst","Sydøst","Syd-sydøst","Syd","Syd-sydvest","Sydvest","Vest-sydvest","Vest","Vest-nordvest","Nordvest","Nord-nordvest"];
  return names[Math.floor((((n % 360) + 360) % 360 + 11.25) / 22.5) % 16];
};

class AcousticLocatorCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
    this._config = {};
    this._hass = null;
    this._rendered = false;
    this._entitySignature = "";
  }
  setConfig(config) { this._config = structuredClone(config || {}); this._render(); }
  set hass(hass) {
    this._hass = hass;
    const signature = Object.keys(hass?.states || {}).sort().join("|");
    if (!this._rendered || signature !== this._entitySignature) this._render();
  }
  _render() {
    if (!this._hass) return;
    this._rendered = true;
    this._entitySignature = Object.keys(this._hass.states || {}).sort().join("|");
    const cfg = this._config || {};
    const entities = cfg.entities || {};
    const states = this._hass.states || {};
    const options = Object.keys(states).sort().map((id) => {
      const s = states[id]; const name = s.attributes?.friendly_name || id;
      return `<option value="${alcEscape(id)}">${alcEscape(name)} · ${alcEscape(id)}</option>`;
    }).join("");
    const fields = ALC_FIELDS.map(([key,label]) => `<label class="field"><span>${label}</span><select data-entity="${key}"><option value="">— Vælg MQTT-/HA-entitet —</option>${options}</select></label>`).join("");
    const img = cfg.map_image ? `<img class="preview-map" src="${cfg.map_image}" alt="Kortforhåndsvisning">` : `<div class="empty-map">Intet kort uploadet endnu</div>`;
    this.shadowRoot.innerHTML = `
      <style>
        :host{display:block;color:var(--primary-text-color);font-family:var(--paper-font-body1_-_font-family,Arial,sans-serif)}
        .wrap{display:grid;gap:14px}.section{border:1px solid var(--divider-color);border-radius:12px;padding:14px;background:var(--card-background-color)}
        h3{margin:0 0 10px;font-size:16px}.help{font-size:12px;color:var(--secondary-text-color);line-height:1.45;margin:6px 0 12px}
        .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}.field{display:grid;gap:5px;font-size:13px;color:var(--primary-text-color)}
        select,input[type=number],input[type=text]{box-sizing:border-box;width:100%;min-height:38px;border:1px solid var(--input-idle-line-color,var(--divider-color));border-radius:7px;background:var(--input-fill-color,var(--card-background-color));color:var(--primary-text-color);padding:7px 9px;font:inherit}
        button{border:0;border-radius:8px;padding:9px 13px;background:var(--primary-color);color:var(--text-primary-color);font:inherit;cursor:pointer}
        .map-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.map-frame{position:relative;width:min(100%,520px);border:1px solid var(--divider-color);border-radius:9px;overflow:hidden;background:var(--secondary-background-color);cursor:crosshair;min-height:150px;display:grid;place-items:center}.preview-map{width:100%;height:auto;display:block}.empty-map{padding:42px;text-align:center;color:var(--secondary-text-color)}
        .map-frame .pin{position:absolute;width:14px;height:14px;left:var(--pin-x);top:var(--pin-y);transform:translate(-50%,-50%);border:2px solid white;border-radius:50%;background:#20c7a2;box-shadow:0 0 0 4px #20c7a244;pointer-events:none}
        .small{font-size:12px;color:var(--secondary-text-color)}.danger{background:var(--error-color,#b3261e)}input[type=file]{display:none}
      </style>
      <div class="wrap">
        <section class="section"><h3>Oversigt</h3><p class="help">Kortet læser Home Assistant-entiteter. Vælg de MQTT-sensorer, som Acoustic Locator eller dine egne MQTT-sensorer opretter. Kort og entitetsvalg gemmes i dette dashboard – ikke i GitHub.</p>
          <div class="grid"><label class="field">Korttitel<input type="text" data-config="title" value="${alcEscape(cfg.title || "Acoustic Locator")}"></label><label class="field">Opdateringsinterval (sek.)<input type="number" min="2" max="60" data-config="refresh_interval" value="${alcEscape(cfg.refresh_interval ?? 5)}"></label><label class="field">Antal hændelser i visningen<input type="number" min="5" max="200" data-config="events_limit" value="${alcEscape(cfg.events_limit ?? 30)}"></label><label class="field">Målestok (meter pr. pixel)<input type="number" min="0.001" max="100" step="0.001" data-config="meters_per_pixel" value="${alcEscape(cfg.meters_per_pixel ?? 0.1)}"></label></div>
        </section>
        <section class="section"><h3>Kort / baggrundsbillede</h3><p class="help">Vælg dit eget kortbillede her. Billedet komprimeres lokalt i browseren og gemmes som en del af kortets Home Assistant-dashboardkonfiguration. Det bliver ikke sendt til eller lagt i GitHub-repositoriet.</p>
          <div class="map-actions"><button type="button" id="choose-map">Vælg kortbillede</button><button type="button" class="danger" id="remove-map">Fjern kort</button><input id="map-file" type="file" accept="image/*"><span class="small" id="map-info">${cfg.map_image ? "Kortbillede er valgt" : "Intet billede valgt"}</span></div>
          <p class="help">Klik på kortet for at placere H (huset). Angiv derefter målestokken ovenfor. Kameraer og heatmap-punkter bruger meterkoordinater relativt til H, hvor X er øst og Y er nord.</p>
          <div class="map-frame" id="map-frame">${img}<span class="pin" style="--pin-x:${alcNumber(cfg.home_x_pct) ?? 50}%;--pin-y:${alcNumber(cfg.home_y_pct) ?? 50}%"></span></div>
          <div class="grid"><label class="field">Husets X-position (%)<input type="number" min="0" max="100" step="0.1" data-config="home_x_pct" value="${alcEscape(cfg.home_x_pct ?? 50)}"></label><label class="field">Husets Y-position (%)<input type="number" min="0" max="100" step="0.1" data-config="home_y_pct" value="${alcEscape(cfg.home_y_pct ?? 50)}"></label></div>
        </section>
        <section class="section"><h3>MQTT- og statusentiteter</h3><p class="help">Vælg de entiteter, der skal levere liveværdier. Felter må gerne stå tomme, hvis du ikke har den pågældende sensor.</p><div class="grid">${fields}</div></section>
        <section class="section"><h3>JSON-attributter til historik og kortlag</h3><p class="help">For hændelseslog, heatmap og kameraer kan kilden være en sensor med en JSON-attribut eller en JSON-array som state.</p><div class="grid"><label class="field">Attribut med hændelser<input type="text" data-config="events_attribute" value="${alcEscape(cfg.events_attribute || "events")}"></label><label class="field">Attribut med heatmap-celler<input type="text" data-config="heatmap_attribute" value="${alcEscape(cfg.heatmap_attribute || "cells")}"></label><label class="field">Attribut med kameraer<input type="text" data-config="cameras_attribute" value="${alcEscape(cfg.cameras_attribute || "cameras")}"></label><label class="field">Vis kameraer på kortet<select data-config="show_cameras"><option value="true">Ja</option><option value="false">Nej</option></select></label></div></section>
      </div>`;
    for (const [key] of ALC_FIELDS) {
      const el = this.shadowRoot.querySelector(`[data-entity="${key}"]`); if (el) el.value = entities[key] || "";
    }
    const show = this.shadowRoot.querySelector('[data-config="show_cameras"]'); if (show) show.value = String(cfg.show_cameras !== false);
    this.shadowRoot.querySelectorAll("[data-entity]").forEach((el) => el.addEventListener("change", () => { const next = structuredClone(this._config); next.entities = {...(next.entities||{}), [el.dataset.entity]:el.value}; this._commit(next); }));
    this.shadowRoot.querySelectorAll("[data-config]").forEach((el) => el.addEventListener("change", () => { const next = structuredClone(this._config); const k=el.dataset.config; next[k] = el.type === "number" ? Number(el.value) : (el.value === "true" ? true : el.value === "false" ? false : el.value); this._commit(next); }));
    this.shadowRoot.getElementById("choose-map").addEventListener("click", () => this.shadowRoot.getElementById("map-file").click());
    this.shadowRoot.getElementById("remove-map").addEventListener("click", () => { const next=structuredClone(this._config); delete next.map_image; delete next.map_width; delete next.map_height; this._commit(next); });
    this.shadowRoot.getElementById("map-file").addEventListener("change", (e) => this._readMap(e.target.files?.[0]));
    this.shadowRoot.getElementById("map-frame").addEventListener("click", (e) => {
      const r=e.currentTarget.getBoundingClientRect(); const x=Math.max(0,Math.min(100,((e.clientX-r.left)/r.width)*100)); const y=Math.max(0,Math.min(100,((e.clientY-r.top)/r.height)*100));
      const next=structuredClone(this._config); next.home_x_pct=Number(x.toFixed(1)); next.home_y_pct=Number(y.toFixed(1)); this._commit(next);
    });
  }
  async _readMap(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { alert("Vælg en billedfil."); return; }
    try {
      const source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
      const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=source;});
      const max=1800, ratio=Math.min(1,max/Math.max(image.width,image.height)); const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
      canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL("image/webp",0.82);
      const next=structuredClone(this._config); next.map_image=data; next.map_width=canvas.width; next.map_height=canvas.height;
      this._commit(next);
    } catch (e) { alert(`Kunne ikke indlæse kortbilledet: ${e.message || e}`); }
  }
  _commit(config) { this._config=config; this.dispatchEvent(new CustomEvent("config-changed",{detail:{config},bubbles:true,composed:true})); this._render(); }
}

class AcousticLocatorCard extends HTMLElement {
  constructor() {
    super(); this.attachShadow({mode:"open"}); this._config={}; this._tab="live"; this._query=""; this._category="all"; this._visibleEvents=30; this._period="24h"; this._heatCategory="all";
  }
  static getConfigElement() { return document.createElement("acoustic-locator-card-editor"); }
  static getStubConfig() { return {title:"Acoustic Locator",refresh_interval:5,events_limit:30,show_cameras:true,meters_per_pixel:0.1,home_x_pct:50,home_y_pct:50,entities:{}}; }
  setConfig(config) { this._config={...this.constructor.getStubConfig(),...config,entities:{...(config.entities||{})}}; this._render(); }
  set hass(hass) { this._hass=hass; this._render(); }
  getCardSize() { return 8; }
  _state(key) { const id=this._config.entities?.[key]; return id && this._hass?.states?.[id] || null; }
  _value(key) { return this._state(key)?.state ?? null; }
  _attr(key, name) { return this._state(key)?.attributes?.[name] ?? null; }
  _json(key, attrName) {
    const s=this._state(key); if (!s) return null;
    let v=attrName ? s.attributes?.[attrName] : null;
    if (v == null) v=alcParse(s.state);
    if (typeof v === "string") v=alcParse(v);
    return v;
  }
  _latestEvent() {
    const raw=this._json("latest_event", "event") || this._json("latest_event", "latest_event");
    if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
    const az=alcNumber(this._value("azimuth"));
    return {direction:this._value("direction"),azimuth:az,distance:alcNumber(this._value("distance")),sound:this._value("sound"),confidence:alcNumber(this._value("confidence")),method:this._value("method"),reference:this._value("reference"),detected:this._value("detected"),epoch:alcNumber(this._attr("latest_event","epoch"))};
  }
  _events() {
    let v=this._json("events",this._config.events_attribute||"events");
    if (v && !Array.isArray(v)) v=v.history||v.events||v.items||v.data||[];
    return Array.isArray(v)?v:[];
  }
  _heatmap() {
    let v=this._json("heatmap",this._config.heatmap_attribute||"cells");
    if (Array.isArray(v)) return {cells:v};
    if (v && typeof v === "object") return v;
    return null;
  }
  _cameras() {
    let v=this._json("cameras",this._config.cameras_attribute||"cameras");
    if (v && !Array.isArray(v)) v=v.cameras||v.items||[];
    return Array.isArray(v)?v:[];
  }
  _statusChip(key, fallback="Ukendt") { const v=this._value(key); return v===null?fallback:String(v); }
  _render() {
    if (!this._hass || !this.shadowRoot) return;
    const latest=this._latestEvent(), events=this._events(), cameras=this._cameras();
    const direction=latest.direction || alcCompass(latest.azimuth) || "Ukendt";
    const az=alcNumber(latest.azimuth), dist=alcNumber(latest.distance);
    const detectedRaw=latest.detected ?? this._value("detected");
    const active=["on","true","1","yes"].includes(String(detectedRaw??"").toLowerCase()) || (latest.id && latest.epoch && Date.now()/1000-alcNumber(latest.epoch)<20);
    const title=alcEscape(this._config.title||"Acoustic Locator");
    const mqtt=alcEscape(this._statusChip("mqtt_status", "Ikke valgt")); const ai=alcEscape(this._statusChip("ai_status", "Ikke valgt"));
    const map=this._renderMap(latest,cameras);
    const rows=this._renderEvents(events);
    const heat=this._renderHeatmap(this._heatmap());
    this.shadowRoot.innerHTML=`
      <style>
      :host{display:block;color:var(--primary-text-color);font-family:var(--paper-font-body1_-_font-family,Arial,sans-serif)}
      *{box-sizing:border-box}.root{display:grid;gap:12px}.head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.head h2{font-size:18px;margin:0}.tabs{display:flex;gap:6px;flex-wrap:wrap}.tabs button,.filter button{border:1px solid var(--divider-color);border-radius:8px;background:var(--secondary-background-color);color:var(--primary-text-color);padding:7px 11px;cursor:pointer}.tabs button.active{background:var(--primary-color);color:var(--text-primary-color);border-color:var(--primary-color)}
      .panel{border:1px solid var(--divider-color);border-radius:12px;background:var(--card-background-color);padding:12px;min-width:0}.grid{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(230px,.8fr);gap:12px}.mapbox{position:relative;overflow:hidden;border-radius:9px;background:var(--secondary-background-color);width:100%;aspect-ratio:${Math.max(0.35,Math.min(3,(Number(this._config.map_width)||1000)/(Number(this._config.map_height)||1000)))};border:1px solid var(--divider-color)}.mapbox img{display:block;width:100%;height:100%;object-fit:fill}.mapbox svg{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}.missing-map{height:100%;display:grid;place-items:center;padding:25px;text-align:center;color:var(--secondary-text-color);font-size:13px}
      .metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}.metric{border:1px solid var(--divider-color);border-radius:9px;padding:9px;min-width:0}.metric small{display:block;color:var(--secondary-text-color);font-size:11px}.metric strong{display:block;font-size:18px;overflow-wrap:anywhere;margin-top:3px}.metric span{display:block;color:var(--secondary-text-color);font-size:11px;margin-top:2px;overflow-wrap:anywhere}.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.chip{font-size:11px;padding:4px 7px;border-radius:6px;background:var(--secondary-background-color);border:1px solid var(--divider-color)}
      .muted{color:var(--secondary-text-color);font-size:12px;line-height:1.45}.subhead{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.subhead h3{font-size:14px;margin:0}.filters{display:flex;gap:7px;flex-wrap:wrap;margin:8px 0}.filters input,.filters select,.select{min-height:36px;border:1px solid var(--divider-color);border-radius:7px;background:var(--card-background-color);color:var(--primary-text-color);padding:6px 8px;max-width:100%}.filters input{flex:1;min-width:150px}.events{display:grid;gap:0}.event{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:9px 0;border-bottom:1px solid var(--divider-color);align-items:center}.event:last-child{border-bottom:0}.event strong{font-size:13px}.event .meta{font-size:11px;color:var(--secondary-text-color);margin-top:3px}.event .right{text-align:right;font-size:12px}.loadmore{margin-top:10px}.loadmore button{border:1px solid var(--divider-color);border-radius:8px;padding:7px 11px;background:var(--secondary-background-color);color:var(--primary-text-color)}.heatbox{position:relative;border-radius:9px;overflow:hidden;border:1px solid var(--divider-color);background:var(--secondary-background-color)}.heatbox img{width:100%;display:block}.heatbox svg{position:absolute;inset:0;width:100%;height:100%}.heatControls{display:flex;gap:7px;flex-wrap:wrap;margin:8px 0}.heatControls select{border:1px solid var(--divider-color);border-radius:7px;padding:7px;background:var(--card-background-color);color:var(--primary-text-color)}
      @media(max-width:650px){.grid{grid-template-columns:1fr}.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
      </style>
      <div class="root">
        <div class="head"><h2>${title}</h2><nav class="tabs"><button data-tab="live" class="${this._tab==="live"?"active":""}">LIVE</button><button data-tab="events" class="${this._tab==="events"?"active":""}">EVENTS</button><button data-tab="heatmap" class="${this._tab==="heatmap"?"active":""}">HEATMAP</button></nav></div>
        ${this._tab==="live"?`<div class="grid"><section class="panel"><div class="subhead"><h3>Akustisk situationskort</h3><span class="chip">NORD OP</span></div>${map}<p class="muted">Pilen vises kun, når en azimut er tilgængelig fra den valgte entitet. Den er et visuelt estimat – ikke en garanti for trianguleret position.</p></section><section class="panel"><div class="subhead"><h3>${active?"Seneste registrering":"Lytter efter hændelser"}</h3><span class="chip">${active?"LYD":"OVERVÅGER"}</span></div><div class="metrics"><div class="metric"><small>Retning</small><strong>${alcEscape(active?direction:"—")}</strong><span>${active&&az!==null?`${az.toFixed(1)}° fra nord`:"Ingen retning"}</span></div><div class="metric"><small>Afstand</small><strong>${active&&dist!==null?`${dist.toFixed(1)} m`:"—"}</strong><span>Fra H / huset</span></div><div class="metric"><small>AI-lyd</small><strong>${alcEscape(active?(latest.sound||this._value("sound")||"Ikke klassificeret"):"—")}</strong><span>${latest.confidence!=null?`Score ${latest.confidence}`:this._value("confidence")??""}</span></div><div class="metric"><small>Metode</small><strong>${alcEscape(active?(latest.method||this._value("method")||"—"):"—")}</strong><span>${alcEscape(active?(latest.reference||this._value("reference")||""):"")}</span></div></div><div class="chips"><span class="chip">MQTT: ${mqtt}</span><span class="chip">AI: ${ai}</span><span class="chip">${cameras.length?`${cameras.length} kameraer`:"Kameraliste ikke valgt"}</span></div><p class="muted">${latest.time?alcEscape(latest.time):latest.epoch?alcFormatTime(latest.epoch):"Vælg entiteter i kortets visuelle editor."}</p></section></div>`:this._tab==="events"?`<section class="panel"><div class="subhead"><h3>Hændelseslog</h3><span class="chip">${events.length} tilgængelige</span></div><div class="filters"><input id="search" type="search" placeholder="Søg i hændelser…" value="${alcEscape(this._query)}"><select id="category">${ALC_CATEGORIES.map(([v,l])=>`<option value="${v}" ${v===this._category?"selected":""}>${l}</option>`).join("")}</select></div>${rows}<div class="loadmore"><button id="more">Vis flere</button></div><p class="muted">Kortet søger i alle hændelser, som kildens JSON-attribut leverer. MQTT-sensoren skal derfor indeholde hele den ønskede historik – et enkelt latest-event-signal er ikke en historik.</p></section>`:`<section class="panel"><div class="subhead"><h3>Akkumuleret lydaktivitet</h3><span class="chip">${this._heatmap()?"Data tilgængelig":"Afventer heatmap-entity"}</span></div><div class="heatControls"><select id="period">${ALC_PERIODS.map(([v,l])=>`<option value="${v}" ${v===this._period?"selected":""}>${l}</option>`).join("")}</select><select id="heat-category">${ALC_CATEGORIES.map(([v,l])=>`<option value="${v}" ${v===this._heatCategory?"selected":""}>${l}</option>`).join("")}</select></div>${heat}<p class="muted">Heatmap-cellen skal indeholde x/y i meter relativt til huset (X øst, Y nord) og eventuelt count/category. Periodevælgeren filtrerer payloads, der indeholder periods-objekter; ellers er visningen det datasæt, som MQTT-entiteten leverer.</p></section>`}
      </div>`;
    this.shadowRoot.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{this._tab=b.dataset.tab;this._render();}));
    const search=this.shadowRoot.getElementById("search"); if(search) search.addEventListener("input",()=>{this._query=search.value;const pos=search.selectionStart;this._render();const next=this.shadowRoot.getElementById("search");next?.focus();next?.setSelectionRange(pos,pos);});
    const category=this.shadowRoot.getElementById("category"); if(category) category.addEventListener("change",()=>{this._category=category.value;this._render();});
    const more=this.shadowRoot.getElementById("more"); if(more) more.addEventListener("click",()=>{this._visibleEvents+=30;this._render();});
    const period=this.shadowRoot.getElementById("period"); if(period) period.addEventListener("change",()=>{this._period=period.value;this._render();});
    const heatCat=this.shadowRoot.getElementById("heat-category"); if(heatCat) heatCat.addEventListener("change",()=>{this._heatCategory=heatCat.value;this._render();});
  }
  _renderMap(latest,cameras) {
    const w=Number(this._config.map_width)||1000, h=Number(this._config.map_height)||1000;
    const hx=w*(alcNumber(this._config.home_x_pct)??50)/100, hy=h*(alcNumber(this._config.home_y_pct)??50)/100;
    const scale=alcNumber(this._config.meters_per_pixel)||0.1; let overlay=`<circle cx="${hx}" cy="${hy}" r="10" fill="#0c1a28" stroke="#51dec0" stroke-width="4"/><text x="${hx+14}" y="${hy-12}" fill="#ffffff" font-size="19" stroke="#07111d" stroke-width="4" paint-order="stroke">H</text>`;
    const az=alcNumber(latest.azimuth), dist=alcNumber(latest.distance);
    const detected=String(latest.detected??this._value("detected")??"").toLowerCase();
    const active=["on","true","1","yes"].includes(detected) || (latest.id && latest.epoch && Date.now()/1000-alcNumber(latest.epoch)<20);
    if(active && az!==null) {
      const length=dist!==null?Math.min(Math.max(w,h)*0.48,dist/scale):Math.max(w,h)*0.27;
      const r=az*Math.PI/180, tx=hx+Math.sin(r)*length, ty=hy-Math.cos(r)*length;
      overlay+=`<line x1="${hx}" y1="${hy}" x2="${tx}" y2="${ty}" stroke="#35d4ba" stroke-width="5" stroke-linecap="round"/><circle cx="${tx}" cy="${ty}" r="8" fill="#f2a64b" stroke="#fff" stroke-width="2"/><text x="${tx+12}" y="${ty-12}" fill="#fff" font-size="16" stroke="#07111d" stroke-width="4" paint-order="stroke">${alcEscape(latest.direction||alcCompass(az))}</text>`;
    }
    if(this._config.show_cameras!==false) cameras.forEach((c,i)=>{const p=c.position||c.xy;if(!Array.isArray(p)||p.length<2)return;const x=hx+Number(p[0])/scale,y=hy-Number(p[1])/scale;if(!Number.isFinite(x)||!Number.isFinite(y))return;overlay+=`<circle cx="${x}" cy="${y}" r="7" fill="#4ba9e8" stroke="#fff" stroke-width="2"/><text x="${x+10}" y="${y-8}" fill="#fff" font-size="14" stroke="#07111d" stroke-width="4" paint-order="stroke">${alcEscape(c.name||`Kamera ${i+1}`)}</text>`;});
    const image=this._config.map_image?`<image href="${this._config.map_image}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>`:`<rect x="0" y="0" width="${w}" height="${h}" fill="#152438"/><text x="${w/2}" y="${h/2}" text-anchor="middle" fill="#b7c5d6" font-size="22">Upload et kort i kortets visuelle editor</text>`;
    return `<div class="mapbox"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${image}${overlay}</svg></div>`;
  }
  _renderEvents(events) {
    const filtered=events.filter(e=>{
      const cls=e.classification||{}; const category=cls.category||e.category||"unclassified";
      const text=[e.time,e.label,e.sound,cls.label,cls.category,e.direction,e.estimate?.direction,e.reference,e.ai_label].join(" ").toLowerCase();
      return (this._category==="all" || category===this._category) && (!this._query || text.includes(this._query.toLowerCase()));
    });
    const shown=filtered.slice(0,this._visibleEvents);
    if(!events.length) return `<p class="muted">Ingen hændelseslog-entitet valgt, eller kilden indeholder endnu ingen hændelser.</p>`;
    if(!shown.length) return `<p class="muted">Ingen hændelser matcher søgningen.</p>`;
    return `<div class="events">${shown.map(e=>{const est=e.estimate||{};const label=e.classification?.label||e.sound||e.label||"Ukendt lyd";const dir=e.direction||est.direction||(est.azimuth!=null?alcCompass(est.azimuth):"Ukendt retning");const dist=e.distance??est.distance;return `<div class="event"><div><strong>${alcEscape(label)}</strong><div class="meta">${alcEscape(alcFormatTime(e.epoch??e.timestamp??e.time))} · ${alcEscape(e.reference||e.camera||"")}</div></div><div class="right"><strong>${alcEscape(dir)}</strong><div class="meta">${dist==null?"—":`${alcEscape(dist)} m`}</div></div></div>`;}).join("")}</div>`;
  }
  _renderHeatmap(data) {
    if(!data) return `<p class="muted">Vælg en MQTT-/HA-entitet med heatmap-data i kortets visuelle editor.</p>`;
    let selected=data;
    if(data.periods && data.periods[this._period]) selected=data.periods[this._period];
    let cells=Array.isArray(selected)?selected:(selected.cells||selected.points||[]);
    if(this._heatCategory!=="all") cells=cells.filter(c=>(c.category||"unclassified")===this._heatCategory);
    const w=Number(this._config.map_width)||1000,h=Number(this._config.map_height)||1000,hx=w*(alcNumber(this._config.home_x_pct)??50)/100,hy=h*(alcNumber(this._config.home_y_pct)??50)/100,scale=alcNumber(this._config.meters_per_pixel)||0.1;
    const circles=cells.map(c=>{const x=hx+Number(c.x||0)/scale,y=hy-Number(c.y||0)/scale,r=Math.min(80,10+Math.sqrt(Math.max(1,Number(c.count||1)))*7);if(!Number.isFinite(x)||!Number.isFinite(y))return "";return `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff9e43" opacity=".28"/><circle cx="${x}" cy="${y}" r="${Math.max(3,r*.22)}" fill="#ffd27b" opacity=".75"/>`;}).join("");
    const image=this._config.map_image?`<image href="${this._config.map_image}" width="${w}" height="${h}" preserveAspectRatio="none"/>`:`<rect width="${w}" height="${h}" fill="#152438"/>`;
    return `<div class="heatbox" style="aspect-ratio:${w}/${h}"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${image}${circles}<circle cx="${hx}" cy="${hy}" r="8" fill="#46d9bd" stroke="#fff" stroke-width="2"/><text x="${hx+12}" y="${hy-10}" fill="white" font-size="17" stroke="#07111d" stroke-width="4" paint-order="stroke">H</text></svg></div><p class="muted">${cells.length} heatmap-celler · ${alcEscape(selected.period||this._period)}</p>`;
  }
}

if (!customElements.get("acoustic-locator-card-editor")) customElements.define("acoustic-locator-card-editor",AcousticLocatorCardEditor);
if (!customElements.get("acoustic-locator-card")) customElements.define("acoustic-locator-card",AcousticLocatorCard);
window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type==="acoustic-locator-card")) window.customCards.push({type:"acoustic-locator-card",name:"Acoustic Locator Card",description:"MQTT-based acoustic event overview with configurable map, event list and heatmap."});
console.info(`%c ACOUSTIC-LOCATOR-CARD %c ${ALC_VERSION} `,"background:#12304a;color:#fff;font-weight:bold","background:#237c72;color:#fff;font-weight:bold");
