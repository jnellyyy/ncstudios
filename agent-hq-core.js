(function(root,factory){
  const api=factory();
  if(typeof module==="object" && module.exports)module.exports=api;
  root.NCAgentHQCore=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const BUSINESS_EMAIL="ncstudio.weddings@gmail.com";
  const INSTAGRAM="@ncstudiouk";

  function text(value){return String(value||"").trim();}
  function lower(value){return text(value).toLowerCase();}
  function stableHash(value){
    let hash=2166136261;
    for(const char of String(value)){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}
    return (hash>>>0).toString(16).padStart(8,"0");
  }
  function dedupeKey(action){
    return [action.channel,action.recipient,action.templateId,action.projectId,action.version||"1"]
      .map(lower).join(":");
  }
  function canQueueDispatch(log,action){
    if(!action||!text(action.channel))return {ok:false,reason:"Channel is required."};
    if(action.channel==="email"&&lower(action.sender)!==BUSINESS_EMAIL)return {ok:false,reason:"Only the NC Studio business Gmail can be used."};
    if(action.channel==="instagram"&&lower(action.account)!==INSTAGRAM)return {ok:false,reason:"Only @ncstudiouk can be used."};
    if(action.requiresApproval!==true)return {ok:false,reason:"External communication must require approval."};
    if(action.mode!=="draft")return {ok:false,reason:"Agent HQ can create drafts only."};
    const key=dedupeKey(action);
    if((Array.isArray(log)?log:[]).some(item=>item.dedupeKey===key&&item.status!=="cancelled")){
      return {ok:false,reason:"This communication is already queued.",dedupeKey:key};
    }
    return {ok:true,dedupeKey:key};
  }
  function buildWorkflow(bookings,finance){
    const projects=Array.isArray(bookings)?bookings:[];
    const ledger=Array.isArray(finance)?finance:[];
    const enquiries=projects.filter(item=>["enquiry","lead"].includes(lower(item.pipelineStage||item.status)));
    const contracts=projects.filter(item=>["proposal","proposal-sent","contract-sent"].includes(lower(item.pipelineStage||item.status))||lower(item.contractStatus)==="sent");
    const booked=projects.filter(item=>["booked","planning"].includes(lower(item.pipelineStage||item.status)));
    const waitingPayments=ledger.filter(item=>["waiting","unpaid","hold"].includes(lower(item.status)));
    return {projects:projects.length,enquiries:enquiries.length,contracts:contracts.length,booked:booked.length,waitingPayments:waitingPayments.length};
  }
  function createTestRecords(now){
    const stamp=now||new Date().toISOString();
    const projectId="test-agent-workflow";
    return {
      enquiry:{id:projectId,clientName:"Agent Test Client",contactEmail:"agent-test@example.invalid",eventName:"Test event enquiry",eventDate:"2027-06-12",pipelineStage:"enquiry",status:"enquiry",source:"agent-hq-test",createdAt:stamp,updatedAt:stamp},
      booking:{id:projectId,clientName:"Agent Test Client",pipelineStage:"booked",status:"booked",contractStatus:"signed",packagePrice:1800,depositPaid:450,updatedAt:stamp},
      contract:{id:"test-contract",bookingId:projectId,status:"signed",templateId:"approved-test-template",signedAt:stamp},
      payments:[
        {id:"test-deposit",bookingId:projectId,type:"income",category:"deposit",status:"paid",amount:450,date:stamp.slice(0,10)},
        {id:"test-balance",bookingId:projectId,type:"income",category:"balance",status:"waiting",amount:1350,date:"2027-05-12"}
      ]
    };
  }
  function validateTestWorkflow(records){
    const checks=[
      ["Enquiry captured",records?.enquiry?.pipelineStage==="enquiry"],
      ["Booking confirmed",records?.booking?.pipelineStage==="booked"],
      ["Contract signed",records?.contract?.status==="signed"],
      ["Deposit recorded",records?.payments?.some(item=>item.category==="deposit"&&item.status==="paid")],
      ["Balance tracked",records?.payments?.some(item=>item.category==="balance"&&item.status==="waiting")]
    ];
    return {ok:checks.every(item=>item[1]),checks:checks.map(item=>({label:item[0],ok:Boolean(item[1])}))};
  }
  function makeDraft(action,log){
    const guard=canQueueDispatch(log,action);
    if(!guard.ok)return guard;
    return {ok:true,draft:{...action,id:"draft_"+stableHash(guard.dedupeKey),dedupeKey:guard.dedupeKey,status:"draft",createdAt:new Date().toISOString()}};
  }
  return {BUSINESS_EMAIL,INSTAGRAM,dedupeKey,canQueueDispatch,buildWorkflow,createTestRecords,validateTestWorkflow,makeDraft};
});
