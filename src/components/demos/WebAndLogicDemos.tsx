import { useEffect, useState } from 'react';
import { Check, Minus, Plus, Smartphone, Monitor, Tablet, MapPin } from 'lucide-react';
import { computeMajorityVote, getMajorityTruthTable } from '../../utils/portfolioLogic';

/* ---------------- QR-ORDER Interactive Demo ---------------- */
const SAMPLE_MENU = [
  { id: 'chai', name: 'Cardamom Chai', price: 3.5 },
  { id: 'sandwich', name: 'Grilled Club Sandwich', price: 7.0 },
  { id: 'fries', name: 'Spiced Masala Fries', price: 4.0 },
  { id: 'mint', name: 'Mint Lemonade', price: 3.0 },
];

export function QrOrderDemo() {
  const [table, setTable] = useState('Table 04');
  const [cart, setCart] = useState<Record<string, number>>({ chai: 1, sandwich: 1 });
  const [submitted, setSubmitted] = useState(false);

  const adjust = (id: string, delta: number) => {
    setSubmitted(false);
    setCart((prev) => {
      const nextQty = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev };
      if (nextQty === 0) delete copy[id];
      else copy[id] = nextQty;
      return copy;
    });
  };

  const total = SAMPLE_MENU.reduce((sum, item) => sum + item.price * (cart[item.id] || 0), 0);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#55556D] dark:text-[#9494AC]">
          Interactive table-ordering flow concept modeled on QR-ORDER.
        </span>
        <div className="flex items-center gap-1.5">
          {['Table 02', 'Table 04', 'Table 07'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTable(t);
                setSubmitted(false);
              }}
              className={`rounded-xl px-3 py-1 text-xs font-bold transition-all ${
                table === t
                  ? 'dusk-bg text-white dark:text-[#090910]'
                  : 'border border-[#E2E2F0] bg-[#EFEFF8] text-[#55556D] hover:text-[#111120] dark:border-white/10 dark:bg-[#090910] dark:text-[#9494AC] dark:hover:text-[#F4F4F8]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
        <div className="space-y-2 sm:col-span-7">
          {SAMPLE_MENU.map((item) => {
            const qty = cart[item.id] || 0;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[#E2E2F0] bg-white px-3.5 py-3 sm:px-4 dark:border-white/[0.08] dark:bg-[#090910]"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-bold text-[#111120] dark:text-[#F4F4F8]">
                    {item.name}
                  </p>
                  <p className="font-mono text-xs text-[#55556D] tabular-nums dark:text-[#9494AC]">
                    ${item.price.toFixed(2)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Remove one ${item.name}`}
                    onClick={() => adjust(item.id, -1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E2E2F0] bg-[#F7F7FC] text-[#111120] hover:border-[#2563EB] dark:border-white/10 dark:bg-[#11111B] dark:text-[#F4F4F8] dark:hover:border-[#38BDF8]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono w-5 text-center text-xs font-bold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Add one ${item.name}`}
                    onClick={() => adjust(item.id, 1)}
                    className="dusk-bg inline-flex h-8 w-8 items-center justify-center rounded-xl text-white hover:opacity-90 dark:text-[#090910]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E2F0] bg-white p-4 sm:col-span-5 dark:border-white/[0.08] dark:bg-[#090910]">
          <div>
            <div className="flex items-center justify-between border-b border-[#E2E2F0] pb-2.5 text-xs dark:border-white/[0.08]">
              <span className="font-bold text-[#111120] dark:text-[#F4F4F8]">{table}</span>
              <span className="font-mono text-[#55556D] tabular-nums dark:text-[#9494AC]">
                {count} items
              </span>
            </div>

            <div className="mt-3 space-y-2 text-xs">
              {count === 0 ? (
                <p className="text-[#55556D] dark:text-[#9494AC]">Add an item to preview the order ticket.</p>
              ) : (
                SAMPLE_MENU.filter((i) => (cart[i.id] || 0) > 0).map((item) => (
                  <div key={item.id} className="flex justify-between gap-2 text-[#55556D] dark:text-[#9494AC]">
                    <span className="min-w-0 break-words">
                      {cart[item.id]}× {item.name}
                    </span>
                    <span className="font-mono shrink-0 tabular-nums">
                      ${(cart[item.id] * item.price).toFixed(2)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-[#E2E2F0] pt-3 dark:border-white/[0.08]">
            <div className="flex items-center justify-between text-sm font-bold text-[#111120] tabular-nums dark:text-[#F4F4F8]">
              <span>Total</span>
              <span className="font-mono text-[#2563EB] dark:text-[#38BDF8]">${total.toFixed(2)}</span>
            </div>
            <button
              type="button"
              disabled={count === 0}
              onClick={() => setSubmitted(true)}
              className="dusk-bg mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-45 dark:text-[#090910]"
            >
              {submitted ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Preview Ticket Sent</span>
                </>
              ) : (
                <span>Place Sample Order</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Apex Mobile & Gear Demo ---------------- */
const APEX_ITEMS = [
  { name: 'Pro Wireless Earbuds', cat: 'Audio', spec: 'Low-latency BT 5.3' },
  { name: 'Carbon Desk Stand', cat: 'Gear', spec: 'Adjustable alloy hinge' },
  { name: 'GaN 65W Charger', cat: 'Power', spec: 'Dual USB-C compact' },
];

export function ApexDemo() {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const maxWidth =
    viewport === 'mobile' ? 'max-w-[290px]' : viewport === 'tablet' ? 'max-w-[460px]' : 'max-w-full';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#55556D] dark:text-[#9494AC]">
          Preview responsive multi-page catalog reflow across device widths.
        </span>
        <div className="inline-flex max-w-full flex-wrap rounded-xl border border-[#E2E2F0] bg-[#EFEFF8] p-0.5 dark:border-white/10 dark:bg-[#090910]">
          {([
            { id: 'desktop', label: 'Desktop', Icon: Monitor },
            { id: 'tablet', label: 'Tablet', Icon: Tablet },
            { id: 'mobile', label: 'Mobile', Icon: Smartphone },
          ] as const).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewport(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all sm:px-3 sm:text-xs ${
                viewport === id
                  ? 'dusk-bg text-white shadow-sm dark:text-[#090910]'
                  : 'text-[#55556D] hover:text-[#111120] dark:text-[#9494AC] dark:hover:text-[#F4F4F8]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-center rounded-2xl border border-[#E2E2F0] bg-[#EFEFF8]/70 p-3 sm:p-4 dark:border-white/[0.08] dark:bg-[#090910]/70">
        <div
          className={`w-full overflow-hidden rounded-2xl border border-[#E2E2F0] bg-white p-3.5 transition-all duration-300 sm:p-4 dark:border-white/[0.08] dark:bg-[#11111B] ${maxWidth}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#E2E2F0] pb-3 text-xs dark:border-white/[0.08]">
            <span className="font-display font-bold text-[#111120] dark:text-[#F4F4F8]">
              Apex Mobile &amp; Gear
            </span>
            <span className="text-[#55556D] dark:text-[#9494AC]">Phones · Audio · Gear</span>
          </div>

          <div
            className={`mt-4 grid gap-3 ${
              viewport === 'desktop'
                ? 'grid-cols-1 sm:grid-cols-3'
                : viewport === 'tablet'
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1'
            }`}
          >
            {APEX_ITEMS.map((item) => (
              <div
                key={item.name}
                className="min-w-0 rounded-xl border border-[#E2E2F0] bg-[#F7F7FC] p-3 dark:border-white/[0.08] dark:bg-[#090910]"
              >
                <div className="h-14 rounded-lg bg-gradient-to-br from-[#2563EB]/30 to-[#E11D48]/30 dark:from-[#38BDF8]/25 dark:to-[#FB7185]/25" />
                <p className="mt-2.5 font-mono text-[10px] uppercase tracking-wider text-[#2563EB] dark:text-[#38BDF8]">
                  {item.cat}
                </p>
                <p className="mt-0.5 break-words text-xs font-bold text-[#111120] dark:text-[#F4F4F8]">
                  {item.name}
                </p>
                <p className="mt-1 break-words text-[11px] text-[#55556D] dark:text-[#9494AC]">
                  {item.spec}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Northern Pakistan Travel Portal Demo ---------------- */
const TRAVEL_STOPS = [
  {
    id: 'gilgit',
    name: 'Gilgit',
    day: 'Day 01',
    elevation: '1,500 m',
    detail: 'Gateway valley staging supplies, route briefing, and river confluence views before ascending north.',
  },
  {
    id: 'hunza',
    name: 'Hunza Valley',
    day: 'Day 02',
    elevation: '2,438 m',
    detail: 'Karimabad heritage forts, terraced apricot orchards, and panoramic sightlines toward Rakaposhi.',
  },
  {
    id: 'attabad',
    name: 'Attabad Lake',
    day: 'Day 03',
    elevation: '2,559 m',
    detail: 'Turquoise glacial reservoir along the Karakoram Highway with boat crossings toward Passu Cones.',
  },
  {
    id: 'skardu',
    name: 'Skardu',
    day: 'Day 04–05',
    elevation: '2,228 m',
    detail: 'High-altitude desert dunes, Upper Kachura Lake, and base routes leading into the Karakoram range.',
  },
];

export function TravelDemo() {
  const [activeId, setActiveId] = useState(TRAVEL_STOPS[1].id);
  const stop = TRAVEL_STOPS.find((s) => s.id === activeId) ?? TRAVEL_STOPS[0];

  return (
    <div className="space-y-4">
      <p className="text-xs text-[#55556D] dark:text-[#9494AC]">
        Select a destination along the Northern Pakistan itinerary to inspect elevation and daily notes.
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TRAVEL_STOPS.map((item) => {
          const selected = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              className={`rounded-2xl border p-3 text-left transition-all ${
                selected
                  ? 'dusk-bg border-transparent text-white dark:text-[#090910]'
                  : 'border-[#E2E2F0] bg-white hover:border-[#2563EB]/50 dark:border-white/[0.08] dark:bg-[#090910] dark:hover:border-[#38BDF8]/50'
              }`}
            >
              <span className={`font-mono text-[11px] ${selected ? 'opacity-85' : 'text-[#55556D] dark:text-[#9494AC]'}`}>
                {item.day}
              </span>
              <p className={`mt-1 text-sm font-bold ${selected ? '' : 'text-[#111120] dark:text-[#F4F4F8]'}`}>
                {item.name}
              </p>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#E2E2F0] bg-white p-5 dark:border-white/[0.08] dark:bg-[#090910]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#E11D48] dark:text-[#FB7185]" />
            <h4 className="font-display text-lg font-bold text-[#111120] dark:text-[#F4F4F8]">
              {stop.name}
            </h4>
          </div>
          <span className="font-mono text-xs text-[#55556D] tabular-nums dark:text-[#9494AC]">
            {stop.day} · Elevation {stop.elevation}
          </span>
        </div>
        <p className="mt-2.5 text-sm leading-relaxed text-[#55556D] dark:text-[#A8A8C0]">
          {stop.detail}
        </p>
      </div>
    </div>
  );
}

/* ---------------- Digital Logic & 555 Timer Simulator ---------------- */
export function LogicCircuitDemo() {
  const [tab, setTab] = useState<'majority' | 'timer'>('majority');
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  const [c, setC] = useState(true);
  const [freqHz, setFreqHz] = useState(2);
  const [ledOn, setLedOn] = useState(true);

  const result = computeMajorityVote(a, b, c);
  const truthTable = getMajorityTruthTable();

  useEffect(() => {
    if (tab !== 'timer') return;
    const intervalMs = Math.max(120, Math.round(500 / freqHz));
    const timer = window.setInterval(() => {
      setLedOn((prev) => !prev);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [tab, freqHz]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex max-w-full flex-wrap rounded-xl border border-[#E2E2F0] bg-[#EFEFF8] p-0.5 dark:border-white/10 dark:bg-[#090910]">
          <button
            type="button"
            onClick={() => setTab('majority')}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all sm:px-3.5 sm:text-xs ${
              tab === 'majority'
                ? 'dusk-bg text-white shadow-sm dark:text-[#090910]'
                : 'text-[#55556D] dark:text-[#9494AC]'
            }`}
          >
            Majority Voting Gate
          </button>
          <button
            type="button"
            onClick={() => setTab('timer')}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all sm:px-3.5 sm:text-xs ${
              tab === 'timer'
                ? 'dusk-bg text-white shadow-sm dark:text-[#090910]'
                : 'text-[#55556D] dark:text-[#9494AC]'
            }`}
          >
            555 Timer LED
          </button>
        </div>

        <span className="font-mono text-xs text-[#55556D] dark:text-[#9494AC]">
          {tab === 'majority' ? result.expression : `Frequency: ${freqHz.toFixed(1)} Hz`}
        </span>
      </div>

      {tab === 'majority' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-[#E2E2F0] bg-white p-4 sm:p-5 lg:col-span-6 dark:border-white/[0.08] dark:bg-[#090910]">
            <p className="text-xs font-medium text-[#55556D] dark:text-[#9494AC]">
              Toggle inputs A, B, and C. Output goes HIGH when 2 or more inputs are 1.
            </p>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {([
                { label: 'Input A', val: a, toggle: () => setA((v) => !v) },
                { label: 'Input B', val: b, toggle: () => setB((v) => !v) },
                { label: 'Input C', val: c, toggle: () => setC((v) => !v) },
              ] as const).map((inp) => (
                <button
                  key={inp.label}
                  type="button"
                  aria-pressed={inp.val}
                  onClick={inp.toggle}
                  className={`flex flex-col items-center justify-center rounded-2xl border px-2 py-3 transition-all sm:px-3 sm:py-4 ${
                    inp.val
                      ? 'dusk-bg border-transparent text-white dark:text-[#090910]'
                      : 'border-[#E2E2F0] bg-[#F7F7FC] text-[#111120] dark:border-white/10 dark:bg-[#11111B] dark:text-[#F4F4F8]'
                  }`}
                >
                  <span className="text-[11px] font-semibold opacity-85">{inp.label}</span>
                  <span className="font-mono mt-1 text-xl font-bold tabular-nums">
                    {inp.val ? '1' : '0'}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E2F0] pt-4 text-xs dark:border-white/[0.08]">
              <div className="font-mono flex flex-wrap gap-x-3 gap-y-1 text-[#55556D] dark:text-[#9494AC]">
                <span>AB={result.ab ? 1 : 0}</span>
                <span>BC={result.bc ? 1 : 0}</span>
                <span>AC={result.ac ? 1 : 0}</span>
              </div>
              <div
                data-testid="majority-output"
                className={`rounded-md px-2 py-0.5 font-mono font-bold tabular-nums ${
                  result.output
                    ? 'bg-[#2563EB]/12 text-[#2563EB] dark:bg-[#38BDF8]/18 dark:text-[#38BDF8]'
                    : 'text-[#55556D] dark:text-[#9494AC]'
                }`}
              >
                Y = {result.output ? '1 (HIGH)' : '0 (LOW)'}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#E2E2F0] bg-white lg:col-span-6 dark:border-white/[0.08] dark:bg-[#090910]">
            <table className="w-full text-center font-mono text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#E2E2F0] bg-[#EFEFF8] text-[#55556D] dark:border-white/[0.08] dark:bg-[#11111B] dark:text-[#9494AC]">
                  <th className="py-2">A</th>
                  <th className="py-2">B</th>
                  <th className="py-2">C</th>
                  <th className="py-2">Output Y</th>
                </tr>
              </thead>
              <tbody>
                {truthTable.map((row, i) => {
                  const isCurrent = row.a === a && row.b === b && row.c === c;
                  return (
                    <tr
                      key={i}
                      className={`border-b border-[#E2E2F0]/60 last:border-b-0 dark:border-white/[0.06] ${
                        isCurrent
                          ? 'dusk-bg font-bold text-white dark:text-[#090910]'
                          : 'text-[#55556D] dark:text-[#9494AC]'
                      }`}
                    >
                      <td className="py-1.5">{row.a ? 1 : 0}</td>
                      <td className="py-1.5">{row.b ? 1 : 0}</td>
                      <td className="py-1.5">{row.c ? 1 : 0}</td>
                      <td className="py-1.5">{row.output ? 1 : 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E2E2F0] bg-white p-6 dark:border-white/[0.08] dark:bg-[#090910]">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
            <div className="flex items-center gap-4">
              <div
                aria-label={`LED state: ${ledOn ? 'On' : 'Off'}`}
                className={`h-14 w-14 rounded-full border transition-[background-color,border-color,box-shadow] duration-150 ${
                  ledOn
                    ? 'border-[#2563EB] bg-[#2563EB] shadow-[0_0_26px_rgba(37,99,235,0.6)] dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:shadow-[0_0_28px_rgba(56,189,248,0.75)]'
                    : 'border-[#E2E2F0] bg-[#EFEFF8] dark:border-white/10 dark:bg-[#11111B]'
                }`}
              />
              <div>
                <p className="font-display text-base font-bold text-[#111120] dark:text-[#F4F4F8]">
                  Astable Pulse LED
                </p>
                <p className="font-mono text-xs text-[#55556D] tabular-nums dark:text-[#9494AC]">
                  State: {ledOn ? 'HIGH' : 'LOW'} · Period: {Math.round(1000 / freqHz)} ms
                </p>
              </div>
            </div>

            <div className="w-full sm:w-56">
              <label htmlFor="timer-freq" className="block text-xs font-medium text-[#55556D] dark:text-[#9494AC]">
                Oscillation Rate ({freqHz.toFixed(1)} Hz)
              </label>
              <input
                id="timer-freq"
                type="range"
                min={0.5}
                max={4}
                step={0.5}
                value={freqHz}
                onChange={(e) => setFreqHz(Number(e.target.value))}
                className="mt-2 w-full accent-[#2563EB] dark:accent-[#38BDF8]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
