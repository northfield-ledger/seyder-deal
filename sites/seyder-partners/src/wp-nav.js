// Remplace le script WordPress du menu mobile et le formulaire Jetpack (sans serveur).
(function(){
  document.querySelectorAll('.wp-block-navigation__responsive-container').forEach(function(m){
    var nav=m.closest('nav'),open=nav&&nav.querySelector('.wp-block-navigation__responsive-container-open'),close=m.querySelector('.wp-block-navigation__responsive-container-close');
    function set(on){m.classList.toggle('is-menu-open',on);m.classList.toggle('has-modal-open',on);document.documentElement.classList.toggle('has-modal-open',on);if(on)m.setAttribute('aria-modal','true');else m.removeAttribute('aria-modal')}
    if(open)open.addEventListener('click',function(){set(true)});
    if(close)close.addEventListener('click',function(){set(false)});
    m.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){set(false)})});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')set(false)});
  });
  var f=document.getElementById('contact-form');
  if(f){
    f.noValidate=false;
    var note=document.createElement('p');note.className='sp-form-note';
    note.textContent='Le bouton ouvre votre messagerie avec un e-mail pré-rempli adressé à contact@seyder-partners.com.';
    var btn=f.querySelector('button[type=submit],.wp-block-button');if(btn)btn.parentNode.insertBefore(note,btn.nextSibling);else f.appendChild(note);
    f.addEventListener('submit',function(e){e.preventDefault();
      var lines=[],sub='Demande de contact';
      f.querySelectorAll('.grunion-field-wrap').forEach(function(w){var l=w.querySelector('label'),i=w.querySelector('input,select,textarea');if(!l||!i)return;
        var lab=l.childNodes[0].textContent.trim(),v=(i.value||'').trim();if(i.tagName==='SELECT'&&i.selectedIndex===0&&!i.options[0].value)v='';
        if(/Type d/.test(lab)&&v)sub='Projet : '+v;lines.push(lab+' : '+v)});
      var txt=lines.join('\n'),box=f.querySelector('.sp-form-help');
      if(!box){
        box=document.createElement('div');box.className='sp-form-help';box.setAttribute('role','status');
        var t=document.createElement('p'),c=document.createElement('button');
        t.textContent="Votre demande n'est envoyée qu'une fois l'e-mail parti de votre messagerie. Elle ne s'est pas ouverte ? Copiez votre demande et envoyez-la à contact@seyder-partners.com.";
        c.type='button';c.textContent='Copier ma demande';
        c.addEventListener('click',function(){var v=box.txt;
          function ok(){c.textContent='Demande copiée'}
          function old(){var x=document.createElement('textarea');x.value=v;document.body.appendChild(x);x.select();try{if(document.execCommand('copy'))ok()}finally{x.remove()}}
          if(navigator.clipboard)navigator.clipboard.writeText(v).then(ok,old);else old()});
        box.appendChild(t);box.appendChild(c);note.parentNode.insertBefore(box,note.nextSibling);
      }
      box.txt=txt;box.lastChild.textContent='Copier ma demande';
      location.href='mailto:contact@seyder-partners.com?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(txt);
    });
  }
})();
/* animation d'ouverture : retrait garanti même si l'animation CSS ne se termine pas */
(function(){var i=document.getElementById('sp-intro');if(!i)return;function k(){if(i&&i.parentNode)i.parentNode.removeChild(i);i=null}i.addEventListener('animationend',function(e){if(e.target===i)k()});setTimeout(k,3200)})();
