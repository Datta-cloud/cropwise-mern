import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';
import { createApp } from './app.js';
const client=new MongoClient(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017',{serverSelectionTimeoutMS:5000});
try {
 await client.connect();
 const history=client.db(process.env.MONGODB_DB||'cropwise').collection('recommendations');
 await history.createIndex({createdAt:-1,_id:-1});
 const port=Number(process.env.PORT||3000);
 const server=createApp(history,{staticDir:fileURLToPath(new URL('../dist',import.meta.url))})
  .listen(port,process.env.HOST||'127.0.0.1',()=>console.log('CropWise: http://localhost:'+port));
 for(const sig of ['SIGINT','SIGTERM']) process.once(sig,()=>server.close(async()=>{await client.close();}));
} catch(e) {
 console.error('Could not start CropWise. Check MONGODB_URI and database permissions.',e.name);
 await client.close();
 process.exitCode=1;
}