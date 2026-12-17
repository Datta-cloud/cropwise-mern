import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MongoClient,ObjectId} from 'mongodb';
import {predict,validate} from '../server/model.js';
import {createApp} from '../server/app.js';
const sample={N:90,P:42,K:43,temperature:20.88,humidity:82,ph:6.5,rainfall:202.94};
test('sample produces rice',()=>assert.equal(predict(sample)[0].crop,'rice'));
test('rejects missing, string and out-of-range fields',()=>{
 const {errors}=validate({...sample,N:'90',ph:15,rainfall:undefined});
 assert.deepEqual(Object.keys(errors),['N','ph','rainfall']);
});
test('Node and scikit-learn agree on held-out cases',()=>{
 const fixtures=JSON.parse(readFileSync(new URL('parity.json',import.meta.url)));
 for(const {input,top} of fixtures){
  const actual=predict(input);
  assert.deepEqual(actual.map(a=>a.crop),top.map(a=>a[0]));
  actual.forEach((a,i)=>assert.ok(Math.abs(a.score-top[i][1])<1e-10));
 }
});
function fakeCollection(){
 const entries=[];
 return {
  async insertOne(doc){const _id=new ObjectId();entries.unshift({...doc,_id});return {insertedId:_id};},
  find(){return {sort(){return this;},limit(n){return {toArray:async()=>entries.slice(0,n)};}};},
  async deleteOne({_id}){const i=entries.findIndex(e=>e._id.equals(_id));if(i<0)return {deletedCount:0};entries.splice(i,1);return {deletedCount:1};}
 };
}
async function exercise(t,collection){
 const server=createApp(collection).listen(0,'127.0.0.1');
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 await new Promise(resolve=>server.once('listening',resolve));
 const path='http://127.0.0.1:'+server.address().port+'/api/recommendations';
 const post=(body)=>fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await post({})).status,400);
 const malformed=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:'{'});
 assert.equal(malformed.status,400);
 assert.deepEqual(await (await fetch(path)).json(),[]);
 assert.equal((await fetch(path+'/not-an-id',{method:'DELETE'})).status,400);
 const saved=await post(sample);
 assert.equal(saved.status,201);
 const {_id,crops}=await saved.json();
 assert.equal(crops[0].crop,'rice');
 assert.deepEqual((await (await fetch(path)).json()).map(e=>e._id),[_id]);
 assert.equal((await fetch(path+'/'+_id,{method:'DELETE'})).status,204);
 assert.equal((await fetch(path+'/'+_id,{method:'DELETE'})).status,404);
 assert.deepEqual(await (await fetch(path)).json(),[]);
}
test('HTTP validation and save/list/delete contract',t=>exercise(t,fakeCollection()));
test('HTTP flows with a real MongoDB database',{skip:!process.env.TEST_MONGODB_URI},async t=>{
 const client=new MongoClient(process.env.TEST_MONGODB_URI,{serverSelectionTimeoutMS:5000});
 await client.connect();
 const db=client.db('cropwise_test_'+new ObjectId());
 t.after(async()=>{await db.dropDatabase();await client.close();});
 await exercise(t,db.collection('recommendations'));
});