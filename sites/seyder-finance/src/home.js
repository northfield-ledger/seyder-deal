(function(){
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var fine=matchMedia('(pointer:fine)').matches;
var intro=document.getElementById('intro');
setTimeout(function(){intro.classList.add('done')},reduce?0:650);
setTimeout(function(){document.querySelector('.hero').classList.add('in')},reduce?0:450);

/* cursor */
var cur=document.getElementById('cur'),cxp=-100,cyp=-100,ctx=-100,cty=-100;
if(fine){
addEventListener('mousemove',function(e){ctx=e.clientX;cty=e.clientY;cur.classList.add('on');var l=e.target.closest&&e.target.closest('a,button,summary');cur.classList.toggle('link',!!l);cur.classList.toggle('grab',!l&&onObj(ctx,cty))},{passive:true});
document.addEventListener('mouseleave',function(){cur.classList.remove('on')});
(function loop(){cxp+=(ctx-cxp)*.35;cyp+=(cty-cyp)*.35;cur.style.transform='translate3d('+cxp+'px,'+cyp+'px,0)';requestAnimationFrame(loop)})();
}

/* smooth wheel scroll (desktop) */
if(!reduce&&fine){
var sc0=scrollY,st=scrollY,anim=false,me=false;
var mxs=function(){return document.documentElement.scrollHeight-innerHeight};
addEventListener('wheel',function(e){if(e.ctrlKey)return;e.preventDefault();var dy=e.deltaY*(e.deltaMode===1?40:e.deltaMode===2?innerHeight:1);if(!anim){sc0=scrollY;st=scrollY}st=Math.max(0,Math.min(mxs(),st+dy));anim=true},{passive:false});
addEventListener('scroll',function(){if(me){me=false;return}if(!anim){sc0=st=scrollY}},{passive:true});
document.addEventListener('click',function(e){var a=e.target.closest('a[href^="#"]');if(!a)return;var id=a.getAttribute('href');var el=id.length>1?document.querySelector(id):document.body;if(!el)return;e.preventDefault();if(!anim)sc0=scrollY;st=Math.max(0,Math.min(mxs(),el.getBoundingClientRect().top+scrollY-(id==='#top'?0:20)));anim=true});
(function ss(){if(anim){sc0+=(st-sc0)*.12;if(Math.abs(st-sc0)<.5){sc0=st;anim=false}me=true;scrollTo(0,sc0)}requestAnimationFrame(ss)})();
}

/* reveals */
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.15});
document.querySelectorAll('h2,.fd').forEach(function(el){if(!el.closest('.hero'))io.observe(el)});

/* scroll state */
var hd=document.getElementById('hd'),stage=document.getElementById('stage'),appr=document.getElementById('approach');
var secs=[].slice.call(document.querySelectorAll('.sec')),target=0,shape=0,visible=true,lastAct=performance.now();
function onScroll(){
lastAct=performance.now();
hd.classList.toggle('s',scrollY>20);
var mid=innerHeight*.5,v=0;
for(var i=0;i<secs.length;i++){var r=secs[i].getBoundingClientRect(),a=+secs[i].dataset.shape;
if(r.top<=mid&&r.bottom>mid){var b=i+1<secs.length?+secs[i+1].dataset.shape:a;var f=(mid-r.top)/r.height;var k=Math.min(1,Math.max(0,(f-.62)/.38));v=a+(b-a)*k*k*(3-2*k);break}
if(r.top>mid){v=a;break}v=a}
target=Math.min(3,v);
var ar=appr.getBoundingClientRect().top;
var mob=innerWidth<=820;
var hide=mob?scrollY>innerHeight*.55:ar<innerHeight*.55;
stage.classList.toggle('off',hide);
visible=!(mob?scrollY>innerHeight*1.2:ar<0);
}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();

