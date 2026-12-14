import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, FONT, accent} from '../theme';
import {Badge, Card, Check, Dashed, Kicker, Pill, useEnter, useProgress} from './common';
import {DeskScene, Person, Who} from './Character';

type P = Record<string, any>;
export type SceneProps = {p: P; dur: number}; // dur = frames this line is on screen

// ---- Title card: chips / icon tiles under the title ----
export const TitleScene: React.FC<SceneProps> = ({p}) => {
  const chips: string[] = p.chips ?? [];
  const a = accent(p.accent);
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 40}}>
      <div style={{display: 'flex', gap: 34}}>
        {chips.map((c, i) => {
          const e = useEnter(4 + i * 6);
          const tile = i % 2 === 0 ? accent(p.accent ?? 'purple') : accent('green');
          return (
            <div
              key={c}
              style={{
                width: chips.length > 2 ? 230 : 290,
                height: 330,
                borderRadius: 30,
                background: C.navy,
                border: `5px solid ${p.accent ? a.main : tile.main}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 26,
                transform: `scale(${0.7 + 0.3 * e}) translateY(${(1 - e) * 40}px)`,
                opacity: e,
                boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
              }}
            >
              <div style={{width: 130, height: 130, borderRadius: 65, background: tile.soft, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <Wave color={tile.main} />
              </div>
              <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 36, color: C.white, textAlign: 'center', padding: '0 14px'}}>{c}</div>
            </div>
          );
        })}
      </div>
      {p.badge ? <Badge label={p.badge} a={p.accent} /> : null}
    </div>
  );
};

const Wave: React.FC<{color: string}> = ({color}) => {
  const f = useCurrentFrame();
  return (
    <svg width="90" height="70" viewBox="0 0 90 70">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const h = 14 + Math.abs(Math.sin(f / 5 + i * 0.9)) * 46;
        return <rect key={i} x={4 + i * 12} y={35 - h / 2} width={7} height={h} rx={3.5} fill={color} />;
      })}
    </svg>
  );
};

// ---- Chat / complaint bubble ----
export const BubbleScene: React.FC<SceneProps> = ({p}) => {
  const tag = useEnter(14);
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 40}}>
      <Card width={740} tilt={-2}>
        <Kicker dot={p.dot}>{p.label}</Kicker>
        <Dashed />
        <div style={{fontSize: 46, fontWeight: 700, lineHeight: 1.3}}>{p.body}</div>
      </Card>
      {p.tag ? (
        <div style={{opacity: tag, transform: `scale(${0.8 + 0.2 * tag})`}}>
          <Pill bg={p.tag === 'COMPANY CLAIM' ? '#FBD9D3' : C.amberSoft}>{p.tag}</Pill>
        </div>
      ) : null}
    </div>
  );
};

// ---- Phone mockup ----
export const PhoneScene: React.FC<SceneProps> = ({p}) => {
  const f = useCurrentFrame();
  const ring = Math.sin(f / 3) * (f < 40 ? 3 : 0);
  return (
    <div style={{width: 380, height: 640, background: C.navy, borderRadius: 56, padding: 18, boxSizing: 'border-box', transform: `rotate(${ring}deg)`, boxShadow: '0 30px 60px rgba(0,0,0,0.35)'}}>
      <div style={{width: '100%', height: '100%', background: C.cream, borderRadius: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 34, boxSizing: 'border-box', gap: 26, fontFamily: FONT, color: C.ink}}>
        <div style={{width: 110, height: 12, borderRadius: 6, background: C.creamDeep}} />
        <div style={{fontSize: 34, fontWeight: 800}}>{p.app}</div>
        <div style={{width: 170, height: 170, borderRadius: 85, background: C.purpleSoft, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Wave color={C.purple} />
        </div>
        <div style={{fontSize: 30, fontWeight: 700, color: C.inkSoft, textAlign: 'center'}}>{p.line}</div>
        <div style={{marginTop: 'auto', background: C.green, color: '#fff', fontWeight: 800, fontSize: 30, padding: '16px 44px', borderRadius: 22}}>{p.button}</div>
      </div>
    </div>
  );
};

// ---- Checkbox question (MCQ) ----
export const McqScene: React.FC<SceneProps> = ({p, dur}) => {
  const a = accent(p.accent);
  const checked: number = p.checked ?? -1;
  const tick = useProgress(Math.round(dur * 0.35), Math.round(dur * 0.35) + 8);
  return (
    <Card width={660} fill={a.soft} padding={0} style={{overflow: 'hidden'}}>
      <div style={{background: a.deep, color: '#fff', fontWeight: 800, fontSize: 34, padding: '24px 34px', letterSpacing: 1}}>{p.question}</div>
      <div style={{padding: 30, display: 'flex', flexDirection: 'column', gap: 20}}>
        {(p.options as string[]).map((o, i) => {
          const on = i === checked ? tick : 0;
          return (
            <div key={o} style={{display: 'flex', alignItems: 'center', gap: 22, background: on > 0.5 ? '#fff' : C.cream, borderRadius: 18, padding: '18px 24px', fontSize: 40, fontWeight: 700, border: on > 0.5 ? `4px solid ${a.main}` : '4px solid transparent'}}>
              <Check on={on} color={a.main} />
              <span style={{fontFamily: 'monospace, ' + FONT}}>{o}</span>
            </div>
          );
        })}
        {checked < 0 ? (
          <div style={{textAlign: 'center', fontSize: 44, fontWeight: 800, color: C.red, opacity: tick}}>???</div>
        ) : null}
      </div>
    </Card>
  );
};

// ---- Form with fields filling in ----
export const FormScene: React.FC<SceneProps> = ({p, dur}) => {
  const a = accent(p.accent ?? 'green');
  const fields: {label: string; value?: string}[] = p.fields;
  const f = useCurrentFrame();
  return (
    <Card width={720} padding={0} style={{overflow: 'hidden'}}>
      <div style={{background: a.deep, color: '#fff', fontWeight: 800, fontSize: 34, padding: '24px 34px', textAlign: 'center', letterSpacing: 1}}>{p.heading}</div>
      <div style={{padding: 34, display: 'flex', flexDirection: 'column', gap: 24}}>
        {fields.map((fl, i) => {
          const t0 = 8 + i * Math.max(6, Math.round(dur / (fields.length + 2)));
          const fill = interpolate(f, [t0, t0 + 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return (
            <div key={fl.label} style={{display: 'flex', alignItems: 'center', gap: 24}}>
              <div style={{width: 160, fontSize: 32, fontWeight: 700}}>{fl.label}</div>
              <div style={{flex: 1, height: 74, borderRadius: 16, border: `4px dashed ${fill > 0.5 ? a.main : C.creamDeep}`, background: fill > 0.5 ? a.soft : '#FFFBF5', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', fontSize: 32, fontWeight: 800, color: a.deep}}>
                <span style={{opacity: fill}}>{fl.value}</span>
                <span style={{opacity: fill, color: a.main}}>✓</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

// ---- JSON box with highlighted spans ----
export const JsonScene: React.FC<SceneProps> = ({p}) => {
  const a = accent(p.accent);
  const f = useCurrentFrame();
  const lines: {k: string; v: string; hl?: boolean}[] = p.lines;
  return (
    <div style={{width: 760, background: C.navy, borderRadius: 30, padding: 40, boxSizing: 'border-box', border: `4px solid ${a.main}`, boxShadow: '0 24px 60px rgba(0,0,0,0.35)', fontFamily: 'ui-monospace, Menlo, monospace', color: '#E9E4F2'}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 26, letterSpacing: 2, color: a.soft, marginBottom: 18}}>{p.label}</div>
      <div style={{fontSize: 40, lineHeight: 1.7}}>
        {'{'}
        {lines.map((l, i) => {
          const show = interpolate(f, [6 + i * 7, 12 + i * 7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          const pulse = l.hl ? 0.55 + 0.45 * Math.abs(Math.sin(f / 9)) : 0;
          return (
            <div key={i} style={{paddingLeft: 40, opacity: show, transform: `translateX(${(1 - show) * 20}px)`}}>
              <span style={{color: '#B9A3F0'}}>{l.k}</span>: <span style={{background: l.hl ? `rgba(127,217,181,${pulse * 0.5})` : undefined, color: l.hl ? '#7FD9B5' : C.amber, borderRadius: 8, padding: '0 8px'}}>{l.v}</span>
              {i < lines.length - 1 ? ',' : ''}
            </div>
          );
        })}
        {'}'}
      </div>
    </div>
  );
};

// ---- Labelled output card ----
export const OutputScene: React.FC<SceneProps> = ({p, dur}) => {
  const a = accent(p.accent ?? 'green');
  const f = useCurrentFrame();
  const rows: {label: string; value: string}[] = p.rows;
  return (
    <Card width={780} padding={18}>
      {rows.map((r, i) => {
        const t0 = 6 + i * Math.max(6, Math.round(dur / (rows.length + 2)));
        const o = interpolate(f, [t0, t0 + 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <div key={r.label} style={{display: 'flex', alignItems: 'center', gap: 24, padding: '24px 22px', borderBottom: i < rows.length - 1 ? `3px solid ${C.creamDeep}` : undefined}}>
            <div style={{width: 210, fontSize: 24, fontWeight: 800, letterSpacing: 1.5, color: a.deep}}>{r.label}</div>
            <div style={{fontSize: 34, fontWeight: 700, opacity: o}}>{r.value}</div>
          </div>
        );
      })}
    </Card>
  );
};

// ---- Bar comparison ----
export const BarsScene: React.FC<SceneProps> = ({p}) => {
  const bars: {label: string; value: number; display: string; color?: string}[] = p.bars;
  const max = Math.max(...bars.map((b) => b.value));
  const grow = useProgress(6, 26);
  return (
    <Card width={780}>
      <Kicker>{p.heading}</Kicker>
      <div style={{height: 20}} />
      {bars.map((b) => (
        <div key={b.label} style={{marginBottom: 30}}>
          <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 34, fontWeight: 700, marginBottom: 12}}>
            <span>{b.label}</span>
            <span style={{color: accent(b.color).deep}}>{b.display}</span>
          </div>
          <div style={{height: 30, borderRadius: 15, background: C.creamDeep}}>
            <div style={{height: 30, borderRadius: 15, width: `${(b.value / max) * 100 * grow}%`, background: accent(b.color).main}} />
          </div>
        </div>
      ))}
      {p.foot ? (
        <div style={{textAlign: 'center', marginTop: 10}}>
          <Pill bg={C.greenSoft} color={C.greenDeep}>{p.foot}</Pill>
        </div>
      ) : null}
    </Card>
  );
};

// ---- Big stat card (claim vs test) ----
export const StatScene: React.FC<SceneProps> = ({p}) => {
  const a = accent(p.accent);
  const dark = !!p.dark;
  const pop = useEnter(5, 9);
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34}}>
      <Card width={680} fill={dark ? C.navy : C.cream} border={dark ? '#5FC7D9' : undefined} style={{textAlign: 'center', color: dark ? '#fff' : C.ink}}>
        <div style={{fontSize: 28, fontWeight: 800, letterSpacing: 2, color: dark ? '#9FE6EA' : a.deep}}>{p.kicker}</div>
        <div style={{fontSize: 170, fontWeight: 900, lineHeight: 1.1, color: dark ? '#9FE6EA' : a.main, transform: `scale(${0.6 + 0.4 * pop})`}}>{p.value}</div>
        <div style={{fontSize: 36, fontWeight: 700}}>{p.sub}</div>
      </Card>
      {p.source ? <Badge label={p.source} a={p.accent} /> : null}
    </div>
  );
};

// ---- 3-line summary card ----
export const SummaryScene: React.FC<SceneProps> = ({p, dur}) => {
  const f = useCurrentFrame();
  const items: string[] = p.items;
  return (
    <Card width={720} padding={0} fill="#EFE6D6" style={{overflow: 'hidden'}}>
      <div style={{background: '#5E9C82', color: '#fff', fontWeight: 800, fontSize: 36, padding: '22px 34px', textAlign: 'center', letterSpacing: 2}}>{p.heading}</div>
      <div style={{padding: '20px 40px 30px'}}>
        {items.map((it, i) => {
          const t0 = 6 + i * Math.max(5, Math.round(dur / (items.length + 2)));
          const o = interpolate(f, [t0, t0 + 7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return (
            <div key={it} style={{display: 'flex', alignItems: 'center', gap: 22, fontSize: 38, fontWeight: 700, padding: '20px 0', borderBottom: i < items.length - 1 ? '3px dashed #D9CDB9' : undefined, opacity: o, transform: `translateX(${(1 - o) * 24}px)`}}>
              <span style={{width: 22, height: 22, borderRadius: 11, background: C.green, flexShrink: 0}} />
              {it}
            </div>
          );
        })}
      </div>
    </Card>
  );
};

// ---- Specialist character cards ----
export const SpecialistsScene: React.FC<SceneProps> = ({p}) => {
  const cards: {name: string; who: Who; color?: string}[] = p.cards;
  return (
    <div style={{display: 'flex', gap: 40}}>
      {cards.map((c, i) => {
        const e = useEnter(3 + i * 6);
        const a = accent(c.color);
        return (
          <div key={c.name} style={{width: 330, height: 470, borderRadius: 30, background: `linear-gradient(180deg, ${a.soft}, #fff)`, border: `6px solid ${a.main}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden', transform: `translateY(${(1 - e) * 60}px) rotate(${i % 2 ? 3 : -3}deg)`, opacity: e, boxShadow: '0 24px 50px rgba(0,0,0,0.3)'}}>
            <Person who={c.who} size={300} />
            <div style={{width: '100%', background: a.deep, color: '#fff', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 38, padding: '18px 0'}}>{c.name}</div>
          </div>
        );
      })}
    </div>
  );
};

// ---- Desk + window scene with a recurring character ----
export const CharacterScene: React.FC<SceneProps> = ({p}) => <DeskScene who={(p.who ?? 'a') as Who} hold={p.hold} accentColor={accent(p.accent).main} />;

// ---- Recap list ----
export const RecapScene: React.FC<SceneProps> = ({p}) => {
  const items: {name: string; verb: string; color?: string}[] = p.items ?? [];
  const slots: number = p.slots ?? 2;
  const empty = Math.max(0, slots - items.length);
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 30, width: 860}}>
      {items.map((it, i) => {
        const isNew = i === items.length - 1;
        const e = useEnter(isNew ? 4 : -30);
        const a = accent(it.color);
        return (
          <div key={it.name} style={{display: 'flex', alignItems: 'center', gap: 26, background: C.navy, border: `5px solid ${a.main}`, borderRadius: 26, padding: '28px 34px', opacity: e, transform: `translateX(${(1 - e) * -60}px)`, boxShadow: '0 18px 40px rgba(0,0,0,0.25)'}}>
            <div style={{width: 64, height: 64, borderRadius: 16, background: a.soft, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <Check on={1} color={a.main} size={40} />
            </div>
            <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 40, color: a.soft, whiteSpace: 'nowrap'}}>{it.name}</div>
            <div style={{fontSize: 40, color: '#fff'}}>→</div>
            <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 34, color: '#fff', flex: 1, lineHeight: 1.2}}>{it.verb}</div>
          </div>
        );
      })}
      {Array.from({length: empty}).map((_, i) => (
        <div key={`e${i}`} style={{height: 120, borderRadius: 26, border: '5px dashed rgba(28,42,62,0.35)', background: 'rgba(255,255,255,0.18)'}} />
      ))}
    </div>
  );
};

export const SCENES: Record<string, React.FC<SceneProps>> = {
  title: TitleScene,
  bubble: BubbleScene,
  phone: PhoneScene,
  mcq: McqScene,
  form: FormScene,
  json: JsonScene,
  output: OutputScene,
  bars: BarsScene,
  stat: StatScene,
  summary: SummaryScene,
  specialists: SpecialistsScene,
  character: CharacterScene,
  recap: RecapScene,
};
