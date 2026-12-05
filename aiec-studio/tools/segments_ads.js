// Scenes for the five role ads (script/ads.json), used by record_fs.js with SEGMENTS=this file.
// Each ad = one take logged in as the demo persona (benefit scenes) + one take from the start screen (call to action).
// Targets are the app's own Marathi-mode labels (where the app has translated them) or its English labels.
const ok = p => p.catch(e => console.log('  miss:', e.message.split('\n')[0]));
const C = { card: true };

// call to action: start screen -> "डेमो मोड" tab -> persona card -> tap
const cta = (id, sid, persona) => ({ id, scenes: [{ id: sid, run: async (A, d) => {
  await A.sleep(500);
  await ok(A.hl('डेमो मोड', 1700, { pad: 6 }));
  await ok(A.hl(persona, Math.max(1500, (A.remain(d) - 2.6) * 1000), { card: true, minW: 260, minH: 50 }));
  await A.clear(); await ok(A.tap(persona, 150, { card: true, minW: 260, minH: 50 }));
  await A.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await A.sleep(1450);   // the role opens at the top of its home
} }] });

module.exports = () => [
  // s1 — customer / building owner
  { id: 's1', setup: [A => { A.fast = true; }, A => A.login('Rohan Deshmukh')], scenes: [
    { id: 's1a', run: async (A, d) => { await A.sleep(500); await A.spread([{ rx: 'नमस्कार, सन्माननीय ग्राहक' }, 'Quick Services & Documentation'], d, (q) => A.hl(q, 1, C)); } },
    { id: 's1b', run: async (A, d) => { await A.go('Track My Delivery'); await A.spread(['MH 12 QX 4821', 'ESTIMATED ARRIVAL'], d, q => A.hl(q, 1, C)); } },
    { id: 's1c', run: async (A, d) => { await A.go('Digital Checkout'); await A.spread(['प्रमाणित टप्पा देय रक्कम', { rx: '^यूपीआय पेमेंट' }], d, q => A.hl(q, 1, C)); } },
    { id: 's1d', run: async (A, d) => { await A.go('Support Desk'); await A.spread(['Is this a Passengers Trapped', 'Attach Photos or Video Evidence'], d, q => A.hl(q, 1, C)); } },
    { id: 's1e', run: async (A, d) => { await A.go('Live Support Chat', 1200); await ok(A.hl('VERIFIED CUSTOMER CHAT THREAD', 2300, C));
        await A.go('AMC & Maintenance', 1200); await ok(A.hl('Book New AMC Visit Slot', 0, C)); } },
  ] },
  cta('s1z', 's1f', 'Rohan Deshmukh'),

  // s2 — field surveyor
  { id: 's2', setup: [A => { A.fast = true; }, A => A.login('Amit Sharma')], scenes: [
    { id: 's2a', run: async (A) => { await A.sleep(500); await ok(A.hl({ rx: '^नमस्कार, Amit Sharma' }, 0, C)); } },
    { id: 's2b', run: async (A, d) => { await A.clear(); await ok(A.hl('Are you standing on-site?', Math.max(1500, (A.remain(d) - 2.2) * 1000), C));
        await A.clear(); await ok(A.tap({ rx: '^\\+ नवीन लीड नोंदवा' }, 1200)); } },
    { id: 's2c', run: async (A) => { await ok(A.hl('Instant AI Business Card Scan', 2400, C)); await ok(A.hl('SCAN BUSINESS CARD', 0, { pad: 6 })); } },
    { id: 's2d', run: async (A, d) => { await A.clear(); await ok(A.tap('✕', 800, { block: 'none' })); await A.top();
        await ok(A.tap({ rx: '^माझे कमिशन' }, 1200)); await A.spread(['मागील कालावधी (जून २०२६)', 'CAPTURE BOUNTY'], d, q => A.hl(q, 1, C)); } },
    { id: 's2e', run: async (A, d) => { await A.clear(); await ok(A.tap({ rx: '^कामगिरी आणि पुरस्कार' }, 1200));
        await A.spread(['ZONE LEADERBOARD STANDINGS', 'Amit Sharma (You)'], d, q => A.hl(q, 1, C)); } },
  ] },
  cta('s2z', 's2f', 'Amit Sharma'),

  // s3 — installation technician / partner
  { id: 's3', setup: [A => { A.fast = true; }, A => A.login('Rajesh Patel')], scenes: [
    { id: 's3a', run: async (A, d) => { await A.sleep(400); await A.spread(['QUALITY SCORE', 'Est. Payout'], d, q => A.hl(q, 1, { card: true, minW: 320 })); } },
    { id: 's3b', run: async (A, d) => { await A.go('Site Check-In'); await A.spread(['Ready to Start On-Site Work?', 'CONFIRM & CHECK-IN ON SITE NOW'], d, (q, i) => A.hl(q, 1, q.startsWith('CONFIRM') ? { pad: 6 } : C)); } },
    { id: 's3c', run: async (A, d) => { await A.go('Installation SOP'); await A.spread(['Completed Steps', '5 Safety-Critical Steps', '2. Mechanical Guiderail'], d, q => A.hl(q, 1, C)); } },
    { id: 's3d', run: async (A, d) => { await A.go('Media Evidence'); await A.spread(['Auto-tagged with GPS', { sel: 'img[alt^="Mechanical Guiderail"]' }], d, q => A.hl(q, 1, C)); } },
    { id: 's3e', run: async (A, d) => { await A.go('Issue & Blocker'); await A.spread(['Severity & Urgency Level', 'Critical Safety Hazard'], d, q => A.hl(q, 1, C)); } },
  ] },
  cta('s3z', 's3f', 'Rajesh Patel'),

  // s4 — supplier / manufacturer (own data only: other suppliers' screens are not shown)
  { id: 's4', setup: [A => { A.fast = true; }, A => A.login('Sun Manufacturing')], scenes: [
    { id: 's4a', run: async (A, d) => { await A.sleep(400); await A.spread(['AIEC AUTHORIZED SUPPLIER PORTAL', 'DISPATCH SLA STATUS'], d, q => A.hl(q, 1, C)); } },
    { id: 's4b', run: async (A, d) => { await ok(A.hl('Your Machinery & Cabin Catalog', 2400, C)); await A.go('Purchase Orders', 1300); await ok(A.hl('PO-2026-SUN-101', 0, C)); } },
    { id: 's4c', run: async (A) => { await A.go('Production Status', 1200); await ok(A.hl('Fabrication Completion', 2000, C)); await A.go('Shipment GPS', 1200); await ok(A.hl('MH 12 QX 4821', 0, C)); } },
    { id: 's4d', run: async (A) => { await A.go('My Payment Ledger'); await ok(A.hl('PAYMENT RECEIPT VOUCHER', 0, { card: true, minH: 300, block: 'start' })); } },
    { id: 's4e', run: async (A) => { await A.go('Quality Scorecard'); await ok(A.hl('Composite Performance Score', 0, C)); } },
  ] },
  cta('s4z', 's4f', 'Sun Manufacturing'),

  // s5 — office / manager (HQ)
  { id: 's5', setup: [A => { A.fast = true; }, A => A.login('मास्टर ॲडमिन')], scenes: [
    { id: 's5a', run: async (A, d) => { await A.sleep(400); await A.spread(['कार्यकारी केपीआय कॉकपीट', 'लीड्स कॅप्चर केले'], d, q => A.hl(q, 1, C)); } },
    { id: 's5b', run: async (A) => { await ok(A.hl('Funnel-to-Cash Enterprise Flow', 0, C)); } },
    { id: 's5c', run: async (A, d) => { await A.go('Lead Kanban'); await A.spread(['एकूण प्रणाली उद्दिष्ट प्रगती', 'Shanti Niwas Co-op Housing Society'], d, q => A.hl(q, 1, C)); } },
    { id: 's5d', run: async (A, d) => { await A.go('तात्काळ डेस्क', 1300); await ok(A.hl('CRITICAL: ACTIVE DISTRESS SOS', Math.max(1500, (A.remain(d) - 1.2) * 1000), { card: true, minW: 280, minH: 200 }));
        await A.clear(); await A.dismiss(); } },
    { id: 's5e', run: async (A, d) => { await A.dismiss(); await A.go('Master Automation Rules'); await A.spread(['ACTIVE TRIGGER RULES', 'Payment Reminders & Escalations'], d, q => A.hl(q, 1, C)); } },
  ] },
  cta('s5z', 's5f', 'मास्टर ॲडमिन'),
];
