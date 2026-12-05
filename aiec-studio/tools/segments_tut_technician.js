// Scenes for tutorial part 3 (installation technician), script/tut-technician.json. Used by record_fs.js with SEGMENTS=this file.
// t3z: start screen -> Demo mode -> technician card. t3: one take logged in as the demo technician, every screen of the role.
// The technician screens are English even in Marathi mode (plan issue 7), so targets are the app's English labels.
const ok = p => p.catch(e => console.log('  miss:', e.message.split('\n')[0]));
const C = { card: true };
const S = { card: true, minW: 280, minH: 40 };      // smaller card (a row or a box inside a card)

module.exports = () => [
  { id: 't3z', scenes: [{ id: 't3a', run: async (A, d) => {
    await A.sleep(900);
    await ok(A.hl({ rx: 'भाषा' }, 3500, S));
    await ok(A.hl('डेमो मोड', 3500, { pad: 6 }));
    await ok(A.hl('Rajesh Patel', Math.max(2500, (A.remain(d) - 5.5) * 1000), { card: true, minW: 260, minH: 50 }));
    await A.clear(); await ok(A.tap('Rajesh Patel', 150, { card: true, minW: 260, minH: 50 }));
    await A.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await A.sleep(1350);
  } }] },

  { id: 't3', setup: [A => { A.fast = true; }, A => A.login('Rajesh Patel')], scenes: [
    { id: 't3b', run: async (A, d) => { await A.sleep(400);
      await A.spread([['QUALITY SCORE', C], [{ rx: "^Today's Assigned Jobs" }, { pad: 6 }], ['Est. Payout', C]], d, ([q, o]) => A.hl(q, 1, o)); } },
    { id: 't3c', run: async (A, d) => {
      await A.spread([[{ rx: '^35% Complete' }, S], ['Start / Continue Job SOP', { pad: 6 }], ['Call Site Contact', { pad: 6 }], ['Emergency SOS', { pad: 6 }]], d, ([q, o]) => A.hl(q, 1, o)); } },
    { id: 't3d', run: async (A, d) => { await A.go('Site Specs');
      await A.spread([['Model Name:', C], [{ rx: '^Contract Reference' }, S], ['Launch GPS Navigation', { pad: 6 }]], d, ([q, o]) => A.hl(q, 1, o)); } },
    { id: 't3e', run: async (A, d) => {
      await A.spread([{ rx: '^Site Materials' }, { rx: '^Assigned Team' }, { rx: '^Survey & Sales Notes' }], d, q => A.tap(q, 400)); } },
    { id: 't3f', run: async (A, d) => { await A.go('Site Check-In');
      await A.spread([['h', { rx: '^Verified GPS Position' }, S], ['t', 'CONFIRM & CHECK-IN ON SITE NOW'], ['h', { rx: '^Site Time Log History' }, C]], d,
        ([k, q, o]) => k === 't' ? A.tap(q, 900) : A.hl(q, 1, o)); } },
    { id: 't3g', run: async (A, d) => { await A.go('Installation SOP');
      await A.spread([['h', 'Completed Steps', C], ['h', '5 Safety-Critical Steps', S], ['t', 'Guide Rails & Brackets']], d,
        ([k, q, o]) => k === 't' ? A.tap(q, 900) : A.hl(q, 1, o)); } },
    { id: 't3h', run: async (A, d) => {
      await A.spread([['3. Counterweight Frame', C], ['Capture Photo / Video', { pad: 6 }], ['Sign-off Step', { pad: 6 }], ['Mark N/A', { pad: 6 }]], d, ([q, o]) => A.hl(q, 1, o)); } },
    { id: 't3i', run: async (A, d) => { await A.go('Media Evidence');
      await A.spread([['TARGET SOP STEP:', C], ['Capture Photo Evidence', { pad: 6 }], ['Record Short Video Clip', { pad: 6 }], [{ sel: 'img[alt^="Mechanical Guiderail"]' }, C]], d, ([q, o]) => A.hl(q, 1, o)); } },
    { id: 't3j', run: async (A, d) => { await A.go('Safety Compliance');
      await A.spread([['h', 'Safety Audit Status', C], ['h', { rx: '^Pass$' }, { pad: 8 }], ['t', { rx: '^Pass$' }], ['h', 'Safety Audit Status', C]], d,
        ([k, q, o]) => k === 't' ? A.tap(q, 700) : A.hl(q, 1, o)); } },
    { id: 't3k', run: async (A, d) => { await A.go('Issue & Blocker');
      await A.spread([['f', { sel: 'input[placeholder^="E.g., Missing door"]' }], ['h', 'Issue Category:', C]], d,
        ([k, q, o]) => k === 'f' ? A.fill(q, 'Door sensor cable missing at floor 3') : A.hl(q, 1, o)); } },
    { id: 't3l', run: async (A, d) => {
      await A.spread([['h', 'Severity & Urgency Level:', C], ['t', 'Blocking Problem'], ['h', '+ Add Photo', { pad: 6 }], ['h', { rx: '^Recorded Job Issues' }, C]], d,
        ([k, q, o]) => k === 't' ? A.tap(q, 700) : A.hl(q, 1, o)); } },
    { id: 't3m', run: async (A, d) => { await A.go('Material Usage');
      await A.spread([['T75 Guide Rail Wall Mounting Brackets', C], ['M12 Heavy Duty Expansion Anchor', C], ['Sign-Off Installed Material BOM', { pad: 6 }]], d, ([q, o]) => A.hl(q, 1, o)); } },
    { id: 't3n', run: async (A, d) => { await A.go('Shipment GPS');
      await A.spread([['MH 12 QX 4821', C], [{ rx: '^delivery milestones' }, S]], d, ([q, o]) => A.hl(q, 1, o)); } },
    { id: 't3o', run: async (A, d) => { await A.go('Site Unboxing');
      await A.spread([['Gearless PMSM Traction Motor', C], [{ rx: '^High-Tensile Steel Guide Rails & Bracket Hardware' }, C], ['Discrepancies Detected on Site', S]], d, ([q, o]) => A.hl(q, 1, o)); } },
    { id: 't3p', run: async (A, d) => { await A.go('Material Receipt');
      await A.spread([['Customer On-Site Attendance', C], ['Signatories & Audit Trail', C], ['PAYMENT STAGE TRIGGER', C]], d, ([q, o]) => A.hl(q, 1, o)); } },
    { id: 't3q', run: async (A, d) => { await A.go('Report Damaged');
      await A.hide('^(Hold Payment Milestone|Approve Replacement Claim)');
      await A.spread([['AFFECTED COMPONENTS', C], ['Fault Attribution', S], ['Replacement Shipped', { pad: 6 }]], d, ([q, o]) => A.hl(q, 1, o)); } },
    { id: 't3r', run: async (A, d) => { await A.go(['Control Unit', 'नियंत्रण']);
      await A.spread([['h', { sel: 'button', text: '🇮🇳 मराठी' }], ['t', { sel: 'button', text: 'Dark' }], ['t', { sel: 'button', text: 'Alabaster' }]], d,
        ([k, q]) => k === 't' ? A.tap(q, 900) : A.hl(q, 1, S)); } },
    { id: 't3s', run: async (A, d) => { await A.go('My Assigned Jobs');
      await A.spread([['QUALITY SCORE', C], ['Est. Payout', C]], d, ([q, o]) => A.hl(q, 1, o)); } },
  ] },
];
