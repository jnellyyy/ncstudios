(function(){
  "use strict";
  window.NCAgentConfig = Object.freeze({
    version:"1.0.0",
    businessEmail:"janelle.lamptey@gmail.com",
    instagramHandle:"@ncstudiouk",
    enquiryEndpoint:"https://ncstudiouk.co.uk/api/enquiries",
    outboundMode:"draft-only",
    requireApproval:true,
    connections:Object.freeze({
      supabase:{label:"Supabase",status:"configured",purpose:"Private pipeline and studio records"},
      cloudflare:{label:"Cloudflare",status:"configured",purpose:"Website enquiries and client delivery storage"},
      gmail:{label:"Business Gmail",status:"authorisation-required",purpose:"Draft client replies and follow-ups"},
      instagram:{label:"Instagram",status:"configured",purpose:"Draft captions and approved publishing for @ncstudiouk"},
      googleDrive:{label:"Google Drive",status:"authorisation-required",purpose:"Approved contract templates only"}
    })
  });
})();
