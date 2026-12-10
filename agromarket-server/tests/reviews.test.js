import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import {pool} from '../src/db.js';
let buyer,other,farmer,product;
const auth=id=>'Bearer '+jwt.sign({sub:String(id)},process.env.JWT_SECRET);
const url=()=>'/api/products/'+product+'/reviews';
const post=(id,body={rating:5,text:'Отлично'})=>request(app).post(url()).set('Authorization',auth(id)).send(body);
async function purchase(id){return request(app).post('/api/orders').set('Authorization',auth(id)).send({items:[{productId:product,quantity:1}],address:'Астана, Женис 62'})}
beforeEach(async()=>{
 const db=new URL(process.env.DATABASE_URL);if(!['localhost','127.0.0.1'].includes(db.hostname)||db.pathname!='/agromarket_test')throw Error('Только локальная agromarket_test');
 await pool.query('TRUNCATE reviews,order_items,orders,products,users RESTART IDENTITY CASCADE');
 const {rows}=await pool.query("INSERT INTO users(name,email,password_hash,role) VALUES('Покупатель','a@test.kz','-','buyer'),('Другой','b@test.kz','-','buyer'),('Фермер','f@test.kz','-','farmer') RETURNING id");
 [buyer,other,farmer]=rows.map(r=>r.id);
 product=(await pool.query("INSERT INTO products(name,price,category,farmer_id,stock) VALUES('Мёд',500,'Мёд',$1,10) RETURNING id",[farmer])).rows[0].id;
});
afterAll(()=>pool.end());
test('покупка разрешает отзыв, публичный рейтинг обновляется',async()=>{expect((await purchase(buyer)).status).toBe(201);expect((await post(buyer)).status).toBe(201);const r=await request(app).get(url());expect(r.body).toMatchObject({average:5,count:1});expect(r.body.items[0]).not.toHaveProperty('buyer_id');expect((await request(app).get('/api/products')).body[0]).toMatchObject({rating:5,review_count:1})});
test('без покупки 403',async()=>{expect((await post(buyer)).status).toBe(403)});
test('фермер 403',async()=>{expect((await post(farmer)).status).toBe(403)});
test('гость 401',async()=>{expect((await request(app).post(url()).send({rating:5,text:'Да'})).status).toBe(401)});
test('неверные данные 400',async()=>{await purchase(buyer);for(const body of [{rating:6,text:'Да'},{rating:3,text:' '},{rating:3,text:'a'.repeat(1001)},{rating:3,text:'Да',buyer_id:other}])expect((await post(buyer,body)).status).toBe(400)});
test('чужие изменения и удаление 404',async()=>{await purchase(buyer);const r=await post(buyer);const path='/api/reviews/'+r.body.id;expect((await request(app).patch(path).set('Authorization',auth(other)).send({rating:1,text:'Чужое'})).status).toBe(404);expect((await request(app).delete(path).set('Authorization',auth(other))).status).toBe(404);expect((await request(app).get(url())).body.average).toBe(5)});
test('свой отзыв можно исправить и удалить',async()=>{await purchase(buyer);const r=await post(buyer);const path='/api/reviews/'+r.body.id;expect((await request(app).patch(path).set('Authorization',auth(buyer)).send({rating:3,text:'Исправлено'})).status).toBe(200);expect((await request(app).get(url())).body.average).toBe(3);expect((await request(app).delete(path).set('Authorization',auth(buyer))).status).toBe(204);expect((await request(app).get(url())).body).toMatchObject({average:null,count:0,items:[]})});
test('конкурентные дубликаты 201 и 409',async()=>{await purchase(buyer);expect((await Promise.all([post(buyer),post(buyer)])).map(r=>r.status).sort()).toEqual([201,409])});
test('отменённый заказ не даёт право',async()=>{const o=await purchase(buyer);await request(app).post('/api/orders/'+o.body.id+'/cancel').set('Authorization',auth(buyer));expect((await post(buyer)).status).toBe(403)});
test('неверный id и страница 400',async()=>{expect((await request(app).get('/api/products/abc/reviews')).status).toBe(400);expect((await request(app).get(url()+'?page=0')).status).toBe(400)});
test('личная проверка права и своего отзыва',async()=>{await purchase(buyer);const r=await request(app).get(url()+'/me').set('Authorization',auth(buyer));expect(r.body).toEqual({eligible:true,own:null});await post(buyer);expect((await request(app).get(url()+'/me').set('Authorization',auth(buyer))).body.own.rating).toBe(5)});
