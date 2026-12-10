self.addEventListener('push',e=>{
 let body;try{body=e.data.json().body;}catch{}
 e.waitUntil(self.registration.showNotification('Peach traffic pilot',{body:body||'Your test route has an update.',tag:'peach-test-route',icon:'/icon.png'}));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.openWindow('/'));});
