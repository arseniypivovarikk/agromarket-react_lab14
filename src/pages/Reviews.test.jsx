import {screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {http,HttpResponse} from 'msw';
import {server} from '../test/setup';
import {wrap} from '../test/utils';
import Reviews from '../components/Reviews';
const path='*/api/products/1/reviews';
const empty={average:null,count:0,items:[],page:1,limit:12};
const user={id:2,role:'buyer'};
function start(){server.use(http.get(path,()=>HttpResponse.json(empty)),http.get(path+'/me',()=>HttpResponse.json({eligible:true,own:null})));wrap(<Reviews id={1} user={user}/>);}
test('пустой список и форма',async()=>{start();expect(await screen.findByText(/Отзывов пока нет/)).toBeInTheDocument();expect(await screen.findByLabelText('Оценка')).toBeInTheDocument()});
test('успешная публикация отправляет рейтинг и текст',async()=>{let body;start();server.use(http.post(path,async({request})=>{body=await request.json();return HttpResponse.json({id:1},{status:201})}));await userEvent.type(await screen.findByLabelText('Текст отзыва'),'Хорошо');await userEvent.click(screen.getByRole('button',{name:'Опубликовать отзыв'}));expect(await screen.findByText('Отзыв сохранён')).toBeInTheDocument();expect(body).toEqual({rating:5,text:'Хорошо'})});
test('ошибка 403 показана и текст сохранён',async()=>{start();server.use(http.post(path,()=>HttpResponse.json({error:'Нет покупки'},{status:403})));await userEvent.type(await screen.findByLabelText('Текст отзыва'),'Хорошо');await userEvent.click(screen.getByRole('button',{name:'Опубликовать отзыв'}));expect(await screen.findByRole('alert')).toHaveTextContent('Нет покупки');expect(screen.getByLabelText('Текст отзыва')).toHaveValue('Хорошо')});
test('гость не получает форму',async()=>{server.use(http.get(path,()=>HttpResponse.json(empty)));wrap(<Reviews id={1}/>);expect(await screen.findByText(/Отзывов пока нет/)).toBeInTheDocument();expect(screen.queryByLabelText('Оценка')).not.toBeInTheDocument()});
