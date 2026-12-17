import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
const fields=[
 ['N','Nitrogen',0,300],['P','Phosphorus',0,300],['K','Potassium',0,400],
 ['temperature','Temperature (°C)',-30,65],['humidity','Humidity (%)',0,100],
 ['ph','Soil pH',0,14],['rainfall','Rainfall (mm)',0,2500]
];
const sample={N:90,P:42,K:43,temperature:20.88,humidity:82,ph:6.5,rainfall:202.94};
const blank=Object.fromEntries(fields.map(([key])=>[key,'']));
const api='/api/recommendations';
const fmt=(score)=>new Intl.NumberFormat('en-IN',{style:'percent',maximumFractionDigits:1}).format(score);
async function request(url,options){
 const res=await fetch(url,options);
 if(res.status===204) return;
 const body=await res.json().catch(()=>({message:'The API did not return a response.'}));
 if(!res.ok) throw Object.assign(new Error(body.message),{errors:body.errors});
 return body;
}
function App(){
 const [inputs,setInputs]=useState(blank),[result,setResult]=useState(null),[history,setHistory]=useState([]);
 const [errors,setErrors]=useState({}),[message,setMessage]=useState(''),[historyError,setHistoryError]=useState('');
 const [saving,setSaving]=useState(false),[loading,setLoading]=useState(true),[deleting,setDeleting]=useState(null);
 function refresh(){
  setLoading(true);setHistoryError('');
  request(api).then(setHistory).catch(e=>setHistoryError(e.message)).finally(()=>setLoading(false));
 }
 useEffect(refresh,[]);
 async function submit(e){
  e.preventDefault();setErrors({});setMessage('');setResult(null);setSaving(true);
  try{
   const body=Object.fromEntries(fields.map(([k])=>[k,inputs[k]===''?null:Number(inputs[k])]));
   const next=await request(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   setResult(next);refresh();
  }catch(e){setErrors(e.errors||{});setMessage(e.message);}finally{setSaving(false);}
 }
 async function remove(entry){
  if(!window.confirm('Delete this saved recommendation?')) return;
  setDeleting(entry._id);setHistoryError('');
  try{await request(api+'/'+entry._id,{method:'DELETE'});if(result?._id===entry._id)setResult(null);refresh();}
  catch(e){setHistoryError(e.message);}finally{setDeleting(null);}
 }
 return <>
 <header><div className="shell brand"><span className="symbol" aria-hidden="true">✦</span> CropWise <span className="tag">MERN DEMO</span></div></header>
 <main className="shell"><section className="hero"><p className="eyebrow">SOIL DATA · CROP SHORTLIST</p><h1>What could grow here?</h1><p>Enter soil and climate readings to get three crop suggestions and save the result for later.</p></section>
 <div className="grid"><section className="card"><div className="bar"><h2>Field readings</h2><button className="secondary" onClick={()=>{setInputs(sample);setErrors({});setMessage('');}} type="button">Use sample</button></div>
 <form onSubmit={submit}><div className="fields">{fields.map(([k,label,min,max])=><label key={k}>{label}<input type="number" step="any" min={min} max={max} required value={inputs[k]} onChange={e=>setInputs({...inputs,[k]:e.target.value})} aria-invalid={!!errors[k]} aria-describedby={errors[k]?k+'-error':undefined}/>{errors[k]&&<span id={k+'-error'} className="error">{errors[k]}</span>}</label>)}</div>
 <button className="primary" disabled={saving}>{saving?'Checking readings…':'Recommend crops'}</button>
 {message&&<p role="alert" className="error">{message}</p>}</form></section>
 <section className="card result" aria-live="polite"><p className="eyebrow">MODEL OUTPUT</p><h2>Crop shortlist</h2>
 {result?<><ol>{result.crops.map(c=><li key={c.crop}><strong>{c.crop}</strong><span>{fmt(c.score)}</span></li>)}</ol><p className="muted">Saved to history. Scores describe model output, not likely field yield.</p></>:<p className="muted">{saving?'Preparing suggestions…':'Your top three crops will appear here.'}</p>}</section></div>
 <section className="card history"><div className="bar"><h2>Saved recommendations</h2><button className="secondary" disabled={loading} onClick={refresh}>Refresh</button></div>
 {historyError&&<p className="error" role="alert">{historyError}</p>}{loading?<p className="muted">Loading history…</p>:history.length===0&&!historyError?<p className="muted">No saved recommendations yet.</p>:<ul>{history.map(e=><li key={e._id}><div><strong>{e.crops[0].crop}</strong><div className="muted">{new Date(e.createdAt).toLocaleString()}</div></div><div className="actions"><button className="secondary" onClick={()=>{setInputs(e.input);setErrors({});setMessage('');setResult(e);window.scrollTo({top:0,behavior:'smooth'});}}>View</button><button className="delete" disabled={deleting!==null} onClick={()=>remove(e)}>Delete</button></div></li>)}</ul>}
 </section><footer>Educational demo. Use actual soil test readings and local agricultural advice for planting decisions.</footer></main></>;
}
createRoot(document.getElementById('root')).render(<App/>);