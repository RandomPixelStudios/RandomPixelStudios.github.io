/* Scroll flight, dart game, compare slider, header. No external requests. */
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},all=function(s,r){return [].slice.call((r||document).querySelectorAll(s))},calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  var h=$("header"),hero=$(".fly,.cmp:first-child");
  function head(){h.classList.toggle("solid",!hero||scrollY>(hero.matches(".fly")?innerHeight*.8:30))}
  addEventListener("scroll",head,{passive:true});head();

  /* flight: 102 pictures as files, only the ones around the current position are unpacked */
  var fly=$(".fly");if(fly){
    var N=102,HIT=75,post=0,then=0,cv=$("canvas",fly),c=cv.getContext("2d"),t=$(".t",fly),F,B,busy,set,gen=0,want=3,cur=-1,at=0,run=0,NEAR=9;
    function load(i){var g=gen;if(F[i])return F[i];return F[i]=fetch("/assets/fly/"+set+"/"+("00"+(i+1)).slice(-3)+".avif").then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){if(g===gen){F[i].blob=b;if(i%15===0||Math.abs(i-want)<=NEAR)unpack(i)}},function(){if(g===gen)F[i]=null})}
    function unpack(i){var f=F[i],g=gen;if(!f||!f.blob||B[i]||busy[i])return;busy[i]=1;createImageBitmap(f.blob).then(function(m){busy[i]=0;if(g!==gen)return m.close();B[i]=m;go()},function(){busy[i]=0})}
    function near(f){want=f;for(var d=0;d<=NEAR;d++){if(f+d<N)unpack(f+d);if(f-d>=0)unpack(f-d)}for(var i=0;i<N;i++)if(B[i]&&i%15&&Math.abs(i-f)>NEAR+5){B[i].close();B[i]=null}}
    function best(f){for(var d=0;d<N;d++){if(B[f-d])return f-d;if(B[f+d])return f+d}return -1}
    function size(){var r=Math.min(devicePixelRatio||1,2);cv.width=cv.clientWidth*r;cv.height=cv.clientHeight*r;cur=-1;var s=cv.width/cv.height<.72?"p":"l";if(s!==set){set=s;gen++;(B||[]).forEach(function(m){if(m)m.close()});F=[];B=[];busy=[];start()}}
    function start(){load(calm?10:3);if(calm)return;var o=[],s=16,i;while(s>=1){for(i=0;i<N;i+=s)if(o.indexOf(i)<0)o.push(i);s/=2}var k=0,g=gen;function next(){if(g===gen&&k<N)load(o[k++]).then(next,next)}function all6(){for(var j=0;j<6;j++)next()}if(document.readyState==="complete")all6();else addEventListener("load",all6,{once:true})}
    function p(){var r=fly.getBoundingClientRect();return Math.max(0,Math.min(1,-r.top/(r.height-innerHeight||1)))}
    function draw(now){
      run=0;var dt=Math.min(.05,(now-then)/1000||0);then=now;var q=calm?.06:p();at+=(q-at)*(calm?1:.24);if(Math.abs(q-at)<.0006)at=q;
      /* scrolling flies the dart; after the hit the camera moves on by itself */
      var s0=Math.min(1,at/.83),goal=s0===1?N-1-HIT:0;post=goal?Math.min(goal,post+dt*75):Math.max(0,post-dt*190);
      var f=Math.round(3+s0*(HIT-3)+post);if(f!==want)near(f);var i=best(f);
      if(i>=0&&i!==cur){cur=i;var m=B[i],W=cv.width,H=cv.height,s=Math.max(W/m.width,H/m.height),w=m.width*s;c.imageSmoothingQuality="high";c.drawImage(m,(W-w)/2,(H-m.height*s)/2,w,m.height*s)}
      var o=calm?0:Math.max(0,Math.min(1,(at-.12)/.3));t.style.opacity=1-o;t.style.transform="translateY("+(-o*18)+"vh)";t.style.visibility=o===1?"hidden":"";
      if(at!==q||post!==goal)go();
    }
    function go(){if(!run)run=requestAnimationFrame(draw)}
    size();addEventListener("scroll",go,{passive:true});addEventListener("resize",function(){size();go()});go();
  }

  /* compare */
  all(".cmp").forEach(function(el){
    var r=$("input",el),used=0;function set(v){el.style.setProperty("--x",v+"%");r.value=v}
    r.addEventListener("input",function(){used=1;set(+r.value)});
    el.addEventListener("pointermove",function(e){if(e.pointerType==="mouse"||e.buttons){used=1;var b=el.getBoundingClientRect();set((e.clientX-b.left)/b.width*100)}});
    function sw(){if(used)return;var b=el.getBoundingClientRect(),q=(innerHeight-b.top)/(innerHeight+b.height);set(b.top>=0&&el===el.parentNode.firstElementChild?62:Math.max(8,Math.min(92,118-q*136)))}
    if(calm)set(55);else{addEventListener("scroll",sw,{passive:true});sw()}
    addEventListener("keydown",function(e){var b=el.getBoundingClientRect();if((e.key==="x"||e.key==="X")&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&b.top<innerHeight*.6&&b.bottom>innerHeight*.4){used=1;el.classList.add("k");set(+r.value>50?0:100)}});
  });

  /* table of contents follows the text */
  var toc=all(".toc a");if(toc.length&&"IntersectionObserver" in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)toc.forEach(function(a){a.classList.toggle("at",a.hash==="#"+e.target.id)})})},{rootMargin:"-90px 0px -70% 0px"});toc.forEach(function(a){var x=document.getElementById(a.hash.slice(1));if(x)io.observe(x)})}
})();
