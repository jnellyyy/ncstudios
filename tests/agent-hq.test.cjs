const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname,"..");
const core = require(path.join(root,"agent-hq-core.js"));

test("Agent HQ only accepts the dedicated NC Studio business identities",()=>{
  const email = core.canQueueDispatch([],{
    channel:"email",sender:"ncstudio.weddings@gmail.com",recipient:"client@example.com",
    templateId:"enquiry-reply",projectId:"p1",version:"1",requiresApproval:true,mode:"draft"
  });
  assert.equal(email.ok,true);

  const wrongEmail = core.canQueueDispatch([],{
    channel:"email",sender:"another-account@example.com",recipient:"client@example.com",
    templateId:"enquiry-reply",projectId:"p1",version:"1",requiresApproval:true,mode:"draft"
  });
  assert.equal(wrongEmail.ok,false);
  assert.match(wrongEmail.reason,/business Gmail/);

  const instagram = core.canQueueDispatch([],{
    channel:"instagram",account:"@ncstudiouk",recipient:"@client",
    templateId:"caption",projectId:"p1",version:"1",requiresApproval:true,mode:"draft"
  });
  assert.equal(instagram.ok,true);
});

test("external communications stay draft-only and require approval",()=>{
  const live = core.canQueueDispatch([],{
    channel:"email",sender:"ncstudio.weddings@gmail.com",recipient:"client@example.com",
    templateId:"balance",projectId:"p1",version:"1",requiresApproval:true,mode:"send"
  });
  assert.equal(live.ok,false);

  const noApproval = core.canQueueDispatch([],{
    channel:"email",sender:"ncstudio.weddings@gmail.com",recipient:"client@example.com",
    templateId:"balance",projectId:"p1",version:"1",requiresApproval:false,mode:"draft"
  });
  assert.equal(noApproval.ok,false);
});

test("duplicate communications are blocked by a stable dispatch key",()=>{
  const action={channel:"email",sender:"ncstudio.weddings@gmail.com",recipient:"client@example.com",templateId:"contract",projectId:"p1",version:"2",requiresApproval:true,mode:"draft"};
  const first=core.canQueueDispatch([],action);
  assert.equal(first.ok,true);
  const second=core.canQueueDispatch([{dedupeKey:first.dedupeKey,status:"sent"}],action);
  assert.equal(second.ok,false);
  assert.match(second.reason,/already queued/);
});

test("the complete enquiry to payment workflow passes with isolated test records",()=>{
  const records=core.createTestRecords("2026-11-26T12:00:00.000Z");
  const result=core.validateTestWorkflow(records);
  assert.equal(result.ok,true);
  assert.deepEqual(result.checks.map(item=>item.ok),[true,true,true,true,true]);
});

test("the public form uses the Cloudflare enquiry endpoint",()=>{
  const source=fs.readFileSync(path.join(root,"docs/availability.html"),"utf8");
  assert.match(source,/const ENQUIRY_ENDPOINT = "\/api\/enquiries"/);
  assert.match(source,/await submitEnquiry\(data\)/);
});

test("the Worker keeps a durable deduplicated R2 enquiry inbox",()=>{
  const source=fs.readFileSync(path.join(root,"website-worker/worker.js"),"utf8");
  assert.match(source,/const ENQUIRY_PREFIX = "_nc\/enquiries"/);
  assert.match(source,/enquiryFingerprint/);
  assert.match(source,/duplicate: true/);
  assert.match(source,/enforceEnquiryRateLimit/);
  assert.match(source,/SUPABASE_SERVICE_ROLE_KEY/);
});

test("Supabase setup uses the business login and creates dispatch protection",()=>{
  const source=fs.readFileSync(path.join(root,"supabase-secure-setup.sql"),"utf8");
  assert.match(source,/ncstudio\.weddings@gmail\.com/);
  assert.match(source,/agent_dispatch_log/);
  assert.match(source,/dedupe_key text not null unique/);
  assert.doesNotMatch(source,/janelle\.lamptey@gmail\.com/);
});