/* stage placement: keep the object clear of the 3-activity strip */
var offer=document.querySelector('.offer');
function place(){
stage.style.width='';stage.style.top='';stage.style.transform='';
if(innerWidth<=820)return;
var o=offer.getBoundingClientRect().top+scrollY,w=stage.getBoundingClientRect().width;
var top0=78,avail=o-24-top0,sz=Math.max(220,Math.min(w,avail));
stage.style.width=sz+'px';stage.style.top=Math.round(top0+Math.max(0,(avail-sz)/2))+'px';stage.style.transform='none';
}
place();addEventListener('resize',place);
/* WebGL */
var c=document.getElementById('gl'),gl=c.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:false,powerPreference:'high-performance'});
function onObj(x,y){var r=stage.getBoundingClientRect();if(stage.classList.contains('off'))return false;var dx=x-(r.left+r.width/2),dy=y-(r.top+r.height/2),rr=r.width*.36;return dx*dx+dy*dy<rr*rr}
if(!gl){stage.style.display='none';return}
var vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
var fs=[
'precision highp float;uniform vec2 R,M,D;uniform float T,S,A,Y;',
'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
'float rbox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}',
'float tor(vec3 p,vec2 t){vec2 q=vec2(length(p.xz)-t.x,p.y);return length(q)-t.y;}',
'float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}',
/* 0: network lattice (octahedral frame with nodes, spokes and core) */
'float s0(vec3 p){vec3 q=abs(p);float r=1.08;vec3 X=vec3(r,0.,0.),Yv=vec3(0.,r,0.),Z=vec3(0.,0.,r);',
' float d=min(min(length(q-X),length(q-Yv)),length(q-Z))-.17;',
' d=min(d,min(min(cap(q,X,Yv,.05),cap(q,Yv,Z,.05)),cap(q,Z,X,.05)));',
' d=min(d,min(min(cap(q,vec3(0.),X,.032),cap(q,vec3(0.),Yv,.032)),cap(q,vec3(0.),Z,.032)));',
' return min(d,length(p)-.3);}',
'float s1(vec3 p){float d=rbox(p,vec3(.82),.12);vec3 q=abs(p);float g=min(min(abs(q.x-.29),abs(q.y-.29)),abs(q.z-.29));return max(d,-(g-.018));}',
'float s2(vec3 p){vec3 a=p;a.x+=.42;float d1=tor(a,vec2(.66,.16));vec3 b=p;b.x-=.42;b.yz*=rot(1.5708);float d2=tor(b,vec2(.66,.16));return min(d1,d2);}',
'float s3(vec3 p){p.y+=.12;float d=rbox(p-vec3(-.7,-.36,0.),vec3(.25,.4,.25),.09);d=min(d,rbox(p-vec3(0.,-.06,0.),vec3(.25,.7,.25),.09));d=min(d,rbox(p-vec3(.7,.26,0.),vec3(.25,1.02,.25),.09));return d;}',
'float sh(vec3 p,int i){if(i==0)return s0(p);if(i==1)return s1(p);if(i==2)return s2(p);return s3(p);}',
'float map(vec3 p){',
' float sc=.3+.7*A;p/=sc;',
' p.xz*=rot(T*.05+Y*.9+S*.6+M.x*.4+D.x+(1.-A)*2.);p.yz*=rot(.4+M.y*.22+sin(Y*1.3)*.12+D.y);p.xy*=rot(sin(Y*.8)*.07);',
' float fi=floor(S);float w=S-fi;w=w*w*w*(w*(w*6.-15.)+10.);int i=int(fi);',
' float a=sh(p,i);if(w<.001)return a*sc;float b=sh(p,i+1);',
' float m=sin(w*3.14159);float d=mix(mix(a,b,w),length(p)-.95,m*.4);return (d-m*.04)*sc;}',
'vec3 nor(vec3 p){vec2 e=vec2(.0008,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}',
'vec3 env(vec3 r){',
' vec3 c=mix(vec3(.80,.82,.86),vec3(1.),smoothstep(-.5,.7,r.y));',
' c*=1.-.6*smoothstep(.1,.0,abs(r.x-.55))*smoothstep(-.3,.5,r.y);',
' c*=1.-.45*smoothstep(.08,.0,abs(r.x+.7))*smoothstep(-.6,.3,r.y);',
' c*=1.-.35*smoothstep(.05,.0,abs(r.y+.15));',
' c+=.35*smoothstep(.9,1.,dot(r,normalize(vec3(-.3,.8,.5))));',
' return c;}',
'void main(){',
' vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;',
' vec3 ro=vec3(0.,0.,5.3),rd=normalize(vec3(uv,-1.7));',
' float b=dot(ro,rd),cc=dot(ro,ro)-3.1,h=b*b-cc;',
' float sh2=smoothstep(.55,0.,length((uv-vec2(0.,-.43))*vec2(1.,5.)))*.07*A;',
' if(h<0.){gl_FragColor=vec4(0.,0.,0.,sh2);return;}',
' float t=max(0.,-b-sqrt(h)),tm=-b+sqrt(h),d,px=1.6/(R.y*1.7),md=1e9,mt=0.;bool hit=false;',
' for(int i=0;i<96;i++){d=map(ro+rd*t);float r=d/t;if(r<md){md=r;mt=t;}if(d<.0004*t){hit=true;break;}t+=d*.9;if(t>tm)break;}',
' float cov=1.;if(!hit){if(md>px){gl_FragColor=vec4(0.,0.,0.,sh2);return;}cov=1.-md/px;t=mt;}',
' vec3 p=ro+rd*t,n=nor(p);',
' float fr=.04+.96*pow(1.-max(dot(n,-rd),0.),5.);',
' vec3 rf=env(reflect(rd,n));',
' vec3 ri=refract(rd,n,1./1.45);',
' float th=0.;vec3 q=p+ri*.015;for(int j=0;j<40;j++){float e=-map(q+ri*th);th+=max(e,.008);if(e<.001||th>3.)break;}',
' vec3 pe=q+ri*th,ne=-nor(pe);vec3 r2=refract(ri,ne,1.45);if(dot(r2,r2)<.01)r2=reflect(ri,ne);',
' vec3 tr=vec3(env(normalize(r2+vec3(.006,0.,0.))).r,env(r2).g,env(normalize(r2-vec3(.006,0.,0.))).b);',
' vec3 col=tr*exp(-th*vec3(.62,.34,.06)*.5)*vec3(.95,.97,1.)*1.03;',
' col=mix(col,rf,fr);',
' col+=pow(max(dot(reflect(rd,n),normalize(vec3(-.3,.8,.5))),0.),60.)*.6;',
' float rim=smoothstep(.6,1.,1.-max(dot(n,-rd),0.));col=mix(col,vec3(.04,.36,1.),rim*.3);',
' float al=cov*A;gl_FragColor=vec4(col,max(al,sh2*(1.-cov)));}'
].join('\n');
function shd(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
var pr=gl.createProgram();gl.attachShader(pr,shd(gl.VERTEX_SHADER,vs));gl.attachShader(pr,shd(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){stage.style.display='none';return}
gl.useProgram(pr);
var bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
var lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
var U={};['R','M','D','T','S','A','Y'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
gl.clearColor(0,0,0,0);
var dpr=Math.min(devicePixelRatio||1,2),q=dpr,qmin=Math.max(1,dpr*.8),ema=16,fc=0;
function size(){var r=stage.getBoundingClientRect();c.width=Math.max(2,Math.round(r.width*q));c.height=Math.max(2,Math.round(r.height*q));gl.viewport(0,0,c.width,c.height)}
addEventListener('resize',size);size();
var mx=0,my=0,tx=0,ty=0,rx=0,ry=0,vx=0,vy=0,drag=false,lx=0,ly=0;
addEventListener('mousemove',function(e){tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5;lastAct=performance.now()},{passive:true});
addEventListener('pointerdown',function(e){if(e.target.closest('a,button,summary,input'))return;if(!onObj(e.clientX,e.clientY))return;drag=true;lx=e.clientX;ly=e.clientY;vx=vy=0;document.body.classList.add('dragging')});
addEventListener('pointermove',function(e){if(!drag)return;var k=3.2/innerHeight;var dx=(e.clientX-lx)*k,dy=(e.clientY-ly)*k;lx=e.clientX;ly=e.clientY;rx+=dx;ry+=dy;vx=dx;vy=dy;lastAct=performance.now()},{passive:true});
function up(){drag=false;document.body.classList.remove('dragging')}
addEventListener('pointerup',up);addEventListener('pointercancel',up);
var t0=performance.now(),last=t0,ys=scrollY/innerHeight,ap=reduce?1:0,skip=0;
function f(now){
requestAnimationFrame(f);
var dt=now-last;
if(!visible){last=now;return}
var idle=now-lastAct>2500&&!drag&&Math.abs(target-shape)<.001&&ap>=1;
if(idle&&q<dpr){q=dpr;size()}if(idle&&(skip=(skip+1)%2))return;
last=now;
if(dt<100){ema+=(dt-ema)*.08;if(++fc>40&&!idle){fc=0;if(ema>18.5&&q>qmin){q=Math.max(qmin,q*.85);size()}else if(ema<15&&q<dpr){q=Math.min(dpr,q*1.08);size()}}}
var k=Math.min(1,dt/1000);
mx+=(tx-mx)*Math.min(1,k*3);my+=(ty-my)*Math.min(1,k*3);
if(!drag){rx+=vx;ry+=vy;vx*=.9;vy*=.9;rx*=1-Math.min(1,k*2.2);ry*=1-Math.min(1,k*2.2)}
shape+=(target-shape)*Math.min(1,k*4);ys+=(scrollY/innerHeight-ys)*Math.min(1,k*5);
var ae=Math.min(1,Math.max(0,(now-t0-350)/1100));ap=reduce?1:1-Math.pow(1-ae,4);
gl.clear(gl.COLOR_BUFFER_BIT);
gl.uniform2f(U.R,c.width,c.height);gl.uniform2f(U.M,mx,my);gl.uniform2f(U.D,rx,ry);
gl.uniform1f(U.T,reduce?0:(now-t0)/1000);gl.uniform1f(U.S,shape);gl.uniform1f(U.A,ap);gl.uniform1f(U.Y,ys);
gl.drawArrays(gl.TRIANGLES,0,3);
}
requestAnimationFrame(f);
})();
