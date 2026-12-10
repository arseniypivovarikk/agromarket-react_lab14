import AddToCartButton from './AddToCartButton';
import {Link} from 'react-router-dom';
import potato from '../assets/potato.svg';
import honey from '../assets/honey.svg';
import milk from '../assets/milk.svg';
import eggs from '../assets/eggs.svg';
import apples from '../assets/apples.svg';

const localImages = { 1: potato, 2: honey, 3: milk, 4: eggs, 5: apples };

function ProductCard({ product, onAdd, featured }) {
  return <article data-testid="product-card" className={featured ? 'card card--featured' : 'card'}>
    {featured && <span className="badge">Товар недели</span>}
    <img src={localImages[product.id] || product.image} alt={product.name} />
    <h3><Link to={`/products/${product.id}`}>{product.name}</Link></h3>
    {product.category && <p>{product.category}</p>}<span className="rating">{product.review_count ? "★ "+product.rating+" · "+product.review_count+" отзывов" : "☆ Пока без оценок"}</span><p className="price">{product.price} тг</p>
    {product.demo&&<small>Демо · не для заказа</small>}<small>В наличии: {product.stock} шт.</small><AddToCartButton product={product}/>
  {product.stock === 0 && <p>Нет в наличии</p>}</article>;
}
export default ProductCard;
