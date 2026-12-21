// Part-3 seed, second batch: requests in the project chat, a surprise inspection, a referral, a breakdown left too long,
// and a new lead nobody called in time. Same rule: each record is made by the right Practice person through perform().
(async () => {
  const out = [], R = n => rid(n), ago = h => new Date(Date.now() - h * 3600e3).toISOString(), today = todayStr();
  const go = async (label, type, pid, data, as, t) => { const r = await perform(type, pid, data, { as, quiet: true, noSave: true, t }); out.push(`${r.ok ? 'OK ' : 'ERR'} ${label}${r.ok ? '' : ' ' + JSON.stringify(r.err)}`); return r; };
  const chat = (label, pid, as, kind, toUid, text, extra, t) => go(label, 'CHAT_POSTED', pid, Object.assign({ mid: 'M-' + R(6), kind, toUid, text }, extra || {}), as, t);
  // the first batch's enquiry was saved with a caller type the app does not know: it is closed and taken again properly
  for (const id of S.enqOrder || []) if (S.enquiries[id] && S.enquiries[id].open && !['owner', 'builder', ''].includes(S.enquiries[id].who || '')) await go('office closes the mistyped enquiry', 'ENQUIRY_CLOSED', null, { eid: id, note: 'चुकीची नोंद, पुन्हा घेतली' }, 'PADMIN');
  if (!(S.enqOrder || []).some(id => S.enquiries[id] && S.enquiries[id].open))
    await go('office takes a phone enquiry', 'ENQUIRY_ADDED', null, { eid: 'R' + R(8).toUpperCase(), name: 'Mr. Deshmukh', phone: '9822012345', address: 'Kothrud, Pune', gps: null, floors: 6, who: 'owner', note: 'सोसायटीसाठी नवीन लिफ्ट' }, 'PADMIN');
  await chat('technician: work is stuck (shaft has water)', 'AIEC-P011', 'PTECH', 'obstacle', 'PADMIN', 'शाफ्टच्या खड्ड्यात पाणी साचले आहे, पंप लावल्याशिवाय काम पुढे जाणार नाही');
  await chat('technician: stuck since yesterday (no power)', 'AIEC-P008', 'PTECH', 'obstacle', 'PADMIN', 'साइटवर कालपासून वीज नाही, वेल्डिंग थांबले आहे', null, ago(30));
  await chat('office asks sales to follow up today', 'AIEC-P007', 'PADMIN', 'followup', 'PSALES', 'शेवटच्या हप्त्याबद्दल ग्राहकाशी आज बोला', { due: today });
  await chat('customer asks for a visit appointment', 'AIEC-P002', 'PCUST', 'appt', 'PTECH', 'लिफ्टचा आवाज येतो, उद्या सकाळी येऊ शकाल का?', { due: addDays(1), time: '11:00' });
  await chat('office plans today’s work for the technician', 'AIEC-P011', 'PADMIN', 'plan', 'PTECH', 'आज रेल्वे अलाइनमेंट पूर्ण करा', { due: today });
  // projects move on between runs: the surprise inspection goes to a job being installed, the referral to an open job past ordering
  const inst = Object.values(S.projects).find(P => ['arrived', 'installing', 'install_fix'].includes(P.stage) && !(P.surprise && !P.surprise.done));
  if (inst && !Object.values(S.projects).some(P => P.surprise && !P.surprise.done)) await go('office sets a surprise inspection for today', 'SURPRISE_SET', inst.id, { date: today }, 'PADMIN');
  const done = Object.values(S.projects).find(P => P.done && P.lift && P.lift.code);
  const open = Object.values(S.projects).find(P => OPEN_STAGES.includes(P.stage) && stageIdx(P.stage) >= stageIdx('material_order') && !P.referral && P.id !== (done && done.id));
  if (done && open && !Object.values(S.projects).some(P => P.referral && !P.referral.paid)) await go('sales records a referral from a happy customer', 'REFERRAL_SET', open.id, { code: done.lift.code }, 'PSALES');
  await go('office logs a breakdown 3 days ago', 'TICKET_OPENED', 'AIEC-P003', { tid: 'T-' + R(5), kind: 'breakdown', sev: 'unsafe', text: 'दरवाजा पूर्ण बंद न होता लिफ्ट चालते' }, 'PADMIN', ago(72));
  // a new lead from the field worker yesterday, accepted by sales but not called: copied from a practice lead's photos and details
  const L = EVENTS.find(e => e.type === 'LEAD_CREATED' && e.data.safe === true && (e.data.ev || []).length >= 2);
  if (L) { const pid = 'AIEC-2612-' + R(3).toUpperCase();
    const d = Object.assign({}, L.data, { name: 'Mr. Kadam', phone: '9850123456', address: 'Baner Road, Pune', landmark: 'Near Baner gaon', no: undefined });
    delete d.no;
    const r = await go('field worker brings a new lead (yesterday)', 'LEAD_CREATED', pid, d, 'PFIELD', ago(26));
    if (r.ok) await go('sales accepts it but does not call', 'LEAD_ACCEPTED', pid, {}, 'PSALES', ago(25)); }
  await saveAll();
  return out.join('\n');
})()
