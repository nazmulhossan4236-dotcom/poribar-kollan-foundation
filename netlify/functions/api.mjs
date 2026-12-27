import { getStore } from "@netlify/blobs";
import { randomBytes, scryptSync, timingSafeEqual, createHmac, randomUUID } from "node:crypto";

const store = getStore("foundation-site");
const SECRET = process.env.SESSION_SECRET;
const ADMIN_USER = process.env.INITIAL_ADMIN_USERNAME;
const ADMIN_PASS = process.env.INITIAL_ADMIN_PASSWORD;

const initialMembers = [
  ["আলামিন","প্রতিষ্ঠাতা ও উপদেষ্টা"],
  ["ইমন আহম্মেদ","কোষাধ্যক্ষ ও উপদেষ্টা"],
  ["রহিম বাদশা","সভাপতি"],
  ["নাজমুল","সহ-সভাপতি"],
  ["এস এম নিজাম","সাধারণ সম্পাদক"],
  ["মিজানুর রহমান মিজান","সহ-সাধারণ সম্পাদক"],
  ["শারমিন আক্তার","নারী ও শিশু বিষয়ক সম্পাদক"]
].map(([name,role])=>({id:randomUUID(),name,role,photo:""}));

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}})}
function hashPassword(password,salt=randomBytes(16).toString("hex")){return {salt,hash:scryptSync(password,salt,64).toString("hex")}}
function verifyPassword(password,user){const got=scryptSync(password,user.salt,64);const expected=Buffer.from(user.hash,"hex");return expected.length===got.length&&timingSafeEqual(got,expected)}
function sign(payload){const body=Buffer.from(JSON.stringify(payload)).toString("base64url");const sig=createHmac("sha256",SECRET).update(body).digest("base64url");return body+"."+sig}
function verify(token){try{const [body,sig]=token.split(".");const expected=createHmac("sha256",SECRET).update(body).digest();const got=Buffer.from(sig,"base64url");if(got.length!==expected.length||!timingSafeEqual(got,expected))return null;const p=JSON.parse(Buffer.from(body,"base64url").toString());return p.exp>Date.now()?p:null}catch{return null}}
async function data(){let d=await store.get("data",{type:"json"});if(d)return d;if(!ADMIN_USER||!ADMIN_PASS||!SECRET)throw new Error("প্রথমে Netlify-এর Environment variables সেট করতে হবে।");if(ADMIN_PASS.length<10||SECRET.length<32)throw new Error("Admin password কমপক্ষে ১০ অক্ষর এবং SESSION_SECRET কমপক্ষে ৩২ অক্ষরের হতে হবে।");const p=hashPassword(ADMIN_PASS);d={orgName:"পরিবার কল্যাণ ও সমাজসেবা ফাউন্ডেশন",logoUrl:"",members:initialMembers,notices:[],donors:[],users:[{id:randomUUID(),name:"প্রধান অ্যাডমিন",username:ADMIN_USER,role:"admin",...p}]};await store.setJSON("data",d);return d}
async function save(d){await store.setJSON("data",d)}
function auth(req){if(!SECRET)return null;const h=req.headers.get("authorization")||"";return h.startsWith("Bearer ")?verify(h.slice(7)):null}
function cleanUser(u){return {id:u.id,name:u.name,username:u.username,role:u.role}}
export default async (req)=>{
 try{
  const url=new URL(req.url);let body={};if(req.method!=="GET"){body=await req.json().catch(()=>({}))}
  const action=req.method==="GET"?(url.searchParams.get("action")||"public"):body.action;
  if(action==="public"){const d=await data();return json({orgName:d.orgName,logoUrl:d.logoUrl,members:d.members,notices:d.notices,donors:d.donors.filter(x=>x.status==="approved").map(({phone,...x})=>({...x,phone:""}))})}
  if(action==="login"){const d=await data();const u=d.users.find(x=>x.username===body.username);if(!u||!verifyPassword(body.password||"",u))return json({error:"ইউজারনেম অথবা পাসওয়ার্ড সঠিক নয়।"},401);const token=sign({id:u.id,role:u.role,exp:Date.now()+8*60*60*1000});return json({token,user:cleanUser(u)})}
  const session=auth(req);if(!session)return json({error:"লগইন করুন।"},401);
  const d=await data();const me=d.users.find(x=>x.id===session.id);if(!me)return json({error:"অ্যাকাউন্ট পাওয়া যায়নি।"},401);
  if(action==="me")return json({user:cleanUser(me)});
  if(action==="private")return json({...d,users:d.users.map(cleanUser)});
  if(action==="saveMember"){if(!["admin","moderator"].includes(me.role))return json({error:"অনুমতি নেই।"},403);if(!body.name||!body.role)return json({error:"নাম ও পদবি দিন।"},400);if(body.id){let m=d.members.find(x=>x.id===body.id);if(!m)return json({error:"সদস্য পাওয়া যায়নি।"},404);m.name=body.name;m.role=body.role;m.photo=body.photo||""}else d.members.push({id:randomUUID(),name:body.name,role:body.role,photo:body.photo||""});await save(d);return json({ok:true})}
  if(action==="deleteItem"){const key={member:"members",notice:"notices",donor:"donors",user:"users"}[body.type];if(!key)return json({error:"ভুল অনুরোধ।"},400);if(body.type==="notice"&&me.role!=="admin")return json({error:"শুধু অ্যাডমিন নোটিশ মুছতে পারবেন।"},403);if(body.type==="user"&&me.role!=="admin")return json({error:"শুধু অ্যাডমিন মডারেটর মুছতে পারবেন।"},403);if(body.type==="user"&&body.id===me.id)return json({error:"নিজের অ্যাকাউন্ট মুছতে পারবেন না।"},400);d[key]=d[key].filter(x=>x.id!==body.id);await save(d);return json({ok:true})}
  if(action==="publishNotice"){if(me.role!=="admin")return json({error:"শুধু অ্যাডমিন নোটিশ প্রকাশ করতে পারবেন।"},403);if(!body.title||!body.body)return json({error:"শিরোনাম ও বিস্তারিত দিন।"},400);d.notices.push({id:randomUUID(),title:body.title,body:body.body,createdAt:new Date().toISOString(),createdBy:me.username});await save(d);return json({ok:true})}
  if(action==="createModerator"){if(me.role!=="admin")return json({error:"শুধু অ্যাডমিন মডারেটর তৈরি করতে পারবেন।"},403);if(!body.name||!body.username||!body.password||body.password.length<10)return json({error:"নাম, ইউজারনেম এবং কমপক্ষে ১০ অক্ষরের পাসওয়ার্ড দিন।"},400);if(d.users.some(x=>x.username===body.username))return json({error:"এই ইউজারনেম আগে থেকেই আছে।"},409);d.users.push({id:randomUUID(),name:body.name,username:body.username,role:"moderator",...hashPassword(body.password)});await save(d);return json({ok:true})}
  if(action==="addDonor"){if(!body.name||!body.blood)return json({error:"নাম ও রক্তের গ্রুপ দিন।"},400);d.donors.push({id:randomUUID(),name:body.name,blood:body.blood,area:body.area||"",phone:body.phone||"",status:"pending"});await save(d);return json({ok:true})}
  if(action==="approveDonor"){if(me.role!=="admin")return json({error:"শুধু অ্যাডমিন রক্তদাতা অনুমোদন করতে পারবেন।"},403);const donor=d.donors.find(x=>x.id===body.id);if(!donor)return json({error:"রক্তদাতা পাওয়া যায়নি।"},404);donor.status="approved";await save(d);return json({ok:true})}
  if(action==="saveLogo"){if(me.role!=="admin")return json({error:"শুধু অ্যাডমিন লোগো পরিবর্তন করতে পারবেন।"},403);d.logoUrl=body.logoUrl||"";await save(d);return json({ok:true})}
  return json({error:"অজানা অনুরোধ।"},404)
 }catch(e){return json({error:e.message||"সার্ভার সমস্যা হয়েছে।"},500)}
};
