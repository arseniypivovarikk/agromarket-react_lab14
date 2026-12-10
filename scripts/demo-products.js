export const demoProducts = [
  ['Картофель, 1 кг',350,'Овощи'],['Мёд натуральный, 1 л',4500,'Мёд'],
  ['Молоко фермерское, 1 л',600,'Молочные'],['Яйца домашние, 10 шт',1200,'Яйца'],
  ['Яблоки алматинские, 1 кг',800,'Фрукты']
].map(([name,price,category],i)=>({id:i+1,name,price,category,stock:0,image:'',farmer:'КХ Береке',rating:null,review_count:0,demo:true}));
