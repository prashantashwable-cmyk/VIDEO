// Part-3 seed: unusual situations made by the right Practice person through the app's own action function (validated
// exactly like a tap in the app). Each line: who does what, on which project.
(async () => {
  const out = [], R = n => rid(n), ago = d => new Date(Date.now() - d * 864e5).toISOString();
  const photo = () => { const e = EVENTS.find(e => (e.data.ev || []).some(x => x.kind === 'photo')).data.ev.find(x => x.kind === 'photo'); return [Object.assign({}, e, { id: 'E' + R(10), t: nowISO() })]; };
  const go = async (label, type, pid, data, as, t) => { const r = await perform(type, pid, data, { as, quiet: true, noSave: true, t }); out.push(`${r.ok ? 'OK ' : 'ERR'} ${label}${r.ok ? '' : ' ' + JSON.stringify(r.err)}`); return r; };
  await go('office takes a phone enquiry', 'ENQUIRY_ADDED', null, { eid: 'R' + R(8).toUpperCase(), name: 'Mr. Deshmukh', phone: '9822012345', address: 'Kothrud, Pune', gps: null, floors: 6, who: 'secretary', note: 'सोसायटीसाठी नवीन लिफ्ट' }, 'PADMIN');
  await go('helper presses SOS on site', 'SOS_RAISED', 'AIEC-P011', { sid: 'S-' + R(6), pid: 'AIEC-P011' }, 'PHELP');
  await go('trainee mistypes PIN', 'PIN_ALERT', null, { n: 3 }, 'PTRAIN');
  await go('customer cancels after material arrived', 'PROJECT_CANCELLED', 'AIEC-2612-GTS', { reason: 'ग्राहकाने इमारतीचे काम थांबवले, लिफ्ट रद्द' }, 'POWNER');
  await go('supplier sends invoice', 'SUPPLIER_INVOICE', 'AIEC-P010', { iid: 'INV-' + R(6), no: 'KLS/24/118', amount: 412000, gst: 74160, date: todayStr(), ev: photo() }, 'PSUP');
  await go('customer reports breakdown', 'TICKET_OPENED', 'AIEC-P002', { tid: 'T-' + R(5), kind: 'breakdown', sev: 'breakdown', text: 'लिफ्ट तिसऱ्या मजल्यावर थांबली, दरवाजा उघडत नाही' }, 'PCUST');
  await go('technician claims a damaged part', 'CLAIM_RAISED', 'AIEC-P008', { cid: 'C-' + R(5), line: 'm_controller', kind: 'damaged', qty: 1, note: 'कंट्रोलर बॉक्स फुटलेला आला', ev: photo() }, 'PTECH');
  await go('technician reports site damage', 'DAMAGE_REPORTED', 'AIEC-P011', { did: 'D-' + R(6), item: 'लॉबीची टाइल', note: 'साहित्य उतरवताना लॉबीची टाइल फुटली', ev: photo() }, 'PTECH');
  await go('technician adds a site expense', 'EXPENSE_ADDED', 'AIEC-P011', { xid: 'X-' + R(6), cat: 'transport', amount: 850, note: 'रेल्वे साहित्य आणण्यासाठी टेम्पो', ev: photo() }, 'PTECH');
  const rv = S.reviews.find(r => r.uid === 'PTECH' && !S.ratingAppeals[r.id]);
  if (rv) await go('technician appeals a rating', 'RATING_APPEALED', null, { rid: rv.id, reason: 'ग्राहकाच्या बाजूने वीज नव्हती म्हणून उशीर झाला' }, 'PTECH');
  const salt = 'practice', pin = await pinHash('1111', salt);
  await go('partner adds a new helper', 'USER_ADDED', null, { uid: 'PNEW1', name: 'Akash Lokhande', role: 'tech', company: 'PPART1', grade: 'helper', salt, pin, pinLen: 4, phone: '9890011223' }, 'PPART1');
  await go('office posts a QC job (3 days ago)', 'JOB_POSTED', 'AIEC-P008', { postId: 'J-' + R(6), kind: 'service', ref: 1, slots: 1, start: todayStr(), note: 'सर्व्हिस भेट', card: postCard(S.projects['AIEC-P008']) }, 'PADMIN', ago(3));
  await go('office sets a reorder level', 'STOCK_ITEM_SET', null, { sku: 'ROPE-10', name: 'Steel rope 10 mm', unit: STOCK_UNITS[0], reorder: 50 }, 'PADMIN');
  await go('technician reports a near miss', 'INCIDENT_RAISED', 'AIEC-P008', { type: 'injury', note: 'हेल्परच्या हाताला किरकोळ जखम', witnesses: 'Raju Pawar', action: 'प्रथमोपचार दिले', ev: photo() }, 'PTECH');
  await go('sales marks a dispute', 'DISPUTE_SET', 'AIEC-P007', { note: 'ग्राहक शेवटच्या हप्त्यावर वाद घालत आहे: दरवाजाचा रंग वेगळा' }, 'PSALES');
  await saveAll();
  return out.join('\n');
})()
