// Part 4 seed: things that depend on dates, made with real dates: a lift insurance that ends in 20 days, an old lead
// nobody moved for 100 days, and a lead whose follow-up call is due today. Each record goes through perform().
(async () => {
  const out = [], R = n => rid(n), ago = d => new Date(Date.now() - d * 864e5).toISOString();
  const go = async (label, type, pid, data, as, t) => { const r = await perform(type, pid, data, { as, quiet: true, noSave: true, t }); out.push(`${r.ok ? 'OK ' : 'ERR'} ${label} ${pid || ''}${r.ok ? '' : ' ' + JSON.stringify(r.err)}`); return r; };
  const amc = Object.values(S.projects).find(P => P.stage === 'amc' && !isMkt(P) && !statOf(P).insurance);
  if (amc) await go('office records the lift insurance (ends in 20 days)', 'STATUTORY_SET', amc.id, { item: 'insurance', insurer: 'New India Assurance', no: 'NIA/LIFT/2026/0042', expiry: addDays(20), ev: [] }, 'PADMIN');
  const L = EVENTS.find(e => e.type === 'LEAD_CREATED' && e.data.safe === true && (e.data.ev || []).length >= 2);
  const lead = async (label, name, phone, addr, days) => { const pid = 'AIEC-2612-' + R(3).toUpperCase(); const d = Object.assign({}, L.data, { name, phone, address: addr, landmark: '' }); delete d.no;
    const r = await go(label, 'LEAD_CREATED', pid, d, 'PFIELD', ago(days)); if (r.ok) await go('sales accepts it', 'LEAD_ACCEPTED', pid, {}, 'PSALES', ago(days - 0.05)); return r.ok ? pid : null; };
  await lead('a lead from 100 days ago that never moved', 'Mr. Gokhale', '9850456789', 'Aundh, Pune', 100);
  const b = await lead('a lead from 3 days ago', 'Mrs. Bhosale', '9850789012', 'Wakad, Pune', 3);
  if (b) await go('sales sets a follow-up for today', 'FOLLOWUP_SET', b, { due: todayStr() }, 'PSALES', ago(2.5));
  await saveAll(); return out.join('\n');
})()
