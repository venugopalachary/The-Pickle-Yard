/* The Pickle Yard — Bootstrap 5 modal/grid + jQuery + browser APIs. */
(function ($, bootstrap, B, config) {
  'use strict';
  if (!$ || !bootstrap || !B) return;
  var motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var paths = {
    'arrow-right':'<path d="M5 12h14m-6-6 6 6-6 6"/>',
    'arrow-up-right':'<path d="M7 17 17 7M7 7h10v10"/>',
    phone:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.66-3.08 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 2.08 4.12 2 2 0 0 1 4.07 2h3a2 2 0 0 1 2 1.72l.56 3.12a2 2 0 0 1-.57 2.11L7.79 10.2a16 16 0 0 0 6 6l1.25-1.27a2 2 0 0 1 2.1-.57l3.12.55A2 2 0 0 1 22 16.92Z"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',
    play:'<path d="m8 5 12 7-12 7z"/>',pause:'<path d="M9 5H6v14h3zM18 5h-3v14h3z"/>',
    lightbulb:'<path d="M9 18h6m-5 4h4M9 18c0-3-5-4.5-5-9a8 8 0 0 1 16 0c0 4.5-5 6-5 9"/>',
    instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    'map-pin':'<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    check:'<path d="m5 12 4 4L19 6"/>',coffee:'<path d="M3 7h14v7a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zm14 1h2a3 3 0 0 1 0 6h-2M5 22h14M8 2v2m4-2v2"/>'
  };
  function setIcon(el,name){$(el).attr('data-icon',name).html('<svg aria-hidden="true" viewBox="0 0 24 24">'+(paths[name]||'')+'</svg>');}
  $('[data-icon]').each(function(){setIcon(this,$(this).attr('data-icon'));});
  if(motion && 'IntersectionObserver' in window){
    $('html').addClass('js-motion');
    var observer=new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting){$(entry.target).addClass('revealed');observer.unobserve(entry.target);}});},{threshold:0.06});
    $('[data-reveal]').each(function(){observer.observe(this);});
  }
  $('#year').text(new Date().getFullYear());

  /* Load exact supplied local media; CSS fallbacks stay visible if a file is missing. */
  var mediaDir = config.mediaDirectory || 'assets/media/';
  $('[data-media]').each(function(){
    var img=this;
    img.addEventListener('load',function(){$(img).addClass('loaded');});
    img.addEventListener('error',function(){$(img).addClass('media-failed').removeClass('loaded').removeAttr('src');},{once:true});
    img.src=mediaDir+img.dataset.media;
    if(img.complete && img.naturalWidth) $(img).addClass('loaded');
  });
  var logo=new Image();
  logo.onload=function(){$('[data-logo]').attr('src',logo.src).closest('.brand').addClass('has-logo');};
  logo.onerror=function(){$('[data-logo]').attr('src',mediaDir+'favicon.png').closest('.brand').removeClass('has-logo');};
  logo.src=mediaDir+'pickle-yard-logo-clear.png';
  var video=document.getElementById('hero-video'),$videoToggle=$('#video-toggle');
  if(video){
    video.poster=mediaDir+'hero-court.jpg';
    video.src=mediaDir+'court-loop.mp4';
    video.muted=true;
    function updateVideo(){setIcon($videoToggle.find('[data-icon]'),video.paused?'play':'pause');$videoToggle.attr('aria-label',video.paused?'Play background video':'Pause background video');}
    video.addEventListener('loadeddata',function(){video.hidden=false;$videoToggle.prop('hidden',false);updateVideo();});
    video.addEventListener('play',updateVideo);video.addEventListener('pause',updateVideo);
    video.addEventListener('error',function(){video.hidden=true;$videoToggle.prop('hidden',true);});
    $videoToggle.on('click',function(){if(video.paused)video.play().catch(function(){updateVideo();});else video.pause();});
    if(motion)video.play().catch(function(){updateVideo();});else video.load();
  }

  /* Responsive menu and sticky glass navigation. */
  function menuClose(){$('#mobile-menu').prop('hidden',true);$('#menu-toggle').attr({'aria-expanded':'false','aria-label':'Open menu'});setIcon($('#menu-toggle [data-icon]'),'menu');}
  $('#menu-toggle').on('click',function(){
    var opening=$('#mobile-menu').prop('hidden');
    $('#mobile-menu').prop('hidden',!opening);$(this).attr({'aria-expanded':String(opening),'aria-label':opening?'Close menu':'Open menu'});setIcon($(this).find('[data-icon]'),opening?'x':'menu');
  });
  $('#mobile-menu a').on('click',menuClose);
  $(document).on('keydown',function(e){if(e.key==='Escape')menuClose();});
  var scrollPending=false;
  function onScroll(){
    var y=window.scrollY;$('.site-header .navbar').toggleClass('scrolled',y>40);
    if(motion){var p=Math.min(y/Math.max($('.hero').outerHeight(),1),1);$('.hero-media').css('transform','translateY('+p*11+'%) scale('+(1+p*.10)+')');}
    var section='';$('main section[id]').each(function(){if(this.getBoundingClientRect().top<160)section=this.id;});
    $('.nav-links a').removeClass('active').filter('[href="#'+section+'"]').addClass('active');scrollPending=false;
  }
  $(window).on('scroll resize',function(){if(!scrollPending){scrollPending=true;requestAnimationFrame(onScroll);}});onScroll();

  /* Booking modal with date/time/player selection, India-time validation and AJAX. */
  var modalElement=document.getElementById('booking-modal');
  var modal=bootstrap.Modal.getOrCreateInstance(modalElement);
  var state={day:'',slot:'',players:2,request:null,busy:false};
  var api=config.bookingEndpoint || '';
  var $error=$('#booking-error');
  function error(text){$error.text(text).prop('hidden',!text);}
  function renderDays(){
    var now=B.indiaNow();$('#booking-days').empty();
    for(var i=0;i<7;i++){
      var date=B.addDays(now.date,i);
      var dayLabel=i===0?'Today':new Intl.DateTimeFormat('en-IN',{timeZone:'UTC',weekday:'short'}).format(new Date(date+'T00:00:00Z'));
      $('<button/>',{type:'button',class:'chip day-chip','data-date':date,'aria-label':B.formatDay(date),'aria-pressed':String(state.day===date)})
        .append($('<small/>').text(dayLabel),$('<strong/>').text(Number(date.slice(8)))).appendTo('#booking-days');
    }
  }
  function renderTimes(){
    var now=B.indiaNow();$('#booking-times').empty();
    B.TIME_SLOTS.forEach(function(slot){
      var disabled=B.isPastSlot(state.day,slot,now);
      $('<button/>',{type:'button',class:'chip','data-slot':slot,'aria-pressed':String(state.slot===slot),disabled:disabled}).text(B.formatSlot(slot)).appendTo('#booking-times');
    });
  }
  function resetBooking(trial){
    if(state.busy)return;
    state={day:B.indiaNow().date,slot:'',players:2,request:null,busy:false};
    $('#booking-form')[0].reset();$('#free-trial').prop('checked',trial);$('#booking-result,#contact-actions').prop('hidden',true);$('#booking-form').prop('hidden',false);$('#copy-feedback').text('');error('');
    $('#booking-players .chip').attr('aria-pressed','false').filter('[data-players="2"]').attr('aria-pressed','true');
    $('#contact-note').prop('hidden',!!api);$('#submit-label').text(api?'Request this slot':'Prepare request');$('#booking-submit').prop('disabled',false);
    renderDays();renderTimes();menuClose();modal.show();
  }
  $('[data-book]').on('click',function(){resetBooking($(this).attr('data-book')==='trial');});
  $('[data-book]').attr('aria-haspopup','dialog');
  $('#booking-days').on('click','button',function(){state.day=this.dataset.date;state.slot='';$('#booking-days button').attr('aria-pressed','false');$(this).attr('aria-pressed','true');error('');renderTimes();});
  $('#booking-times').on('click','button:not(:disabled)',function(){state.slot=this.dataset.slot;$('#booking-times button').attr('aria-pressed','false');$(this).attr('aria-pressed','true');error('');});
  $('#booking-players').on('click','button',function(){state.players=Number(this.dataset.players);$('#booking-players button').attr('aria-pressed','false');$(this).attr('aria-pressed','true');});
  modalElement.addEventListener('hide.bs.modal',function(e){if(state.busy)e.preventDefault();});
  function confetti(){
    if(!motion)return;
    var c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2060;pointer-events:none';document.body.append(c);
    var ctx=c.getContext('2d');if(!ctx){c.remove();return;}c.width=innerWidth;c.height=innerHeight;
    var particles=Array.from({length:100},function(){return{x:c.width/2,y:c.height*.57,dx:(Math.random()-.5)*19,dy:-Math.random()*15-4,r:Math.random()*5+2,rot:Math.random()*7,color:['#b5f23d','#fff','#d9ff7a'][Math.floor(Math.random()*3)]};});
    var started=performance.now();function frame(t){ctx.clearRect(0,0,c.width,c.height);particles.forEach(function(p){p.dy+=.25;p.x+=p.dx;p.y+=p.dy;p.rot+=.15;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.color;ctx.fillRect(-p.r/2,-p.r/2,p.r,p.r*1.7);ctx.restore();});if(t-started<1600)requestAnimationFrame(frame);else c.remove();}requestAnimationFrame(frame);
  }
  function showResult(saved){
    var r=state.request;$('#booking-form').prop('hidden',true);$('#booking-result').prop('hidden',false);
    $('#result-title').text(saved?'Request received!':'Request prepared');
    $('#result-description').text(saved?'The request was saved. The court will call or message you on '+r.phone+' to confirm.':'Your details are ready, but have not been sent. Copy the request or call '+config.phoneDisplay+' to confirm with the court.');
    $('#result-time').text(B.formatDay(r.playDate)+' · '+B.formatSlot(r.timeSlot));$('#result-details').text(r.players+' players'+(r.freeTrial?' · Free 10 mins trial':''));
    $('#contact-actions').prop('hidden',saved);if(saved)confetti();
  }
  $('#booking-form').on('submit',function(e){
    e.preventDefault();if(state.busy)return;
    var input={name:$('#booking-name').val().trim(),phone:$('#booking-phone').val(),playDate:state.day,timeSlot:state.slot,players:state.players,freeTrial:$('#free-trial').prop('checked'),trap:$('#booking-trap').val()};
    var invalid=B.validate(input);if(invalid){error(invalid);return;}
    input.phone=B.normalizePhone(input.phone);state.request=input;error('');
    if(!api){showResult(false);return;}
    state.busy=true;$('#booking-submit').prop('disabled',true);$('#submit-label').text('Sending…');
    $.ajax({url:api,method:'POST',contentType:'application/json; charset=utf-8',dataType:'json',data:JSON.stringify(input),timeout:15000})
      .done(function(result){if(result && result.ok===true)showResult(true);else error('We could not save your request. Please call '+config.phoneDisplay+'.');})
      .fail(function(xhr){error((xhr.responseJSON && xhr.responseJSON.error) || 'We could not send your request. Please call '+config.phoneDisplay+'.');})
      .always(function(){state.busy=false;$('#booking-submit').prop('disabled',false);$('#submit-label').text('Request this slot');});
  });
  $('#copy-request').on('click',function(){
    var r=state.request;if(!r)return;
    var message=['The Pickle Yard — Booking request','Name: '+r.name,'Phone: '+r.phone,'Date: '+B.formatDay(r.playDate),'Time: '+B.formatSlot(r.timeSlot)+' IST','Players: '+r.players,'Free trial: '+(r.freeTrial?'Yes':'No')].join('\n');
    function fallback(){var t=$('<textarea/>').val(message).css({position:'fixed',opacity:0}).appendTo('#booking-result');t[0].select();var copied=false;try{copied=document.execCommand('copy');}catch(e){}t.remove();$('#copy-feedback').text(copied?'Request copied.':'Copy unavailable. Please call the court.');}
    if(navigator.clipboard && navigator.clipboard.writeText)navigator.clipboard.writeText(message).then(function(){$('#copy-feedback').text('Request copied.');}).catch(fallback);else fallback();
  });

  /* Canvas-rendered rotating sphere: 3D projection, 40 holes, pointer tilt. */
  (function renderBall(){
    var canvas=document.getElementById('pickleball');if(!canvas)return;
    var ctx;try{ctx=canvas.getContext('2d');}catch(e){return;}if(!ctx)return;
    var angle=.6,tilt=.35,targetX=0,targetY=0,visible=true,width=1,height=1;
    var holes=Array.from({length:40},function(_,i){var y=1-2*i/39,r=Math.sqrt(1-y*y),a=Math.PI*(3-Math.sqrt(5))*i;return [Math.cos(a)*r,y,Math.sin(a)*r];});
    function resize(){var rect=canvas.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);var dpr=Math.min(devicePixelRatio||1,2);canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);draw();}
    function draw(){
      ctx.clearRect(0,0,width,height);var cx=width/2,cy=height/2,R=Math.min(width,height)*.35;
      var g=ctx.createRadialGradient(cx-R*.43,cy-R*.5,R*.08,cx,cy,R*1.02);
      g.addColorStop(0,'#efffac');g.addColorStop(.35,'#c8fa57');g.addColorStop(.72,'#a8dd35');g.addColorStop(1,'#4c7710');
      ctx.shadowBlur=R*.17;ctx.shadowColor='#b5f23d77';ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
      var sy=Math.sin(angle),cyy=Math.cos(angle),sx=Math.sin(tilt),cxx=Math.cos(tilt);
      holes.forEach(function(h){
        var x=h[0]*cyy+h[2]*sy,z=-h[0]*sy+h[2]*cyy,y=h[1]*cxx-z*sx;z=h[1]*sx+z*cxx;
        if(z<=.035)return;
        var px=cx+x*R*.994,py=cy+y*R*.994;
        ctx.save();ctx.translate(px,py);ctx.rotate(Math.atan2(y,x));ctx.fillStyle='#344607';ctx.beginPath();ctx.ellipse(0,0,R*.105*Math.max(.1,z),R*.106,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#dbff8575';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();
      });
      $(canvas).closest('.ball-stage').addClass('canvas-ready');
    }
    if('ResizeObserver'in window)new ResizeObserver(resize).observe(canvas);else $(window).on('resize',resize);
    if('IntersectionObserver'in window)new IntersectionObserver(function(entries){visible=entries[0].isIntersecting;}).observe(canvas);
    if(motion){$(window).on('pointermove',function(e){targetX=(e.clientY/innerHeight-.5)*.6;targetY=(e.clientX/innerWidth-.5)*.6;});var spin=angle;function frame(){if(visible){spin+=.009;angle+=(spin+targetY-angle)*.08;tilt+=(.35+targetX-tilt)*.08;draw();}requestAnimationFrame(frame);}requestAnimationFrame(frame);}
    resize();
  })();
})(window.jQuery,window.bootstrap,window.PickleBooking,window.PICKLE_YARD_CONFIG||{});
