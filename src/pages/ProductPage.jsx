import {useState,useEffect} from 'react';
import {Link,useParams} from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import Reviews from '../components/Reviews';
import {apiFetch} from '../api';
export default function ProductPage({user}){const {id}=useParams();return <Details key={id} id={id} user={user}/>}
function Details({id,user}){
 const [p,setP]=useState(null),[error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();apiFetch('/products/'+id,{}).then(r=>{if(!c.signal.aborted)setP(r)}).catch(e=>{if(!c.signal.aborted)setError(e.message)});return ()=>c.abort()},[id]);
 return <main className="page"><Link to="/">← Каталог</Link>{error?<p role="alert">{error}</p>:!p?<p role="status">Загрузка товара…</p>:<><h1>{p.name}</h1><div className="detail-grid"><ProductCard product={p}/><Reviews key={user?.id||'guest'} id={id} user={user} onRating={r=>setP(old=>({...old,rating:r.average,review_count:r.count}))}/></div></>}</main>
}
