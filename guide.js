const el=id=>document.getElementById(id);
const stories=[
['Не хватает на платёж','Вы уже пропустили платёж?','Я бы начала с даты. Если до платежа ещё есть время, можно обсудить с банком другой график.',
['Пока нет','Откройте график и посчитайте, сколько останется после жилья, еды и других обычных трат. Сравним эту сумму с ближайшим платежом.'],
['Да','Попросите у банка выписку с разбивкой на долг, проценты и штрафы. Посмотрим, как менялась сумма с первой просрочки.']],
['Пристав арестовал счёт','Деньги уже списали?','Арест и списание в приложении банка легко перепутать.',
['Да','Скачайте выписку за день списания. Мне важно увидеть, откуда пришли деньги и кому их перевели.'],
['Нет или не знаю','Откройте сведения об аресте в приложении банка. Найдите номер постановления и дату. По ним начнём разбираться, кто требует деньги.']],
['Боюсь потерять квартиру','Квартира в ипотеке?','Сначала выясним, есть ли у банка залог.',
['Да','Возьмите договор ипотеки и последний график. Обсудим, кто ещё подписал договор и сколько вы можете платить за жильё.'],
['Нет','Подготовьте выписку из ЕГРН, если она есть. Я спрошу, кому принадлежат доли и есть ли у вас другое жильё.']],
['Пришло письмо из суда','Что написано в заголовке?','Сохраните конверт или уведомление с датой получения. Проверьте, указан ли в письме срок ответа.',
['Судебный приказ','Запишите дату получения и номер дела. Начнём со сроков и выясним, согласны ли вы с суммой.'],
['Другое или не знаю','Найдите название суда, номер дела и дату заседания, если она есть. На встрече разберём, чего от вас ждёт суд.']]
];
function action(parent,label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;el(parent).append(b);return b
}
let generated='';
function compose(text){
 const field=el('message');
 if(!field.value||field.value===generated)field.value=text;
 else if(generated&&field.value.startsWith(generated))field.value=text+field.value.slice(generated.length);
 else field.value=text+'\n'+field.value.slice(0,499-text.length);
 generated=text;el('mail-hint').hidden=true;el('booking').showModal()
}
const letters=[
 ['Пока плачу вовремя, но на следующий платёж не хватает. Как попросить банк изменить график?', 'У меня уже есть просрочка. Как проверить начисленные штрафы и обсудить новый график?'],
 ['Пристав арестовал счёт, деньги уже списали. Как проверить, за что и на каком основании?', 'Вижу арест счёта в приложении банка. Как выяснить, кто требует деньги и было ли списание?'],
 ['Боюсь потерять квартиру в ипотеке. Какие у меня есть варианты?', 'Квартира не в ипотеке. Как понять, могут ли её продать из-за долгов?'],
 ['Мне пришёл судебный приказ. Как проверить срок для ответа?', 'Мне пришло письмо из суда. Помогите понять, что делать и сколько у меня времени.']
];
const reactions=['Хорошо, пока вы платите вовремя.','Поняла, платёж уже пропущен.','Тогда проверим само списание.','Сначала выясним, что именно заблокировал банк.','Давайте отдельно разберём ипотеку.','Поняла, ипотеки нет.','У приказа важна дата получения.','Разберёмся, что за письмо.'];
const notes=['До платежа меньше недели','До платежа неделя или больше','Расчёт банка у меня есть','Расчёта банка пока нет','Долг мне знаком','Этот долг я не узнаю','Номер постановления у меня есть','Номер постановления найти не удалось','По ипотеке уже есть просрочка','По ипотеке плачу вовремя','Это моё единственное жильё','У меня есть и другое жильё','Я знаю дату получения приказа','Дату получения приказа не помню','В письме есть дата заседания','Дату заседания найти не удалось'];
const next=[
 ['Когда платить?','До платежа меньше недели','Неделя или больше','Тогда начнём с даты платежа и суммы, которой не хватает.','Есть время сравнить несколько графиков.'],
 ['Банк уже прислал расчёт долга?','Да, расчёт есть','Ещё нет','Сверим расчёт с последними платежами.','Для начала запросите у банка разбивку суммы.'],
 ['Вы узнаёте этот долг?','Да, знаю, за что','Нет, впервые вижу','Сравним списание с остатком долга.','Сначала выясним, на основании какого документа списали деньги.'],
 ['В приложении есть номер постановления?','Есть','Не вижу','Запишите номер и дату, по ним проще найти дело.','Спросите в банке, кто наложил арест и на каком основании.'],
 ['По ипотеке уже есть просрочка?','Да','Пока нет','Нужно понять, сколько требует банк и за какой период.','Посмотрим, как сохранить текущие платежи по ипотеке.'],
 ['Это ваше единственное жильё?','Да','Есть другое жильё','Проверим, есть ли обременения и кто ещё владеет квартирой.','Расскажите, кому принадлежит каждое жильё и где вы живёте.'],
 ['Помните, когда получили приказ?','Да, дата есть','Нет, не помню','Начнём с этой даты и проверим сроки.','Поищите конверт или уведомление о вручении.'],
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
 el('history').textContent=history.join('  /  ');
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
 line='Хорошо. Что случилось?';speak();
 el('options').firstChild.focus({preventScroll:true})
}
el('back').onclick=reset;
stories.forEach(([title,q,why,...answers],i)=>{
 function first(){
 turn([title],q,why,answers.map(([answer,tip],j)=>[answer,()=>{
 const [follow,a,b,yes,no]=next[2*i+j];
 function second(){
 turn([title,answer],reactions[2*i+j]+' '+follow,'', [a,b].map((choice,k)=>[choice,()=>{
 const advice=k?no:yes;
 turn([title,answer,choice],advice,tip,[['Изменить ответ',second],['Начать заново',reset]],true);
 el('ask').onclick=()=>compose(letters[i][j]+' '+notes[4*i+2*j+k]+'.')
 }]).concat([['Назад',first]]))
 }
 second()
 }]))
 }
 action('options',title,first)
});
action('options','У меня другой вопрос',()=>turn(['Другой вопрос'],'О чём хотите спросить?','Опишите в письме, что произошло и когда. Если вам удобнее поговорить, позвоните мне.',[['Написать Елене',()=>compose('')],['Позвонить',()=>location.href='tel:+79158138769']]));
el('price').onclick=()=>compose('Сколько стоит консультация и что в неё входит?');
el('feedback').onclick=()=>compose('Елена, хочу оставить отзыв о нашей работе. ');
el('read').onclick=()=>compose('Елена, где можно найти вашу книгу и прочитать отрывок?');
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
