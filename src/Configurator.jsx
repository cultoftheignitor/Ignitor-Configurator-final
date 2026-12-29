import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  CANVAS_W,
  CANVAS_H,
  bodyShapeOptions,
  stringCountOptions,
  pickupOptions,
  pickupChoices,
  stringCountPatch,
  headstockOptions,
  fretboardOptions,
  logoOptions,
  tuningPegOptions,
  burstToneOptions,
  stringerWoodOptions,
  buildLayers,
  renderLayersToCanvas,
} from "./guitarLayers";
import CanvasPreview from "./CanvasPreview";

// Resolution multiplier for "Download PNG" (2 = 4266 x 8000 px).
const EXPORT_SCALE = 2;
// Phones and tablets can't make an image that large: iPhones before iOS 18 stop at 16.7 million pixels.
const TOUCH_EXPORT_SCALE = 1;

// Safari (the only browser with GestureEvent; every iPhone browser is Safari inside) gives each
// layer of the DOM preview its own full-size surface and runs out of memory, so it gets one canvas.
const isTouch = window.matchMedia("(pointer: coarse)").matches;
const needsCanvasPreview = isTouch || "GestureEvent" in window;

// The compact layout (one guitar above or beside the menus) is for screens too narrow for two
// guitars, and for phones held sideways. index.css has the same condition; change both together.
const compactQuery = window.matchMedia("(max-width: 1100px), (max-width: 1250px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)");

function useCompactLayout() {
  return useSyncExternalStore(
    (onChange) => {
      compactQuery.addEventListener("change", onChange);
      return () => compactQuery.removeEventListener("change", onChange);
    },
    () => compactQuery.matches
  );
}

const fullSize = { position: "absolute", top: 0, left: 0, width: `${CANVAS_W}px`, height: `${CANVAS_H}px`, pointerEvents: "none" };

function maskStyle(src) {
  const m = { image: `url(${src})`, repeat: "no-repeat", position: "0 0", size: "100% 100%" };
  return {
    WebkitMaskImage: m.image, WebkitMaskRepeat: m.repeat, WebkitMaskPosition: m.position, WebkitMaskSize: m.size,
    maskImage: m.image, maskRepeat: m.repeat, maskPosition: m.position, maskSize: m.size,
  };
}

function cssTransform({ transform: tr, scale, offsetY }) {
  const steps = [];
  if (offsetY) steps.push(`translate(0, ${offsetY}px)`);
  if (scale) steps.push(`translate(${scale.x}px, ${scale.y}px) scale(${scale.factor}) translate(${-scale.x}px, ${-scale.y}px)`);
  if (tr) {
    steps.push(
      `translate(${tr.originX + tr.dx}px, ${tr.originY + tr.dy}px) rotate(${tr.rotateDeg}deg) translate(${-tr.originX}px, ${-tr.originY}px)`
    );
  }
  return steps.length ? { transform: steps.join(" "), transformOrigin: "0 0" } : {};
}

// Renders one entry of buildLayers() as DOM, mirroring renderLayersToCanvas().
function Layer({ layer }) {
  const effects = {
    ...(layer.blend && { mixBlendMode: layer.blend }),
    ...(layer.opacity != null && { opacity: layer.opacity }),
    ...cssTransform(layer),
    ...(layer.rows && { clipPath: `inset(${layer.rows[0]}px 0 ${CANVAS_H - layer.rows[1]}px 0)` }),
  };
  if (layer.color) {
    return <div style={{ ...fullSize, backgroundColor: layer.color, ...(layer.mask && maskStyle(layer.mask)), ...effects }} />;
  }
  if (layer.mask) {
    // Cut the image to the mask first, then blend the result, as the canvas export does.
    return (
      <div style={{ ...fullSize, ...maskStyle(layer.mask), ...effects }}>
        <img src={layer.src} alt="" />
      </div>
    );
  }
  return <img src={layer.src} alt="" style={effects} />;
}

