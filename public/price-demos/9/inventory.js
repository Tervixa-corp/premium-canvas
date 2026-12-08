export const storageKey='canvas-aether-demo-v1';
export const collections={horizon:{name:'Horizon',route:'horizon.html',detail:'residence-1201.html',beds:3,area:2460,terrace:280,price:4.8,description:'Open horizons, generous rooms and a terrace that makes the water part of your day.'},garden:{name:'Garden',route:'garden.html',detail:'residence-0602.html',beds:2,area:1840,terrace:390,price:3.2,description:'An intimate green outlook, a planted outdoor room and a quieter connection to the landscape.'},sky:{name:'Sky',route:'sky.html',detail:'residence-2301.html',beds:4,area:4280,terrace:920,price:9.6,description:'A whole new perspective, with expansive entertaining spaces and long, private terraces above the estuary.'}};
export const residences=[];
for(const tower of ['Tide','Grove'])for(let floor=2;floor<=(tower==='Tide'?24:14);floor++)for(let position=1;position<=3;position++){
 const type=tower==='Grove'?'garden':floor>=21?'sky':'horizon';const model=collections[type];
 const id=`${tower==='Tide'?'T':'G'}${String(floor).padStart(2,'0')}${String(position).padStart(2,'0')}`;
 residences.push({id,tower,floor,position,type,beds:model.beds,area:model.area+(position-1)*85,terrace:model.terrace+(position-1)*30,price:Number((model.price+floor*.035+(position-1)*.12).toFixed(2)),aspect:position===1?'Waterfront':position===2?'Garden & water':'Courtyard',status:(floor+position*3)%9===0?'Preview only':'Available in demo',route:`${model.detail}?unit=${id}`});
}
export const findUnit=id=>residences.find(unit=>unit.id===id)||residences.find(unit=>unit.id==='T1201');
export const readState=()=>{try{const data=JSON.parse(localStorage.getItem(storageKey)||'{}');return {saved:Array.isArray(data.saved)?data.saved.filter(id=>residences.some(unit=>unit.id===id)):[],visits:Array.isArray(data.visits)?data.visits:[],profile:typeof data.profile==='string'?data.profile:'',...(['Light stone','Warm oak','Bronze'].includes(data.finish)?{finish:data.finish}:{})};}catch{return{saved:[],visits:[],profile:''};}};
export const writeState=state=>{try{localStorage.setItem(storageKey,JSON.stringify(state));return true;}catch{return false;}};
export const money=value=>`₹${Number(value).toFixed(2)} Cr`;
