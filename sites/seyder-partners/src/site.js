(function(){
  // menu mobile
  var b=document.querySelector('.burger'),n=document.getElementById('nav');
  if(b&&n)b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)});
  // apparition douce
  var els=document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});els.forEach(function(e){io.observe(e)})}
  else els.forEach(function(e){e.classList.add('in')});
  // filtre des publications
  var q=document.getElementById('q'),posts=document.querySelectorAll('[data-post]'),tags=document.querySelectorAll('.tags button'),cur='';
  function norm(s){return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
  function f(){var v=norm(q?q.value:'');var shown=0;posts.forEach(function(p){var t=p.getAttribute('data-post');var ok=(!v||t.indexOf(v)>=0)&&(!cur||p.getAttribute('data-cat')===cur);p.hidden=!ok;if(ok)shown++});var e=document.getElementById('none');if(e)e.hidden=shown>0}
  if(q)q.addEventListener('input',f);
  tags.forEach(function(t){t.addEventListener('click',function(){cur=t.getAttribute('data-cat');tags.forEach(function(x){x.setAttribute('aria-pressed',x===t)});f()})});
  // formulaire de contact : ouvre la messagerie avec un e-mail pré-rempli (aucune donnée ne transite par ce site)
  var fm=document.getElementById('cf');
  if(fm)fm.addEventListener('submit',function(e){e.preventDefault();var d=new FormData(fm);
    var sub='Projet '+(d.get('type')||'')+' – '+(d.get('societe')||d.get('nom')||'');
    var body='Nom : '+d.get('nom')+'\nSociété : '+(d.get('societe')||'')+'\nTéléphone : '+(d.get('tel')||'')+'\nType d’opération : '+(d.get('type')||'')+'\n\n'+(d.get('message')||'');
    location.href='mailto:contact@seyder-partners.com?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(body);});
})();
