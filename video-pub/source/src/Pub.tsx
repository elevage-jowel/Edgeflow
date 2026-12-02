/**
 * Publicité magasin, 60 s, 1920×1080 : configurateur de tracteurs Forestar,
 * Farmtrac et machines Herco. Toutes les données viennent du catalogue du
 * configurateur (prix HT relevés chez Herco, TVAC = HT × 1,21) et des
 * coordonnées fournies par Forestar.
 */
import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill, Audio, Easing, Img, Sequence, continueRender, delayRender,
  interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import T from '../timeline.json';

const C = {
  ink: '#0a0c10', anth: '#1d2022', anth2: '#27292b', line: '#3b4246',
  fg: '#f4f5f5', muted: '#b6bdc0', yellow: '#ffb70b', yellowInk: '#3a3000',
};
const COND = '"Roboto Condensed", "Arial Narrow", sans-serif';
const SANS = 'Montserrat, system-ui, sans-serif';

const fontCss = `
@font-face{font-family:"Roboto Condensed";src:url(${staticFile('fonts/roboto-condensed-latin-wght-normal.woff2')}) format("woff2");font-weight:100 900}
@font-face{font-family:"Montserrat";src:url(${staticFile('fonts/montserrat-latin-wght-normal.woff2')}) format("woff2");font-weight:100 900}`;

function useFonts() {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all([
      document.fonts.load('700 100px "Roboto Condensed"'),
      document.fonts.load('600 40px Montserrat'),
    ]).then(() => continueRender(h));
  }, [h]);
}

// ───────────── Outils d'animation ─────────────
const ease = Easing.bezier(0.22, 1, 0.36, 1);
/** Texte qui monte : 0 → 1 entre `at` et `at + d`. */
function rise(f: number, at: number, d = 14) {
  const p = interpolate(f, [at, at + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  return { opacity: p, transform: `translateY(${(1 - p) * 60}px)` };
}
/** Prix qui claque : échelle 1,6 → 1 avec léger rebond. */
function slam(f: number, at: number, fps: number) {
  if (f < at) return { opacity: 0, transform: 'scale(1.6)' };
  const s = spring({ frame: f - at, fps, config: { damping: 11, stiffness: 220, mass: 0.6 } });
  const scale = interpolate(s, [0, 1], [1.6, 1]);
  return { opacity: Math.min(1, (f - at) / 3), transform: `scale(${scale})` };
}
/** Glissé d'entrée horizontal. */
function glide(f: number, at: number, from = 260, d = 20) {
  const p = interpolate(f, [at, at + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  return { opacity: p, transform: `translateX(${(1 - p) * from}px)` };
}
const eur = (cents: number) =>
  (cents / 100).toLocaleString('fr-BE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/ | /g, ' ') + ' €';
const ttc = (htCents: number) => Math.round(htCents * 1.21);

// ───────────── Données (catalogue du configurateur) ─────────────
const TRACTORS = [
  { dir: 'ft20-mt', name: 'FT 20 MT', sub: 'Tracteur compact', specs: ['18 ch', 'Mécanique', 'Relevage 800 kg'], ht: 908264 },
  { dir: 'ft26-hst', name: '26 CV hydrostatique', sub: 'Compact hydrostatique', specs: ['24,5 ch', 'Hydrostatique', 'Relevage 800 kg'], ht: 1099500 },
  { dir: 'ft6050', name: 'FT 6050', sub: 'Le polyvalent', specs: ['48 ch', 'Constant mesh', 'Relevage 1 500 kg'], ht: 2276000 },
  { dir: 'ft25g-e', name: '25 CV électrique', sub: 'Zéro émission', specs: ['25 ch', 'Électrique', 'Relevage 500 kg'], ht: 2571901 },
];
const MACHINES = [
  { img: 'herco-1721', brand: 'Peruzzo', name: 'Tondeuse à fléaux Fox', specs: ['De 100 à 160 cm', 'Dès 15 ch'], ht: 274000, from: true },
  { img: 'herco-37641', brand: 'Garmech', name: 'Tondeuse à gazon', specs: ['De 120 à 180 cm', 'Entraînement par prise de force'], ht: 125000, from: true },
  { img: 'herco-25304', brand: 'Beroni', name: 'Fraise rotative 1,40 m', specs: ['140 cm', 'Dès 30 ch'], ht: 174380, from: false },
  { img: 'herco-1498', brand: 'Wallenstein', name: 'Déchiqueteuse BX36S', specs: ['Attelage 3 points', 'Dès 12 ch'], ht: 309405, from: false },
];

// ───────────── Éléments communs ─────────────
const Studio: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: 'absolute', background: 'linear-gradient(180deg,#f0f0ef 0%,#e3e4e2 55%,#cdd0cf 100%)', overflow: 'hidden', ...style }}>{children}</div>
);

const PriceBlock: React.FC<{ f: number; at: number; cents: number; from?: boolean; htCents: number }> = ({ f, at, cents, from, htCents }) => {
  const { fps } = useVideoConfig();
  const [euros, dec] = eur(cents).split(',');
  return (
    <div style={{ background: C.yellow, color: C.ink, padding: '26px 40px 30px', ...rise(f, at - 10, 10) }}>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 34, color: C.yellowInk }}>{from ? 'À partir de' : 'Prix'}</div>
      <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 150, lineHeight: 0.95, letterSpacing: '-0.02em', transformOrigin: 'left center', whiteSpace: 'nowrap', ...slam(f, at, fps) }}>
        {euros}<span style={{ fontSize: 80 }}>,{dec}</span>
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 34, marginTop: 6 }}>
        TVAC <span style={{ fontWeight: 500, color: C.yellowInk }}>· {eur(htCents)} HTVA</span>
      </div>
    </div>
  );
};

