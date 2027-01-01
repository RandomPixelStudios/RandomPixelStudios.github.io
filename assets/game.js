/* Play 301 on the website. Pictures, shaders and timing of the hit animations come from the Simple Dart app. */
(function(){
  var calm=matchMedia("(prefers-reduced-motion: reduce)").matches,PI=Math.PI,FX="/assets/fx/";
  var NUM=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],COL=["#e0202b","#ffb000","#12a150","#1f7fe0"];
  // position (x, y, edge) of the flight pictures in board radii, the last one is the dart in the board
  var FL=[[-1.7746,.1936,3.9856],[-3.2025,-1.6681,7.245],[-1.3956,-.5431,4.7026],[-1.6287,-1.0928,5.6328],[-.3625,-.1838,3.6886],[-.0051,-.0355,2.5534],[.2606,-.1448,1.9579],[.4066,-.3105,1.4393],[.3555,-.5169,1.4802],[.3015,-.6816,1.3435],[.2455,-.8449,1.392],[.1833,-.9005,1.3121],[.1229,-1.0089,1.3321],[.0547,-.9922,1.2565],[-.0101,-1.0333,1.2429],[-.0587,-.9398,1.0554]];
  var ST=[{n:"triple",a:[255,38,0],b:[255,154,0],sparks:110,sec:2.8,zoom:1.75,power:1,pulse:[0,.17,.34]},{n:"double",a:[122,60,255],b:[57,184,255],sparks:90,sec:3.2,zoom:1.75,power:1.1,pulse:[0,.55]},{n:"bull",a:[0,184,72],b:[156,255,56],sparks:90,sec:2.7,zoom:2.5,power:.7,pulse:[0]},{n:"bullseye",a:[255,30,26],b:[255,174,0],sparks:170,sec:3.6,zoom:2.7,power:1.5,pulse:[0]},{n:"180",a:[255,112,0],b:[255,203,61],sparks:230,sec:4.6,zoom:1.9,power:1.5,pulse:[0,.68]}];
  var clamp=function(x){return x<0?0:x>1?1:x},ease=function(p){return p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2},exp=Math.exp,sin=Math.sin,cos=Math.cos,rgba=function(c,a){return"rgba("+c.map(Math.round).join()+","+clamp(a)+")"},white=function(c,k){return c.map(function(v){return v+(255-v)*k})};
  function rnd(s){return function(){s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

  var art;   // loaded once for all boards
  function load(){return art||(art=Promise.all(["dart_a","dart_m","flight_a","flight_m"].map(function(n){var m=new Image();m.src=FX+n+".webp";return m.decode().then(function(){return m})})).then(function(m){
    var C={};function mix(metal,mask,col,dark){var k=metal.src+col+dark;if(C[k])return C[k];var c=document.createElement("canvas"),x=c.getContext("2d");c.width=metal.naturalWidth;c.height=metal.naturalHeight;
      if(dark){x.drawImage(metal,0,0);x.drawImage(mask,0,0);x.globalCompositeOperation="source-in";x.fillStyle="#000";x.fillRect(0,0,c.width,c.height);return C[k]=c}
      x.drawImage(mask,0,0);x.globalCompositeOperation="multiply";x.fillStyle=col;x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation="destination-in";x.drawImage(mask,0,0);x.globalCompositeOperation="destination-over";x.drawImage(metal,0,0);return C[k]=c}
    return{fly:function(c,d){return mix(m[2],m[3],c,d)},dart:function(c,d){return mix(m[0],m[1],c,d)}}}))}

  /* q = seconds since the dart hit, negative while it flies; u = board radius in pixels */
  function dart(x,A,tx,ty,q,u,col,turn){
    var p=1+q/.36,fl=q<0;if(p<=0)return;var i=fl?Math.min(14,Math.floor(p*15)):15,f=FL[i],away=fl?1-p:0,w=fl?0:.15*sin(q*58)*exp(-q*7);
    function put(im,dx,dy,r,blur,al){var c=im.width/4;x.save();x.globalAlpha=al;if(blur)x.filter="blur("+blur+"px)";x.translate(tx+dx,ty+dy);x.rotate(r);if(fl)x.drawImage(im,i%4*c,(i>>2)*c,c,c,f[0]*u,f[1]*u,f[2]*u,f[2]*u);else x.drawImage(im,f[0]*u,f[1]*u,f[2]*u,f[2]*u);x.restore()}
    var im=fl?"fly":"dart";put(A[im](col,1),(.03+.4*away)*u,(.05+.5*away)*u,turn+w+.3*(1-away),Math.max(1,u*(.02+.05*away)),.5*(1-.6*away));put(A[im](col),0,0,turn+w,0,1)}

  var GL;   // the two shaders of the app
  function gl3d(){return GL||(GL=Promise.all([fetch(FX+"board.frag").then(function(r){return r.text()}),fetch(FX+"hit.frag").then(function(r){return r.text()})].concat(["board","fire"].map(function(n){var m=new Image();m.src=FX+n+".webp";return m.decode().then(function(){return m})}))).then(function(d){
    var cv=document.createElement("canvas"),g=cv.getContext("webgl2",{alpha:true,premultipliedAlpha:true,antialias:false});if(!g)throw 0;
    function prog(fs){var p=g.createProgram();[[g.VERTEX_SHADER,"#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}"],[g.FRAGMENT_SHADER,fs]].forEach(function(s){var h=g.createShader(s[0]);g.shaderSource(h,s[1]);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));g.attachShader(p,h)});g.linkProgram(p);var L={};return{p:p,u:function(n){return n in L?L[n]:L[n]=g.getUniformLocation(p,n)}}}
    var B=prog(d[0]),H=prog(d[1]),P=prog("#version 300 es\nprecision highp float;uniform sampler2D t;uniform vec2 s;out vec4 c;void main(){c=texture(t,gl_FragCoord.xy/s);}");
    function tex(im){var t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);if(im){g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)}else g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t}
    var tb=tex(d[2]),tf=tex(d[3]),soft=tex(),fb=g.createFramebuffer(),sw=0;
    function use(p,t,name){g.useProgram(p.p);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(p.u(name),0)}
    return{cv:cv,lost:function(){return g.isContextLost()},draw:function(v){   // v: all lengths in css pixels
      var W=cv.width,px=v.w/W,S=Math.max(1,Math.round(W*v.q)),c1=function(c){return c.map(function(x){return x/255})};
      if(sw!==S){sw=S;g.bindTexture(g.TEXTURE_2D,soft);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,S,S,0,g.RGBA,g.UNSIGNED_BYTE,null);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,soft,0)}
      g.disable(g.BLEND);
      if(v.energy){g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,S,S);use(H,tf,"uFire");g.uniform2f(H.u("uView"),S,v.w/S);g.uniform2f(H.u("uCenter"),v.c[0],v.c[1]);g.uniform1f(H.u("uRadius"),v.r);g.uniform1f(H.u("uTime"),v.t);g.uniform1f(H.u("uKind"),v.kind);g.uniform3fv(H.u("uA"),c1(v.a));g.uniform3fv(H.u("uB"),c1(v.b));g.uniform2f(H.u("uSpot"),v.spot[0],v.spot[1]);g.drawArrays(g.TRIANGLES,0,3)}
      g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,W,W);use(B,tb,"uBoard");g.uniform2f(B.u("uView"),W,px);g.uniform2f(B.u("uCenter"),v.c[0],v.c[1]);g.uniform1f(B.u("uRadius"),v.r);g.uniform3fv(B.u("uH0"),v.h[0]);g.uniform3fv(B.u("uH1"),v.h[1]);g.uniform3fv(B.u("uH2"),[0,0,1]);g.uniform2f(B.u("uHit"),v.hit[0],v.hit[1]);g.uniform1f(B.u("uTime"),v.t);g.uniform1f(B.u("uSince"),v.since);g.uniform1f(B.u("uBlur"),v.blur);g.uniform1f(B.u("uKind"),v.kind);g.uniform3fv(B.u("uA"),c1(v.a));g.uniform3fv(B.u("uB"),c1(v.b));g.uniform1f(B.u("uPower"),v.power);g.drawArrays(g.TRIANGLES,0,3);
      if(v.energy){g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);use(P,soft,"t");g.uniform2f(P.u("s"),W,W);g.drawArrays(g.TRIANGLES,0,3)}
    }}}))}

  function bolt(x,a,b,seed,w,pow,s,rough,branches){
    if(pow<.02)return;var R=rnd(seed),L=[a,b],amp=Math.hypot(b[0]-a[0],b[1]-a[1])*rough,i,l;
    for(l=0;l<6;l++){var n=[L[0]];for(i=1;i<L.length;i++){var p=L[i-1],d=[L[i][0]-p[0],L[i][1]-p[1]],e=Math.max(.001,Math.hypot(d[0],d[1])),k=.4+.2*R(),o=(R()-.5)*amp/e;n.push([p[0]+d[0]*k-d[1]*o,p[1]+d[1]*k+d[0]*o],L[i])}L=n;amp*=.52}
    x.beginPath();L.forEach(function(p,i){x[i?"lineTo":"moveTo"](p[0],p[1])});x.lineJoin=x.lineCap="round";[[11,.07,s.a],[5.5,.17,s.a],[2.6,.55,s.b],[1,1,[255,255,255]]].forEach(function(k){x.lineWidth=w*k[0];x.strokeStyle=rgba(k[2],k[1]*pow);x.stroke()});
    for(i=0;i<branches;i++){var f=L[Math.round((L.length-1)*(.2+.6*R()))],t=(R()<.5?1:-1)*(.4+.7*R()),m=.14+.24*R(),dx=b[0]-a[0],dy=b[1]-a[1];bolt(x,f,[f[0]+(dx*cos(t)-dy*sin(t))*m,f[1]+(dx*sin(t)+dy*cos(t))*m],seed*7+i,w*.55,pow*.7,s,rough*1.2,0)}}

  /* one hit animation; kind 0 triple, 1 double, 2 bull, 3 bullseye, 4 180 */
  var quality=.55;
  function effect(g,kind,num,col,title,done){
    var wrap=document.createElement("div"),c2=document.createElement("canvas"),s=ST[kind],seed=Math.random()*1e5|0,side=seed%2?1:-1,over=0,leave=0,t0=0;wrap.className="fx";wrap.setAttribute("aria-hidden","true");
    var an=kind===2||kind===3?0:NUM.indexOf(num)*PI/10,at=function(r,a){return[sin(a)*r,-cos(a)*r]},rad=[.6055,.9765,0,0,.6055][kind],T=at(rad,an),O=[-T[0],-T[1]],hits=kind===4?[.42,.64,.86]:[.5],blast=kind===4?.94:kind===3?.9:.5,tips=kind===4?[at(.604,an-.085),at(.612,an+.095),at(.6,an+.005)]:kind===2?[at(.066,.9)]:[T];
    function end(){if(over)return;over=1;wrap.remove();done()}
    wrap.addEventListener("click",function(e){e.stopPropagation();if(!leave)leave=performance.now()});
    Promise.all([load(),gl3d()]).then(function(d){
      var A=d[0],G=d[1];if(G.lost())return end();g.querySelector(".stage").appendChild(wrap);wrap.appendChild(G.cv);wrap.appendChild(c2);var w=wrap.clientWidth,pr=Math.min(devicePixelRatio||1,2),x=c2.getContext("2d");G.cv.width=G.cv.height=Math.round(w*Math.min(pr,1.5));c2.width=c2.height=Math.round(w*pr);
      var R=w/2,cost=[],last=0;
      function frame(now){
        if(over)return;t0=t0||now;var sec=(now-t0)/1000,fade=leave?1-(now-leave)/160:1;if(sec>=s.sec||fade<=0)return end();
        if(last){cost.push(now-last);if(cost.length>11){cost.sort(function(a,b){return a-b});if(cost[6]>24&&quality>.24)quality*=.75;cost=[]}}last=now;
        wrap.style.opacity=clamp(sec/.1)*clamp((s.sec-sec)/.35)*fade;
        var t=sec-blast;if(t>0)t=t<.06?t*.25:t-.045;var af=Math.max(0,t),qx=0,qy=0;
        function shake(q,p,i){if(q>0){qx+=sin(q*83+i)*p*exp(-q*7.5);qy+=cos(q*71+i*2)*p*exp(-q*7.5)}}
        hits.forEach(function(h,i){shake(sec-h,kind>1?.035:.05,i)});s.pulse.forEach(function(p,i){shake(t-p,.075*s.power,i+3)});if(kind===3&&t<0&&sec>.5){var k=1+t/.4;qx+=sin(sec*160)*.03*k*k;qy+=cos(sec*190)*.03*k*k}
        var cx=w/2+qx*R,cy=w*.45+qy*R,dive=ease(clamp(sec/(hits[0]+.03))),pull=ease(clamp(af/.5)),shr=kind===1?1-.53*pull:1,punch=0;
        hits.forEach(function(h){if(sec>h)punch+=exp(-(sec-h)*7)*.05});s.pulse.forEach(function(p){if(t>p)punch+=exp(-(t-p)*6)*.1*s.power});
        var z=R*s.zoom*(.7/s.zoom+(1-.7/s.zoom)*dive+.055*af-punch*.8-(kind===3?.42*(1-exp(-af*2.4)):0))*shr,fo=kind===1&&af>0?1-pull:dive,fx=T[0]*fo,fy=T[1]*fo,ro=side*(.42*(1-dive)-.05*af),cs=cos(ro),sn=sin(ro);
        function to(p){var a=(p[0]-fx)*z,b=(p[1]-fy)*z;return[cx+a*cs-b*sn,cy+a*sn+b*cs]}
        var dbl=kind===1&&t>0,or=dbl?to(T):[cx,cy],sp=dbl?to(O):or,rr=R*shr,pp=clamp(sec/(hits[0]+.03));
        G.draw({w:w,q:quality,c:or,r:rr,h:[[cs/z,sn/z,fx-(cs*cx+sn*cy)/z],[-sn/z,cs/z,fy-(-sn*cx+cs*cy)/z]],hit:T,t:t,since:sec-hits[0],blur:.3*Math.pow(sin(pp*PI),2)+(t>0?.16*s.power*exp(-t*11):0),kind:kind,a:s.a,b:s.b,power:s.power,energy:t>0||kind===3&&t>-.4,spot:[(sp[0]-or[0])/rr,(sp[1]-or[1])/rr]});
        x.setTransform(pr,0,0,pr,0,0);x.clearRect(0,0,w,w);
        // the field that was hit glows
        if(sec>hits[0]&&(t<0||kind!==3)){var q0=sec-hits[0],gl=.62+.38*cos(q0*15)*exp(-q0*.8),ri=[[.582,.629],[.953,1],[.037,.094],[0,.037],[.582,.629]][kind];x.save();x.globalCompositeOperation="lighter";x.translate(cx,cy);x.rotate(ro);x.scale(z,z);x.translate(-fx,-fy);x.beginPath();if(kind===2||kind===3){x.arc(0,0,ri[1],0,7);if(ri[0]){x.moveTo(ri[0],0);x.arc(0,0,ri[0],0,7,true)}}else{x.arc(0,0,ri[1],an-PI/2-PI/20,an-PI/2+PI/20);x.arc(0,0,ri[0],an-PI/2+PI/20,an-PI/2-PI/20,true);x.closePath()}x.fillStyle=rgba(s.b,.5*gl);x.fill();x.lineWidth=.03;x.strokeStyle=rgba(s.a,.45*gl);x.stroke();x.lineWidth=.008;x.strokeStyle=rgba(white(s.b,.7),gl);x.stroke();x.restore()}
        x.save();x.globalCompositeOperation="lighter";
        if(dbl){var be=Math.floor(t/.07)+seed*101,bw=R*.011,qq=t-.55,i;bolt(x,[or[0]-.5*side*R,or[1]-3.2*R],or,be,bw*1.5,exp(-t*5.5),s,.16,5);if(qq>0){bolt(x,[sp[0]+.6*side*R,sp[1]-3.4*R],sp,be+31,bw*1.9,exp(-qq*4.5),s,.16,6);for(i=0;i<2;i++)bolt(x,or,sp,be*3+i,bw*1.2,.9*exp(-qq*2.4),s,.22,3)}var head=PI*clamp(t/.55),Q=rnd(be);for(i=0;i<7;i++){var fr=an+(Q()*2-1)*head,tt=fr+(Q()<.5?1:-1)*(.18+.4*Q());bolt(x,to(at(.976,fr)),to(at(.98+.22*Q(),tt)),be*11+i,bw*.6,.75*exp(-Math.max(0,qq)*1.1),s,.4,1)}}
        x.restore();
        tips.forEach(function(p,i){var P=to(p),q=sec-hits[i],u=R*.95*Math.pow(shr,.75),tu=kind===4?[-1.05,-.12,-.58][i]:0;if(kind===3&&t>0){if(t>1.4)return;var f=1-exp(-t*2.6);P[0]+=R*f*1.5;P[1]+=-1.25*R*f*1.5+R*.9*t*t;tu+=5.5*f;u*=1+1.3*f}dart(x,A,P[0],P[1],q,u,col,tu)});
        x.globalCompositeOperation="lighter";x.lineCap="round";
        function streak(a,b,wi,gw,heat){x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.lineWidth=wi*2.8;x.strokeStyle=rgba(s.a,.33*gw);x.stroke();x.lineWidth=wi;x.strokeStyle=rgba(white(s.b,heat),gw);x.stroke()}
        var M=rnd(seed*17+3),n,j;if(kind===3&&t<0&&t>-.4)for(j=0;j<90;j++){var a0=M()*2*PI,far=R*(.7+1.8*M()),be0=.55*M(),p0=clamp((1+t/.4-be0)/(1-be0));if(p0>0){var inw=function(v){var k=v*v,u=a0+2.4*k;return[cx+cos(u)*far*(1-k),cy+sin(u)*far*(1-k)]};streak(inw(Math.max(0,p0-.09)),inw(p0),R*.008,p0,.6)}}
        if(t>0){var K=rnd(seed*31+7),rs=R*Math.pow(shr,.5);for(j=0;j<s.sparks;j++){var c=j%2?sp:or,a=K()*2*PI,re=rs*(.4+1.9*Math.pow(K(),1.4)),li=.5+1.3*K(),ne=K(),wi=rs*(.005+.011*K()),st=s.pulse[j%s.pulse.length]+(j%5?0:.3*K()),fk=K()*6,q=t-st;if(q<=0||q>=li)continue;var pos=kind===2?function(v){var u=a+7*(1-exp(-v*1.6))+1.2*v,e=re*(1-exp(-v*2.2));return[c[0]+cos(u)*e,c[1]+sin(u)*e]}:function(v){var e=re*(1-exp(-v*4.2))*(1+.8*ne*v);return[c[0]+cos(a)*e,c[1]+sin(a)*e+rs*.8*v*v]},p=q/li,gw=(1-p*p)*(.75+.25*sin(q*40+fk));if(ne>.93){var h=pos(q),si=rs*(.03+.1*p),gr=x.createRadialGradient(h[0],h[1],0,h[0],h[1],si);gr.addColorStop(0,rgba(s.b,.34*gw));gr.addColorStop(.8,rgba(s.b,.26*gw));gr.addColorStop(1,rgba(s.a,0));x.fillStyle=gr;x.beginPath();x.arc(h[0],h[1],si,0,7);x.fill()}else streak(pos(Math.max(0,q-.05)),pos(q),wi*(1+ne*p),gw,1-p)}}
        x.globalCompositeOperation="source-over";
        if(kind===4&&t>.2)for(j=0;j<70;j++){var X=M(),de=1.6*M(),nr=M(),spn=5+9*M(),ph=M()*6,qg=t-.2-de;if(qg<=0)continue;var fa=cos(qg*spn+ph),co=R*(.03+.045*nr),m=.25+.75*Math.abs(fa);x.fillStyle=rgba([154+101*m,90+150*m,6+170*m],1);x.beginPath();x.ellipse(cx+(X-.5)*2.3*R+R*.06*sin(qg*3+ph),cy-R*2.2+R*qg*(1.5+1.6*nr),co*Math.max(.14,Math.abs(fa))/2,co/2,0,0,7);x.fill()}
        var fsh=t<0?0:exp(-t*(s.power>1?8:15));if(fsh>.01){x.fillStyle=rgba(white(s.b,.75),fsh*(s.power>1?.6:.4));x.fillRect(0,0,w,w)}
        if(t>.05)letters(x,title,w/2+qx*R*.6,w*.84+qy*R*.6,R,t-.05,s);
        requestAnimationFrame(frame)}
      requestAnimationFrame(frame)}).catch(function(){end()})}

  /* letters fall in one after the other */
  function letters(x,text,cx,cy,R,t,s){
    var size=R*.44;x.save();x.textAlign="left";x.textBaseline="middle";function font(){x.font="italic 900 "+size+"px Archivo,system-ui,sans-serif"}font();var W=x.measureText(text).width;if(W>R*1.74){size*=R*1.74/W;font();W=R*1.74}var X=cx-W/2;
    for(var i=0;i<text.length;i++){var ch=text[i],gw=x.measureText(ch).width,q=t-i*.045;if(q>0){var p=clamp(q/.2);p=p*p;var af=Math.max(0,q-.2),bo=af?exp(-af*9)*cos(af*38):0,sc=1+3.2*(1-p)+.16*bo;x.save();x.globalAlpha=clamp(q/.08);x.translate(cx+(X+gw/2-cx)*(1+.9*(1-p)),cy-R*.5*(1-p)+R*.012*sin(af*5-i*.55));x.rotate((1-p)*(i%2?-.5:.5));x.scale(sc,sc);x.fillStyle=rgba(s.a.map(function(v){return v*.28}),1);for(var d=7;d>0;d--)x.fillText(ch,-gw/2+d*size*.008,d*size*.012);var g=x.createLinearGradient(0,-size*.4,0,size*.4);g.addColorStop(0,"#fff");g.addColorStop(.48,rgba(white(s.b,.45),1));g.addColorStop(.52,rgba(s.b,1));g.addColorStop(1,rgba(s.a,1));x.fillStyle=g;x.fillText(ch,-gw/2,0);x.restore()}X+=gw}x.restore()}

  [].forEach.call(document.querySelectorAll(".game"),function(g){
    var $=function(s){return g.querySelector(s)},b=$(".board"),st=$(".stage"),cv=$(".darts"),x=cv.getContext("2d"),msg=$(".msg"),list=$(".pl"),add=$(".add"),busy=0,P=[],cur=0,ds=[],start=301,sum=0,over=0,A=null,raf=0;
    function hit(px,py){var r=Math.hypot(px,py),v=NUM[Math.floor((Math.atan2(px,-py)*180/PI+369)%360/18)];if(r<6.35)return{v:50,t:"Bullseye",k:3};if(r<15.9)return{v:25,t:"Bull",k:2};if(r>170)return{v:0,t:"Miss"};if(r>=99&&r<=107)return{v:3*v,t:"Triple "+v,k:0,n:v};if(r>=162)return{v:2*v,t:"Double "+v,k:1,n:v};return{v:v,t:String(v)}}
    function row(){var now=ds.full?(cur+1)%P.length:cur;list.textContent="";P.forEach(function(p,i){var li=document.createElement("li");li.className=i===now&&!over?"on":"";if(i===now&&!over)li.setAttribute("aria-current","true");li.style.setProperty("--c",COL[i]);var n=document.createElement("span"),s=document.createElement("b");n.textContent=p.n;s.textContent=p.s;s.className="big";li.append(n,s);list.append(li)});add.hidden=P.length>3}
    function paint(){raf=0;var w=cv.clientWidth,pr=Math.min(devicePixelRatio||1,2),W=Math.round(w*pr),now=performance.now(),go=0;if(cv.width!==W)cv.width=cv.height=W;x.setTransform(pr,0,0,pr,0,0);x.clearRect(0,0,w,w);if(!A)return;var mm=b.clientWidth/461,u=170*mm*.66;ds.forEach(function(d,i){if(d.hide)return;var q=(now-d.at)/1000;if(q<.9)go=1;dart(x,A,w/2+d.x*mm,w/2+d.y*mm,q,u,d.c,[-.18,.1,-.42][i])});if(go)raf=requestAnimationFrame(paint)}
    function draw(){if(!raf)raf=requestAnimationFrame(paint)}
    function next(){ds=[];sum=0;cur=(cur+1)%P.length;start=P[cur].s;row();draw()}
    function fresh(){ds=[];sum=0;cur=0;over=0;start=301;P.forEach(function(p){p.s=301});msg.textContent=P[0].n+", throw!";row();draw()}
    function count(h){var p=P[cur],l=p.s-h.v,many=P.length>1,nx=P[(cur+1)%P.length].n;busy=0;
      if(l<0){p.s=start;ds.full=1;row();msg.textContent="Bust! "+p.n+" is back at "+start+".";st.classList.remove("bust");void st.offsetWidth;st.classList.add("bust");return}
      p.s=l;if(l===0){over=1;row();msg.textContent="Game shot! "+p.n+" wins.";g.classList.add("win");return}
      if(ds.length===3)ds.full=1;row();msg.textContent=(h.k>=0||!h.v?h.t:h.v+(h.v===1?" point":" points"))+(ds.full?many?". Now "+nx+".":". Three new darts.":"")}
    function show(k,n,title,done,col){if(calm)return done();busy=1;effect(g,k,n,col||COL[cur],title,done)}
    function throwAt(px,py){
      if(busy)return;g.classList.add("played");g.classList.remove("win");if(over)fresh();else if(ds.full||ds.length===3)next();busy=1;
      var j=function(){return(Math.random()+Math.random()+Math.random()-1.5)*6};px+=j();py+=j();var h=hit(px,py);sum+=h.v;var all=ds.length===2&&sum===180;
      load().then(function(a){A=a;var d={x:px,y:py,c:COL[cur],at:performance.now()+360};ds.push(d);
        if(P[cur].s-h.v>=0&&(all||h.k>=0)&&!calm){d.hide=1;draw();effect(g,all?4:h.k,all?20:h.n,d.c,all?"180":h.t.toUpperCase(),function(){d.hide=0;d.at=0;draw();count(h)});return}
        if(calm){d.at=0;draw();count(h)}else{draw();setTimeout(function(){count(h)},380)}},function(){busy=0})}
    st.addEventListener("click",function(e){if(e.target.closest(".fx"))return;var r=b.getBoundingClientRect();if(e.detail===0)return throwAt(0,-103);throwAt(((e.clientX-r.left)/r.width-.5)*461,((e.clientY-r.top)/r.height-.5)*461)});
    add.addEventListener("click",function(){P.push({n:"Test "+(P.length+1),s:301});msg.textContent=P[P.length-1].n+" joined.";row()});
    $(".again").addEventListener("click",function(){if(!busy)fresh()});
    [].forEach.call(g.querySelectorAll("[data-fx]"),function(e){e.addEventListener("click",function(){if(busy)return;var k=+e.dataset.fx;g.classList.add("played");if(calm){msg.textContent="Animations are off, because your device asks for less motion.";return}busy=1;effect(g,k,20,COL[cur],["TRIPLE 20","DOUBLE 20","BULL","BULLSEYE","180"][k],function(){busy=0})})});
    P.push({n:"Test 1",s:301});row();addEventListener("resize",draw);
    if("IntersectionObserver" in window)new IntersectionObserver(function(es,o){if(es[0].isIntersecting){o.disconnect();load();if(!calm)gl3d().catch(function(){})}},{rootMargin:"600px"}).observe(g);
  });
})();
