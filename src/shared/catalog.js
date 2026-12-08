// Public prices and agreed boundaries. Checkout reads the same catalogue on the server.
export const humanPlans = [
  {id:'launch',name:'Launch',price:4999,care_days:30,care_updates:1,description:'A clear, confident first home for your business.',
    features:['Up to 6 thoughtfully designed pages','Mobile-friendly layout','Contact form or WhatsApp enquiry','Two rounds of agreed revisions','Domain connection or Canvas subdomain','30 days of care after launch'],
    implement:['Agree the brief, page list and timeline.','Build up to 6 responsive pages.','Add a contact form or WhatsApp enquiry.','Share demos and complete 2 revision rounds.','Launch the approved website and provide 30 days of care.'],
    restrict:['Extra pages and new features need a separate quote.','Accounts, databases, admin tools and payments are outside this plan.','Domain registration and renewal are extra.','Care covers fixes and one small content update per month; redesigns are extra.'],pages:6,revisions:2,backend:false,payments:false},
  {id:'signature',name:'Signature',price:9999,care_days:90,care_updates:1,description:'Your own character, in every detail.',
    features:['Up to 12 pages with custom styling','Catalogue, gallery or portfolio','Refined motion and interactions','Three rounds of agreed revisions','Domain connection or Canvas subdomain','90 days of care after launch'],
    implement:['Agree the brief, page list, content and timeline.','Build up to 12 responsive pages with custom styling.','Add the agreed catalogue, gallery or portfolio and refined motion.','Share demos and complete 3 revision rounds.','Launch and provide 90 days of care.'],
    restrict:['Extra pages and revisions require a quote.','Accounts, databases, admin workflows and online payments require an Advanced quote.','Domain registration and renewal are extra.','Care covers fixes and one small content update per month; redesigns and new features are extra.'],pages:12,revisions:3,backend:false,payments:false},
  {id:'studio',name:'Advanced',price:null,quote_required:true,care_days:180,care_updates:3,description:'A bespoke website or application, priced for what it needs to do.',
    features:['Custom pages, style and richer animation','Backend and customer workflows where agreed','Admin tools and payments where agreed','Features and revisions defined in your quote','Domain connection or Canvas subdomain','180 days of care after launch'],
    implement:['Review the brief and agree capabilities, pages, features, animation and revision rounds.','Hritvik provides the final price and written scope before paid work.','Build the agreed website, backend and workflows.','Connect an eligible payment account if included in the quote.','Share demos, launch the approved project and provide 180 days of care.'],
    restrict:['There is no fixed Advanced price. Only the accepted written scope is included.','Extra capabilities require a new agreed quote.','Domain registration, renewal and provider charges are extra.','Care covers fixes and up to three small updates per month; redesigns and major new features are extra.','Unlimited data storage and custom servers are not included.'],pages:null,revisions:null,backend:true,payments:true}
];
export const creditPlans = [
  {id:'trial',name:'First-project trial',label:'First project only',monthly:0,yearly:0,credits:100,sites:1,features:['30 days on your first project','100 welcome credits, once','One website; usage-based edits + free publishing','Private chat with Hritvik']},
  {id:'pro',name:'AI Pro',label:'For one project',monthly:499,yearly:4990,credits:200,sites:1,features:['200 credits each month for this project','One website, with ongoing AI edits','Custom domain connection without publishing credits','Saved drafts and version history']},
  {id:'ultra',name:'AI Ultra',label:'For one project',monthly:999,yearly:9990,credits:500,sites:1,features:['500 credits each month for this project','One website, with more room to refine','Custom domain connection without publishing credits','Saved drafts and version history']}
];
// Historical purchases remain readable. Care is now included with human website plans.
export const carePlans = [{id:'care',name:'Care (previous purchase)',monthly:699,yearly:6990,updates:1,features:['Routine upkeep and broken-link fixes','One small content update per month']},{id:'care_plus',name:'Care Plus (previous purchase)',monthly:1499,yearly:14990,updates:3,features:['Up to three small updates per month','Backend and payment-flow upkeep']}];
export const creditPacks = [{id:'pack_50',credits:50,price:99},{id:'pack_150',credits:150,price:249},{id:'pack_350',credits:350,price:499}];
export const domainExtensions = [
  {name:'com',description:'A familiar home for any business',minYears:1},{name:'org',description:'Communities and organisations',minYears:1},{name:'net',description:'Networks and online services',minYears:1},{name:'ai',description:'AI products and technology',minYears:2},{name:'tech',description:'Technology and innovation',minYears:1},{name:'co',description:'Businesses and startups',minYears:1},{name:'io',description:'Digital products',minYears:1},{name:'dev',description:'Developers and software',minYears:1},{name:'app',description:'Apps and digital services',minYears:1},{name:'xyz',description:'A flexible, creative address',minYears:1},{name:'online',description:'Your online presence',minYears:1},{name:'site',description:'A simple website address',minYears:1},{name:'store',description:'Shops and commerce',minYears:1},{name:'design',description:'Designers and creative work',minYears:1},{name:'studio',description:'Independent studios',minYears:1},{name:'agency',description:'Agencies and client services',minYears:1},{name:'digital',description:'Digital businesses',minYears:1},{name:'website',description:'A clear home on the web',minYears:1}
];
export const connectOnlyExtensions=['in','co.in'];
export function productScope(id,period='once') {
  const build=humanPlans.find(p=>p.id===id);
  if(build)return {...build,kind:'build',period:'once',amount:build.price===null?null:build.price*100,billing_model:'project'};
  const ai=creditPlans.find(p=>p.id===id&&id!=='trial');
  if(ai&&['monthly','yearly'].includes(period))return {...ai,kind:'workspace',billing_model:'project',period,amount:ai[period]*100,implement:[],restrict:['Credits are for this project. A human build is purchased separately.']};
  const pack=creditPacks.find(p=>p.id===id);
  if(pack&&period==='once')return {...pack,name:pack.credits+' credits',kind:'credits',billing_model:'project',period,amount:pack.price*100,features:[pack.credits+' credits for the selected project'],implement:[],restrict:['A credit pack does not include a human build or care.']};
  return null;
}
