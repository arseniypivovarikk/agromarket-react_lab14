import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {apiFetch} from '../api';

export default function Reviews({id,user,onRating}){
 const [data,setData]=useState(null),[me,setMe]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[rating,setRating]=useState(5),[text,setText]=useState(''),[page,setPage]=useState(1),[revision,setRevision]=useState(0);
 const buyer=user?.role==='buyer';
 useEffect(()=>{
  const controller=new AbortController();setData(null);setError('');
  apiFetch('/products/'+id+'/reviews?page='+page,{}).then(r=>{if(controller.signal.aborted)return;setData(r);onRating?.(r)}).catch(e=>{if(!controller.signal.aborted)setError(e.message)});
  return ()=>controller.abort();
 },[id,page,revision]);
 useEffect(()=>{
  setMe(null);if(!buyer)return;
  const controller=new AbortController();
  apiFetch('/products/'+id+'/reviews/me',{}).then(r=>{if(controller.signal.aborted)return;setMe(r);setRating(r.own?.rating||5);setText(r.own?.text||'')}).catch(e=>{if(!controller.signal.aborted)setError(e.message)});
  return ()=>controller.abort();
 },[id,buyer,user?.id,revision]);
 async function mutate(remove=false){
  setBusy(true);setError('');setNotice('');
  try{
   await apiFetch(me.own?'/reviews/'+me.own.id:'/products/'+id+'/reviews',{method:remove?'DELETE':me.own?'PATCH':'POST',...(remove?{}:{body:JSON.stringify({rating,text})})});
   setMe(null);setNotice(remove?'Отзыв удалён':'Отзыв сохранён');setPage(1);setRevision(v=>v+1);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <section className="panel reviews" aria-labelledby="reviews-title">
  <div className="review-heading"><h2 id="reviews-title">Отзывы покупателей</h2>{data&&<strong className="rating">★ {data.average??'—'} / 5 · {data.count} отзывов</strong>}</div>
  {error&&<p role="alert" className="error">{error} <button onClick={()=>setRevision(v=>v+1)}>Повторить загрузку</button></p>}
  {notice&&<p role="status">{notice}</p>}
  {!data&&!error&&<p role="status">Загрузка отзывов…</p>}
  {data?.count===0&&<p>Отзывов пока нет. Будьте первым!</p>}
  {data?.items.map(r=><article key={r.id} className="review-item"><div><strong>{r.author}</strong> <span className="verified">✓ Заказ проверен при публикации</span></div><span className="rating" aria-label={r.rating+' из 5'}>{'★'.repeat(r.rating)+'☆'.repeat(5-r.rating)}</span><p>{r.text}</p><small>{new Date(r.created_at).toLocaleDateString('ru-RU')}</small></article>)}
  {data&&data.count>data.limit&&<nav aria-label="Страницы отзывов"><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>Назад</button>{page} / {Math.ceil(data.count/data.limit)}<button disabled={page*data.limit>=data.count} onClick={()=>setPage(p=>p+1)}>Далее</button></nav>}
  {!user?<p><Link to="/login">Войдите</Link>, чтобы оставить отзыв после заказа.</p>:!buyer?<p>Отзывы могут оставлять только покупатели.</p>:me&&(me.eligible||me.own)?<form onSubmit={e=>{e.preventDefault();mutate()}} className="review-form">
   <h3>{me.own?'Ваш отзыв':'Оцените товар'}</h3><label htmlFor="rating">Оценка</label><select id="rating" value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} — {'★'.repeat(n)}</option>)}</select>
   <label htmlFor="review-text">Текст отзыва</label><textarea id="review-text" required maxLength={1000} rows={4} value={text} onChange={e=>setText(e.target.value)}/><small>{text.length}/1000</small>
   <div><button disabled={busy||!text.trim()}>{busy?'Сохранение…':me.own?'Сохранить изменения':'Опубликовать отзыв'}</button>{me.own&&<button type="button" className="secondary" disabled={busy} onClick={()=>mutate(true)}>Удалить отзыв</button>}</div>
  </form>:me?<p>Оставить отзыв можно после оформления неотменённого заказа с этим товаром.</p>:null}
 </section>
}