/** Volet diagonal aux couleurs de la marque, centré sur une coupe. */
const Wipe: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const D = 11;
  if (f < at - D || f > at + D) return null;
  const W = 1920, H = 1080, slant = 360;
  let poly: string;
  let stripe: string;
  if (f <= at) {
    const e = interpolate(f, [at - D, at], [-slant - 120, W + slant], { easing: Easing.in(Easing.cubic) });
    poly = `-10px 0, ${e + slant}px 0, ${e}px ${H}px, -10px ${H}px`;
    stripe = `${e + slant - 70}px 0, ${e + slant}px 0, ${e}px ${H}px, ${e - 70}px ${H}px`;
  } else {
    const e = interpolate(f, [at, at + D], [-slant, W + 60], { easing: Easing.out(Easing.cubic) });
    poly = `${e + slant}px 0, ${W + 10}px 0, ${W + 10}px ${H}px, ${e}px ${H}px`;
    stripe = `${e + slant}px 0, ${e + slant + 70}px 0, ${e + 70}px ${H}px, ${e}px ${H}px`;
  }
  return (
    <AbsoluteFill style={{ zIndex: 50, pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: C.yellow, clipPath: `polygon(${poly})` }} />
      <AbsoluteFill style={{ background: C.ink, clipPath: `polygon(${stripe})` }} />
    </AbsoluteFill>
  );
};

const Logo: React.FC<{ width: number; style?: React.CSSProperties }> = ({ width, style }) => (
  <Img src={staticFile('img/logo-forestar-blanc.png')} style={{ width, height: 'auto', display: 'block', ...style }} />
);

