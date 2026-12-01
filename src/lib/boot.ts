import { momentAt } from './hours';
import { TZ } from './time';

/**
 * Script inline e bloqueante do <head> do /cardapio (~0,6 KB).
 * Decide a aba antes da primeira pintura (sem CLS):
 *   1. hash de aba (#bar) → essa aba; o hash sai da URL antes do parse, para o
 *      navegador não rolar até o painel (o módulo devolve com replaceState);
 *   2. hash de seção (#drinks) → a aba dessa seção;
 *   3. senão, o momento atual em America/Sao_Paulo.
 * Marca <html data-moment="..."> e o tema .noite.
 */
export function cardapioBoot(sectionToMoment: Record<string, string>, noite: string[]): string {
  return `(function(){
var momentAt=${momentAt.toString()};
var map=${JSON.stringify(sectionToMoment)};
var noite=${JSON.stringify(noite)};
var h=location.hash.slice(1),m;
if(/^(tarde|petiscos|jantar|bar)$/.test(h)){m=h;history.replaceState(null,'',location.pathname+location.search);}else if(map[h])m=map[h];
if(!m){try{var p={};new Intl.DateTimeFormat('en-US',{timeZone:${JSON.stringify(TZ)},weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
m=momentAt(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),(+p.hour)*60+(+p.minute));}catch(e){m='tarde'}}
var r=document.documentElement;r.dataset.moment=m;r.classList.toggle('noite',noite.indexOf(m)>=0);
})();`;
}
