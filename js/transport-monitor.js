  (() => {
    const KEY='nu_tab_transport_monitor_v1', $=id=>document.getElementById(id);
    const state={enabled:false,stop:null,platforms:[],selectedPlatforms:[],platformSelectionInitialized:false,events:[],timer:null,ticker:null,busy:false,collapsed:false};
    const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_){return{}}};
    const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify({enabled:state.enabled,stop:state.stop,selectedPlatforms:state.selectedPlatforms,platformSelectionInitialized:state.platformSelectionInitialized}))}catch(_){}};
    const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const status=message=>{$('tmStatus').textContent=message};
    const api=async(action,params)=>{
      const url=new URL('/api/transport',location.origin);url.searchParams.set('action',action);
      Object.entries(params||{}).forEach(([k,v])=>url.searchParams.set(k,v));
      const response=await fetch(url,{headers:{Accept:'application/json'},credentials:'same-origin'});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||(response.status===429?'Transport service is busy. Try again shortly.':'Transport service returned '+response.status+'.'));
      return data;
    };
    const showLauncher=()=>{
      // The next-train card stays visible whenever the plugin is enabled.
      // Only the detail list expands/collapses; the launcher never gates visibility.
      $('transportMonitorLauncher').style.display='none';
      $('transportMonitorPanel').classList.toggle('open',state.enabled);
      $('transportMonitorPanel').setAttribute('aria-hidden',String(!state.enabled));
    };
    const isTrainService=event=>{
      const transport=event.transportation||event.service||{};
      const product=transport.product||event.product||{};
      const rawType=event.routeTypeBasic??event.route_type_basic??event.routeType??event.route_type??event.route_type_basic??product.route_type_basic??product.route_type;
      if(rawType!==undefined&&rawType!==null&&rawType!==''){
        const type=Number(rawType);
        // GTFS basic route types: 1=metro, 2=rail. Extended types
        // are reduced to their basic type by Transitland.
        return type===1||type===2;
      }
      const mode=[product.name,product.description,product.mode,product.className,transport.mode,transport.description,event.mode,event.category].filter(Boolean).join(' ').toLowerCase();
      if(/bus|coach|ferry|taxi|tram|light rail|school service/.test(mode))return false;
      if(/train|rail|metro|subway/.test(mode))return true;
      const number=String(transport.number||transport.name||event.number||'').trim().toUpperCase();
      // TfNSW train services use line identifiers (T1–T9, BMT, SCO, CCN,
      // NTL); numbered route services such as 445 are buses, not trains.
      if(/^T[1-9]$/.test(number)||/^(BMT|SCO|CCN|NTL|N[0-9]{1,2})$/.test(number))return true;
      if(number.length>=2&&number.length<=5&&[...number].every(char=>char>='0'&&char<='9'))return false;
      return false;
    };
    const platformOf=event=>{
      const raw=event.location?.properties?.platform||event.location?.properties?.platformName||event.platform||event.properties?.platform||event.properties?.platformName||'';
      if(!raw)return 'All services';
      // TfNSW train platforms can arrive as station-code + platform, e.g. PDH4.
      const match=String(raw).trim().match(/([0-9]+[A-Za-z]?|^[A-Za-z])$/);
      return match?'Platform '+match[1].toUpperCase():String(raw).trim();
    };
    const eventDate=event=>{
      const value=event.departureTimeEstimated||event.estimatedDepartureTime||event.departureTimePlanned||event.departureTime||event.time;
      if(!value)return null;if(typeof value==='number')return new Date(value);
      const raw=String(value);
      if(/^\d{12}$/.test(raw))return new Date(+raw.slice(0,4),+raw.slice(4,6)-1,+raw.slice(6,8),+raw.slice(8,10),+raw.slice(10,12));
      const date=new Date(raw);return Number.isNaN(date.getTime())?null:date;
    };
    const mins=event=>{const date=eventDate(event);return date?Math.ceil((date.getTime()-Date.now())/60000):null};
    const countdown=event=>{const n=mins(event);return n===null?'—':n<=0?'Due':n===1?'1 min':n+' min'};
    const renderBoard=()=>{
      const matching=state.events
        .filter(isTrainService)
        .filter(event=>state.selectedPlatforms.includes(platformOf(event)))
        .filter(event=>mins(event)===null||mins(event)>=-1)
        .sort((a,b)=>(eventDate(a)?.getTime()||Infinity)-(eventDate(b)?.getTime()||Infinity));
      const cards=state.selectedPlatforms.slice(0,2).map(platform=>{
        const next=matching.find(event=>platformOf(event)===platform);
        if(!next)return '<div class="tm-mini-card"><span class="tm-mini-platform">'+esc(platform)+'</span><span class="tm-mini-destination">No service</span><span class="tm-mini-count">—</span></div>';
        const t=next.transportation||next.service||{};
        const dest=t.destination?.name||next.destination?.name||next.destination||t.description||'Train';
        return '<div class="tm-mini-card"><span class="tm-mini-platform">'+esc(platform.replace(/^Platform /,''))+'</span><span class="tm-mini-destination" title="'+esc(dest)+'">'+esc(dest)+'</span><span class="tm-mini-count">'+esc(countdown(next))+'</span></div>';
      });
      if(!state.enabled)return;
      if(!state.stop){
        $('tmCompactCard').innerHTML='<div class="tm-mini-card"><span class="tm-mini-empty">＋ Set station</span></div>';
      }else if(!cards.length){
        const message=state.platforms.length?'Choose up to two platforms':'Loading platform information…';
        $('tmCompactCard').innerHTML='<div class="tm-mini-card"><span class="tm-mini-empty">'+esc(state.stop.name)+' · '+message+'</span></div>';
      }else{
        $('tmCompactCard').innerHTML=cards.join('');
      }
      const groups=state.selectedPlatforms.slice(0,2).map(platform=>({platform,events:matching.filter(event=>platformOf(event)===platform).slice(0,8)}));
      $('tmDepartureGroups').innerHTML=groups.map(group=>'<section class="tm-platform-group"><h4>'+esc(group.platform)+'</h4><div class="tm-departures">'+group.events.map(event=>{
        const x=event.transportation||event.service||{},d=x.destination?.name||event.destination?.name||event.destination||x.description||'Service',n=x.number||x.name||event.number||x.product?.name||'Train',live=!!(event.departureTimeEstimated||event.estimatedDepartureTime),due=mins(event)!==null&&mins(event)<=0;
        return '<article class="tm-departure"><div class="tm-countdown '+(due?'tm-due':'')+'">'+esc(countdown(event))+'</div><div><div class="tm-destination">'+esc(d)+'</div><div class="tm-service">'+esc(n)+'</div><span class="tm-live '+(live?'':'tm-scheduled')+'">'+(live?'● LIVE':'SCHEDULED')+'</span></div></article>';
      }).join('')+'</div></section>').join('')||'<div class="tm-alert">No upcoming services on the selected platforms.</div>';
    };
    const renderPlatforms=()=>{
      $('tmPlatformFilters').innerHTML=state.platforms.map(platform=>'<label class="tm-platform-choice"><input type="checkbox" data-platform="'+esc(platform)+'" '+(state.selectedPlatforms.includes(platform)?'checked':'')+'><span>'+esc(platform)+'</span></label>').join('');
      $('tmPlatformFilters').querySelectorAll('[data-platform]').forEach(input=>input.addEventListener('change',()=>{
        const p=input.dataset.platform;state.selectedPlatforms=input.checked?[...state.selectedPlatforms.filter(x=>x!==p),p].slice(0,2):state.selectedPlatforms.filter(x=>x!==p);state.platformSelectionInitialized=true;persist();renderPlatforms();renderBoard();
      }));
    };
    const findStops=async query=>{
      if(!query.trim()){status('Enter a station or stop name.');return}
      status('Searching transport stops worldwide…');$('tmResults').replaceChildren();$('tmDepartureArea').hidden=true;
      try{
        const data=await api('global_stop_search',{q:query.trim()});
        const locations=data.locations||[];
        if(!locations.length){status('No matching stops found. Try the station name with its city or country.');return}
        status('Choose a stop or platform. Results may include stations from multiple countries.');
        $('tmResults').innerHTML=locations.map((loc,i)=>'<button type="button" class="tm-stop-option" data-stop-index="'+i+'"><strong>'+esc(loc.name||'Unnamed stop')+'</strong><small>'+esc([loc.type,loc.parent?.name,loc.place].filter(Boolean).join(' · ')||'Global transit stop')+'</small></button>').join('');
        $('tmResults').querySelectorAll('[data-stop-index]').forEach(button=>button.addEventListener('click',()=>{
          const loc=locations[+button.dataset.stopIndex],id=loc.id;
          if(!id){status('This stop result did not include a usable ID.');return}
          state.stop={id:String(id),name:loc.name||'Selected stop',provider:'transitland',timezone:loc.timezone||null};state.platforms=[];state.selectedPlatforms=[];state.platformSelectionInitialized=false;state.events=[];persist();$('tmResults').replaceChildren();loadDepartures();
        }));
      }catch(error){status(error.message||'Could not search global transport stops.')}
    };
    const loadDepartures=async()=>{
      if(!state.enabled||!state.stop||state.busy)return;
      state.busy=true;status('Loading departures…');
      try{
        let data;
        if(state.stop.provider==='transitland'){
          data=await api('global_departures',{stop_id:state.stop.id});
        }else{
          const now=new Date(),pad=n=>String(n).padStart(2,'0');
          data=await api('departure_mon',{outputFormat:'rapidJSON',coordOutputFormat:'EPSG:4326',mode:'direct',type_dm:'stop',name_dm:state.stop.id,depArrMacro:'dep',itdDate:now.getFullYear()+pad(now.getMonth()+1)+pad(now.getDate()),itdTime:pad(now.getHours())+pad(now.getMinutes()),TfNSWDM:'true',TfNSWTR:'true'});
        }
        state.events=data.stopEvents||data.departures||data.events||[];
        state.events=state.events.filter(isTrainService);
        const discoveredPlatforms=[...new Set(state.events.map(platformOf).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
        // Petersham has two physical platforms. Keep them selectable even when
        // the live departure window temporarily contains no platform metadata.
        const isPetersham=/petersham/i.test(state.stop.name||'');
        const platforms=discoveredPlatforms.length?discoveredPlatforms:(isPetersham?['Platform 1','Platform 2']:[]);
        const validSavedPlatforms=platforms.filter(platform=>state.selectedPlatforms.includes(platform));
        state.platforms=platforms;
        // An initialized-but-empty or stale saved array is not a valid selection.
        // Recover from it rather than persisting an empty state that prompts on
        // every subsequent visit.
        if(!state.platformSelectionInitialized||validSavedPlatforms.length===0){
          state.selectedPlatforms=platforms.slice(0,2);
        }else{
          state.selectedPlatforms=validSavedPlatforms.slice(0,2);
        }
        state.platformSelectionInitialized=platforms.length>0;
        persist();
        $('tmSelectedName').textContent=state.stop.name;$('tmUpdated').textContent='Updated '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});$('tmDepartureArea').hidden=false;
        renderPlatforms();renderBoard();
        const live=state.events.filter(e=>e.realtime||e.departureTimeEstimated||e.estimatedDepartureTime).length;
        $('tmDataMode').textContent=live?live+' real-time estimates · auto-refreshing':'Published timetable · no live estimates for this stop';
        status(state.platforms.length?'Platform selection ready.':(state.events.length?'No platform metadata returned for this stop.':'No upcoming departures returned for this stop.'));
      }catch(error){$('tmDepartureArea').hidden=!state.stop;$('tmDepartureGroups').innerHTML='<div class="tm-alert">'+esc(error.message||'Could not load departures.')+'</div>';status(error.message||'Could not load departures.')}
      finally{state.busy=false}
    };
    const init=()=>{
      const saved=read();state.enabled=saved.enabled===true;state.stop=saved.stop||null;state.selectedPlatforms=Array.isArray(saved.selectedPlatforms)?saved.selectedPlatforms.slice(0,2):[];state.platformSelectionInitialized=saved.platformSelectionInitialized===true;persist();
      $('transportMonitorEnabled').checked=state.enabled;state.collapsed=false;showLauncher();
      $('transportMonitorEnabled').addEventListener('change',event=>{
        state.enabled=event.target.checked;state.collapsed=false;persist();showLauncher();
        if(state.enabled){status(state.stop?'Restoring your station…':'Search for a station to begin.');clearInterval(state.timer);state.timer=setInterval(loadDepartures,20000);clearInterval(state.ticker);state.ticker=setInterval(renderBoard,10000);if(state.stop)loadDepartures()}
        else{clearInterval(state.timer);state.timer=null;clearInterval(state.ticker);state.ticker=null}
      });
      $('transportMonitorLauncher').addEventListener('click',()=>{if(state.stop)loadDepartures()});
      $('tmSearchButton').addEventListener('click',()=>findStops($('tmStationSearch').value));
      $('tmStationSearch').addEventListener('keydown',event=>{if(event.key==='Enter')findStops(event.target.value)});
      const toggleDetails=()=>{const expanded=$('tmExpanded').hidden;$('tmExpanded').hidden=!expanded;$('tmCompactCard').setAttribute('aria-expanded',String(expanded));if(expanded&&state.stop)loadDepartures()};
      $('tmCompactCard').addEventListener('click',toggleDetails);
      $('tmCompactCard').addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleDetails()}});
      $('tmRefresh').addEventListener('click',loadDepartures);
      if(state.enabled){status(state.stop?'Restoring your station…':'Search for a station to begin.');if(state.stop)loadDepartures();state.timer=setInterval(loadDepartures,20000);state.ticker=setInterval(renderBoard,10000)}
    };
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  })();