// ───────────── Scènes ─────────────
const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logoS = spring({ frame: f - 8, fps, config: { damping: 12, stiffness: 180 } });
  const zoom = interpolate(f, [0, 165], [1.0, 1.08]);
  const spinIdx = (Math.floor(f / 4) % 36) + 1;
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Studio style={{ right: 0, top: 0, width: 900, height: 1080, ...glide(f, 30, 400, 26) }}>
        <Img src={staticFile(`spin/ft26-hst/${spinIdx}.jpg`)} style={{ position: 'absolute', left: 40, top: 230, width: 820, mixBlendMode: 'multiply', transform: `scale(${zoom})` }} />
      </Studio>
      <div style={{ position: 'absolute', left: 120, top: 150, width: 860 }}>
        <div style={{ opacity: Math.min(1, logoS * 1.4), transform: `scale(${interpolate(logoS, [0, 1], [1.3, 1])})`, transformOrigin: 'left center' }}>
          <Logo width={620} />
        </div>
        <div style={{ height: 6, width: interpolate(f, [22, 40], [0, 140], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease }), background: C.yellow, margin: '46px 0 40px' }} />
        <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 150, lineHeight: 0.92, color: C.fg, letterSpacing: '-0.02em' }}>
          <div style={rise(f, 40)}>Votre tracteur.</div>
          <div style={{ ...rise(f, 54), color: C.yellow }}>Pièce par pièce.</div>
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 40, color: C.muted, marginTop: 44, ...rise(f, 80) }}>
          Concessionnaire tracteurs à Braine-le-Comte
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Header: React.FC<{ title: string; sub: string; dark?: boolean }> = ({ title, sub, dark }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: dark ? C.ink : C.yellow, justifyContent: 'center', paddingLeft: 140 }}>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 44, color: dark ? C.yellow : C.yellowInk, ...rise(f, 4, 12) }}>{sub}</div>
      <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 280, lineHeight: 0.9, letterSpacing: '-0.03em', color: dark ? C.fg : C.ink, marginTop: 12, ...rise(f, 8, 14) }}>{title}</div>
    </AbsoluteFill>
  );
};

