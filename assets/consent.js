/* Cookie settings: shows everything that processes data on this website. Only what needs consent can be switched, and it is off by default. */
(function(){
  var KEY="rp-consent",last=null;
  function get(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function set(v){try{localStorage.setItem(KEY,v)}catch(e){}document.dispatchEvent(new CustomEvent("rp-consent",{detail:v}))}
  var css=".rp-cc{position:fixed;right:20px;bottom:20px;z-index:100;width:min(520px,calc(100vw - 24px));max-height:calc(100vh - 40px);max-height:calc(100dvh - 40px);overflow:auto;padding:26px;border-radius:28px;background:#f4e8cf;color:#131110;color-scheme:light;font:16px/1.45 Archivo,system-ui,sans-serif;box-shadow:0 20px 70px rgba(0,0,0,.5)}"+
  ".rp-cc h2{margin:0 0 6px;font:900 27px/1 Archivo,system-ui,sans-serif;font-stretch:115%;letter-spacing:-.03em}.rp-cc p{margin:0 0 14px}.rp-cc a{color:inherit}.rp-cc ul{list-style:none;margin:0 0 16px;padding:0}.rp-cc li{display:grid;grid-template-columns:1fr auto;gap:2px 16px;padding:13px 0;border-top:2px solid #131110}.rp-cc li p{grid-column:1/-1;margin:0;font-size:14.5px}.rp-cc li b+span{font-weight:700;font-size:14.5px}"+
  ".rp-cc label{display:flex;gap:10px;align-items:center;font-weight:700;font-size:14.5px;cursor:pointer}.rp-cc input{appearance:none;-webkit-appearance:none;width:50px;height:28px;margin:0;border-radius:99px;background:#8d8474;position:relative;cursor:pointer;transition:background .15s}.rp-cc input::after{content:'';position:absolute;left:4px;top:4px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .15s}.rp-cc input:checked{background:#0d7d41}.rp-cc input:checked::after{left:26px}"+
  ".rp-cc .r{display:grid;grid-template-columns:1fr 1fr;gap:10px}.rp-cc button{min-height:52px;padding:8px 12px;border:0;border-radius:99px;background:#131110;color:#f4e8cf;font:700 16px Archivo,system-ui,sans-serif;cursor:pointer}.rp-cc .s{grid-column:1/-1;background:none;color:#131110;box-shadow:inset 0 0 0 2px #131110}.rp-cc :focus-visible{outline:3px solid #c62a31;outline-offset:3px}@media(max-width:600px){.rp-cc{right:12px;bottom:12px;padding:20px;border-radius:24px}}";
  function close(){var d=document.querySelector(".rp-cc");if(d)d.remove();if(last&&last.focus)last.focus();last=null}
  function show(full){
    close();if(!document.getElementById("rp-cc-css")){var s=document.createElement("style");s.id="rp-cc-css";s.textContent=css;document.head.appendChild(s)}
    var d=document.createElement("div");d.className="rp-cc";d.setAttribute("role","dialog");d.setAttribute("aria-labelledby","rp-cc-t");
    d.innerHTML='<h2 id="rp-cc-t" tabindex="-1">Cookies and data</h2><p>This is everything that processes your data here. <a href="/legal/privacy.html">Privacy policy</a></p><ul>'+
      '<li><b>GitHub Pages (hosting)</b><span>Always on</span><p>GitHub, Inc. in the USA delivers this website and logs your IP address, browser and the time of your visit. The website cannot be shown without this. We do not see these logs.</p></li>'+
      '<li><b>Your choice here</b><span>Always on</span><p>Saved only in your browser, so that you are not asked again.</p></li>'+
      '<li><b>YouTube videos</b><label><input type="checkbox" role="switch" aria-label="Allow YouTube videos"'+(get()==="all"?" checked":"")+'></label><p>Google receives your IP address, may store cookies or similar data on your device, can use them for its own tracking and may transfer data to the USA.</p></li></ul>'+
      '<div class="r"><button type="button" data-v="necessary">Only necessary</button><button type="button" data-v="all">Accept all</button><button type="button" class="s" data-v="save">Save my selection</button></div>';
    d.addEventListener("click",function(e){var b=e.target.closest("[data-v]");if(!b)return;var v=b.getAttribute("data-v");set(v==="save"?(d.querySelector("input").checked?"all":"necessary"):v);close()});
    d.addEventListener("keydown",function(e){if(e.key==="Escape")close()});
    document.body.appendChild(d);if(full)d.querySelector("h2").focus();
  }
  window.rpConsent={get:get,open:show};
  document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-cookie-settings]");if(a){e.preventDefault();close();last=a;show(true)}});
  if(!get()){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){show()});else show()}
})();
