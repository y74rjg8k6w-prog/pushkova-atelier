const el=id=>document.getElementById(id);
const stories=[
['Не хватает на платёж','Вы уже пропустили платёж?','Если срок ещё не прошёл, обсудим, что можно успеть до этой даты.',
['Пока нет','Вычтите из дохода расходы на жильё, еду и другие обязательные платежи. Сравните остаток с суммой из графика. С этими цифрами можно обсуждать условия с банком.'],
['Да','Попросите у банка выписку с разбивкой на долг, проценты и штрафы. Посмотрим, как менялась сумма с первой просрочки.']],
['Пристав арестовал счёт','Деньги уже списали?','Посмотрите последние операции по счёту. Есть ли там перевод в пользу приставов?',
['Да','Скачайте выписку за день списания. Мне важно увидеть, откуда пришли деньги и кому их перевели.'],
['Нет или не знаю','Сохраните скриншот сведений об аресте и выписку по счёту. По ним проверим, сколько денег заблокировано и было ли списание.']],
['Боюсь потерять квартиру','Квартира в ипотеке?','Если квартира в залоге, мне понадобится график платежей.',
['Да','Возьмите договор ипотеки и последний график. Обсудим, кто ещё подписал договор и сколько вы можете платить за жильё.'],
['Нет','Подготовьте выписку из ЕГРН, если она есть. Я спрошу, кому принадлежат доли и есть ли у вас другое жильё.']],
['Пришло письмо из суда','Что написано в заголовке?','Название документа обычно стоит над основным текстом.',
['Судебный приказ','Запишите дату получения и номер дела. Начнём со сроков и выясним, согласны ли вы с суммой.'],
['Другое или не знаю','Найдите название суда, номер дела и дату заседания, если она есть. На встрече разберём, чего от вас ждёт суд.']]
];
function action(parent,label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;el(parent).append(b);return b
}
// Keep edits separate when switching between a consultation, a review and a book request.
const drafts=new Map();
const dialog=el('booking');
let activeDraft='';
function compose(text,subject='Вопрос о долгах'){
 activeDraft=subject+'|'+text;
 el('mail-title').textContent=subject;
 el('message').value=drafts.get(activeDraft)??text;
 el('mail-hint').hidden=true;
 dialog.showModal();
 dialog.scrollTop=0;
}
el('message').oninput=()=>drafts.set(activeDraft,el('message').value);
el('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
el('booking-form').onsubmit=e=>{
 e.preventDefault();
 const f=new FormData(e.target);
 const phone=f.get('phone').trim();
 const body=['Здравствуйте, Елена Геннадьевна!',f.get('message').trim(),f.get('name').trim()+(phone?'\n'+phone:'')].join('\n\n');
 location.href='mailto:elena_pushkova@mail.ru?subject='+encodeURIComponent(el('mail-title').textContent)+'&body='+encodeURIComponent(body);
 el('mail-hint').hidden=false;
};
document.querySelector('[data-consult]').onclick=()=>compose('Хочу договориться о встрече. Когда вам удобно?', 'Встреча с Еленой');
const letters=[
 ['Пока плачу вовремя, но на следующий платёж не хватает. Как попросить банк изменить график?', 'У меня уже есть просрочка. Как проверить начисленные штрафы и обсудить новый график?'],
 ['Пристав арестовал счёт, деньги уже списали. Как проверить, за что и на каком основании?', 'Вижу арест счёта в приложении банка. Как выяснить, кто требует деньги и было ли списание?'],
 ['Боюсь потерять квартиру в ипотеке. Какие у меня есть варианты?', 'Квартира не в ипотеке. Как понять, могут ли её продать из-за долгов?'],
 ['Мне пришёл судебный приказ. Как проверить срок для ответа?', 'Мне пришло письмо из суда. Помогите понять, что делать и сколько у меня времени.']
];
const context=['Плачу вовремя','Есть просрочка','Деньги списали','Списание не подтверждено','Есть ипотека','Без ипотеки','Судебный приказ','Другое письмо'];
const notes=['До платежа меньше недели','До платежа неделя или больше','Расчёт банка у меня есть','Расчёта банка пока нет','Долг мне знаком','Этот долг я не узнаю','Номер постановления у меня есть','Номер постановления найти не удалось','По ипотеке уже есть просрочка','По ипотеке плачу вовремя','Это моё единственное жильё','У меня есть и другое жильё','Я знаю дату получения приказа','Дату получения приказа не помню','В письме есть дата заседания','Дату заседания найти не удалось'];
const next=[
 ['Сколько времени осталось до платежа?','До платежа меньше недели','Неделя или больше','Рассчитайте, какой платёж вам по силам.','Попросите у банка другой график платежей.'],
 ['Банк уже прислал расчёт долга?','Да, расчёт есть','Ещё нет','Сверим расчёт с последними платежами.','Для начала запросите у банка разбивку суммы.'],
 ['Вы узнаёте этот долг?','Да, знаю, за что','Нет, впервые вижу','Сравним списание с остатком долга.','Сначала выясним, на основании какого документа списали деньги.'],
 ['В приложении есть номер постановления?','Есть','Не вижу','Проверьте, кто указан взыскателем.','Спросите в банке, кто наложил арест и на каком основании.'],
 ['По ипотеке уже есть просрочка?','Да','Пока нет','Запросите у банка сумму просрочки по месяцам.','Посмотрим, как сохранить текущие платежи по ипотеке.'],
 ['Это ваше единственное жильё?','Да','Есть другое жильё','Проверим, есть ли обременения и кто ещё владеет квартирой.','Расскажите, кому принадлежит каждое жильё и где вы живёте.'],
 ['Помните, когда получили приказ?','Да, дата есть','Нет, не помню','Пришлите дату получения приказа.','Поищите конверт или уведомление о вручении.'],
 ['В письме есть дата заседания?','Да','Даты не вижу','Запишите дату и время заседания, чтобы обсудить их в первую очередь.','Начнём с названия документа и номера дела.']
];
let voiceOn=false,line='Здравствуйте. Я Елена. Давайте разберёмся с долгами. Что случилось?';
const synth=window.speechSynthesis;
function speak(){
 if(!voiceOn)return;
 synth.cancel();
 const u=new SpeechSynthesisUtterance(line);
 u.lang='ru-RU';u.rate=.97;
 u.onerror=e=>{if(['canceled','interrupted'].includes(e.error))return;voiceOn=false;el('voice').textContent='Повторить озвучку';el('voice').setAttribute('aria-pressed','false')};
 synth.speak(u)
}
if(synth&&window.SpeechSynthesisUtterance){
 el('voice').hidden=false;
 el('voice').onclick=()=>{
 voiceOn=!voiceOn;el('voice').setAttribute('aria-pressed',String(voiceOn));
 el('voice').textContent=voiceOn?'Выключить голос':'Включить голос';
 if(voiceOn)speak();else synth.cancel()
 }
 window.addEventListener('pagehide',()=>{if(voiceOn)synth.cancel()})
}
function turn(history,q,reason,buttons,finish=false){
 el('start').classList.add('talk');el('pick').hidden=true;el('reply').hidden=false;
 el('history').textContent=history.join(' · ');
 el('question').textContent=q;el('reason').textContent=reason;
 el('choices').replaceChildren();el('result').hidden=!finish;
 buttons.forEach(([label,fn])=>action('choices',label,fn));
 el('question').focus({preventScroll:true});
 window.dispatchEvent(new Event('portrait-answer'));
 line=q+' '+reason;speak();
 el('start').scrollIntoView()
}
function reset(){
 el('start').classList.remove('talk');el('start').scrollIntoView();el('pick').hidden=false;el('reply').hidden=true;
 line='Что случилось?';speak();
 el('options').firstChild.focus({preventScroll:true})
}
el('back').onclick=reset;
stories.forEach(([title,q,why,...answers],i)=>{
 function first(){
 turn([title],q,why,answers.map(([answer,tip],j)=>[answer,()=>{
 const [follow,a,b,yes,no]=next[2*i+j];
 function second(){
 turn([title,context[2*i+j]],follow,'', [a,b].map((choice,k)=>[choice,()=>{
 const advice=k?no:yes;
 turn([title,context[2*i+j],choice],advice,tip,[['Изменить ответ',second]],true);
 el('ask').onclick=()=>compose(letters[i][j]+' '+notes[4*i+2*j+k]+'.')
 }]).concat([['Назад',first]]))
 }
 second()
 }]))
 }
 action('options',title,first)
});
action('options','У меня другой вопрос',()=>turn(['Другой вопрос'],'О чём хотите спросить?','Опишите в письме, что произошло и когда. Если вам удобнее поговорить, позвоните мне.',[['Написать Елене',()=>compose('')],['Позвонить',()=>location.href='tel:+79158138769']]));
el('price').onclick=()=>compose('Сколько стоит консультация и что в неё входит? Моя ситуация — ', 'Стоимость консультации');
el('feedback').onclick=()=>compose('', 'Отзыв о работе');
el('read').onclick=()=>compose('Можете прислать отрывок из вашей книги?', 'Отрывок из книги');
el('edition').onclick=()=>compose('Подскажите, пожалуйста, где можно найти вашу книгу?', 'Где найти книгу?');
function navigate(){
 const page=location.hash.slice(1);
 const articles=[...el('profile').children].filter(x=>x.tagName==='ARTICLE');
 const profile=articles.some(x=>x.id===page);
 for(const article of articles)article.hidden=article.id!==page;
 for(const link of document.querySelectorAll('nav a')){
  if(link.hash===location.hash)link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 }
 if(profile||page==='start'||!page){
  if(voiceOn)synth.cancel();
  el('start').classList.remove('talk');
  el('reply').hidden=true;el('profile').hidden=!profile;el('pick').hidden=profile;
  window.scrollTo(0,0);
  window.dispatchEvent(new Event('portrait-answer'));
 }
}
window.addEventListener('hashchange',navigate);
document.querySelector('.logo').onclick=e=>{if(location.hash==='#start'){e.preventDefault();navigate()}};
navigate();
