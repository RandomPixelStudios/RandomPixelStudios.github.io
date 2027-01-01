/* Mobile menu and the projects dropdown. */
(function(){
  var h=document.querySelector("header"),b=h&&h.querySelector(".menu");if(!b)return;
  var d=h.querySelector(".dd"),db=d.querySelector("button");
  function set(o){h.classList.toggle("open",o);b.setAttribute("aria-expanded",o?"true":"false")}
  function drop(o){d.classList.toggle("open",o);db.setAttribute("aria-expanded",o?"true":"false")}
  b.addEventListener("click",function(){set(!h.classList.contains("open"))});
  db.addEventListener("click",function(){drop(!d.classList.contains("open"))});
  h.querySelectorAll("nav a").forEach(function(a){a.addEventListener("click",function(){set(false);drop(false)})});
  document.addEventListener("click",function(e){if(!d.contains(e.target))drop(false)});
  d.addEventListener("focusout",function(e){if(e.relatedTarget&&!d.contains(e.relatedTarget))drop(false)});
  document.addEventListener("keydown",function(e){if(e.key!=="Escape")return;set(false);if(d.classList.contains("open")){drop(false);db.focus()}});
})();
