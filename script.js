/* SPORTIFY — Vanilla JavaScript application */
(() => {
  "use strict";
  const STORAGE_KEY = "sportify_v1_data";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const rupiah = value => new Intl.NumberFormat("id-ID", {style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(value)||0);
  const dateID = value => value ? new Intl.DateTimeFormat("id-ID",{day:"2-digit",month:"short",year:"numeric"}).format(new Date(value+"T00:00:00")) : "-";
  const dateTimeID = value => value ? new Intl.DateTimeFormat("id-ID",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(value)) : "-";
  const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
  const timeToMinutes = time => { const [h,m]=time.split(":").map(Number); return h*60+m; };
  const minutesToTime = mins => `${String(Math.floor(mins/60)).padStart(2,"0")}:${String(mins%60).padStart(2,"0")}`;
  const uid = prefix => `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;

  const defaultCourts = [
    {id:"FUT-01",name:"Arena Futsal Pro",sport:"Futsal",description:"Lapangan futsal indoor dengan permukaan sintetis berkualitas.",facilities:["Rumput sintetis","Ruang ganti","Parkir"],price:150000,open:"08:00",close:"23:00"},
    {id:"FUT-02",name:"Urban Soccer Court",sport:"Futsal",description:"Lapangan nyaman untuk latihan dan pertandingan persahabatan.",facilities:["Rumput sintetis","Toilet","Mushola"],price:125000,open:"08:00",close:"22:00"},
    {id:"FUT-03",name:"Victory Futsal",sport:"Futsal",description:"Fasilitas lapangan dengan pencahayaan untuk bermain malam.",facilities:["Lampu LED","Parkir","Kantin"],price:100000,open:"09:00",close:"22:00"},
    {id:"BAD-01",name:"Smash Badminton Hall",sport:"Badminton",description:"Court indoor dengan lantai vinyl dan pencahayaan merata.",facilities:["Lantai vinyl","Tribun","Parkir"],price:75000,open:"07:00",close:"22:00"},
    {id:"BAD-02",name:"Shuttle Arena",sport:"Badminton",description:"Lapangan badminton untuk latihan rutin maupun rekreasi.",facilities:["Lantai karpet","Toilet","Kantin"],price:65000,open:"07:00",close:"21:00"},
    {id:"BAD-03",name:"Champion Court",sport:"Badminton",description:"Lapangan nyaman dengan area tunggu yang luas.",facilities:["Lantai vinyl","Ruang tunggu","Parkir"],price:85000,open:"08:00",close:"22:00"}
  ];
  const seed = () => ({courts:defaultCourts,bookings:[],payments:[],activities:[{id:uid("ACT"),type:"system",bookingId:"-",description:"SPORTIFY siap digunakan. Data demo berhasil dimuat.",createdAt:new Date().toISOString()}]});
  let data;

  function loadData(){
    try{
      const raw=localStorage.getItem(STORAGE_KEY);
      if(!raw){data=seed();saveData();return;}
      const parsed=JSON.parse(raw);
      if(!parsed || !Array.isArray(parsed.courts)||!Array.isArray(parsed.bookings)||!Array.isArray(parsed.payments)||!Array.isArray(parsed.activities)) throw new Error("Struktur data tidak sesuai");
      data=parsed;
    }catch(error){console.warn("Data SPORTIFY tidak dapat dibaca, memulihkan data demo.",error);data=seed();saveData();toast("Data lokal tidak valid. Data demo dipulihkan.","error");}
  }
  function saveData(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));}catch(e){toast("Penyimpanan browser gagal. Periksa kapasitas LocalStorage.","error");}}
  function activity(description,bookingId="-"){data.activities.unshift({id:uid("ACT"),type:"activity",bookingId,description,createdAt:new Date().toISOString()});data.activities=data.activities.slice(0,100);}
  function toast(message,type="success"){const el=document.createElement("div");el.className=`toast ${type}`;el.textContent=message;$("#toastRegion").append(el);setTimeout(()=>el.remove(),3200);}
  function courtById(id){return data.courts.find(c=>c.id===id);}
  function bookingById(id){return data.bookings.find(b=>b.id===id);}
  function paymentByBooking(id){return data.payments.find(p=>p.bookingId===id);}
  function bookingStatus(b){
    if(b.status==="Dibatalkan")return b.status;
    if(new Date(`${b.date}T${b.end}:00`)<=new Date() && b.status==="Dikonfirmasi"){b.status="Selesai";const p=paymentByBooking(b.id);if(p&&p.status==="Lunas")p.status="Lunas";}
    return b.status;
  }
  function statusClass(status){return ({"Menunggu Pembayaran":"pending","Dikonfirmasi":"confirmed","Selesai":"done","Dibatalkan":"cancelled","Lunas":"paid","Belum Dibayar":"unpaid"}[status]||"paycancel");}
  function badge(status){return `<span class="status ${statusClass(status)}">${escapeHTML(status)}</span>`;}
  function escapeHTML(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function setPage(name){
    const target=$(`#page-${name}`);if(!target)return;
    $$(".page").forEach(p=>p.classList.remove("active"));target.classList.add("active");
    $$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===name));
    const label=({dashboard:"Dashboard",courts:"Lapangan",booking:"Booking Lapangan",schedule:"Jadwal Lapangan",bookings:"Daftar Booking",transactions:"Transaksi",statistics:"Statistik",settings:"Pengaturan"})[name];
    $("#pageTitle").textContent=label||"Dashboard";$("#sidebar").classList.remove("open");
    renderAll();
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function renderAll(){renderDashboard();renderCourts();renderSchedule();renderBookings();renderTransactions();renderStatistics();populateScheduleCourts();}
  function renderDashboard(){
    data.bookings.forEach(bookingStatus);
    const all=data.bookings, active=all.filter(b=>["Menunggu Pembayaran","Dikonfirmasi"].includes(b.status)),pending=all.filter(b=>b.status==="Menunggu Pembayaran");
    const revenue=all.filter(b=>b.status!=="Dibatalkan"&&paymentByBooking(b.id)?.status==="Lunas").reduce((s,b)=>s+b.total,0);
    $("#statTotal").textContent=all.length;$("#statActive").textContent=active.length;$("#statPending").textContent=pending.length;$("#statRevenue").textContent=rupiah(revenue);
    const recent=[...all].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,5);
    $("#recentBookings").innerHTML=recent.length?recent.map(b=>`<tr><td class="id-text">${escapeHTML(b.id)}</td><td class="person-cell"><b>${escapeHTML(b.name)}</b><small>${escapeHTML(b.phone)}</small></td><td>${escapeHTML(courtById(b.courtId)?.name||"-")}</td><td>${dateID(b.date)} · ${b.start}–${b.end}</td><td><b>${rupiah(b.total)}</b></td><td>${badge(bookingStatus(b))}</td></tr>`).join(""):`<tr><td colspan="6"><div class="empty-state"><b>Belum ada booking</b>Booking terbaru akan muncul di sini.</div></td></tr>`;
    const done=all.filter(b=>bookingStatus(b)==="Selesai").length,cancel=all.filter(b=>b.status==="Dibatalkan").length;
    const vals=[active.length,done,cancel],max=Math.max(1,...vals);
    $("#bookingChart").innerHTML=all.length?vals.map((v,i)=>`<div class="bar ${["active-bar","done-bar","cancel-bar"][i]}" style="height:${Math.max(8,v/max*125)}px"><span>${v}</span><small>${["Aktif","Selesai","Batal"][i]}</small></div>`).join(""):`<div class="empty-chart">Belum ada data booking untuk ditampilkan.</div>`;
    saveData();
  }
  function renderCourts(){
    const kind=$(".filter-tab.selected")?.dataset.kind||"all",max=$("#priceFilter")?.value||"all";
    const list=data.courts.filter(c=>(kind==="all"||c.sport===kind)&&(max==="all"||c.price<=Number(max)));
    $("#courtGrid").innerHTML=list.length?list.map(c=>`<article class="court-card"><div class="court-visual ${c.sport==="Badminton"?"badminton":""}"><span class="court-kind">${c.sport}</span><span class="court-symbol">${c.sport==="Futsal"?"⚽":"🏸"}</span></div><div class="court-body"><h3>${escapeHTML(c.name)}</h3><p>${escapeHTML(c.description)}</p><div class="facility-list">${c.facilities.map(f=>`<span>${escapeHTML(f)}</span>`).join("")}</div><div class="court-foot"><div class="court-price"><strong>${rupiah(c.price)}</strong><small>per jam · ${c.open}–${c.close}</small></div><button data-book-court="${c.id}">Booking →</button></div></div></article>`).join(""):`<div class="panel empty-state">Tidak ada lapangan yang sesuai filter.</div>`;
  }
  function populateCourtOptions(){
    const sport=$("#sportType").value,select=$("#courtId"),previous=select.value;
    const list=data.courts.filter(c=>!sport||c.sport===sport);
    select.innerHTML=`<option value="">Pilih lapangan</option>`+list.map(c=>`<option value="${c.id}">${escapeHTML(c.name)} — ${rupiah(c.price)}/jam</option>`).join("");
    select.disabled=!sport; if(list.some(c=>c.id===previous))select.value=previous;
    updatePrice();
  }
  function fillStartTimes(){
    const select=$("#startTime"),old=select.value;
    select.innerHTML='<option value="">Pilih jam mulai</option>';
    for(let h=7;h<=22;h++)for(const m of [0,30]){if(h===22&&m===30)continue;const t=minutesToTime(h*60+m);select.insertAdjacentHTML("beforeend",`<option value="${t}">${t}</option>`);}
    if(old)select.value=old;
  }
  function calculatePrice(){const c=courtById($("#courtId").value),duration=Number($("#duration").value||0),subtotal=c?c.price*duration:0;return {court:c,duration,subtotal,total:subtotal};}
  function updatePrice(){
    const {court,duration,subtotal,total}=calculatePrice();
    $("#priceHourly").textContent=rupiah(court?.price||0);$("#priceDuration").textContent=`${duration} jam`;
    $("#priceSubtotal").textContent=rupiah(subtotal);$("#priceTotal").textContent=rupiah(total);$("#priceGrand").textContent=rupiah(total);
    const start=$("#startTime").value;$("#endTime").value=start?minutesToTime(timeToMinutes(start)+duration*60):"";
  }
  function validateBooking(form){
    const name=$("#customerName").value.trim(),phone=$("#customerPhone").value.replace(/[\s-]/g,""),email=$("#customerEmail").value.trim();
    const sport=$("#sportType").value,court=courtById($("#courtId").value),date=$("#bookingDate").value,start=$("#startTime").value,duration=Number($("#duration").value),end=start?minutesToTime(timeToMinutes(start)+duration*60):"";
    if(!name||name.length<2)return "Nama pemesan wajib diisi (minimal 2 karakter).";
    if(!/^(\+?62|0)8[1-9][0-9]{7,11}$/.test(phone))return "Nomor WhatsApp tidak valid. Gunakan format 08xxxxxxxxxx atau +628xxxxxxxxxx.";
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return "Format email tidak valid.";
    if(!sport||!court||court.sport!==sport)return "Pilih jenis olahraga dan lapangan yang valid.";
    if(!date||date<today())return "Tanggal booking tidak boleh kosong atau berada di masa lalu.";
    if(!start)return "Pilih jam mulai.";
    const startM=timeToMinutes(start),endM=timeToMinutes(end),open=timeToMinutes(court.open),close=timeToMinutes(court.close);
    if(startM<open||endM>close||endM<=startM)return `Jam booking harus berada dalam operasional ${court.open}–${court.close}.`;
    if(duration<1||duration>4)return "Durasi booking harus antara 1–4 jam.";
    if(date===today()&&startM<=new Date().getHours()*60+new Date().getMinutes())return "Jam mulai harus lebih dari waktu sekarang.";
    if(checkScheduleConflict(court.id,date,start,end))return "Jadwal tersebut bertabrakan dengan booking lain. Silakan pilih jam berbeda.";
    return "";
  }
  function checkScheduleConflict(courtId,date,start,end,ignoreId=null){
    const newStart=timeToMinutes(start),newEnd=timeToMinutes(end);
    return data.bookings.some(b=>b.id!==ignoreId&&b.courtId===courtId&&b.date===date&&b.status!=="Dibatalkan"&&timeToMinutes(b.start)<newEnd&&timeToMinutes(b.end)>newStart);
  }
  function createBooking(){
    const error=validateBooking();if(error){toast(error,"error");return;}
    const {court,duration,total}=calculatePrice(),id=uid("SPT");
    const booking={id,name:$("#customerName").value.trim(),phone:$("#customerPhone").value.replace(/[\s-]/g,""),email:$("#customerEmail").value.trim(),sport:court.sport,courtId:court.id,date:$("#bookingDate").value,start:$("#startTime").value,end:$("#endTime").value,duration,total,note:$("#bookingNote").value.trim(),status:"Menunggu Pembayaran",createdAt:new Date().toISOString()};
    data.bookings.push(booking);data.payments.push({id:uid("PAY"),bookingId:id,amount:total,status:"Belum Dibayar",createdAt:new Date().toISOString(),paidAt:null});
    activity(`Booking baru dibuat oleh ${booking.name}.`,id);saveData();$("#bookingForm").reset();$("#courtId").disabled=true;$("#courtId").innerHTML='<option value="">Pilih jenis olahraga dahulu</option>';$("#bookingDate").min=today();updatePrice();renderAll();showBookingSuccess(booking);
  }
  function showBookingSuccess(b){
    openModal(`<div class="receipt-head"><div class="receipt-logo">SPORT<span>IFY</span></div><p class="muted">Booking berhasil dibuat</p></div><h2>Booking berhasil!</h2><p class="modal-sub">Simpan nomor booking ini untuk melihat detail pemesanan.</p><div class="detail-grid"><div class="detail-item"><small>ID BOOKING</small><b>${escapeHTML(b.id)}</b></div><div class="detail-item"><small>STATUS</small>${badge(b.status)}</div><div class="detail-item"><small>LAPANGAN</small><b>${escapeHTML(courtById(b.courtId).name)}</b></div><div class="detail-item"><small>JADWAL</small><b>${dateID(b.date)} · ${b.start}–${b.end}</b></div></div><div class="receipt-total">${rupiah(b.total)}</div><p class="modal-sub" style="text-align:center">Total tagihan · Menunggu pembayaran</p><div class="modal-actions"><button class="btn btn-light" data-modal-close>Tutup</button><button class="btn btn-primary" data-view-booking="${b.id}">Lihat Detail</button></div>`);
  }
  function cancelBooking(id){
    const b=bookingById(id);if(!b)return;
    if(b.status==="Dibatalkan"||b.status==="Selesai"||new Date(`${b.date}T${b.start}:00`)<=new Date()){toast("Booking ini tidak dapat dibatalkan.","error");return;}
    openModal(`<h2>Batalkan booking?</h2><p class="modal-sub">Booking <b>${escapeHTML(b.id)}</b> akan dibatalkan. Slot lapangan akan tersedia kembali. Pembayaran simulasi yang belum lunas akan ditandai dibatalkan. Tindakan ini tidak dapat diurungkan.</p><div class="detail-grid"><div class="detail-item"><small>PEMESAN</small><b>${escapeHTML(b.name)}</b></div><div class="detail-item"><small>TOTAL</small><b>${rupiah(b.total)}</b></div></div><div class="modal-actions"><button class="btn btn-light" data-modal-close>Kembali</button><button class="btn btn-danger" data-confirm-cancel="${b.id}">Ya, Batalkan</button></div>`);
  }
  function confirmCancel(id){
    const b=bookingById(id);if(!b||b.status==="Dibatalkan"||b.status==="Selesai")return;
    b.status="Dibatalkan";const p=paymentByBooking(id);if(p&&p.status!=="Lunas")p.status="Dibatalkan";
    activity(`Booking ${id} dibatalkan.`,id);saveData();closeModal();renderAll();toast("Booking berhasil dibatalkan.");
  }
  function simulatePayment(id){
    const b=bookingById(id),p=paymentByBooking(id);if(!b||!p)return;
    if(b.status==="Dibatalkan"||b.status==="Selesai"||p.status==="Lunas"||p.status==="Dibatalkan"){toast("Pembayaran tidak dapat diproses untuk booking ini.","error");return;}
    openModal(`<h2>Simulasi pembayaran</h2><p class="modal-sub">Ini hanya simulasi untuk keperluan demonstrasi. Tidak ada uang sungguhan yang ditransfer.</p><div class="detail-grid"><div class="detail-item"><small>ID BOOKING</small><b>${escapeHTML(id)}</b></div><div class="detail-item"><small>PEMESAN</small><b>${escapeHTML(b.name)}</b></div><div class="detail-item"><small>TAGIHAN</small><b>${rupiah(p.amount)}</b></div><div class="detail-item"><small>STATUS SAAT INI</small>${badge(p.status)}</div></div><div class="modal-actions"><button class="btn btn-light" data-modal-close>Batal</button><button class="btn btn-primary" data-confirm-payment="${id}">Tandai sebagai Lunas</button></div>`);
  }
  function confirmPayment(id){
    const b=bookingById(id),p=paymentByBooking(id);if(!b||!p||p.status==="Lunas"||p.status==="Dibatalkan"||b.status!=="Menunggu Pembayaran"){toast("Status pembayaran sudah berubah atau tidak valid.","error");closeModal();return;}
    p.status="Lunas";p.paidAt=new Date().toISOString();b.status="Dikonfirmasi";activity(`Pembayaran booking ${id} disimulasikan lunas.`,id);saveData();closeModal();renderAll();toast("Simulasi pembayaran berhasil. Status menjadi lunas.");
  }
  function renderBookings(){
    const q=($("#searchBooking")?.value||"").toLowerCase(),date=$("#filterDate")?.value||"",sport=$("#filterSport")?.value||"all",status=$("#filterStatus")?.value||"all",pay=$("#filterPayment")?.value||"all";
    const list=[...data.bookings].filter(b=>(!q||b.id.toLowerCase().includes(q)||b.name.toLowerCase().includes(q))&&(!date||b.date===date)&&(sport==="all"||b.sport===sport)&&(status==="all"||bookingStatus(b)===status)&&(pay==="all"||paymentByBooking(b.id)?.status===pay)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    $("#bookingRows").innerHTML=list.length?list.map(b=>`<tr><td class="id-text">${escapeHTML(b.id)}</td><td class="person-cell"><b>${escapeHTML(b.name)}</b><small>${escapeHTML(b.phone)}</small></td><td>${escapeHTML(courtById(b.courtId)?.name||"-")}<small style="display:block;color:#9aa4b2">${b.sport}</small></td><td>${dateID(b.date)}<small style="display:block;color:#9aa4b2">${b.start}–${b.end}</small></td><td><b>${rupiah(b.total)}</b></td><td>${badge(bookingStatus(b))}<div style="margin-top:4px">${badge(paymentByBooking(b.id)?.status||"Belum Dibayar")}</div></td><td><button class="action-btn primary" data-view-booking="${b.id}">Detail</button>${b.status!=="Dibatalkan"&&b.status!=="Selesai"?`<button class="action-btn danger" data-cancel-booking="${b.id}">Batal</button>`:""}</td></tr>`).join(""):`<tr><td colspan="7"><div class="empty-state"><b>Tidak ada data booking</b>Coba ubah kata kunci atau filter.</div></td></tr>`;
    $("#bookingCount").textContent=`Menampilkan ${list.length} dari ${data.bookings.length} booking`;
  }
  function renderTransactions(){
    const list=[...data.payments].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    $("#transactionCount").textContent=list.length;$("#paidCount").textContent=list.filter(p=>p.status==="Lunas").length;$("#unpaidCount").textContent=list.filter(p=>p.status==="Belum Dibayar").length;$("#paidValue").textContent=rupiah(list.filter(p=>p.status==="Lunas").reduce((s,p)=>s+p.amount,0));
    $("#transactionRows").innerHTML=list.length?list.map(p=>{const b=bookingById(p.bookingId);return `<tr><td class="id-text">${escapeHTML(p.id)}</td><td>${escapeHTML(p.bookingId)}</td><td>${escapeHTML(b?.name||"-")}</td><td>${dateID(b?.date)}</td><td><b>${rupiah(p.amount)}</b></td><td>${badge(p.status)}</td><td>${p.status==="Belum Dibayar"&&b?.status==="Menunggu Pembayaran"?`<button class="action-btn primary" data-pay="${b.id}">Simulasi bayar</button>`:`<button class="action-btn" data-receipt="${p.bookingId}">Bukti</button>`}</td></tr>`}).join(""):`<tr><td colspan="7"><div class="empty-state"><b>Belum ada transaksi</b>Transaksi akan tercatat setelah booking dibuat.</div></td></tr>`;
  }
  function renderStatistics(){
    const fut=data.bookings.filter(b=>b.sport==="Futsal").length,bad=data.bookings.filter(b=>b.sport==="Badminton").length,rev=data.payments.filter(p=>p.status==="Lunas").reduce((s,p)=>s+p.amount,0);
    $("#analyticsTotal").textContent=data.bookings.length;$("#analyticsFutsal").textContent=fut;$("#analyticsBadminton").textContent=bad;$("#analyticsRevenue").textContent=rupiah(rev);
    const max=Math.max(1,fut,bad);$("#sportChart").innerHTML=`<div class="sport-bar-wrap"><div class="sport-bar futsal" style="height:${Math.max(8,fut/max*120)}px">${fut}</div><small>Futsal</small></div><div class="sport-bar-wrap"><div class="sport-bar badminton" style="height:${Math.max(8,bad/max*120)}px">${bad}</div><small>Badminton</small></div>`;
    $("#activityList").innerHTML=data.activities.length?data.activities.slice(0,12).map(a=>`<div class="activity-item"><i class="activity-bullet"></i><div><b>${escapeHTML(a.description)}</b><small>${dateTimeID(a.createdAt)} · ${escapeHTML(a.bookingId)}</small></div></div>`).join(""):`<div class="empty-state">Belum ada aktivitas.</div>`;
  }
  function populateScheduleCourts(){const s=$("#scheduleCourt");if(!s)return;const old=s.value||"all";s.innerHTML='<option value="all">Semua lapangan</option>'+data.courts.map(c=>`<option value="${c.id}">${escapeHTML(c.name)}</option>`).join("");s.value=[...s.options].some(o=>o.value===old)?old:"all";}
  function renderSchedule(){
    if(!$("#scheduleGrid"))return;
    const date=$("#scheduleDate").value||today(),filter=$("#scheduleCourt").value||"all";
    const list=data.courts.filter(c=>filter==="all"||c.id===filter);
    $("#scheduleGrid").innerHTML=list.map(c=>{
      const start=timeToMinutes(c.open),end=timeToMinutes(c.close),slots=[];
      for(let t=start;t<end;t+=60){const a=minutesToTime(t),z=minutesToTime(Math.min(t+60,end)),occupied=data.bookings.some(b=>b.courtId===c.id&&b.date===date&&b.status!=="Dibatalkan"&&timeToMinutes(b.start)<timeToMinutes(z)&&timeToMinutes(b.end)>timeToMinutes(a));slots.push(`<span class="slot ${occupied?"booked":""}" title="${occupied?"Sudah terbooking":"Tersedia"}">${a}–${z}</span>`);}
      return `<div class="schedule-row"><div class="schedule-court"><b>${escapeHTML(c.name)}</b><small>${c.open}–${c.close}</small></div><div class="slots">${slots.join("")}</div></div>`;
    }).join("")||'<div class="empty-state">Tidak ada lapangan.</div>';
  }
  function openModal(html){$("#modalContent").innerHTML=html;$("#modalBackdrop").classList.add("show");$("#modalBackdrop").setAttribute("aria-hidden","false");}
  function closeModal(){$("#modalBackdrop").classList.remove("show");$("#modalBackdrop").setAttribute("aria-hidden","true");$("#modalContent").textContent="";}
  function showDetail(id){
    const b=bookingById(id);if(!b)return;const c=courtById(b.courtId),p=paymentByBooking(id);
    openModal(`<h2>Detail Booking</h2><p class="modal-sub">Informasi lengkap pemesanan dan status transaksi.</p><div class="detail-grid"><div class="detail-item"><small>ID BOOKING</small><b>${escapeHTML(b.id)}</b></div><div class="detail-item"><small>PEMESAN</small><b>${escapeHTML(b.name)}</b></div><div class="detail-item"><small>WHATSAPP</small><b>${escapeHTML(b.phone)}</b></div><div class="detail-item"><small>EMAIL</small><b>${escapeHTML(b.email||"-")}</b></div><div class="detail-item"><small>OLAHRAGA</small><b>${b.sport}</b></div><div class="detail-item"><small>LAPANGAN</small><b>${escapeHTML(c?.name||"-")}</b></div><div class="detail-item"><small>TANGGAL</small><b>${dateID(b.date)}</b></div><div class="detail-item"><small>WAKTU</small><b>${b.start}–${b.end} (${b.duration} jam)</b></div><div class="detail-item"><small>STATUS BOOKING</small>${badge(bookingStatus(b))}</div><div class="detail-item"><small>STATUS PEMBAYARAN</small>${badge(p?.status||"-")}</div><div class="detail-item"><small>TOTAL BIAYA</small><b>${rupiah(b.total)}</b></div><div class="detail-item"><small>DIBUAT</small><b>${dateTimeID(b.createdAt)}</b></div></div>${b.note?`<p class="modal-sub" style="margin:14px 0 0">Catatan: ${escapeHTML(b.note)}</p>`:""}<div class="modal-actions"><button class="btn btn-light" data-modal-close>Tutup</button><button class="btn btn-primary" data-receipt="${b.id}">Lihat Bukti</button>${b.status==="Menunggu Pembayaran"?`<button class="btn btn-primary" data-pay="${b.id}">Simulasi Bayar</button>`:""}</div>`);
  }
  function showReceipt(id){
    const b=bookingById(id),p=paymentByBooking(id);if(!b)return;
    openModal(`<div class="receipt-head"><div class="receipt-logo">SPORT<span>IFY</span></div><p class="muted">BUKTI PEMESANAN LAPANGAN</p></div><div class="detail-grid"><div class="detail-item"><small>NOMOR BOOKING</small><b>${escapeHTML(b.id)}</b></div><div class="detail-item"><small>STATUS BOOKING</small>${badge(b.status)}</div><div class="detail-item"><small>NAMA PEMESAN</small><b>${escapeHTML(b.name)}</b></div><div class="detail-item"><small>WHATSAPP</small><b>${escapeHTML(b.phone)}</b></div><div class="detail-item"><small>LAPANGAN</small><b>${escapeHTML(courtById(b.courtId)?.name||"-")}</b></div><div class="detail-item"><small>JADWAL</small><b>${dateID(b.date)} · ${b.start}–${b.end}</b></div><div class="detail-item"><small>PEMBAYARAN</small>${badge(p?.status||"-")}</div><div class="detail-item"><small>WAKTU TRANSAKSI</small><b>${dateTimeID(p?.paidAt||p?.createdAt)}</b></div></div><div class="receipt-total">${rupiah(b.total)}</div><p class="modal-sub" style="text-align:center">Total biaya pemesanan</p><div class="modal-actions"><button class="btn btn-light" data-modal-close>Tutup</button><button class="btn btn-primary" data-print-receipt="${id}">Cetak Bukti</button></div>`);
  }
  function printReceipt(id){
    const b=bookingById(id),p=paymentByBooking(id);if(!b)return;
    const w=window.open("","_blank","width=700,height=750");if(!w){toast("Popup diblokir browser. Izinkan popup untuk mencetak bukti.","error");return;}
    w.document.write(`<!doctype html><html><head><title>Bukti ${escapeHTML(id)}</title><style>body{font:14px Arial;padding:35px;color:#17243a;max-width:600px;margin:auto}h1{letter-spacing:2px}small{color:#718096}.row{display:flex;justify-content:space-between;border-bottom:1px solid #ddd;padding:12px 0}.total{text-align:center;font-size:24px;font-weight:bold;margin:28px}</style></head><body><h1>SPORTIFY</h1><small>BUKTI PEMESANAN LAPANGAN</small><hr><div class="row"><span>ID Booking</span><b>${escapeHTML(b.id)}</b></div><div class="row"><span>Nama</span><b>${escapeHTML(b.name)}</b></div><div class="row"><span>Lapangan</span><b>${escapeHTML(courtById(b.courtId)?.name||"-")}</b></div><div class="row"><span>Jadwal</span><b>${dateID(b.date)} · ${b.start}–${b.end}</b></div><div class="row"><span>Status booking</span><b>${escapeHTML(b.status)}</b></div><div class="row"><span>Status pembayaran</span><b>${escapeHTML(p?.status||"-")}</b></div><div class="total">${rupiah(b.total)}</div><small>Dokumen ini merupakan bukti dari aplikasi simulasi SPORTIFY.</small><script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close();
  }
  function bindEvents(){
    document.addEventListener("click",e=>{
      const page=e.target.closest("[data-page]");if(page){setPage(page.dataset.page);return;}
      const book=e.target.closest("[data-book-court]");if(book){const c=courtById(book.dataset.bookCourt);setPage("booking");$("#sportType").value=c.sport;populateCourtOptions();$("#courtId").value=c.id;updatePrice();return;}
      const view=e.target.closest("[data-view-booking]");if(view){showDetail(view.dataset.viewBooking);return;}
      const cancel=e.target.closest("[data-cancel-booking]");if(cancel){cancelBooking(cancel.dataset.cancelBooking);return;}
      const pay=e.target.closest("[data-pay]");if(pay){simulatePayment(pay.dataset.pay);return;}
      const receipt=e.target.closest("[data-receipt]");if(receipt){showReceipt(receipt.dataset.receipt);return;}
      const confirmCancel=e.target.closest("[data-confirm-cancel]");if(confirmCancel){confirmCancelBooking(confirmCancel.dataset.confirmCancel);return;}
      const confirmPay=e.target.closest("[data-confirm-payment]");if(confirmPay){confirmPayment(confirmPay.dataset.confirmPayment);return;}
      const print=e.target.closest("[data-print-receipt]");if(print){printReceipt(print.dataset.printReceipt);return;}
      if(e.target.closest("[data-modal-close]"))closeModal();
    });
    $("#mobileMenu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
    $("#topCreate").addEventListener("click",()=>setPage("booking"));
    $("#modalClose").addEventListener("click",closeModal);
    $("#modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")closeModal();});
    $("#sportType").addEventListener("change",populateCourtOptions);
    ["courtId","duration","startTime"].forEach(id=>$("#"+id).addEventListener("change",updatePrice));
    $("#bookingDate").addEventListener("change",()=>{if($("#bookingDate").value===today()&&$("#startTime").value&&timeToMinutes($("#startTime").value)<=new Date().getHours()*60+new Date().getMinutes())$("#startTime").value="";});
    $("#bookingForm").addEventListener("submit",e=>{e.preventDefault();createBooking();});
    $("#bookingForm").addEventListener("reset",()=>setTimeout(()=>{populateCourtOptions();updatePrice();},0));
    $$("#courtTabs .filter-tab").forEach(btn=>btn.addEventListener("click",()=>{$$("#courtTabs .filter-tab").forEach(b=>b.classList.remove("selected"));btn.classList.add("selected");renderCourts();}));
    $("#priceFilter").addEventListener("change",renderCourts);
    ["scheduleDate","scheduleCourt"].forEach(id=>$("#"+id).addEventListener("change",renderSchedule));
    ["searchBooking","filterDate","filterSport","filterStatus","filterPayment"].forEach(id=>$("#"+id).addEventListener(id==="searchBooking"?"input":"change",renderBookings));
    $("#resetDemo").addEventListener("click",()=>openModal(`<h2>Pulihkan data demo?</h2><p class="modal-sub">Seluruh booking dan transaksi saat ini akan diganti dengan data awal kosong.</p><div class="modal-actions"><button class="btn btn-light" data-modal-close>Batal</button><button class="btn btn-primary" id="confirmResetDemo">Pulihkan</button></div>`));
    $("#clearAll").addEventListener("click",()=>openModal(`<h2>Hapus seluruh data?</h2><p class="modal-sub">Semua booking, pembayaran, dan aktivitas akan dihapus dari browser ini. Data lapangan demo akan tetap tersedia.</p><div class="modal-actions"><button class="btn btn-light" data-modal-close>Batal</button><button class="btn btn-danger" id="confirmClearAll">Hapus permanen</button></div>`));
    $("#modalContent").addEventListener("click",e=>{
      if(e.target.id==="confirmResetDemo"){data=seed();saveData();closeModal();renderAll();toast("Data demo berhasil dipulihkan.");}
      if(e.target.id==="confirmClearAll"){data={courts:defaultCourts,bookings:[],payments:[],activities:[]};activity("Seluruh data booking dan transaksi dihapus.");saveData();closeModal();renderAll();toast("Seluruh data berhasil dihapus.");}
    });
  }
  function confirmCancelBooking(id){confirmCancel(id);}
  function initializeApp(){
    loadData();fillStartTimes();$("#bookingDate").min=today();$("#scheduleDate").value=today();$("#scheduleDate").min=today();
    $("#todayLabel").textContent=new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());
    bindEvents();populateCourtOptions();populateScheduleCourts();renderAll();
  }
  initializeApp();
})();