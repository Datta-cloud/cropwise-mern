import { readFileSync } from 'node:fs';
export const fields = [
 ['N','Nitrogen',0,300], ['P','Phosphorus',0,300], ['K','Potassium',0,400],
 ['temperature','Temperature (°C)',-30,65], ['humidity','Humidity (%)',0,100],
 ['ph','Soil pH',0,14], ['rainfall','Rainfall (mm)',0,2500]
];
const model=JSON.parse(readFileSync(new URL('./forest.json',import.meta.url),'utf8'));
export function validate(body){
 const input={}, errors={};
 for (const [key,label,min,max] of fields) {
  const n=body?.[key];
  if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max) errors[key]=`${label} must be a number between ${min} and ${max}.`;
  else input[key]=n;
 }
 return {input,errors};
}
export function predict(input){
 const x=fields.map(([key])=>Math.fround(input[key]));
 const sums=model.labels.map(()=>0);
 for(const tree of model.trees){
  let j=0;
  while(tree[j][0]>=0){
   const [f,t,left,right]=tree[j];
   j=x[f]<=t?left:right;
  }
  tree[j][1].forEach(([k,p])=>{sums[k]+=p;});
 }
 return sums.map((s,i)=>({crop:model.labels[i],score:s/model.trees.length,index:i}))
  .sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,3)
  .map(({crop,score})=>({crop,score}));
}