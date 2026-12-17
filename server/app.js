import express from 'express';
import { ObjectId } from 'mongodb';
import { validate,predict } from './model.js';
export function createApp(history,{staticDir}={}){
 const app=express();
 app.disable('x-powered-by');
 app.use(express.json({limit:'8kb'}));
 app.post('/api/recommendations',async(req,res)=>{
  const {input,errors}=validate(req.body);
  if(Object.keys(errors).length) return res.status(400).json({message:'Check the highlighted inputs.',errors});
  const entry={input,crops:predict(input),createdAt:new Date()};
  const {insertedId}=await history.insertOne(entry);
  res.status(201).json({...entry,_id:insertedId});
 });
 app.get('/api/recommendations',async(_req,res)=>{
  const entries=await history.find({}).sort({createdAt:-1,_id:-1}).limit(50).toArray();
  res.json(entries);
 });
 app.delete('/api/recommendations/:id',async(req,res)=>{
  if(!/^[a-f0-9]{24}$/i.test(req.params.id)) return res.status(400).json({message:'Invalid history ID.'});
  const result=await history.deleteOne({_id:new ObjectId(req.params.id)});
  if(!result.deletedCount) return res.status(404).json({message:'Recommendation not found.'});
  res.status(204).end();
 });
 app.use('/api',(_req,res)=>res.status(404).json({message:'API route not found.'}));
 if(staticDir) app.use(express.static(staticDir));
 app.use((err,_req,res,_next)=>{
  if(err.status===400) return res.status(400).json({message:'Invalid JSON request.'});
  if(err.status===413) return res.status(413).json({message:'Request is too large.'});
  console.error(err.name);
  res.status(500).json({message:'Could not complete the request. Please try again.'});
 });
 return app;
}