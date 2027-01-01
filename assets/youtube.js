/* A video only connects to YouTube after a click on it, or if YouTube was allowed in the cookie settings. */
(function(){
  var boxes=document.querySelectorAll("[data-youtube]");if(!boxes.length)return;
  function load(b,focus){
    if(b.querySelector("iframe"))return;b._p=b.innerHTML;
    var f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+b.getAttribute("data-youtube");
    f.title=b.getAttribute("data-title")||"YouTube video";f.loading="lazy";f.allowFullscreen=true;f.allow="accelerometer; encrypted-media; gyroscope; picture-in-picture";f.referrerPolicy="strict-origin-when-cross-origin";
    b.innerHTML="";b.appendChild(f);if(focus)f.focus();
  }
  boxes.forEach(function(b){b.addEventListener("click",function(e){if(e.target.closest("[data-load]"))load(b,true)})});
  function apply(v){boxes.forEach(function(b){if(v==="all")load(b);else if(b._p&&b.querySelector("iframe"))b.innerHTML=b._p})}
  document.addEventListener("rp-consent",function(e){apply(e.detail)});
  if(window.rpConsent&&window.rpConsent.get()==="all")apply("all");
})();