function GuitarCanvas({ cfg, scale, onActivate, isActive, panelRef, onCanvas }) {
  const layers = buildLayers(cfg);
  return (
    <div className={`panel ${isActive ? "panel-active" : ""}`} onClick={onActivate}>
      <div
        className="scale-outer"
        style={{ width: `${Math.round(CANVAS_W * scale)}px`, height: `${Math.round(CANVAS_H * scale)}px` }}
      >
        {onCanvas ? (
          <CanvasPreview layers={layers} scale={scale} />
        ) : (
          <div className="scale-inner" style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
            <div ref={panelRef} className="body-container" style={{ position: "relative", width: `${CANVAS_W}px`, height: `${CANVAS_H}px` }}>
              {layers.map((layer) => (
                <Layer key={layer.key} layer={layer} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Configurator() {
  const defaultConfig = {
    bodyShape: "ignitor",
    strings: 6,
    toneHoles: false,
    bodyStyle: "beveled",
    headstockStyle: "asm",
    fretboardStyle: "ebony",
    bodyColor: "#34027aff",
    headstockMatches: true,
    headstockColor: "#34027aff",
    bodyBinding: false,
    bodyBindingColor: "#ffffff",
    fretboardBinding: false,
    fretboardBindingColor: "#ffffff",
    headstockBinding: false,
    headstockBindingColor: "#ffffff",
    inlayStyle: "none",
    bodyBurst: true,
    bodyBurstColor: "#000000",
    bodyBurstTones: 2,
    bodyBurstMiddleColor: "#1b3fd0",
    headstockBurst: true,
    headstockBurstColor: "#000000",
    headstockBurstTones: 2,
    headstockBurstMiddleColor: "#1b3fd0",
    logo: "swhite",
    bodyTexture: "quilt",
    headstockTexture: "quilt",
    bridgePickupAngle: "default",
    bridge: "Floyd Chrome",
    controls: "vst",
    controlsStyle: "chrome",
    tuningPegColor: "chrome",
    bridgePickup: "chrome",
    middlePickup: "none",
    neckPickup: "chrome",
    bridgePickupRingless: false,
    middlePickupRingless: false,
    neckPickupRingless: false,
    stringers: false,
    stringerWood: "dark",
  };

  const [configs, setConfigs] = useState([
    { ...defaultConfig, _label: "Panel A" },
    { ...defaultConfig, bodyColor: "#0b5e2aff", _label: "Panel B" },
  ]);
  const [activePanel, setActivePanel] = useState(0);
  const previewAreaRef = useRef(null);
  const panelRefs = [useRef(null), useRef(null)];
  const [scale, setScale] = useState(0); // until the preview area is measured
  const compact = useCompactLayout();

  useEffect(() => {
    function computeScale() {
      const area = previewAreaRef.current;
      if (!area) return;
      if (compact) {
        // One guitar, always shown whole. The CSS leaves the margin around it.
        const style = getComputedStyle(area);
        const w = area.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        const h = area.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        setScale(Math.max(Math.min(w / CANVAS_W, h / CANVAS_H), 0.02));
        return;
      }
      const padding = 20;
      const gap = 20;
      const availableW = area.clientWidth - padding;
      const availableH = area.clientHeight - padding;
      const wScale = availableW > 0 ? availableW / (CANVAS_W * 2 + gap) : 0.3;
      const hScale = availableH > 0 ? availableH / CANVAS_H : 0.3;
      const newScale = Math.min(wScale, hScale, 0.5);
      setScale(newScale > 0.2 ? newScale : 0.2);
    }
    computeScale();
    window.addEventListener("resize", computeScale);
    return () => window.removeEventListener("resize", computeScale);
  }, [compact]);

  function updateActiveConfig(patch) {
    setConfigs((prev) =>
      prev.map((c, i) =>
        i === activePanel
          ? {
              ...c,
              ...patch,
              bodyBinding: patch.bodyStyle === "beveled" ? false : patch.bodyBinding ?? c.bodyBinding,
            }
          : c
      )
    );
  }

  async function downloadPNG() {
    try {
      const active = configs[activePanel];
      const canvas = await renderLayersToCanvas(buildLayers(active), compact || isTouch ? TOUCH_EXPORT_SCALE : EXPORT_SCALE);
      const link = document.createElement("a");
      link.download = `guitar-config-${active._label.toLowerCase().replace(" ", "-")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (error) {
      console.error("Failed to generate PNG:", error);
      alert("Failed to download PNG. Please try again.");
    }
  }

  const cfg = configs[activePanel];

  return (
    <div className="app-root">
      <div className="topbar">
        <div className="brand">BC Rich Ignitor Configurator</div>
        <a className="coffee-link" href="https://buymeacoffee.com/cultoftheignitor" target="_blank" rel="noreferrer">Buy me a coffee ☕</a>
      </div>
      <div className="container">
        <div className="sidebar">
          <h1>{cfg._label}</h1>

          <label>Body Shape</label>
          <select value={cfg.bodyShape} onChange={(e) => updateActiveConfig({ bodyShape: e.target.value })}>
            {Object.entries(bodyShapeOptions).map(([key, { label }]) => (
              <option value={key} key={key}>{label}</option>
            ))}
          </select>

          <label>Strings</label>
          <select value={cfg.strings} onChange={(e) => updateActiveConfig(stringCountPatch(cfg, Number(e.target.value)))}>
            {Object.entries(stringCountOptions).map(([key, label]) => (
              <option value={key} key={key}>{label}</option>
            ))}
          </select>

          {cfg.strings === 7 && (
            <label>
              <input type="checkbox" checked={cfg.toneHoles} onChange={(e) => updateActiveConfig({ toneHoles: e.target.checked })} />
              Tone Holes
            </label>
          )}

          <label>Body Style</label>
          <select value={cfg.bodyStyle} onChange={(e) => updateActiveConfig({ bodyStyle: e.target.value })}>
            <option value="flat">Flat-top</option>
            <option value="beveled">Beveled</option>
          </select>

          <label>Headstock Style</label>
          <select value={cfg.headstockStyle} onChange={(e) => updateActiveConfig({ headstockStyle: e.target.value })}>
            {Object.entries(headstockOptions).map(([key, { label }]) => (
              <option value={key} key={key}>{label}</option>
            ))}
          </select>

          <label>Fretboard Style</label>
          <select value={cfg.fretboardStyle} onChange={(e) => updateActiveConfig({ fretboardStyle: e.target.value })}>
            {Object.entries(fretboardOptions).map(([key, { label }]) => (
              <option value={key} key={key}>{label}</option>
            ))}
          </select>

          <label>Logo</label>
          <select value={cfg.logo} onChange={(e) => updateActiveConfig({ logo: e.target.value })}>
            {Object.entries(logoOptions).map(([key, { label }]) => (
              <option value={key} key={key}>{label}</option>
            ))}
          </select>

          <label>Inlay Style</label>
          <select value={cfg.inlayStyle} onChange={(e) => updateActiveConfig({ inlayStyle: e.target.value })}>
            <option value="none">No Inlays</option>
            <option value="largeDiamondsMOP">Large Diamonds MOP</option>
            <option value="largeDiamondsBlack">Large Diamonds Black</option>
            <option value="smallDiamondsMOP">Small Diamonds MOP</option>
            <option value="smallDiamondsBlack">Small Diamonds Black</option>
            <option value="spearheadsMOP">Spearheads MOP</option>
            <option value="spearheadsBlack">Spearheads Black</option>
          </select>

          <label>Body Color</label>
          <input type="color" value={cfg.bodyColor} onChange={(e) => updateActiveConfig({ bodyColor: e.target.value })} />

          <label>Body Texture</label>
          <select value={cfg.bodyTexture} onChange={(e) => updateActiveConfig({ bodyTexture: e.target.value })}>
            <option value="solid">Solid</option>
            <option value="plain">Plain</option>
            <option value="quilt">Quilt</option>
            <option value="flamed">Flamed</option>
          </select>

          <label>
            <input type="checkbox" checked={cfg.stringers} onChange={(e) => updateActiveConfig({ stringers: e.target.checked })} />
            Stringers
          </label>
          {cfg.stringers && (
            <>
              <label>Stringer Wood</label>
              <select value={cfg.stringerWood} onChange={(e) => updateActiveConfig({ stringerWood: e.target.value })}>
                {Object.entries(stringerWoodOptions).map(([key, { label }]) => (
                  <option value={key} key={key}>{label}</option>
                ))}
              </select>
            </>
          )}

          <label>
            <input type="checkbox" checked={cfg.bodyBurst} onChange={(e) => updateActiveConfig({ bodyBurst: e.target.checked })} />
            Body Burst
          </label>
          {cfg.bodyBurst && (
            <>
              <label>Body Burst Style</label>
              <select value={cfg.bodyBurstTones} onChange={(e) => updateActiveConfig({ bodyBurstTones: Number(e.target.value) })}>
                {Object.entries(burstToneOptions).map(([key, label]) => (
                  <option value={key} key={key}>{label}</option>
                ))}
              </select>
              <label>Burst Edge Color</label>
              <input type="color" value={cfg.bodyBurstColor} onChange={(e) => updateActiveConfig({ bodyBurstColor: e.target.value })} />
              {cfg.bodyBurstTones === 3 && (
                <>
                  <label>Body Burst Middle Color</label>
                  <input type="color" value={cfg.bodyBurstMiddleColor} onChange={(e) => updateActiveConfig({ bodyBurstMiddleColor: e.target.value })} />
                </>
              )}
            </>
          )}

          <label>
            <input type="checkbox" checked={cfg.headstockMatches} onChange={(e) => updateActiveConfig({ headstockMatches: e.target.checked })} />
            Headstock color matches the body
          </label>
          {!cfg.headstockMatches && (
            <>
              <label>Headstock Texture</label>
              <select value={cfg.headstockTexture} onChange={(e) => updateActiveConfig({ headstockTexture: e.target.value })}>
                <option value="solid">Solid</option>
                <option value="plain">Plain</option>
                <option value="quilt">Quilt</option>
                <option value="flamed">Flamed</option>
              </select>
            </>
          )}
          {!cfg.headstockMatches && (
            <>
              <label>Headstock Color</label>
              <input type="color" value={cfg.headstockColor} onChange={(e) => updateActiveConfig({ headstockColor: e.target.value })} />
            </>
          )}

          <label>
            <input type="checkbox" checked={cfg.headstockBurst} onChange={(e) => updateActiveConfig({ headstockBurst: e.target.checked })} />
            Headstock Burst
          </label>
          {cfg.headstockBurst && (
            <>
              <label>Headstock Burst Style</label>
              <select value={cfg.headstockBurstTones} onChange={(e) => updateActiveConfig({ headstockBurstTones: Number(e.target.value) })}>
                {Object.entries(burstToneOptions).map(([key, label]) => (
                  <option value={key} key={key}>{label}</option>
                ))}
              </select>
              <label>Headstock Burst Color</label>
              <input type="color" value={cfg.headstockBurstColor} onChange={(e) => updateActiveConfig({ headstockBurstColor: e.target.value })} />
              {cfg.headstockBurstTones === 3 && (
                <>
                  <label>Headstock Burst Middle Color</label>
                  <input type="color" value={cfg.headstockBurstMiddleColor} onChange={(e) => updateActiveConfig({ headstockBurstMiddleColor: e.target.value })} />
                </>
              )}
            </>
          )}

          {cfg.bodyStyle !== "beveled" && (
            <>
              <label>
                <input type="checkbox" checked={cfg.bodyBinding} onChange={(e) => updateActiveConfig({ bodyBinding: e.target.checked })} />
                Body Binding
              </label>
              {cfg.bodyBinding && (
                <>
                  <label>Body Binding Color</label>
                  <input type="color" value={cfg.bodyBindingColor} onChange={(e) => updateActiveConfig({ bodyBindingColor: e.target.value })} />
                </>
              )}
            </>
          )}

          <label>
            <input type="checkbox" checked={cfg.fretboardBinding} onChange={(e) => updateActiveConfig({ fretboardBinding: e.target.checked })} />
            Fretboard Binding
          </label>
          {cfg.fretboardBinding && (
            <>
              <label>Fretboard Binding Color</label>
              <input type="color" value={cfg.fretboardBindingColor} onChange={(e) => updateActiveConfig({ fretboardBindingColor: e.target.value })} />
            </>
          )}

          <label>
            <input type="checkbox" checked={cfg.headstockBinding} onChange={(e) => updateActiveConfig({ headstockBinding: e.target.checked })} />
            Headstock Binding
          </label>
          {cfg.headstockBinding && (
            <>
              <label>Headstock Binding Color</label>
              <input type="color" value={cfg.headstockBindingColor} onChange={(e) => updateActiveConfig({ headstockBindingColor: e.target.value })} />
            </>
          )}

          <label>Bridge Pickup</label>
          <select value={cfg.bridgePickup} onChange={(e) => updateActiveConfig({ bridgePickup: e.target.value })}>
            {pickupChoices(cfg.strings).map(([key, { label }]) => (
              <option value={key} key={key}>{label}</option>
            ))}
          </select>
          {pickupOptions[cfg.bridgePickup].hasRingless && (
            <label>
              <input type="checkbox" checked={cfg.bridgePickupRingless} onChange={(e) => updateActiveConfig({ bridgePickupRingless: e.target.checked })} />
              No Ring (Bridge Pickup)
            </label>
          )}
          {cfg.middlePickup === "none" && cfg.bridgePickup !== "none" && (
            <>
              <label>Bridge Pickup Angle</label>
              <select value={cfg.bridgePickupAngle} onChange={(e) => updateActiveConfig({ bridgePickupAngle: e.target.value })}>
                <option value="default">Default</option>
                <option value="slanted">Slanted</option>
              </select>
            </>
          )}

          <label>Middle Pickup</label>
          <select
            value={cfg.middlePickup}
            onChange={(e) => {
                const newVal = e.target.value;
                if (newVal !== "none") {
                // When selecting a middle pickup, also reset bridge slant to default
                updateActiveConfig({ middlePickup: newVal, bridgePickupAngle: "default" });
                } else {
                updateActiveConfig({ middlePickup: newVal });
                }
            }}
            >
            {pickupChoices(cfg.strings).map(([key, { label }]) => (
                <option value={key} key={key}>{label}</option>
            ))}
          </select>
          {pickupOptions[cfg.middlePickup].hasRingless && (
            <label>
              <input type="checkbox" checked={cfg.middlePickupRingless} onChange={(e) => updateActiveConfig({ middlePickupRingless: e.target.checked })} />
              No Ring (Middle Pickup)
            </label>
          )}

          <label>Neck Pickup</label>
          <select value={cfg.neckPickup} onChange={(e) => updateActiveConfig({ neckPickup: e.target.value })}>
            {pickupChoices(cfg.strings).map(([key, { label }]) => (
              <option value={key} key={key}>{label}</option>
            ))}
          </select>

          {pickupOptions[cfg.neckPickup].hasRingless && (
            <label>
              <input type="checkbox" checked={cfg.neckPickupRingless} onChange={(e) => updateActiveConfig({ neckPickupRingless: e.target.checked })} />
              No Ring (Neck Pickup)
            </label>
          )}

          <label>Bridge</label>
          <select value={cfg.bridge} onChange={(e) => updateActiveConfig({ bridge: e.target.value })}>
            <option value="Floyd Chrome">Floyd Chrome</option>
            <option value="Floyd Gold">Floyd Gold</option>
            <option value="Floyd Black">Floyd Black</option>
            <option value="Floyd Gunmetal">Floyd Gunmetal</option>
            <option value="Wraparound Chrome">Wraparound Chrome</option>
            <option value="Wraparound Gold">Wraparound Gold</option>
            <option value="Wraparound Black">Wraparound Black</option>
            <option value="Wraparound Gunmetal">Wraparound Gunmetal</option>
            <option value="String-Through Chrome">String-Through Chrome</option>
            <option value="String-Through Gold">String-Through Gold</option>
            <option value="String-Through Black">String-Through Black</option>
            <option value="String-Through Gunmetal">String-Through Gunmetal</option>
            <option value="Kahler Chrome">Kahler Chrome</option>
            <option value="Kahler Gold">Kahler Gold</option>
            <option value="Kahler Black">Kahler Black</option>
            <option value="Kahler Gunmetal">Kahler Gunmetal</option>
          </select>

          <label>Controls</label>
          <select value={cfg.controls} onChange={(e) => updateActiveConfig({ controls: e.target.value })}>
            <option value="v">Volume</option>
            <option value="vs">Volume + Switch</option>
            <option value="vst">Volume + Switch + Tone</option>
          </select>

          <label>Controls Style</label>
          <select value={cfg.controlsStyle} onChange={(e) => updateActiveConfig({ controlsStyle: e.target.value })}>
            <option value="chrome">Chrome</option>
            <option value="gold">Gold</option>
            <option value="black">Black</option>
            <option value="gunmetal">Gunmetal</option>
          </select>

          <label>Tuning Peg Color</label>
          <select value={cfg.tuningPegColor} onChange={(e) => updateActiveConfig({ tuningPegColor: e.target.value })}>
            {Object.entries(tuningPegOptions).map(([key, label]) => (
              <option value={key} key={key}>{label}</option>
            ))}
          </select>

          <button className="download-btn" onClick={downloadPNG}>
            Download PNG
          </button>
        </div>
        <div className="preview" ref={previewAreaRef}>
          {compact && (
            <div className="panel-switch" role="group" aria-label="Guitar to show">
              {configs.map((c, i) => (
                <button key={c._label} aria-label={c._label} aria-pressed={i === activePanel} onClick={() => setActivePanel(i)}>
                  {c._label.replace("Panel ", "")}
                </button>
              ))}
            </div>
          )}
          <div className="panels">
            {configs.map(
              (c, i) =>
                (!compact || i === activePanel) && (
                  <GuitarCanvas
                    key={compact ? "shown" : i}
                    cfg={c}
                    scale={scale}
                    onCanvas={compact || needsCanvasPreview}
                    isActive={!compact && activePanel === i}
                    onActivate={() => setActivePanel(i)}
                    panelRef={panelRefs[i]}
                  />
                )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


