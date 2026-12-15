// Simulateur LBO : modèle annuel simple (dette senior amortissable, mezzanine in fine, cash sweep optionnel).
(function(){
  var root=document.getElementById('sim');if(!root)return;
  var $=function(id){return document.getElementById(id)};
  var F=['ebitda','em','fees','sx','sr','sy','mx','mr','g','da','cx','bfr','tax','n','xm','sw'];
  var nf=function(x,d){return x.toLocaleString('fr-FR',{minimumFractionDigits:d==null?1:d,maximumFractionDigits:d==null?1:d})};
  var m=function(x){return nf(x)+' M€'};
  var pct=function(x){return isFinite(x)?nf(x*100)+' %':'n.s.'};
  function v(id){var x=parseFloat(String($(id).value).replace(',','.'));return isFinite(x)?x:0}
  function run(){
    var E0=v('ebitda'),em=v('em'),fees=v('fees')/100,sx=v('sx'),sr=v('sr')/100,sy=Math.max(1,Math.round(v('sy'))),mx=v('mx'),mr=v('mr')/100,
        g=v('g')/100,da=v('da')/100,cx=v('cx')/100,bfr=v('bfr')/100,tax=v('tax')/100,n=Math.min(10,Math.max(1,Math.round(v('n')))),xm=v('xm'),sw=v('sw')/100;
    var EV0=E0*em,fee=EV0*fees,S0=E0*sx,M0=E0*mx,EQ0=EV0+fee-S0-M0;
    var S=S0,M=M0,C=0,E=E0,rows=[],short=false,amortY=S0/sy;
    for(var t=1;t<=n;t++){
      var Ep=E;E=E0*Math.pow(1+g,t);
      var iS=S*sr,iM=M*mr,it=iS+iM;
      var tx=Math.max(0,E*(1-da)-it)*tax,cap=E*cx,dB=(E-Ep)*bfr;
      var fcf=E-tx-cap-dB-it;
      var am=Math.min(S,amortY);S-=am;C+=fcf-am;
      if(C<0)short=true;
      var sweep=0;if(sw>0&&C>0&&S>0){sweep=Math.min(S,C*sw);S-=sweep;C-=sweep}
      var ND=S+M-C;
      rows.push({t:t,E:E,it:it,tx:tx,cap:cap,dB:dB,fcf:fcf,rep:am+sweep,S:S,M:M,C:C,lev:ND/E});
    }
    var EVn=E*xm,NDn=S+M-C,EQn=EVn-NDn,moic=EQ0>0?EQn/EQ0:NaN,irr=moic>0?Math.pow(moic,1/n)-1:NaN;
    $('k-ev').textContent=m(EV0);$('k-eq').textContent=m(EQ0);$('k-moic').textContent=isFinite(moic)?nf(moic,2)+'x':'n.s.';$('k-irr').textContent=pct(irr);
    // structure
    var tot=EV0+fee,parts=[['Equity',EQ0,'#C9A84C'],['Dette senior',S0,'#0A1628'],['Mezzanine',M0,'#5A6478']];
    $('bar').innerHTML=parts.map(function(p){var w=tot>0?Math.max(0,p[1]/tot*100):0;return w>0?'<div style="width:'+w+'%;background:'+p[2]+'">'+nf(w,0)+' %</div>':''}).join('');
    $('leg').innerHTML=parts.map(function(p){return '<div><span><i style="background:'+p[2]+'"></i>'+p[0]+'</span><b>'+m(p[1])+'</b></div>'}).join('')+
      '<div><span>Levier d’entrée</span><b>'+nf(sx+mx)+'x EBITDA</b></div><div><span>Frais de transaction</span><b>'+m(fee)+'</b></div>'+
      '<div><span>Valeur d’entreprise à la sortie</span><b>'+m(EVn)+'</b></div><div><span>Equity à la sortie</span><b>'+m(EQn)+'</b></div>';
    // création de valeur
    var cg=(E-E0)*em,cm=(xm-em)*E,cd=(S0+M0)-NDn;
    $('vc').innerHTML='<div><span>Croissance de l’EBITDA</span><b>'+m(cg)+'</b></div><div><span>Variation du multiple</span><b>'+m(cm)+'</b></div><div><span>Désendettement</span><b>'+m(cd)+'</b></div><div><span>Frais</span><b>'+m(-fee)+'</b></div><div><span><b>Plus-value equity</b></span><b>'+m(EQn-EQ0)+'</b></div>';
    // tableau
    var h='<thead><tr><th>Année</th>'+rows.map(function(r){return '<th>A'+r.t+'</th>'}).join('')+'</tr></thead><tbody>';
    var line=function(lab,k,f){return '<tr><td>'+lab+'</td>'+rows.map(function(r){return '<td>'+(f?f(r[k]):nf(r[k]))+'</td>'}).join('')+'</tr>'};
    h+=line('EBITDA','E')+line('Intérêts','it')+line('Impôt (IS)','tx')+line('CAPEX','cap')+line('Variation BFR','dB')+line('Free cash-flow','fcf')+line('Remboursement senior','rep')+line('Dette senior fin','S')+line('Mezzanine','M')+line('Trésorerie','C')+line('Dette nette / EBITDA','lev',function(x){return nf(x,2)+'x'});
    $('tab').innerHTML=h+'</tbody>';
    var w=$('warn');w.className='warn'+(short||EQ0<=0?' on':'');
    w.textContent=EQ0<=0?'La dette couvre tout le prix : l’equity investi est nul ou négatif, réduisez le levier.':'Attention : le free cash-flow ne couvre pas le service de la dette certaines années (trésorerie négative). Réduisez le levier ou allongez l’amortissement.';
  }
  F.forEach(function(id){var e=$(id);if(e)e.addEventListener('input',run)});
  run();
})();
