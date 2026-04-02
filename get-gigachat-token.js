#!/usr/bin/env node

/**
 * Скрипт для получения access token от GigaChat API
 * Использование: node get-gigachat-token.js
 */

const https = require('https');

// Ваши credentials (из base64)
const CLIENT_ID = '019d4ea8-741f-775d-aee0-d88f66a5ad02';
const CLIENT_SECRET = '3a70c85b-e228-459b-8e6f-e80ffa2bd7';

const credentials = `${CLIENT_ID}:${CLIENT_SECRET}`;
const encodedCredentials = Buffer.from(credentials).toString('base64');

const options = {
  hostname: 'gigachat.devices.sberbank.ru',
  port: 443,
  path: '/api/v1/auth/gettoken',
  method: 'POST',
  headers: {
    'Authorization': `Basic ${encodedCredentials}`,
    'RqUID': require('crypto').randomUUID(),
    'Content-Type': 'application/x-www-form-urlencoded',
    'Content-Length': 'scope=GIGACHAT_API_PERS'.length,
  },
  rejectUnauthorized: false, // Для self-signed сертификатов
};

const req = https.request(options, (res) => {
  let data = '';

  console.log(`\n📡 Запрос к GigaChat API...\n`);

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    console.log(`Статус: ${res.statusCode}`);
    
    if (res.statusCode === 200) {
      try {
        const response = JSON.parse(data);
        console.log('\n✅ Успешно получен токен!\n');
        console.log('Access Token:');
        console.log(response.access_token);
        console.log('\n📋 Скопируйте токен выше и вставьте в .env:\n');
        console.log(`VITE_GIGACHAT_ACCESS_TOKEN=${response.access_token}`);
        console.log(`VITE_USE_MOCK_API=false\n`);
      } catch (e) {
        console.error('❌ Ошибка парсинга ответа:', e.message);
        console.log('Ответ:', data);
      }
    } else {
      console.error('❌ Ошибка:', res.statusCode);
      console.log('Ответ:', data);
      console.log('\n⚠️  Рекомендации:');
      console.log('1. Убедитесь, что используете VPN (если требуется для Sberbank)');
      console.log('2. Проверьте корректность Client ID и Client Secret');
      console.log('3. Попробуйте запустить скрипт позже');
      console.log('4. Если проблема сохраняется, используйте mock-режим (VITE_USE_MOCK_API=true)');
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Ошибка соединения:', e.message);
  console.log('\n⚠️  Возможные причины:');
  console.log('1. Отсутствует интернет или VPN');
  console.log('2. API Sberbank временно недоступен');
  console.log('3. Сетевой firewall блокирует запрос');
  console.log('\nПока можете использовать mock-режим:');
  console.log('VITE_USE_MOCK_API=true в .env');
});

req.write('scope=GIGACHAT_API_PERS');
req.end();
