import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
test('покупатель оформляет заказ и публикует отзыв',async({page,baseURL})=>{
 test.skip(!['localhost','127.0.0.1'].includes(new URL(baseURL).hostname),'Только локальный стенд');
 await page.goto('/register');await page.getByLabel('Имя').fill('E2E Отзыв');await page.getByLabel('E-mail').fill('review'+randomUUID()+'@test.kz');await page.getByLabel('Пароль').fill('Test-password-123');await page.getByRole('button',{name:'Зарегистрироваться'}).click();
 const card=page.getByTestId('product-card').filter({has:page.locator('button:not([disabled])').filter({hasText:'В корзину'})}).first();
 const href=await card.getByRole('link').getAttribute('href');await card.getByRole('button',{name:'В корзину'}).click();await page.getByRole('link',{name:'Корзина (1)'}).click();await page.getByLabel('Адрес доставки').fill('Астана, Женис 62');await page.getByRole('button',{name:'Оформить заказ'}).click();await expect(page).toHaveURL(/\/orders\?created=/);
 await page.goto(href);await page.getByLabel('Оценка').selectOption('4');await page.getByLabel('Текст отзыва').fill('Свежий товар!');await page.getByRole('button',{name:'Опубликовать отзыв'}).click();await expect(page.getByText('Отзыв сохранён')).toBeVisible();await expect(page.getByRole('button',{name:'Удалить отзыв'})).toBeVisible();await page.getByRole('button',{name:'Удалить отзыв'}).click();await expect(page.getByText('Отзыв удалён')).toBeVisible();
});
