(function(){
  "use strict";
  const config=window.NCAgentConfig;
  const core=window.NCAgentHQCore;
  const keys={bookings:"ncstudios_bookings_v1",finance:"ncstudios_finance_v1",drafts:"ncstudios_agent_drafts_v1",tests:"ncstudios_agent_tests_v1"};
  const agents=[
    {name:"Intake agent",detail:"Collects new website enquiries and places them in the pipeline.",metric:"enquiries",label:"new enquiries"},
    {name:"Booking agent",detail:"Flags follow-ups and prepares the next booking step.",metric:"projects",label:"active records"},
    {name:"Contract agent",detail:"Matches approved templates and tracks signatures.",metric:"contracts",label:"awaiting contract"},
    {name:"Payment agent",detail:"Tracks deposits, holds and balances without sending reminders.",metric:"waitingPayments",label:"payments waiting"},
    {name:"Content agent",detail:"Prepares Instagram ideas for @ncstudiouk. Publishing stays approval-only.",metric:"booked",label:"booked projects"}
  ];
  const read=key=>{try{return JSON.parse(localStorage.getItem(key))||[];}catch(error){return [];}};
  const escape=value=>String(value||"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
  function summary(){return core.buildWorkflow(read(keys.bookings),read(keys.finance));}
  function render(){
    const data=summary();
    const stats=[["New enquiries",data.enquiries],["Active projects",data.projects],["Contracts waiting",data.contracts],["Booked",data.booked],["Payments waiting",data.waitingPayments]];
    document.getElementById("agentStats").innerHTML=stats.map(item=>'<div class="agent-stat"><span>'+item[0]+'</span><strong>'+item[1]+'</strong></div>').join("");
    document.getElementById("agentCards").innerHTML=agents.map(agent=>'<article class="agent-card"><div class="agent-card-top"><h3>'+agent.name+'</h3><span class="agent-chip ready">ready</span></div><p>'+agent.detail+'</p><div class="agent-metric"><strong>'+data[agent.metric]+'</strong><span>'+agent.label+'</span></div></article>').join("");
    document.getElementById("connectionList").innerHTML=Object.values(config.connections).map(item=>{const ready=item.status==="configured";return '<div class="connection-row"><div><strong>'+escape(item.label)+'</strong><small>'+escape(item.purpose)+'</small></div><span class="connection-state '+(ready?'ready':'')+'">'+(ready?'configured':'authorisation needed')+'</span></div>';}).join("");
  }
  function toast(message){const node=document.getElementById("agentToast");node.textContent=message;node.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>node.classList.remove("show"),2600);}
  function runTest(){
    const records=core.createTestRecords();
    const result=core.validateTestWorkflow(records);
    localStorage.setItem(keys.tests,JSON.stringify([{id:"agent-test-"+Date.now(),status:result.ok?"passed":"failed",records,checks:result.checks,createdAt:new Date().toISOString()}]));
    document.getElementById("testResults").innerHTML=result.checks.map(item=>'<div class="test-row '+(item.ok?'':'failed')+'"><strong>'+escape(item.label)+'</strong><span>'+(item.ok?'passed':'failed')+'</span></div>').join("");
    toast(result.ok?"Complete workflow test passed.":"A workflow check needs attention.");
  }
  async function importEnquiries(){
    const button=document.getElementById("importEnquiries");button.disabled=true;
    try{
      if(!window.NCSync)throw new Error("Studio sync is not ready.");
      const changed=await window.NCSync.importWorkerEnquiries();
      await window.NCSync.importPublicEnquiries();
      render();toast(changed?"New enquiries added to the pipeline.":"Enquiry inbox is up to date.");
    }catch(error){console.warn(error);toast("Sign in to import the enquiry inbox.");}
    finally{button.disabled=false;}
  }
  function runChecks(){
    const checks=[
      config.businessEmail===core.BUSINESS_EMAIL,
      config.instagramHandle===core.INSTAGRAM,
      config.outboundMode==="draft-only",
      config.requireApproval===true
    ];
    toast(checks.every(Boolean)?"Security checks passed. Draft-only mode is locked.":"A security setting needs attention.");
  }
  document.getElementById("testWorkflow").addEventListener("click",runTest);
  document.getElementById("runChecks").addEventListener("click",runChecks);
  document.getElementById("importEnquiries").addEventListener("click",importEnquiries);
  window.addEventListener("nc:sync-complete",render);
  render();
})();