const TractorScene: React.FC<{ t: (typeof TRACTORS)[number]; priceAt: number }> = ({ t, priceAt }) => {
  const f = useCurrentFrame();
  const spinIdx = (Math.floor(f / 4) % 36) + 1;
  const zoom = interpolate(f, [0, 150], [1.0, 1.07]);
  return (
    <AbsoluteFill style={{ background: C.anth2 }}>
      <Studio style={{ left: 0, top: 0, width: 1060, height: 1080 }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#f0f0ef 0%,#e3e4e2 55%,#cdd0cf 100%)', ...glide(f, 0, -300, 22) }}>
          <Img src={staticFile(`spin/${t.dir}/${spinIdx}.jpg`)} style={{ position: 'absolute', left: 60, top: 150, width: 940, mixBlendMode: 'multiply', transform: `scale(${zoom})` }} />
        </div>
        <div style={{ position: 'absolute', left: 60, top: 56, fontFamily: SANS, fontWeight: 600, fontSize: 30, color: '#4d5458' }}>Vue 360° du configurateur</div>
      </Studio>
      <div style={{ position: 'absolute', left: 1140, top: 120, width: 700 }}>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 40, color: C.yellow, ...rise(f, 6) }}>Farmtrac · {t.sub}</div>
        <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 118, lineHeight: 0.95, color: C.fg, letterSpacing: '-0.02em', marginTop: 10, ...rise(f, 12) }}>{t.name}</div>
        <div style={{ marginTop: 34, display: 'grid', gap: 12 }}>
          {t.specs.map((s, i) => (
            <div key={s} style={{ fontFamily: SANS, fontWeight: 500, fontSize: 40, color: C.fg, borderLeft: `6px solid ${C.yellow}`, paddingLeft: 20, ...glide(f, 20 + i * 5, 120, 14) }}>{s}</div>
          ))}
        </div>
        <div style={{ marginTop: 50 }}>
          <PriceBlock f={f} at={priceAt} cents={ttc(t.ht)} htCents={t.ht} from />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const MachineScene: React.FC<{ m: (typeof MACHINES)[number]; priceAt: number }> = ({ m, priceAt }) => {
  const f = useCurrentFrame();
  const zoom = interpolate(f, [0, 105], [1.0, 1.08]);
  return (
    <AbsoluteFill style={{ background: C.anth2 }}>
      <Studio style={{ left: 0, top: 0, width: 1060, height: 1080 }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#f0f0ef 0%,#e3e4e2 55%,#cdd0cf 100%)', ...glide(f, 0, 320, 18) }}>
          <Img src={staticFile(`img/${m.img}.jpg`)} style={{ position: 'absolute', left: 80, top: 170, width: 900, height: 740, objectFit: 'contain', mixBlendMode: 'multiply', transform: `scale(${zoom})` }} />
        </div>
      </Studio>
      <div style={{ position: 'absolute', left: 1140, top: 150, width: 700 }}>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 40, color: C.yellow, ...rise(f, 4) }}>{m.brand} · gamme Herco</div>
        <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 104, lineHeight: 0.95, color: C.fg, letterSpacing: '-0.02em', marginTop: 10, ...rise(f, 8) }}>{m.name}</div>
        <div style={{ marginTop: 30, display: 'grid', gap: 12 }}>
          {m.specs.map((s, i) => (
            <div key={s} style={{ fontFamily: SANS, fontWeight: 500, fontSize: 38, color: C.fg, borderLeft: `6px solid ${C.yellow}`, paddingLeft: 20, ...glide(f, 14 + i * 5, 120, 14) }}>{s}</div>
          ))}
        </div>
        <div style={{ marginTop: 46 }}>
          <PriceBlock f={f} at={priceAt} cents={ttc(m.ht)} htCents={m.ht} from={m.from} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ARGS = [
  ['Le prix s’affiche à chaque choix', 'HT et TVAC, en direct'],
  ['Seules les machines adaptées', 'selon la puissance de votre tracteur'],
  ['Votre devis en quelques minutes', 'à l’écran, en PDF et par e-mail'],
  ['Reprise et financement', 'à demander avec votre devis'],
];
const Args: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.anth, padding: '120px 140px' }}>
      <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 110, color: C.fg, letterSpacing: '-0.02em', lineHeight: 1, ...rise(f, 2) }}>
        Composez-le <span style={{ color: C.yellow }}>en ligne</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '64px 80px', marginTop: 90 }}>
        {ARGS.map(([a, b], i) => (
          <div key={a} style={{ borderTop: `6px solid ${C.yellow}`, paddingTop: 26, ...rise(f, T.args[i] - T.sections[5], 14) }}>
            <div style={{ fontFamily: COND, fontWeight: 700, fontSize: 70, color: C.fg, lineHeight: 1.02 }}>{a}</div>
            <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 38, color: C.muted, marginTop: 14 }}>{b}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const SiteScroll: React.FC = () => {
  const f = useCurrentFrame();
  const W = 1600, H = 800; // écran affiché (échelle 1600/1920)
  const k = W / 1920;
  const homeH = 5648 * k;
  const y = interpolate(f, [8, 104], [0, -(homeH - H) * 0.62], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const swap = interpolate(f, [104, 118], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const zoomIn = interpolate(f, [0, 16], [0.9, 1], { extrapolateRight: 'clamp', easing: ease });
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <div style={{ position: 'absolute', left: (1920 - W) / 2, top: 50, width: W, height: H, overflow: 'hidden', boxShadow: '0 40px 80px -30px rgba(0,0,0,.8)', outline: `2px solid ${C.line}`, transform: `scale(${zoomIn})` }}>
        <Img src={staticFile('site/home.png')} style={{ position: 'absolute', left: 0, top: y, width: W }} />
        <Img src={staticFile('site/cfg-machines.png')} style={{ position: 'absolute', left: 0, top: 0, width: W, opacity: swap, transform: `scale(${interpolate(f, [104, 180], [1, 1.05], { extrapolateLeft: 'clamp' })})`, transformOrigin: '30% 40%' }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 200, background: C.yellow, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 160px', ...rise(f, 6, 12) }}>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 44, color: C.ink }}>Configurez votre tracteur sur</div>
        <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 120, color: C.ink, letterSpacing: '-0.01em' }}>forestar.be</div>
      </div>
    </AbsoluteFill>
  );
};

const End: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 10, fps, config: { damping: 12, stiffness: 180 } });
  const Row: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, children, style }) => (
    <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 42, color: C.fg, ...rise(f, at, 12), ...style }}>{children}</div>
  );
  return (
    <AbsoluteFill style={{ background: C.ink, padding: '110px 140px' }}>
      <div style={{ opacity: Math.min(1, s * 1.4), transform: `scale(${interpolate(s, [0, 1], [1.3, 1])})`, transformOrigin: 'left center' }}>
        <Logo width={700} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 60, marginTop: 70, alignItems: 'start' }}>
        <div style={{ display: 'grid', gap: 22 }}>
          <Row at={18}>Chaussée d’Ecaussinnes 162, 7090 Braine-le-Comte</Row>
          <Row at={24} style={{ fontFamily: COND, fontWeight: 800, fontSize: 120, color: C.yellow, lineHeight: 1 }}>067 83 07 06</Row>
          <Row at={30}>Lun–ven 7h–12h / 13h–18h · Sam 8h–18h · Dim fermé</Row>
          <Row at={36} style={{ fontFamily: COND, fontWeight: 800, fontSize: 96, lineHeight: 1, marginTop: 10 }}>forestar.be</Row>
        </div>
        <div style={{ display: 'grid', gap: 24, justifyItems: 'end' }}>
          <div style={{ background: C.yellow, color: C.ink, padding: '22px 34px', fontFamily: COND, fontWeight: 800, fontSize: 72, lineHeight: 1, ...rise(f, 30, 12) }}>Ouvert dès 7h</div>
          <div style={{ textAlign: 'right', ...rise(f, 40, 12) }}>
            <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 110, color: C.fg, lineHeight: 1 }}>
              4,6<span style={{ fontSize: 56, color: C.muted }}> / 5</span> <span style={{ color: C.yellow }}>★</span>
            </div>
            <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 36, color: C.muted, marginTop: 6 }}>87 avis Google</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────── Montage ─────────────
