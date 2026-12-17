/* Booking rules — no React, TypeScript, or third-party form framework. */
(function (root) {
  'use strict';
  var TIME_SLOTS = Array.from({length:17}, function (_,i) { return String(i+6).padStart(2,'0')+':00'; });
  var MAX_DAYS_AHEAD = 14;
  function indiaNow(now) {
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'
    }).formatToParts(now || new Date());
    var result = {};
    parts.forEach(function (part) { result[part.type] = part.value; });
    return {date:result.year+'-'+result.month+'-'+result.day,hour:Number(result.hour)};
  }
  function addDays(date, days) {
    var d = new Date(date+'T00:00:00Z');
    d.setUTCDate(d.getUTCDate()+days);
    return d.toISOString().slice(0,10);
  }
  function formatDay(date, short) {
    var style = short ? 'short' : 'long';
    return new Intl.DateTimeFormat('en-IN',{timeZone:'UTC',weekday:style,day:'numeric',month:style}).format(new Date(date+'T00:00:00Z'));
  }
  function formatSlot(slot) {
    var h = Number(slot.slice(0,2));
    return (h%12 || 12)+':00 '+(h>=12?'PM':'AM');
  }
  function normalizePhone(raw) {
    var phone = String(raw || '').replace(/\D/g,'');
    if (phone.length===12 && phone.slice(0,2)==='91') phone=phone.slice(2);
    if (phone.length===11 && phone[0]==='0') phone=phone.slice(1);
    return /^[6-9]\d{9}$/.test(phone)?phone:null;
  }
  function isDateValid(date,today) {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
    var d=new Date(date+'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10)===date && date>=today && date<=addDays(today,MAX_DAYS_AHEAD);
  }
  function isPastSlot(date,slot,now) {return date===now.date && Number(slot.slice(0,2))<=now.hour;}
  function validate(input,now) {
    now=now||indiaNow();
    if(!isDateValid(input.playDate,now.date))return 'Pick a day in the next two weeks.';
    if(TIME_SLOTS.indexOf(input.timeSlot)===-1)return 'Pick a time to play.';
    if(isPastSlot(input.playDate,input.timeSlot,now))return 'That time has already passed. Pick another time.';
    if(input.name.trim().length<2 || input.name.trim().length>80)return 'Please enter your name (2–80 characters).';
    if(!normalizePhone(input.phone))return 'Enter a valid 10-digit Indian mobile number.';
    if([2,3,4].indexOf(input.players)===-1)return 'Choose 2, 3 or 4 players.';
    return '';
  }
  var rules={TIME_SLOTS:TIME_SLOTS,MAX_DAYS_AHEAD:MAX_DAYS_AHEAD,indiaNow:indiaNow,addDays:addDays,formatDay:formatDay,formatSlot:formatSlot,normalizePhone:normalizePhone,isDateValid:isDateValid,isPastSlot:isPastSlot,validate:validate};
  if(typeof module!=='undefined'&&module.exports)module.exports=rules; else root.PickleBooking=rules;
})(typeof window!=='undefined'?window:globalThis);
