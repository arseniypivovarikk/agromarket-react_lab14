import app from '../agromarket-server/app.js';
import { demoProducts } from '../scripts/demo-products.js';

// Vercel routes all API calls to this function, not the SPA.
export default function handler(req,res) {
  const url = new URL(req.url, 'http://localhost');
  const route = url.searchParams.get('__route') ?? req.query?.__route;
  if (typeof route === 'string' && !Array.isArray(route)) {
    url.pathname = '/api/' + route.replace(/^\/+/, '');
  }
  url.searchParams.delete('__route');
  req.url = url.pathname + url.search;
  if (!process.env.DATABASE_URL || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    if (req.method === 'GET' && url.pathname === '/api/products') return res.end(JSON.stringify(demoProducts));
    if (req.method==='GET' && /^\/api\/products\/\d+\/reviews$/.test(url.pathname)) return res.end(JSON.stringify({average:null,count:0,items:[],page:1,limit:12}));
    const match = /^\/api\/products\/(\d+)$/.exec(url.pathname);
    if (req.method === 'GET' && match) {
      const product=demoProducts.find(p=>p.id===Number(match[1]));
      if (product) return res.end(JSON.stringify(product));
    }
    res.statusCode=503;
    return res.end(JSON.stringify({error:'Демо-режим: подключите DATABASE_URL и JWT_SECRET в Vercel для заказов, входа и отзывов'}));
  }
  return app(req,res);
}