export const Pub: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const [s0, s1, s2, s3, s4, s5, s6, s7] = T.sections;
  const fade = interpolate(f, T.fadeOut, [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <style>{fontCss}</style>
      <Audio src={staticFile('musique.wav')} />
      <Sequence from={s0} durationInFrames={s1 - s0}><Intro /></Sequence>
      <Sequence from={s1} durationInFrames={s2 - s1}><Header title="Farmtrac" sub="Du compact 18 ch au 75 ch" /></Sequence>
      {TRACTORS.map((t, i) => (
        <Sequence key={t.dir} from={T.tractors[i]} durationInFrames={150}>
          <TractorScene t={t} priceAt={T.prices[i] - T.tractors[i]} />
        </Sequence>
      ))}
      <Sequence from={s3} durationInFrames={s4 - s3}><Header dark title="Machines Herco" sub="Peruzzo, Garmech, Beroni, Wallenstein…" /></Sequence>
      {MACHINES.map((m, i) => (
        <Sequence key={m.img} from={T.machines[i]} durationInFrames={105}>
          <MachineScene m={m} priceAt={T.prices[4 + i] - T.machines[i]} />
        </Sequence>
      ))}
      <Sequence from={s5} durationInFrames={s6 - s5}><Args /></Sequence>
      <Sequence from={s6} durationInFrames={s7 - s6}><SiteScroll /></Sequence>
      <Sequence from={s7} durationInFrames={T.total - s7}><End /></Sequence>
      {[s1, s2, s3, s4, s5, s6, s7].map((c) => <Wipe key={c} at={c} />)}
      <AbsoluteFill style={{ background: '#000', opacity: fade, zIndex: 60 }} />
    </AbsoluteFill>
  );
};
