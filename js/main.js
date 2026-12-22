    // ==========================================
    // DEFAULT CONFIGURATION
    // ==========================================
    const DEFAULT_CONFIG = {
      location: {
        city: "Sydney, Australia",
        lat: "-33.8688",
        lon: "151.2093"
      },
      preferences: { temperatureUnit: "celsius", clockFormat: "24" },
      links: {
        gmail: { name: "Gmail", url: "https://mail.google.com/" },
        outlook: { name: "Outlook", url: "https://outlook.live.com/" },
        proton: { name: "ProtonMail", url: "https://proton.me/mail" },
        youtube: { name: "YouTube", url: "https://youtube.com/" },
        reddit: { name: "Reddit", url: "https://reddit.com/" },
        soundcloud: { name: "SoundCloud", url: "https://soundcloud.com/" },
        discord: { name: "Discord", url: "https://discord.com/app" },
        twitch: { name: "Twitch", url: "https://twitch.tv/" },
        steam: { name: "Steam", url: "https://store.steampowered.com/" },
        github: { name: "GitHub", url: "https://github.com/" },
        cloudflare: { name: "Cloudflare", url: "https://dash.cloudflare.com/" },
        render: { name: "Render", url: "https://render.com/" },
        openrouter: { name: "OpenRouter", url: "https://openrouter.ai/" },
        opencode: { name: "OpenCode Go", url: "https://opencode.ai/console" },
        supabase: { name: "Supabase", url: "https://supabase.com/" },
        nous: { name: "Nous Portal", url: "https://portal.nousresearch.com/" },
        htmlviewer: { name: "HTML Viewer", url: "https://html.onlineviewer.net/" },
        chatgpt: { name: "ChatGPT", url: "https://chatgpt.com/" },
        claude: { name: "Claude", url: "https://claude.ai/" },
        gemini: { name: "Gemini", url: "https://gemini.google.com/" },
        deepseek: { name: "Deepseek", url: "https://chat.deepseek.com/" },
        qwen: { name: "Qwen", url: "https://chat.qwen.ai/" },
        kimi: { name: "Kimi", url: "https://kimi.ai/" },
        glm: { name: "GLM", url: "https://chat.z.ai/" },
        aistudio: { name: "AI Studio", url: "https://aistudio.google.com/" }
      }
    };

    const ENGINES = [
      { name: 'Qwant', url: 'https://www.qwant.com/?q=' },
      { name: 'Google', url: 'https://www.google.com/search?q=' },
      { name: 'Bing', url: 'https://www.bing.com/search?q=' },
      { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
      { name: 'Ecosia', url: 'https://www.ecosia.org/search?q=' }
    ];

    const SLASH_COMMANDS = [
      { cmd: 'yt', name: 'YouTube', url: 'https://www.youtube.com/results?search_query=', desc: 'Search YouTube' },
      { cmd: 'gh', name: 'GitHub', url: 'https://github.com/search?q=', desc: 'Search GitHub' },
      { cmd: 'ai', name: 'Perplexity', url: 'https://www.perplexity.ai/search?q=', desc: 'Search with AI' },
      { cmd: 'ask', name: 'Perplexity', url: 'https://www.perplexity.ai/search?q=', desc: 'Ask Perplexity' },
      { cmd: 'gpt', name: 'ChatGPT', url: 'https://chatgpt.com/?q=', desc: 'Ask ChatGPT' },
      { cmd: 'claude', name: 'Claude', url: 'https://claude.ai/new?q=', desc: 'Ask Claude' },
      { cmd: 'weather', name: 'Weather', action: 'weather', desc: 'Refresh weather' },
      { cmd: 'calc', name: 'Calculator', action: 'calc', desc: 'Calculate an expression' },
      { cmd: 'time', name: 'World clock', action: 'time', desc: 'Convert/check a timezone' },
      { cmd: 'clear', name: 'Clear', action: 'clear', desc: 'Clear the search field' },
      { cmd: 'deepl', name: 'DeepL', url: 'https://www.deepl.com/translator#en/auto/', desc: 'Translate with DeepL' }
    ];

    const QUICK_SHORTCUTS = {
      youtube: 'https://youtube.com/', yt: 'https://youtube.com/',
      github: 'https://github.com/', gh: 'https://github.com/',
      google: 'https://google.com/', reddit: 'https://reddit.com/',
      discord: 'https://discord.com/app', twitch: 'https://twitch.tv/',
      soundcloud: 'https://soundcloud.com/', steam: 'https://store.steampowered.com/',
      chatgpt: 'https://chatgpt.com/', claude: 'https://claude.ai/'
    };

    // Default world clocks. IANA zones handle DST automatically, so
    // Europe/Warsaw stays correct in both CET and CEST.
    const DEFAULT_WORLD_CLOCKS = [
      { label: "NZ", city: "Auckland", zone: "Pacific/Auckland" },
      { label: "Toronto", city: "Toronto", zone: "America/Toronto" },
      { label: "Zimbabwe", city: "Harare", zone: "Africa/Harare" },
      { label: "UK", city: "London", zone: "Europe/London" },
      { label: "Japan", city: "Tokyo", zone: "Asia/Tokyo" },
      { label: "Poland", city: "Warsaw", zone: "Europe/Warsaw" },
      { label: "New Orleans", city: "New Orleans", zone: "America/Chicago" },
      { label: "Stockholm", city: "Stockholm", zone: "Europe/Stockholm" }
    ];

    const WORLD_CLOCKS_STORAGE_KEY = 'nu_tab_world_clocks_custom_v1';
    function isValidTimeZone(zone) {
      try { new Intl.DateTimeFormat('en', { timeZone: zone }); return true; } catch (error) { return false; }
    }
    function loadWorldClockSettings() {
      try {
        const saved = JSON.parse(localStorage.getItem(WORLD_CLOCKS_STORAGE_KEY));
        if (Array.isArray(saved)) {
          const valid = saved.filter(clock => clock && typeof clock.label === 'string' && clock.label.trim() && typeof clock.city === 'string' && clock.city.trim() && typeof clock.zone === 'string' && isValidTimeZone(clock.zone)).slice(0,16);
          return valid.map(clock => ({...clock}));
        }
      } catch (error) {}
      return DEFAULT_WORLD_CLOCKS.map(clock => ({...clock}));
    }
    let activeWorldClocks = loadWorldClockSettings();
    function saveWorldClockSettings() {
      try { localStorage.setItem(WORLD_CLOCKS_STORAGE_KEY, JSON.stringify(activeWorldClocks)); } catch (error) {}
    }

    // Load saved settings safely. Saved values are layered over the defaults, so
    // damaged data can't break the page and new default tiles appear automatically.
    // Links that no longer exist in the defaults (e.g. Vercel) are dropped.
    // Adds https:// to bare domains and rejects script-capable schemes.
    function normalizeLinkUrl(value) {
      let text = String(value || '').trim();
      if (!text) return '';
      if (!/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text)) text = 'https://' + text;
      try {
        const url = new URL(text);
        return ['javascript:', 'data:', 'vbscript:'].includes(url.protocol) ? '' : url.href;
      } catch (error) {
        return '';
      }
    }

    function loadConfig() {
      const config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem('aesthetic_newtab_config')); } catch (error) {}

      const location = saved?.location;
      const isCoordinate = value => String(value ?? '').trim() !== '' && Number.isFinite(Number(value));
      if (location && typeof location.city === 'string' && isCoordinate(location.lat) && isCoordinate(location.lon)) {
        config.location = location;
      }
      if (['celsius', 'fahrenheit'].includes(saved?.preferences?.temperatureUnit)) {
        config.preferences.temperatureUnit = saved.preferences.temperatureUnit;
      }
      if (['12', '24'].includes(saved?.preferences?.clockFormat)) {
        config.preferences.clockFormat = saved.preferences.clockFormat;
      }
      for (const [key, link] of Object.entries(config.links)) {
        const savedLink = saved?.links?.[key];
        if (typeof savedLink?.name === 'string' && savedLink.name) link.name = savedLink.name;
        if (typeof savedLink?.url === 'string' && normalizeLinkUrl(savedLink.url)) link.url = normalizeLinkUrl(savedLink.url);
      }
      return config;
    }

    let currentConfig = loadConfig();

   // Migrate previous Kimi destinations to the requested international URL.
   // Only known old Kimi domains are changed; unrelated custom URLs are preserved.
   try {
     const savedKimiUrl = currentConfig.links.kimi?.url;
     if (savedKimiUrl) {
       const savedKimiHost = new URL(savedKimiUrl, window.location.href).hostname.toLowerCase();
       if (['kimi.moonshot.cn', 'kimi.com', 'www.kimi.com'].includes(savedKimiHost)) {
         currentConfig.links.kimi.url = 'https://kimi.ai/';
       }
     }
   } catch (error) {
     // Leave malformed or custom saved URLs untouched.
   }
   if (currentConfig.links.glm?.url === 'https://chatglm.cn/') {
     currentConfig.links.glm.url = 'https://chat.z.ai/';
   }
   try { localStorage.setItem('aesthetic_newtab_config', JSON.stringify(currentConfig)); } catch (error) {}


    const AESTHETIC_PRESETS = {
      aurora: { hue: 250, saturation: 100, contrast: 100 },
      tokyo: { hue: 183, saturation: 100, contrast: 108 },
      sunset: { hue: 17, saturation: 82, contrast: 105 },
      moss: { hue: 104, saturation: 45, contrast: 100 },
      ocean: { hue: 195, saturation: 85, contrast: 100 },
      mono: { hue: 215, saturation: 6, contrast: 100 },
      crt: { hue: 125, saturation: 95, contrast: 112 }
    };

    function applyAesthetic(name, save = true, applyPresetControls = true) {
      const preset = AESTHETIC_PRESETS[name] || AESTHETIC_PRESETS.aurora;
      const root = document.documentElement;
      root.dataset.aesthetic = AESTHETIC_PRESETS[name] ? name : 'aurora';
      if (applyPresetControls) {
        document.getElementById('hue-slider').value = preset.hue;
        document.getElementById('sat-slider').value = preset.saturation;
        document.getElementById('contrast-slider').value = preset.contrast;
        applyTheme();
      }
      document.querySelectorAll('.theme-preset').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.preset === root.dataset.aesthetic));
      });
      if (save) {
        try { localStorage.setItem('nu_tab_aesthetic', root.dataset.aesthetic); } catch (error) {}
      }
    }

    const WALLPAPER_PRESETS = ['city','ambient','underwater','space'];
    const WALLPAPER_LABELS = {
      city: 'Pixel City', ambient: 'Ambient', underwater: 'Underwater', space: 'Deep Space'
    };

    function applyWallpaper(name, save = true) {
      const selected = WALLPAPER_PRESETS.includes(name) ? name : 'city';
      document.body.dataset.wallpaper = selected;
      document.querySelectorAll('.wallpaper-preset').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.wallpaper === selected));
      });
      if (save) {
        try { localStorage.setItem('nu_tab_wallpaper', selected); } catch (error) {}
      }
      if (window.pixelWorld) window.pixelWorld.setScene(selected);
    }

    // One real-time renderer drives four genuinely different environments.
    // The city keeps its pixel-art layers; canvas adds visible traffic and rain.
    // Other modes are rendered as evolving colour fields, caustics and starfields.
    function createPixelWorld() {
      const canvas = document.getElementById('pixel-world');
      if (!canvas) return null;
      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return null;

      let width=1,height=1,frame=0,lastFrame=0,raf=0,scene='city',drops=[],bubbles=[],stars=[],cityStars=[],cars=[],fish=[],plankton=[];
      let nextLightning=18,lightningUntil=0,nextShootingStar=4,shootingStart=-1000;
      const motionEnabled=()=>document.getElementById('weatherAmbienceToggle')?.checked!==false;
      const rand=(min,max)=>min+Math.random()*(max-min);

      function resize() {
        const scale=Math.max(1,Math.min(2,Math.round(Math.max(window.innerWidth,window.innerHeight)/1100)));
        width=Math.max(320,Math.ceil(window.innerWidth/scale));
        height=Math.max(180,Math.ceil(window.innerHeight/scale));
        canvas.width=width; canvas.height=height;
        drops=Array.from({length:Math.round(width*.2)},()=>({x:rand(0,width),y:rand(0,height),speed:rand(45,145),length:rand(5,13),alpha:rand(.16,.46),drift:rand(8,32)}));
        bubbles=Array.from({length:Math.max(32,Math.round(width/18))},()=>({x:rand(0,width),y:rand(0,height),r:rand(1.2,5.2),speed:rand(12,30),drift:rand(-9,9),phase:rand(0,Math.PI*2)}));
        stars=Array.from({length:Math.min(650,Math.max(150,Math.round(width*height/1800)))},()=>({x:rand(0,width),y:rand(0,height),depth:rand(.12,1),r:rand(.6,2),alpha:rand(.5,1),twinkle:rand(.25,1),target:rand(.25,1),nextTwinkle:rand(0,1.8)}));
        cityStars=Array.from({length:Math.max(48,Math.round(width/7))},()=>({x:rand(0,width),y:rand(0,height*.58),r:rand(.45,1.35),alpha:rand(.28,.8),twinkle:rand(.25,1),target:rand(.2,1),nextTwinkle:rand(0,2.4)}));
        cars=Array.from({length:Math.max(9,Math.round(width/95))},(_,i)=>({x:rand(0,width),y:height*rand(.76,.91),speed:rand(24,62)*(Math.random()<.5?-1:1),length:rand(5,14),color:['#67eaff','#ff4f9a','#ffd17a','#b8a3ff'][i%4],alpha:rand(.5,.95)}));
        fish=Array.from({length:Math.max(7,Math.round(width/210))},()=>({x:rand(0,width),y:rand(height*.3,height*.82),speed:rand(10,24)*(Math.random()<.5?-1:1),size:rand(.65,1.5),phase:rand(0,Math.PI*2),tone:rand(0,1)}));
        plankton=Array.from({length:Math.max(100,Math.round(width*height/5000))},()=>({x:rand(0,width),y:rand(0,height),speed:rand(3,13),drift:rand(-4,4),r:rand(.45,1.4),phase:rand(0,Math.PI*2)}));
        draw();
      }

      function radial(x,y,r,inner,outer) {
        const g=ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,inner); g.addColorStop(1,outer);
        return g;
      }

      function drawCity(t) {
        const time=motionEnabled()?t:0;
        // A sparse city-sky layer: individual stars pulse in place above the skyline.
        for(const s of cityStars) {
          if(time>=s.nextTwinkle){s.target=rand(.08,1);s.nextTwinkle=time+rand(.5,2.8);}
          s.twinkle+=(s.target-s.twinkle)*.11;
          const brightness=.12+.88*s.twinkle;
          const radius=s.r*(.7+s.twinkle*.55);
          ctx.globalAlpha=s.alpha*brightness;
          ctx.fillStyle='#dcecff';
          ctx.fillRect(s.x-radius/2,s.y-radius/2,radius,radius);
          if(s.twinkle>.82&&s.r>.9) {
            ctx.globalAlpha=s.alpha*(s.twinkle-.7)*.2;
            ctx.fillRect(s.x-radius*1.4,s.y-.25,radius*2.8,.5);
            ctx.fillRect(s.x-.25,s.y-radius*1.4,.5,radius*2.8);
          }
        }
        ctx.globalAlpha=1;
        if (motionEnabled()) {
          for (const car of cars) {
            const x=((car.x+t*car.speed)%(width+40)+width+40)%(width+40)-20;
            ctx.globalAlpha=car.alpha;
            ctx.fillStyle=car.color;
            ctx.shadowColor=car.color; ctx.shadowBlur=7;
            ctx.fillRect(x,car.y,car.length,1.5);
            ctx.shadowBlur=0;
            ctx.globalAlpha=car.alpha*.3;
            ctx.fillRect(x-(car.speed>0?8:-8),car.y,8,1);
          }
          ctx.globalAlpha=1;
          if (motionEnabled()) {
            for (const drop of drops) {
              const x=Math.floor((drop.x+t*drop.drift)%(width+12)-6);
              const y=Math.floor((drop.y+t*drop.speed)%(height+drop.length)-drop.length);
              ctx.fillStyle=`rgba(171,215,245,${drop.alpha})`;
              ctx.fillRect(x,y,1,Math.max(2,Math.round(drop.length)));
            }
          }
        }
        if (t>=nextLightning) { lightningUntil=t+.16; nextLightning=t+18+Math.random()*28; }
        if (t<lightningUntil) { ctx.fillStyle=`rgba(192,218,255,${.12*(lightningUntil-t)/3})`; ctx.fillRect(0,0,width,height); }
      }

      function drawAmbient(t) {
        const time=motionEnabled()?t:0;
        const pulse=(v,s,p)=>.5+.5*Math.sin(time*s+p);
        const base=ctx.createLinearGradient(0,0,width,height);
        base.addColorStop(0,'#080d1b');base.addColorStop(.42,'#10172a');base.addColorStop(1,'#080b18');
        ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle=base;ctx.fillRect(0,0,width,height);

        // Deep, slowly shifting pools of colour create an atmospheric sense of space.
        ctx.globalCompositeOperation='screen';
        const clouds=[
          {x:.14,y:.34,r:.64,c:'rgba(38,151,163,.30)',dx:.075,dy:.045,p:.2},
          {x:.77,y:.25,r:.72,c:'rgba(107,78,176,.30)',dx:.055,dy:.04,p:2.1},
          {x:.49,y:.78,r:.68,c:'rgba(26,111,132,.24)',dx:.06,dy:.05,p:4.2},
          {x:.91,y:.72,r:.52,c:'rgba(173,91,143,.16)',dx:.05,dy:.035,p:1.1},
          {x:.32,y:.08,r:.44,c:'rgba(54,102,159,.17)',dx:.045,dy:.03,p:3.4}
        ];
        clouds.forEach((f,i)=>{
          const x=(f.x+Math.sin(time*.025+i*1.7)*f.dx)*width;
          const y=(f.y+Math.cos(time*.021+i*1.3)*f.dy)*height;
          ctx.fillStyle=radial(x,y,Math.max(width,height)*f.r,f.c,'rgba(0,0,0,0)');
          ctx.fillRect(0,0,width,height);
        });

        // Flowing aurora veils: layered silk-like ribbons, not flat wavy bands.
        for(let layer=0;layer<6;layer++){
          const phase=time*(.075+layer*.009)+layer*1.37;
          const y=height*(.2+layer*.115);
          const amp=height*(.045+(layer%3)*.018);
          const grad=ctx.createLinearGradient(0,y-amp,width,y+amp);
          grad.addColorStop(0,'rgba(0,0,0,0)');
          grad.addColorStop(.18,layer%2?'rgba(91,133,206,.015)':'rgba(66,207,185,.025)');
          grad.addColorStop(.48,layer%2?'rgba(128,104,210,.10)':'rgba(83,206,190,.105)');
          grad.addColorStop(.78,layer%2?'rgba(80,151,202,.035)':'rgba(87,167,197,.025)');
          grad.addColorStop(1,'rgba(0,0,0,0)');
          ctx.beginPath();
          for(let x=0;x<=width+18;x+=12){
            const nx=x/width;
            const yy=y+Math.sin(nx*5.3+phase)*amp+Math.sin(nx*10.5-phase*.72+layer)*amp*.27;
            if(x===0)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);
          }
          ctx.strokeStyle=grad;ctx.lineWidth=height*(.025+layer*.004);ctx.lineCap='round';ctx.stroke();
          ctx.strokeStyle=layer%2?'rgba(153,170,255,.045)':'rgba(121,255,221,.045)';
          ctx.lineWidth=1.2;ctx.stroke();
        }

        // Floating luminous dust and soft-focus motes at different depths.
        for(let i=0;i<105;i++){
          const x=((i*173.7+Math.sin(time*.018+i*2.1)*width*.025+width*2)%width);
          const y=((i*97.3+Math.cos(time*.014+i*1.3)*height*.035+height*2)%height);
          const tw=.35+.65*pulse(i*.31,.32,i);
          const r=i%13===0?2.1:i%4===0?1.15:.65;
          ctx.globalAlpha=(i%9===0?.24:.10)*tw;
          ctx.fillStyle=i%5===0?'#b8a7ff':i%3===0?'#9effe1':'#b8d9f5';
          ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
          if(i%13===0){ctx.globalAlpha*=.35;ctx.beginPath();ctx.arc(x,y,r*3.8,0,Math.PI*2);ctx.fill()}
        }
        ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';

        const vignette=ctx.createRadialGradient(width*.5,height*.48,Math.min(width,height)*.12,width*.5,height*.5,Math.max(width,height)*.82);
        vignette.addColorStop(0,'rgba(2,5,14,0)');vignette.addColorStop(.62,'rgba(2,5,14,.08)');vignette.addColorStop(1,'rgba(1,3,10,.68)');
        ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
        const sheen=ctx.createLinearGradient(0,0,0,height);
        sheen.addColorStop(0,'rgba(255,255,255,.018)');sheen.addColorStop(.45,'rgba(255,255,255,0)');sheen.addColorStop(1,'rgba(0,0,0,.12)');
        ctx.fillStyle=sheen;ctx.fillRect(0,0,width,height);
      }

      function drawUnderwater(t) {
        const time=motionEnabled()?t:0;
        const wave=(x,y,s,p)=>Math.sin(x*s+time*.42+p)+Math.sin(x*s*1.83-time*.27+p*1.7)*.42;
        ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
        const bg=ctx.createLinearGradient(0,0,0,height);
        bg.addColorStop(0,'#55b9bd');bg.addColorStop(.12,'#168b9f');bg.addColorStop(.34,'#08617d');bg.addColorStop(.68,'#06314f');bg.addColorStop(1,'#031323');
        ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);

        // Sunlit surface shimmer and broad, feathered shafts of light.
        const sunX=width*(.56+Math.sin(time*.035)*.045);
        const sun=ctx.createRadialGradient(sunX,height*.015,0,sunX,height*.02,width*.48);
        sun.addColorStop(0,'rgba(214,255,226,.34)');sun.addColorStop(.2,'rgba(117,224,222,.16)');sun.addColorStop(1,'rgba(0,0,0,0)');
        ctx.fillStyle=sun;ctx.fillRect(0,0,width,height*.78);
        ctx.globalCompositeOperation='screen';
        for(let i=0;i<8;i++){
          const x=width*(.12+i*.115)+Math.sin(time*.09+i*1.6)*width*.025;
          const spread=width*(.055+(i%3)*.018);
          const alpha=.045+(i%3)*.012;
          const beam=ctx.createLinearGradient(x,0,x+spread,height*.9);
          beam.addColorStop(0,'rgba(226,255,232,'+(alpha*2.3)+')');
          beam.addColorStop(.24,'rgba(132,231,218,'+alpha+')');
          beam.addColorStop(1,'rgba(33,151,183,0)');
          ctx.fillStyle=beam;ctx.beginPath();
          ctx.moveTo(x-width*.009,0);ctx.lineTo(x+width*.014,0);
          ctx.lineTo(x+spread*1.65,height);ctx.lineTo(x+spread*.32,height);ctx.closePath();ctx.fill();
        }

        // Moving caustic net: overlapping soft ripples on the upper water column.
        ctx.globalAlpha=.42;
        for(let row=0;row<13;row++){
          const y=height*(.08+row*.047);
          ctx.beginPath();
          for(let x=-12;x<=width+12;x+=8){
            const yy=y+Math.sin(x*.018+time*.72+row*1.31)*4.2+Math.sin(x*.037-time*.46+row*.8)*2;
            if(x===-12)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);
          }
          ctx.strokeStyle=row%2?'rgba(190,255,231,.12)':'rgba(92,224,216,.16)';
          ctx.lineWidth=row%4===0?2:1;ctx.stroke();
        }
        for(let i=0;i<34;i++){
          const x=((i*97+time*(5+i%4)*((i%2)?1:-1))%(width+40)+width+40)%(width+40)-20;
          const y=height*(.12+(i%8)*.055)+Math.sin(time*.5+i)*5;
          ctx.globalAlpha=.07+(i%4)*.018;ctx.fillStyle='#c9ffe9';
          ctx.beginPath();ctx.ellipse(x,y,7+(i%3)*3,1.1,Math.sin(time*.2+i)*.15,0,Math.PI*2);ctx.fill();
        }
        ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';

        // Distant reef shelves and a layered seabed.
        ctx.fillStyle='rgba(2,25,42,.35)';
        ctx.beginPath();ctx.moveTo(0,height*.79);
        for(let x=0;x<=width+20;x+=20){const y=height*(.82+Math.sin(x*.008+1.2)*.025+Math.sin(x*.021)*.012);ctx.lineTo(x,y)}
        ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();ctx.fill();
        const floor=ctx.createLinearGradient(0,height*.86,0,height);
        floor.addColorStop(0,'rgba(3,34,49,.15)');floor.addColorStop(1,'rgba(1,9,20,.94)');
        ctx.fillStyle=floor;ctx.fillRect(0,height*.84,width,height*.16);

        // Kelp forests frame the scene without obscuring the open centre.
        const drawKelp=(baseX,side,index)=>{
          const sway=Math.sin(time*.32+index*1.8)*width*.012;
          ctx.fillStyle='rgba(2,37,43,.72)';
          ctx.beginPath();ctx.moveTo(baseX-5,height);ctx.quadraticCurveTo(baseX+sway-14,height*.68,baseX+sway,height*(.48+(index%3)*.055));
          ctx.quadraticCurveTo(baseX+sway+18,height*.76,baseX+9,height);ctx.closePath();ctx.fill();
          for(let leaf=0;leaf<7;leaf++){
            const y=height*(.56+leaf*.052);
            const x=baseX+sway*(1-leaf*.07)+Math.sin(time*.28+index+leaf)*5;
            const dir=(leaf%2?1:-1)*side;
            ctx.fillStyle=leaf%2?'rgba(8,72,66,.82)':'rgba(9,91,76,.72)';
            ctx.beginPath();ctx.moveTo(x,y+12);ctx.quadraticCurveTo(x+dir*13,y-3,x+dir*(22+(leaf%3)*5),y-18);
            ctx.quadraticCurveTo(x+dir*17,y+5,x,y+12);ctx.fill();
          }
        };
        for(let i=0;i<5;i++){drawKelp(i%2===0?width*(.025+i*.025):width*(.91+i*.018),i%2===0?1:-1,i)}

        // A few delicate reef fans along the bottom edge.
        for(let i=0;i<8;i++){
          const x=width*(.08+i*.12),baseY=height*(.98-(i%3)*.018),sway=Math.sin(time*.25+i)*4;
          ctx.strokeStyle=i%2?'rgba(35,119,116,.5)':'rgba(73,142,133,.42)';ctx.lineWidth=2;
          for(let branch=-2;branch<=2;branch++){
            ctx.beginPath();ctx.moveTo(x,baseY);ctx.quadraticCurveTo(x+sway+branch*4,baseY-18,x+sway+branch*12,baseY-38-Math.abs(branch)*3);ctx.stroke();
          }
        }

        // Small fish silhouettes move in loose, calm groups through the light.
        for(let school=0;school<3;school++){
          const direction=school%2===0?1:-1;
          const anchor=((time*(12+school*5)*direction+school*width*.39)%(width+180)+width+180)%(width+180)-90;
          const fy=height*(.36+school*.13)+Math.sin(time*.28+school)*height*.025;
          for(let j=0;j<6;j++){
            const x=anchor+direction*j*9,y=fy+Math.sin(time*.8+j*1.7+school)*5;
            const size=1.6+(j%3)*.35;
            ctx.globalAlpha=.28+(j%3)*.08;ctx.fillStyle=school===1?'#b7f4e6':'#c5f3ed';
            ctx.beginPath();ctx.ellipse(x,y,size*2.1,size,0,0,Math.PI*2);ctx.fill();
            ctx.beginPath();ctx.moveTo(x-direction*size*1.7,y);ctx.lineTo(x-direction*size*3.4,y-size);ctx.lineTo(x-direction*size*3.4,y+size);ctx.closePath();ctx.fill();
          }
        }

        // Bubbles rise at varied speeds; occasional larger bubbles catch a rim of light.
        for(let i=0;i<bubbles.length;i++){
          const b=bubbles[i];
          const y=((b.y-time*b.speed)%(height+30)+height+30)%(height+30)-15;
          const x=b.x+Math.sin(time*.24+b.phase)*b.drift*.45;
          const radius=b.r*(.8+.2*Math.sin(time*.4+b.phase));
          ctx.globalAlpha=.16+Math.min(.2,radius*.035);
          ctx.strokeStyle='#b7f5ef';ctx.lineWidth=radius>3?1.1:.7;
          ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.stroke();
          ctx.globalAlpha=.13;ctx.fillStyle='#e4fff5';
          ctx.beginPath();ctx.arc(x-radius*.28,y-radius*.3,Math.max(.45,radius*.2),0,Math.PI*2);ctx.fill();
        }

        // Suspended plankton adds scale and depth, brightest in the sun shafts.
        for(let i=0;i<plankton.length;i++){
          const p=plankton[i];
          const y=((p.y-time*p.speed*.2)%(height+12)+height+12)%(height+12)-6;
          const x=((p.x+Math.sin(time*.12+p.phase)*9+time*p.drift*.1)%(width+12)+width+12)%(width+12)-6;
          ctx.globalAlpha=(.13+.28*(1-p.r/1.4))*(.72+.28*Math.sin(time*.38+p.phase));
          ctx.fillStyle=i%7===0?'#d7fff1':'#9ee9e3';
          ctx.beginPath();ctx.arc(x,y,Math.max(.5,p.r*.62),0,Math.PI*2);ctx.fill();
        }
        ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';

        // Depth falloff and cinematic edge shading keep the scene rich, not muddy.
        const depth=ctx.createLinearGradient(0,0,0,height);
        depth.addColorStop(0,'rgba(0,35,47,0)');depth.addColorStop(.48,'rgba(0,17,35,.08)');depth.addColorStop(1,'rgba(0,7,18,.55)');
        ctx.fillStyle=depth;ctx.fillRect(0,0,width,height);
        const vignette=ctx.createRadialGradient(width*.5,height*.43,Math.min(width,height)*.2,width*.5,height*.5,Math.max(width,height)*.82);
        vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(.72,'rgba(0,5,14,.08)');vignette.addColorStop(1,'rgba(0,4,12,.48)');
        ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
      }

      function drawSpace(t) {
        const time=motionEnabled()?t:0;
        // Reset canvas state so a previous scene's compositing/alpha cannot blank this one.
        ctx.globalAlpha=1;
        ctx.globalCompositeOperation='source-over';
        ctx.fillStyle='#040611';ctx.fillRect(0,0,width,height);
        // Layer broad, clearly visible nebula clouds over the deep-space base.
        ctx.globalCompositeOperation='screen';
        ctx.fillStyle=radial(width*(.25+Math.sin(time*.035)*.035),height*.34,Math.max(width,height)*.72,'rgba(105,75,205,.52)','rgba(0,0,0,0)');
        ctx.fillRect(0,0,width,height);
        ctx.fillStyle=radial(width*(.76+Math.cos(time*.025)*.025),height*.58,Math.max(width,height)*.62,'rgba(22,137,190,.42)','rgba(0,0,0,0)');
        ctx.fillRect(0,0,width,height);
        ctx.fillStyle=radial(width*(.48+Math.sin(time*.018)*.025),height*.82,Math.max(width,height)*.46,'rgba(105,48,139,.22)','rgba(0,0,0,0)');
        ctx.fillRect(0,0,width,height);
        ctx.globalCompositeOperation='source-over';
        for(const s of stars) {
          // Stars retain their independent twinkle while the whole field slowly scrolls.
          if(time>=s.nextTwinkle){s.target=rand(.04,1);s.nextTwinkle=time+rand(.45,2.1);}
          s.twinkle+=(s.target-s.twinkle)*.13;
          const brightness=.07+.93*s.twinkle;
          const radius=s.r*(.65+s.twinkle*.8);
          const x=((s.x-time*s.depth*14)%width+width)%width;
          ctx.globalAlpha=Math.max(.025,s.alpha*brightness);
          ctx.fillStyle='#e5f1ff';
          ctx.fillRect(x-radius/2,s.y-radius/2,radius,radius);
          // Brighter stars briefly get a soft cross-shaped glint.
          if(s.twinkle>.72&&s.r>1.05) {
            ctx.globalAlpha=s.alpha*(s.twinkle-.55)*.32;
            ctx.fillRect(x-radius*1.7,s.y-.35,radius*3.4,.7);
            ctx.fillRect(x-.35,s.y-radius*1.7,.7,radius*3.4);
          }
        }
        ctx.globalAlpha=1;
        if(time>nextShootingStar) { shootingStart=time; nextShootingStar=time+5+Math.random()*9; }
        const age=time-shootingStart;
        if(age>=0&&age<.85) {
          const progress=age/.85;
          const x=width*(.12+progress*.72),y=height*(.12+progress*.42);
          const tail=ctx.createLinearGradient(x-70,y-30,x,y);
          tail.addColorStop(0,'rgba(155,210,255,0)');tail.addColorStop(1,'rgba(220,240,255,.85)');
          ctx.strokeStyle=tail;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-70,y-30);ctx.lineTo(x,y);ctx.stroke();
        }
        const vignette=ctx.createRadialGradient(width/2,height/2,Math.min(width,height)*.18,width/2,height/2,Math.max(width,height)*.72);
        vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,8,.55)');
        ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
        ctx.globalAlpha=1;
        ctx.globalCompositeOperation='source-over';
      }

      function draw() {
        ctx.clearRect(0,0,width,height);
        if(scene==='city') drawCity(frame);
        else if(scene==='ambient') drawAmbient(frame);
        else if(scene==='underwater') drawUnderwater(frame);
        else if(scene==='space') drawSpace(frame);
      }
      function tick(now) {
        if(document.hidden){raf=0;return;}
        if(!lastFrame || now-lastFrame>=15){const delta=lastFrame?Math.min((now-lastFrame)/1000,.1):1/60;frame+=delta;draw();lastFrame=now;}
        raf=requestAnimationFrame(tick);
      }
      function start(){if(!motionEnabled()||document.hidden||raf)return;raf=requestAnimationFrame(tick);}
      function stop(){if(raf)cancelAnimationFrame(raf);raf=0;lastFrame=0;}
      function setMotionEnabled(enabled){
        document.body.classList.toggle('wallpaper-motion-off',!enabled);
        if(enabled)start();
        else {stop();draw();}
      }
      function setScene(next){scene=WALLPAPER_PRESETS.includes(next)?next:'city';document.body.dataset.wallpaper=scene;frame=0;draw();}
      window.addEventListener('resize',resize,{passive:true});
      document.addEventListener('visibilitychange',()=>{document.body.classList.toggle('wallpaper-paused',document.hidden);if(document.hidden)stop();else start();});
      document.getElementById('weatherAmbienceToggle')?.addEventListener('change',event=>setMotionEnabled(event.target.checked));
      resize();
      setMotionEnabled(motionEnabled());
      return {setScene,draw,setMotionEnabled};
    }

    window.pixelWorld = createPixelWorld();
    // ---------- THEME ENGINE ----------
    function applyTheme() {
      const h = parseInt(document.getElementById('hue-slider').value);
      const s = parseInt(document.getElementById('sat-slider').value);
      const c = parseInt(document.getElementById('contrast-slider').value);

      const root = document.documentElement;

      // Keep CSS HSL saturation within its valid 0–100% range. Values above
      // 100% add a separate visual boost to interactive lighting.
      const effectiveSaturation = Math.min(s, 100);
      const saturationBoost = Math.max(1, s / 100);
      const contrastBoost = c / 100;
      // Theme accents and shortcut-tile lighting share the same fine-tune controls.
      root.style.setProperty('--theme-h', h);
      root.style.setProperty('--theme-s', `${effectiveSaturation}%`);
      root.style.setProperty('--accent-soft', `hsl(${h}, ${effectiveSaturation}%, 75%)`);
      root.style.setProperty('--accent-glow', `hsla(${h}, ${effectiveSaturation}%, 75%, 0.18)`);
      root.style.setProperty('--accent-border', `hsla(${h}, ${effectiveSaturation}%, 70%, 0.4)`);
      root.style.setProperty('--theme-gradient', `linear-gradient(115deg, hsl(${h}, ${effectiveSaturation}%, 98%), hsl(${h + 12}, ${effectiveSaturation}%, 84%), hsl(${h + 35}, ${effectiveSaturation}%, 68%), hsl(${h + 65}, ${effectiveSaturation}%, 78%), hsl(${h}, ${effectiveSaturation}%, 98%))`);
      root.style.setProperty('--theme-hover-bg', `hsla(${h}, ${effectiveSaturation}%, 65%, 0.17)`);
      root.style.setProperty('--theme-hover-border', `hsla(${h}, ${effectiveSaturation}%, 78%, 0.62)`);
      root.style.setProperty('--theme-hover-glow', `hsla(${h}, ${effectiveSaturation}%, 70%, 0.24)`);
      root.style.setProperty('--orb-1', `hsl(${h - 20}, ${effectiveSaturation}%, 35%)`);

      // Shortcut highlights follow Hue, Saturation, and Contrast in real time.
      root.style.setProperty('--tile-highlight', `hsl(${h}, ${effectiveSaturation}%, 68%)`);
      root.style.setProperty('--tile-highlight-soft', `hsla(${h}, ${effectiveSaturation}%, 66%, 0.24)`);
      root.style.setProperty('--tile-highlight-border', `hsla(${h}, ${effectiveSaturation}%, 76%, 0.78)`);
      root.style.setProperty('--tile-highlight-glow', `hsla(${h}, ${effectiveSaturation}%, 62%, ${Math.min(0.5, 0.2 + (contrastBoost - 0.5) * 0.2)})`);
      root.style.setProperty('--tile-highlight-saturation-boost', saturationBoost.toFixed(2));
      root.style.setProperty('--tile-highlight-contrast', contrastBoost.toFixed(2));

      // Keep the base surfaces dark; the separate Background Hue control
      // changes only the animated wallpaper layers.
      const bgLight = 4;
      root.style.setProperty('--bg-deep', `hsl(250, 15%, ${bgLight}%)`);
      root.style.setProperty('--bg-glow-1', `hsl(250, 20%, ${bgLight + 6}%)`);
      root.style.setProperty('--bg-glow-2', `hsl(250, 15%, ${bgLight + 3}%)`);

      // Update Interface Saturation slider track
      document.getElementById('sat-slider').style.setProperty('--track-bg-sat', `linear-gradient(to right, #444, hsl(${h}, 100%, 70%))`);

      // Save to localStorage
      localStorage.setItem('theme_h', h);
      localStorage.setItem('theme_s', s);
      localStorage.setItem('theme_c', c);
    }

    function applyBackgroundHue() {
      const slider = document.getElementById('background-hue-slider');
      const hue = Number.parseInt(slider.value, 10);
      document.documentElement.style.setProperty('--pixel-hue', `${hue}deg`);
      localStorage.setItem('background_hue', String(hue));
    }

    function applyBackgroundAdjustments() {
      const saturation = Number.parseInt(document.getElementById('background-sat-slider').value, 10);
      const contrast = Number.parseInt(document.getElementById('background-contrast-slider').value, 10);
      const root = document.documentElement;
      root.style.setProperty('--pixel-background-saturation', (saturation / 100).toFixed(2));
      root.style.setProperty('--pixel-background-contrast', (contrast / 100).toFixed(2));
      document.getElementById('background-sat-slider').style.setProperty('--track-bg-sat', `linear-gradient(to right, #444, hsl(${Number.parseInt(document.getElementById('background-hue-slider').value, 10)}, 100%, 70%))`);
      try {
        localStorage.setItem('background_saturation', String(saturation));
        localStorage.setItem('background_contrast', String(contrast));
      } catch (_) {}
    }

    // Remove legacy task data from earlier builds.
    try { localStorage.removeItem('nu_tab_tasks'); } catch {}

    // ---------- BENTO VIEWPORT FIT ----------
    // On short viewports / browser zoom, compact the world-clock strip and
    // Transport Monitor first. Only then scale the Bento grid using the room
    // those compact rows have freed up.
    function fitDashboardToViewport() {
      const container = document.querySelector('.container');
      const dashboard = document.querySelector('.dashboard-container');
      const worldClocks = document.getElementById('worldClocks');
      const transportMonitor = document.getElementById('transportMonitorPanel');
      if (!container || !dashboard || !('zoom' in dashboard.style)) return;

      // Reset all fitted elements before measuring; this avoids cumulative zoom.
      dashboard.style.zoom = '1';
      if (worldClocks) worldClocks.style.zoom = '1';
      if (transportMonitor) transportMonitor.style.zoom = '1';

      const verticalPadding = (parseFloat(getComputedStyle(container).paddingTop) || 0) +
        (parseFloat(getComputedStyle(container).paddingBottom) || 0);
      const dashboardHeight = dashboard.getBoundingClientRect().height;
      if (!dashboardHeight || !container.clientHeight) return;

      // Hidden elements and the top-layer website dialog do not consume layout space.
      const getVisibleChildren = () => Array.from(container.children).filter(child =>
        child.tagName !== 'DIALOG' && getComputedStyle(child).display !== 'none'
      );
      const measureAvailableHeight = () => {
        const children = getVisibleChildren();
        const rowGap = parseFloat(getComputedStyle(container).rowGap) || 0;
        let occupiedHeight = verticalPadding + rowGap * Math.max(0, children.length - 1);
        for (const child of children) {
          if (child === dashboard) continue;
          const style = getComputedStyle(child);
          occupiedHeight += child.getBoundingClientRect().height;
          occupiedHeight += (parseFloat(style.marginTop) || 0) +
            (parseFloat(style.marginBottom) || 0);
        }
        return Math.max(0, container.clientHeight - occupiedHeight - 12);
      };

      // When the viewport gets tight, reduce the two compact utility rows first.
      // The grid then gets measured again and only takes the remaining reduction.
      const initialAvailableHeight = measureAvailableHeight();
      const initialGridScale = Math.min(1, initialAvailableHeight / dashboardHeight);
      if (initialGridScale < 1) {
        const utilityScale = Math.max(0.62, initialGridScale);
        if (worldClocks) worldClocks.style.zoom = String(utilityScale);
        if (transportMonitor && getComputedStyle(transportMonitor).display !== 'none') {
          transportMonitor.style.zoom = String(utilityScale);
        }
      }

      const availableHeight = measureAvailableHeight();
      const fitScale = Math.min(1, availableHeight / dashboardHeight);
      dashboard.style.zoom = String(Math.max(0.1, fitScale));
    }

    let dashboardFitFrame = 0;
    function scheduleDashboardFit() {
      cancelAnimationFrame(dashboardFitFrame);
      dashboardFitFrame = requestAnimationFrame(fitDashboardToViewport);
    }

    // ---------- INITIALIZATION ----------
    document.addEventListener('DOMContentLoaded', () => {
      // Load Theme
      const savedH = localStorage.getItem('theme_h') || 250;
      const savedS = localStorage.getItem('theme_s') || 100;
      const savedC = localStorage.getItem('theme_c') || 100;
      const savedBackgroundHue = localStorage.getItem('background_hue') || 250;
      const savedBackgroundSaturation = localStorage.getItem('background_saturation') || 100;
      const savedBackgroundContrast = localStorage.getItem('background_contrast') || 100;

      document.getElementById('hue-slider').value = savedH;
      document.getElementById('background-hue-slider').value = savedBackgroundHue;
      document.getElementById('background-sat-slider').value = savedBackgroundSaturation;
      document.getElementById('background-contrast-slider').value = savedBackgroundContrast;
      document.getElementById('sat-slider').value = savedS;
      document.getElementById('contrast-slider').value = savedC;
      applyTheme();
      applyBackgroundHue();
      applyBackgroundAdjustments();
      applyAesthetic(localStorage.getItem('nu_tab_aesthetic') || 'aurora', false, false);
      document.getElementById('weatherAmbienceToggle').checked = localStorage.getItem('nu_tab_weather_ambience') !== 'false';
      window.pixelWorld?.setMotionEnabled(document.getElementById('weatherAmbienceToggle').checked);
      applyWallpaper(localStorage.getItem('nu_tab_wallpaper') || 'city', false);

      applyConfig();
      populateSettingsModal();
      populateDropdown();
      restoreEngine();
      populateSlashMenu();
      setupEventListeners();
      setupImageFallbacks();

      // Recalculate on browser zoom, viewport changes and content/font layout changes.
      scheduleDashboardFit();
      window.addEventListener('resize', scheduleDashboardFit, { passive: true });
      if ('ResizeObserver' in window) {
        const fitObserver = new ResizeObserver(scheduleDashboardFit);
        fitObserver.observe(document.querySelector('.container'));
      }
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', scheduleDashboardFit, { passive: true });
      }
      if (document.fonts?.ready) document.fonts.ready.then(scheduleDashboardFit);

      renderWorldClocks();
      updateClock();
      setInterval(updateClock, 1000);
      
      checkStealthModels();
      setInterval(checkStealthModels, 15 * 60 * 1000);

      loadWorldHeadlines();
      setInterval(() => {
        if (briefingMode === 'news' && !document.hidden) loadWorldHeadlines(true);
      }, 10 * 60 * 1000);
    });


    // Two reserved dashboard slots are user-owned and persist locally.
    const CUSTOM_SITE_SLOTS_KEY = 'nu_tab_custom_site_slots_v1';
    let activeCustomSiteSlot = null;
    function loadCustomSiteSlots() {
      try { const saved=JSON.parse(localStorage.getItem(CUSTOM_SITE_SLOTS_KEY)||'{}');return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{}; } catch(error){return{};}
    }
    function saveCustomSiteSlots(sites){try{localStorage.setItem(CUSTOM_SITE_SLOTS_KEY,JSON.stringify(sites))}catch(error){}}
    function renderCustomSiteSlots(){
      const sites=loadCustomSiteSlots();
      document.querySelectorAll('[data-custom-site-slot]').forEach(slot=>{
        const key=slot.dataset.customSiteSlot,site=sites[key];slot.replaceChildren();
        if(site&&typeof site.name==='string'&&typeof site.url==='string'){
          const link=document.createElement('a');link.className='tile';link.href=site.url;link.target='_blank';link.rel='noopener noreferrer';
          const icon=document.createElement('div');icon.className='icon custom-site-tile-icon';
          if(site.icon){const image=document.createElement('img');image.src=site.icon;image.alt='';image.loading='lazy';image.onerror=()=>{icon.textContent=site.name.trim().charAt(0).toUpperCase()};icon.append(image)}else icon.textContent=site.name.trim().charAt(0).toUpperCase();
          const label=document.createElement('span');label.textContent=site.name;link.append(icon,label);
          const remove=document.createElement('button');remove.type='button';remove.className='custom-site-remove';remove.textContent='×';remove.title='Remove this custom website';remove.setAttribute('aria-label','Remove '+site.name);
          remove.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();const next=loadCustomSiteSlots();delete next[key];saveCustomSiteSlots(next);renderCustomSiteSlots()});
          slot.append(link,remove);
        }else{
          const tile=document.createElement('div');tile.className='tile';
          const plus=document.createElement('button');plus.type='button';plus.className='icon custom-site-plus';plus.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
          plus.setAttribute('aria-label','Add a website to this tile');plus.title='Add website';
          plus.addEventListener('click',()=>openCustomSiteDialog(key));
          const label=document.createElement('span');label.textContent='Add website';
          tile.append(plus,label);slot.append(tile);
        }
      });
    }
    function openCustomSiteDialog(slotKey){
      activeCustomSiteSlot=slotKey;const dialog=document.getElementById('customSiteDialog'),picker=document.getElementById('customSitePicker'),form=document.getElementById('customSiteForm');
      form.reset();const existing=loadCustomSiteSlots()[slotKey];picker.hidden=!!existing;form.hidden=!existing;
      document.getElementById('customSiteFormTitle').textContent=existing?'Edit your website':'Add your website';
      if(existing){document.getElementById('customSiteName').value=existing.name;document.getElementById('customSiteUrl').value=existing.url}
      dialog.showModal();if(existing)document.getElementById('customSiteName').focus();
    }
    const customSitePresets={
      instagram:{name:'Instagram',url:'https://www.instagram.com/',icon:'https://cdn.simpleicons.org/instagram/E4405F'},
      x:{name:'X',url:'https://x.com/',icon:'https://cdn.simpleicons.org/x/FFFFFF'},
      tiktok:{name:'TikTok',url:'https://www.tiktok.com/',icon:'https://cdn.simpleicons.org/tiktok/FFFFFF'},
      facebook:{name:'Facebook',url:'https://www.facebook.com/',icon:'https://cdn.simpleicons.org/facebook/0866FF'}
    };
    function saveSuggestedCustomSite(key){
      const preset=customSitePresets[key];if(!preset||!activeCustomSiteSlot)return;
      const sites=loadCustomSiteSlots();sites[activeCustomSiteSlot]={...preset};saveCustomSiteSlots(sites);document.getElementById('customSiteDialog').close();renderCustomSiteSlots();
    }
    document.querySelectorAll('.custom-site-preset').forEach(button=>button.addEventListener('click',()=>saveSuggestedCustomSite(button.dataset.site)));
    document.getElementById('customSiteOther')?.addEventListener('click',()=>{document.getElementById('customSitePicker').hidden=true;document.getElementById('customSiteForm').hidden=false;document.getElementById('customSiteName').focus()});
    document.getElementById('customSiteBack')?.addEventListener('click',()=>{document.getElementById('customSiteForm').hidden=true;document.getElementById('customSitePicker').hidden=false});
    document.getElementById('customSiteCancel')?.addEventListener('click',()=>document.getElementById('customSiteDialog').close());
    document.getElementById('customSiteForm')?.addEventListener('submit',event=>{
      event.preventDefault();const name=document.getElementById('customSiteName').value.trim();let url;
      try{url=new URL(document.getElementById('customSiteUrl').value.trim())}catch(error){return}
      if(!name||!['http:','https:'].includes(url.protocol)||!activeCustomSiteSlot)return;
      const sites=loadCustomSiteSlots(),previous=sites[activeCustomSiteSlot];sites[activeCustomSiteSlot]={name,url:url.href,...(previous?.icon?{icon:previous.icon}:{})};
      saveCustomSiteSlots(sites);document.getElementById('customSiteDialog').close();renderCustomSiteSlots();
    });
    renderCustomSiteSlots();

    function applyConfig() {
      document.getElementById('weather-location-text').textContent = currentConfig.location.city.toUpperCase();
      currentConfig.preferences ||= { temperatureUnit: "celsius", clockFormat: "24" };
      document.getElementById('temperature-unit').value = currentConfig.preferences.temperatureUnit || "celsius";
      document.getElementById('clock-format').value = currentConfig.preferences.clockFormat || "24";

      for (const [key, data] of Object.entries(currentConfig.links)) {
        const linkEl = document.getElementById('link-' + key);
        const textEl = document.getElementById('text-' + key);
        if (linkEl && textEl) {
          linkEl.href = data.url;
          textEl.textContent = data.name;
        }
      }

      updateWeather();
    }

    function populateWorldClockSettings() {
      const list=document.getElementById('worldClockSettingsList'); if(!list)return;
      list.replaceChildren();
      activeWorldClocks.forEach((clock,index)=>{
        const row=document.createElement('div');row.className='world-clock-setting-row';
        const details=document.createElement('div');details.className='world-clock-setting-name';
        const name=document.createElement('input');name.type='text';name.value=clock.label;name.maxLength=28;name.setAttribute('aria-label','Display name for '+clock.city);
        name.addEventListener('change',function(){clock.label=name.value.trim()||clock.city;name.value=clock.label;});
        name.style.cssText='width:100%;max-width:220px;padding:.35rem .45rem;border-radius:7px;border:1px solid var(--card-border);background:rgba(5,9,18,.45);color:var(--text-primary);font:inherit; font-size:.8rem; font-weight:600;';
        const zone=document.createElement('small');zone.textContent=clock.city+' · '+clock.zone;
        details.append(name,zone);
        const actions=document.createElement('div');actions.className='world-clock-setting-actions';
        const make=(label,title,disabled,handler,extra='')=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.disabled=disabled;b.setAttribute('aria-label',title);if(extra)b.className=extra;b.addEventListener('click',handler);return b;};
        actions.append(
          make('↑','Move up',index===0,()=>moveWorldClock(index,-1)),
          make('↓','Move down',index===activeWorldClocks.length-1,()=>moveWorldClock(index,1)),
          make('×','Remove clock',false,()=>removeWorldClock(index),'remove-clock')
        );
        row.append(details,actions);list.append(row);
      });
      const datalist=document.getElementById('worldTimeZoneOptions');
      if(datalist&&!datalist.childElementCount&&typeof Intl.supportedValuesOf==='function') {
        Intl.supportedValuesOf('timeZone').forEach(zone=>{const option=document.createElement('option');option.value=zone;datalist.append(option);});
      }
    }
    function moveWorldClock(index,direction) {
      const target=index+direction;if(target<0||target>=activeWorldClocks.length)return;
      [activeWorldClocks[index],activeWorldClocks[target]]=[activeWorldClocks[target],activeWorldClocks[index]];
      populateWorldClockSettings();
    }
    function removeWorldClock(index) { activeWorldClocks.splice(index,1);populateWorldClockSettings(); }
    async function addWorldClock() {
      const cityInput=document.getElementById('newWorldClockCity'),zoneInput=document.getElementById('newWorldClockZone');
      const city=cityInput.value.trim(),zone=zoneInput.value.trim();if(!city||!zone)return;
      if(!isValidTimeZone(zone)){zoneInput.setCustomValidity('Enter a valid IANA time zone, such as Asia/Singapore.');zoneInput.reportValidity();return;}
      zoneInput.setCustomValidity('');
      if(activeWorldClocks.some(clock=>clock.zone===zone)){zoneInput.setCustomValidity('That time zone is already on your clock list.');zoneInput.reportValidity();return;}
      if(activeWorldClocks.length>=16){zoneInput.setCustomValidity('You can add up to 16 world clocks.');zoneInput.reportValidity();return;}
      const addButton=document.getElementById('addWorldClockBtn');
      const session=settingsSession;
      addButton.disabled=true;addButton.textContent='Looking up city…';
      const clock={label:city,city,zone};
      try {
        const [placeName,...qualifiers]=city.split(',').map(part=>part.trim());
        const response=await fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(placeName)+'&count=10&language=en&format=json');
        if(response.ok) {
          const data=await response.json();
          const wanted=qualifiers.filter(Boolean).map(value=>value.toLowerCase());
          const match=(data.results||[]).find(result=>wanted.every(value=>[result.country,result.country_code,result.admin1,result.admin2].some(field=>String(field||'').toLowerCase()===value))) || (wanted.length===0?(data.results||[])[0]:null);
          if(match){clock.lat=match.latitude;clock.lon=match.longitude;clock.city=match.name||city;}
        }
      } catch(error) { /* The clock itself still works if weather geocoding is unavailable. */ }
      addButton.disabled=false;addButton.textContent='＋ Add clock';
      if(session!==settingsSession)return;
      activeWorldClocks.push(clock);cityInput.value='';zoneInput.value='';populateWorldClockSettings();
    }

    function populateSettingsModal() {
      document.getElementById('set-city').value = currentConfig.location.city;
      document.getElementById('temperature-unit').value = currentConfig.preferences?.temperatureUnit || "celsius";
      document.getElementById('clock-format').value = currentConfig.preferences?.clockFormat || "24";
      populateWorldClockSettings();
      const container = document.getElementById('shortcut-grid-container');
      
      const headers = container.querySelectorAll('.shortcut-grid-header');
      container.innerHTML = '';
      container.appendChild(headers[0]);
      container.appendChild(headers[1]);

      for (const [key, data] of Object.entries(currentConfig.links)) {
        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.id = 'name-' + key;
        nameInput.placeholder = data.name;
        nameInput.value = data.name;

        const urlInput = document.createElement('input');
        urlInput.type = 'text';
        urlInput.inputMode = 'url';
        urlInput.id = 'url-' + key;
        urlInput.placeholder = data.url;
        urlInput.value = data.url;

        container.appendChild(nameInput);
        container.appendChild(urlInput);
      }
    }

    function populateDropdown() {
      const menu = document.getElementById('engineDropdown');
      menu.innerHTML = '';
      ENGINES.forEach(engine => {
        const div = document.createElement('div');
        div.className = 'dropdown-item';
        div.textContent = engine.name;
        div.addEventListener('click', () => setEngine(engine.name, engine.url));
        menu.appendChild(div);
      });
    }

    function populateSlashMenu(filter = '') {
      const menu = document.getElementById('slashMenu');
      menu.innerHTML = '';
      SLASH_COMMANDS.filter(cmd => cmd.cmd.startsWith(filter)).forEach(cmd => {
        const div = document.createElement('div');
        div.className = 'slash-item';
        div.innerHTML = `<span class="cmd">/${cmd.cmd}</span> ${cmd.desc}`;
        div.addEventListener('click', () => runSlashCommand(cmd.cmd, cmd.name, cmd.url, cmd.action));
        menu.appendChild(div);
      });
    }

    // ---------- CLOCK ----------
    function updateClock() {
      const now = new Date();
      const use12Hour = currentConfig.preferences?.clockFormat === "12";
      document.getElementById('clock').textContent = now.toLocaleTimeString([], {
        hour: '2-digit', minute: '2-digit', hour12: use12Hour
      });
      document.getElementById('date').textContent = now.toLocaleDateString([], {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      }).toUpperCase();
      updateWorldClocks();
    }

    // ---------- WORLD CLOCKS ----------
    const worldClockFormatters = new Map();

    function getWorldClockFormatter(zone, use12Hour) {
      const key = `${zone}|${use12Hour ? '12' : '24'}`;
      if (!worldClockFormatters.has(key)) {
        worldClockFormatters.set(key, new Intl.DateTimeFormat([], {
          timeZone: zone,
          hour: '2-digit',
          minute: '2-digit',
          hour12: use12Hour
        }));
      }
      return worldClockFormatters.get(key);
    }

    function renderWorldClocks() {
      const container = document.getElementById('worldClocks');
      if (!container) return;
      const fragment = document.createDocumentFragment();
      for (const clock of activeWorldClocks) {
        const el = document.createElement('div');
        el.className = 'world-clock';
        el.tabIndex = 0;
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', `${clock.label} local time. Hover or activate for the five-day forecast.`);
        el.setAttribute('aria-expanded', 'false');
        el.dataset.forecastCity = clock.city;
        const label = document.createElement('span');
        label.className = 'wc-zone';
        label.textContent = clock.label;
        const time = document.createElement('span');
        time.className = 'wc-time';
        time.dataset.zone = clock.zone;
        const forecast = document.createElement('div');
        forecast.className = 'world-forecast';
        forecast.setAttribute('role', 'region');
        forecast.setAttribute('aria-label', `${clock.city} five-day forecast`);
        forecast.innerHTML = `<div class="world-forecast-heading"><span>5-DAY FORECAST</span><span class="world-forecast-subtitle"></span></div><div class="world-forecast-days"><div class="world-forecast-message">Hover to load forecast…</div></div>`;
        forecast.querySelector('.world-forecast-subtitle').textContent = clock.city;
        el.append(label, time, forecast);
        el.addEventListener('pointerenter', () => loadWorldClockForecast(clock, forecast));
        el.addEventListener('focus', () => loadWorldClockForecast(clock, forecast));
        el.addEventListener('click', (event) => {
          if (event.target.closest('.world-forecast')) return;
          const isOpen = el.classList.toggle('forecast-open');
          el.setAttribute('aria-expanded', String(isOpen));
          if (isOpen) loadWorldClockForecast(clock, forecast);
        });
        el.addEventListener('keydown', (event) => {
          if (event.key === 'Escape') {
            el.classList.remove('forecast-open');
            el.setAttribute('aria-expanded', 'false');
          }
          if ((event.key === 'Enter' || event.key === ' ') && event.target === el) {
            event.preventDefault();
            el.click();
          }
        });
        fragment.appendChild(el);
      }
      container.replaceChildren(fragment);
    }

    function updateWorldClocks() {
      const use12Hour = currentConfig.preferences?.clockFormat === '12';
      const now = new Date();
      document.querySelectorAll('#worldClocks .wc-time').forEach(el => {
        try {
          el.textContent = getWorldClockFormatter(el.dataset.zone, use12Hour).format(now);
        } catch (error) {
          el.textContent = '--:--';
        }
      });
    }

    // ---------- WORLD CLOCK WEATHER FORECASTS ----------
    const WORLD_CLOCK_FORECASTS = {
      "NZ": { city: "Auckland", lat: -36.8509, lon: 174.7645 },
      "Toronto": { city: "Toronto", lat: 43.6532, lon: -79.3832 },
      "Zimbabwe": { city: "Harare", lat: -17.8252, lon: 31.0335 },
      "UK": { city: "London", lat: 51.5072, lon: -0.1276 },
      "Japan": { city: "Tokyo", lat: 35.6762, lon: 139.6503 },
      "Poland": { city: "Warsaw", lat: 52.2297, lon: 21.0122 },
      "New Orleans": { city: "New Orleans", lat: 29.9511, lon: -90.0715 },
      "Stockholm": { city: "Stockholm", lat: 59.3293, lon: 18.0686 }
    };
    const WORLD_FORECAST_CACHE_KEY = 'nu_tab_world_forecasts_v1';
    const WORLD_FORECAST_CACHE_AGE = 3 * 60 * 60 * 1000;
    const worldForecastRequests = new Map();

    function renderWorldClockForecast(daily, panel) {
      const days = panel.querySelector('.world-forecast-days');
      if (!daily || !Array.isArray(daily.time) || !daily.time.length) {
        days.innerHTML = '<div class="world-forecast-message">Forecast unavailable right now.</div>';
        return;
      }
      const formatter = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' });
      days.replaceChildren();
      daily.time.slice(0, 5).forEach((dateString, index) => {
        const [year, month, day] = dateString.split('-').map(Number);
        const date = new Date(Date.UTC(year, month - 1, day));
        const code = daily.weather_code?.[index];
        const [icon, condition] = WEATHER_CODES[code] || ['🌡️', 'Conditions'];
        const high = daily.temperature_2m_max?.[index];
        const low = daily.temperature_2m_min?.[index];
        const rain = daily.precipitation_probability_max?.[index];
        const card = document.createElement('div');
        card.className = 'world-forecast-day';
        const name = document.createElement('div');
        name.className = 'world-forecast-day-name';
        name.textContent = index === 0 ? 'Today' : formatter.format(date);
        const weatherIcon = document.createElement('div');
        weatherIcon.className = 'world-forecast-icon';
        weatherIcon.textContent = icon;
        weatherIcon.setAttribute('aria-hidden', 'true');
        const description = document.createElement('div');
        description.className = 'world-forecast-condition';
        description.textContent = condition;
        const temps = document.createElement('div');
        temps.className = 'world-forecast-temps';
        const highEl = document.createElement('span');
        highEl.className = 'world-forecast-high';
        highEl.textContent = Number.isFinite(high) ? displayTemperature(high) : '--°';
        const lowEl = document.createElement('span');
        lowEl.className = 'world-forecast-low';
        lowEl.textContent = Number.isFinite(low) ? displayTemperature(low) : '--°';
        temps.append(highEl, lowEl);
        const rainEl = document.createElement('div');
        rainEl.className = 'world-forecast-rain';
        rainEl.textContent = Number.isFinite(rain) ? `💧 ${rain}%` : 'Rain —';
        card.append(name, weatherIcon, description, temps, rainEl);
        days.appendChild(card);
      });
    }

    async function loadWorldClockForecast(clock, panel) {
      const place = Number.isFinite(Number(clock.lat)) && Number.isFinite(Number(clock.lon)) ? { city: clock.city, lat: Number(clock.lat), lon: Number(clock.lon) } : (WORLD_CLOCK_FORECASTS[clock.label] || Object.values(WORLD_CLOCK_FORECASTS).find(item => item.city.toLowerCase() === String(clock.city || '').toLowerCase()));
      if (!place) {
        const days = panel.querySelector('.world-forecast-days');
        if (days) days.innerHTML = '<div class="world-forecast-message">Time zone clock ready. A weather location is not configured for this city.</div>';
        return;
      }
      const days = panel.querySelector('.world-forecast-days');
      const cacheKey = `${place.lat},${place.lon}`;
      let cache = {};
      try { cache = JSON.parse(localStorage.getItem(WORLD_FORECAST_CACHE_KEY)) || {}; } catch (error) {}
      const cached = cache[cacheKey];
      if (cached && Date.now() - cached.savedAt < WORLD_FORECAST_CACHE_AGE) {
        renderWorldClockForecast(cached.data.daily, panel);
        return;
      }
      if (worldForecastRequests.has(cacheKey)) {
        worldForecastRequests.get(cacheKey).then(data => renderWorldClockForecast(data.daily, panel)).catch(() => {});
        return;
      }
      days.innerHTML = '<div class="world-forecast-message">Loading forecast…</div>';
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=5&timezone=auto`;
      const request = fetch(url).then(response => {
        if (!response.ok) throw new Error('Forecast request failed');
        return response.json();
      }).then(data => {
        cache[cacheKey] = { savedAt: Date.now(), data };
        try { localStorage.setItem(WORLD_FORECAST_CACHE_KEY, JSON.stringify(cache)); } catch (error) {}
        return data;
      }).finally(() => worldForecastRequests.delete(cacheKey));
      worldForecastRequests.set(cacheKey, request);
      try {
        const data = await request;
        renderWorldClockForecast(data.daily, panel);
      } catch (error) {
        days.innerHTML = '<div class="world-forecast-message">Could not load this forecast. Check your connection.</div>';
      }
    }

    document.addEventListener('click', (event) => {
      document.querySelectorAll('#worldClocks .world-clock.forecast-open').forEach(clock => {
        if (!clock.contains(event.target)) {
          clock.classList.remove('forecast-open');
          clock.setAttribute('aria-expanded', 'false');
        }
      });
    });

    // ---------- WEATHER + FIVE-DAY FORECAST ----------
    const WEATHER_CODES = {
      0:['☀️','Clear sky'], 1:['🌤️','Mainly clear'], 2:['⛅','Partly cloudy'], 3:['☁️','Overcast'],
      45:['🌫️','Foggy'], 48:['🌫️','Rime fog'],
      51:['🌦️','Light drizzle'], 53:['🌦️','Drizzle'], 55:['🌧️','Heavy drizzle'],
      56:['🌧️','Freezing drizzle'], 57:['🌧️','Freezing drizzle'],
      61:['🌦️','Light rain'], 63:['🌧️','Rain'], 65:['🌧️','Heavy rain'],
      66:['🌧️','Freezing rain'], 67:['🌧️','Heavy freezing rain'],
      71:['🌨️','Light snow'], 73:['❄️','Snow'], 75:['❄️','Heavy snow'], 77:['🌨️','Snow grains'],
      80:['🌦️','Rain showers'], 81:['🌧️','Showers'], 82:['⛈️','Heavy showers'],
      85:['🌨️','Snow showers'], 86:['❄️','Heavy snow showers'],
      95:['⛈️','Thunderstorm'], 96:['⛈️','Thunderstorm with hail'], 99:['⛈️','Severe thunderstorm']
    };

    function displayTemperature(value) {
      const unit = currentConfig.preferences?.temperatureUnit || "celsius";
      const converted = unit === "fahrenheit" ? (value * 9 / 5) + 32 : value;
      return `${Math.round(converted)}°${unit === "fahrenheit" ? "F" : "C"}`;
    }

    function renderFiveDayForecast(daily) {
      const daysContainer = document.getElementById('forecastDays');
      const updatedLabel = document.getElementById('forecastUpdated');
      if (!daily || !Array.isArray(daily.time) || !daily.time.length) {
        daysContainer.innerHTML = '<div class="forecast-error">Forecast data is currently unavailable.</div>';
        return;
      }

      const dayFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
      daysContainer.replaceChildren();

      daily.time.slice(0, 5).forEach((dateString, index) => {
        // Parse as a local calendar date to avoid UTC date shifts.
        const [year, month, day] = dateString.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        const isToday = index === 0;
        const code = daily.weather_code?.[index];
        const [icon, condition] = WEATHER_CODES[code] || ['🌡️', 'Conditions'];
        const high = daily.temperature_2m_max?.[index];
        const low = daily.temperature_2m_min?.[index];
        const rain = daily.precipitation_probability_max?.[index];

        const card = document.createElement('div');
        card.className = 'forecast-day';

        const name = document.createElement('div');
        name.className = 'forecast-name';
        name.textContent = isToday ? 'Today' : dayFormatter.format(date);

        const weatherIcon = document.createElement('div');
        weatherIcon.className = 'forecast-icon';
        weatherIcon.textContent = icon;
        weatherIcon.setAttribute('aria-hidden', 'true');

        const description = document.createElement('div');
        description.className = 'forecast-condition';
        description.textContent = condition;

        const temperatures = document.createElement('div');
        temperatures.className = 'forecast-temperatures';
        const highEl = document.createElement('span');
        highEl.className = 'forecast-high';
        highEl.textContent = Number.isFinite(high) ? displayTemperature(high) : '--°';
        const lowEl = document.createElement('span');
        lowEl.className = 'forecast-low';
        lowEl.textContent = Number.isFinite(low) ? displayTemperature(low) : '--°';
        temperatures.append(highEl, lowEl);

        const rainEl = document.createElement('div');
        rainEl.className = 'forecast-rain';
        rainEl.textContent = Number.isFinite(rain) ? `💧 ${rain}%` : 'Rain —';

        card.append(name, weatherIcon, description, temperatures, rainEl);
        daysContainer.appendChild(card);
      });

      updatedLabel.textContent = 'NEXT 5 DAYS';
    }

    const WEATHER_CACHE_KEY = 'nu_tab_weather';
    const WEATHER_CACHE_MAX_AGE = 3 * 60 * 60 * 1000;
    let weatherRequestId = 0;

    let lastWeatherData = null;

    function setWeatherAtmosphere(data) {
      const enabled = document.getElementById('weatherAmbienceToggle')?.checked !== false;
      if (!enabled || !data?.current) {
        document.body.dataset.weatherScene = 'off';
        return;
      }
      const currentCode = Number(data.current.weather_code);
      const isRainCode = code => [51,53,55,56,57,61,63,65,66,67,80,81,82].includes(Number(code));
      const isSnowCode = code => [71,73,75,77,85,86].includes(Number(code));
      const isStormCode = code => [95,96,99].includes(Number(code));
      let scene = 'cloud';

      if (isStormCode(currentCode)) scene = 'storm';
      else if (isSnowCode(currentCode)) scene = 'snow';
      else if (isRainCode(currentCode)) scene = 'rain';
      else if ([45,48].includes(currentCode)) scene = 'fog';
      else {
        const hourly = data.hourly;
        if (hourly?.time?.length) {
          // Compare the API's local wall-clock strings directly: manual locations
          // may be in a different timezone from the browser.
          let startIndex = data.current.time ? hourly.time.findIndex(value => value >= data.current.time) : 0;
          if (startIndex < 0) startIndex = 0;
          let rainExpected = false, snowExpected = false, stormExpected = false, fogExpected = false;
          for (let i = startIndex; i < Math.min(startIndex + 6, hourly.time.length); i++) {
            const probability = Number(hourly.precipitation_probability?.[i]);
            const code = Number(hourly.weather_code?.[i]);
            if (isStormCode(code) && probability >= 25) stormExpected = true;
            else if (isSnowCode(code) && probability >= 25) snowExpected = true;
            else if (isRainCode(code) || probability >= 60) rainExpected = true;
            else if ([45,48].includes(code)) fogExpected = true;
          }
          if (stormExpected) scene = 'storm';
          else if (snowExpected) scene = 'snow';
          else if (rainExpected) scene = 'rain';
          else if (fogExpected) scene = 'fog';
        }
        if (scene === 'cloud' && [0,1].includes(currentCode)) scene = 'sun';
      }
      document.body.dataset.weatherScene = scene;
    }

    function renderWeather(data) {
      lastWeatherData = data;
      setWeatherAtmosphere(data);
      const current = data.current;
      const [emoji, conditionText] = WEATHER_CODES[current.weather_code] || ['🌡️','Current conditions'];
      const useMph = currentConfig.preferences?.temperatureUnit === 'fahrenheit';
      const windSpeed = useMph ? current.wind_speed_10m * 0.621371 : current.wind_speed_10m;
      document.getElementById('weatherIcon').textContent = emoji;
      document.getElementById('temperature').textContent = displayTemperature(current.temperature_2m);
      document.getElementById('conditions').textContent = conditionText;
      document.getElementById('feels').textContent = displayTemperature(current.apparent_temperature);
      document.getElementById('wind').textContent = `${Math.round(windSpeed)} ${useMph ? 'mph' : 'km/h'}`;
      document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
      renderFiveDayForecast(data.daily);
    }

    // Returns the saved forecast only if it's for this place, recent and from today.
    function readWeatherCache(place) {
      try {
        const cache = JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY));
        const isUsable = cache && cache.place === place &&
          Date.now() - cache.savedAt < WEATHER_CACHE_MAX_AGE &&
          new Date(cache.savedAt).toDateString() === new Date().toDateString();
        return isUsable ? cache.data : null;
      } catch (error) {
        return null;
      }
    }

    function showWeatherUnavailable() {
      lastWeatherData = null;
      setWeatherAtmosphere(null);
      document.getElementById('weatherIcon').textContent = '🌡️';
      document.getElementById('temperature').textContent = '--°';
      document.getElementById('conditions').textContent = 'Weather unavailable';
      document.getElementById('feels').textContent = '--°';
      document.getElementById('wind').textContent = '--';
      document.getElementById('humidity').textContent = '--%';
      document.getElementById('forecastDays').innerHTML = '<div class="forecast-error">Could not load the forecast. Check your connection and try again.</div>';
    }

    async function updateWeather() {
      const requestId = ++weatherRequestId;
      const { lat, lon } = currentConfig.location;
      const place = `${lat},${lon}`;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=5&timezone=auto`;

      // Show the saved forecast straight away, then refresh it.
      let cached = readWeatherCache(place);
      if (cached) {
        try { renderWeather(cached); } catch (error) { cached = null; }
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error('Weather request failed');
        const data = await response.json();
        if (requestId !== weatherRequestId) return; // a newer request replaced this one
        renderWeather(data);
        try { localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ place, savedAt: Date.now(), data })); } catch (error) {}
      } catch (error) {
        // Keep showing the saved forecast if there is one.
        if (requestId === weatherRequestId && !cached) showWeatherUnavailable();
      } finally {
        clearTimeout(timeoutId);
      }
    }

    // Hover works on desktop; click/tap pins the panel on touch devices.
    const weatherWidget = document.getElementById('weatherWidget');
    weatherWidget.addEventListener('click', (event) => {
      if (event.target.closest('.weather-forecast')) return;
      const isOpen = weatherWidget.classList.toggle('forecast-open');
      weatherWidget.setAttribute('aria-expanded', String(isOpen));
    });
    weatherWidget.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        weatherWidget.classList.remove('forecast-open');
        weatherWidget.setAttribute('aria-expanded', 'false');
      }
      if ((event.key === 'Enter' || event.key === ' ') && event.target === weatherWidget) {
        event.preventDefault();
        weatherWidget.click();
      }
    });
    document.addEventListener('click', (event) => {
      if (!weatherWidget.contains(event.target)) {
        weatherWidget.classList.remove('forecast-open');
        weatherWidget.setAttribute('aria-expanded', 'false');
      }
    });

    setInterval(updateWeather, 15 * 60 * 1000);

    // ---------- SETTINGS ----------
    const modal = document.getElementById('settings-modal');
    const focusableElementsString = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    let firstFocusableElement, lastFocusableElement;

    let pendingLocation = null;  // detected, but not saved yet
    let settingsSession = 0;
    let worldClockDraft = null;     // lets late results from a closed window be ignored

    function openSettings() {
      settingsSession++;
      pendingLocation = null;
      worldClockDraft = activeWorldClocks.map(clock=>({...clock}));
      populateSettingsModal();
      const saveBtn = document.getElementById('saveSettingsBtn');
      saveBtn.textContent = 'Save & Apply';
      saveBtn.disabled = false;
      document.getElementById('location-status').textContent = 'Location access is optional. You can also enter a city manually.';
      modal.classList.add('active');
      const focusableContent = modal.querySelectorAll(focusableElementsString);
      firstFocusableElement = focusableContent[0];
      lastFocusableElement = focusableContent[focusableContent.length - 1];
      document.addEventListener('keydown', trapFocus);
      firstFocusableElement.focus();
    }

    function closeSettings() {
      settingsSession++;
      pendingLocation = null;
      if(worldClockDraft) activeWorldClocks=worldClockDraft;
      worldClockDraft=null;
      modal.classList.remove('active');
      document.removeEventListener('keydown', trapFocus);
    }

    function trapFocus(e) {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === firstFocusableElement) {
          lastFocusableElement.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastFocusableElement) {
          firstFocusableElement.focus();
          e.preventDefault();
        }
      }
    }

    async function detectLocation() {
      const status = document.getElementById('location-status');
      if (!navigator.geolocation) { status.textContent = "Geolocation is not supported by this browser."; return; }
      status.textContent = "Requesting location permission…";
      const session = settingsSession;
      navigator.geolocation.getCurrentPosition(async position => {
        if (session !== settingsSession) return;
        const { latitude, longitude } = position.coords;
        status.textContent = "Location found. Resolving city…";
        try {
          const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
          if (!response.ok) throw new Error('Reverse geocoding failed');
          const data = await response.json();
          if (session !== settingsSession) return;
          const cityName = data.city || data.locality || data.principalSubdivision || "Detected location";
          const city = [cityName, data.countryName].filter(Boolean).join(", ");
          document.getElementById('set-city').value = city;
          pendingLocation = { city, lat: latitude, lon: longitude };
          status.textContent = `Detected: ${city}. Save settings to apply.`;
        } catch (error) {
          if (session !== settingsSession) return;
          document.getElementById('set-city').value = "Detected location";
          pendingLocation = { city: "Detected location", lat: latitude, lon: longitude };
          status.textContent = "Coordinates detected. Save settings to apply.";
        }
      }, error => {
        if (session !== settingsSession) return;
        status.textContent = error.code === 1 ? "Location permission was denied. Enter a city manually." : "Could not detect location. Enter a city manually.";
      }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
    }

    async function saveSettings() {
      const saveBtn = document.getElementById('saveSettingsBtn');
      const status = document.getElementById('location-status');
      const originalText = saveBtn.textContent;
      const newCity = document.getElementById('set-city').value.trim();
      const session = settingsSession;
      let newLocation = null;

      if (pendingLocation && newCity === pendingLocation.city) {
        newLocation = pendingLocation;
      } else if (newCity && newCity !== currentConfig.location.city) {
        saveBtn.textContent = "Searching city...";
        saveBtn.disabled = true;
        let problem = '';

        try {
          // The geocoder matches place names, so "Paris, France" is searched
          // as "Paris" and the rest is used to pick the right result.
          const [placeName, ...rest] = newCity.split(',').map(part => part.trim());
          const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(placeName)}&count=10&language=en&format=json`);
          if (!geoRes.ok) throw new Error(`Geocoding failed (${geoRes.status})`);
          const geoData = await geoRes.json();
          const qualifiers = rest.filter(Boolean).map(part => part.toLowerCase());
          const match = (geoData.results || []).find(result => qualifiers.every(wanted =>
            [result.country, result.country_code, result.admin1, result.admin2]
              .some(field => String(field || '').toLowerCase() === wanted)
          ));
          if (match) {
            newLocation = { city: newCity, lat: match.latitude, lon: match.longitude };
          } else {
            problem = `Couldn't find "${newCity}". Check the spelling or try just the city name. Nothing has been saved.`;
          }
        } catch (error) {
          console.warn("Geocoding failed:", error);
          problem = "Couldn't reach the city search. Nothing has been saved. Try again, or restore the previous city to save other changes.";
        }

        if (session !== settingsSession) return; // window was closed while searching
        saveBtn.textContent = originalText;
        saveBtn.disabled = false;
        if (problem) {
          status.textContent = problem;
          status.scrollIntoView({ block: 'nearest' });
          return;
        }
      }

      if (newLocation) currentConfig.location = newLocation;
      activeWorldClocks=activeWorldClocks.map(clock=>({...clock}));
      saveWorldClockSettings();
      renderWorldClocks();
      updateWorldClocks();
      worldClockDraft=null;
      currentConfig.preferences = {
        temperatureUnit: document.getElementById('temperature-unit').value,
        clockFormat: document.getElementById('clock-format').value
      };

      for (const key of Object.keys(currentConfig.links)) {
        const nameInput = document.getElementById('name-' + key);
        const urlInput = document.getElementById('url-' + key);
        if (nameInput && urlInput) {
          if (nameInput.value.trim() !== '') currentConfig.links[key].name = nameInput.value.trim();
          if (normalizeLinkUrl(urlInput.value)) currentConfig.links[key].url = normalizeLinkUrl(urlInput.value);
        }
      }

      try { localStorage.setItem('aesthetic_newtab_config', JSON.stringify(currentConfig)); } catch (error) {}
      applyConfig();
      updateClock();

      closeSettings();
    }

    // ---------- SEARCH & SLASH COMMANDS ----------
    let activeSearchUrl = ENGINES[0].url;
    let slashIndex = -1;

    function toggleDropdown(e) {
      e.stopPropagation();
      document.getElementById('engineDropdown').classList.toggle('active');
      document.getElementById('slashMenu').classList.remove('active');
    }

    function setEngine(name, url) {
      document.getElementById('engineName').textContent = name;
      activeSearchUrl = url;
      document.getElementById('searchInput').placeholder = `Search ${name}...`;
      document.getElementById('engineDropdown').classList.remove('active');
      document.getElementById('searchInput').focus();
      // Only dropdown picks come through here; slash commands stay temporary.
      try { localStorage.setItem('nu_tab_engine', name); } catch (error) {}
    }

    function restoreEngine() {
      let savedName = null;
      try { savedName = localStorage.getItem('nu_tab_engine'); } catch (error) {}
      const engine = ENGINES.find(item => item.name === savedName);
      if (engine) setEngine(engine.name, engine.url);
    }

    function handleInput(val) {
      const slashMenu = document.getElementById('slashMenu');
      if (val.startsWith('@')) {
        const prefix = val.slice(1).toLowerCase();
        const matches = Object.entries(QUICK_SHORTCUTS).filter(([key]) => key.startsWith(prefix));
        slashMenu.innerHTML = "";
        matches.forEach(([key, url]) => {
          const item = document.createElement('div');
          item.className = 'slash-item';
          item.innerHTML = `<span class="cmd">@${key}</span> Open ${key}`;
          item.addEventListener('click', () => { window.open(url, '_blank', 'noopener'); document.getElementById('searchInput').value = ''; slashMenu.classList.remove('active'); });
          slashMenu.appendChild(item);
        });
        slashMenu.classList.toggle('active', matches.length > 0);
        slashIndex = -1;
      } else if (val.startsWith('/') || val.startsWith('>')) {
        // Filter while the command is being typed; hide once its query starts.
        const typed = val.slice(1).toLowerCase();
        const isTypingCommand = !/\s/.test(typed);
        if (isTypingCommand) populateSlashMenu(typed);
        slashMenu.classList.toggle('active', isTypingCommand && slashMenu.children.length > 0);
        slashIndex = -1;
      } else {
        slashMenu.classList.remove('active');
      }
    }

    function runSlashCommand(cmd, engineName, url, action) {
      const searchInput = document.getElementById('searchInput');
      document.getElementById('slashMenu').classList.remove('active');
      searchInput.value = '';
      if (action === 'clear' || cmd === 'clear') { searchInput.focus(); return; }
      if (action === 'weather' || cmd === 'weather') { updateWeather(); return; }
      if (action === 'calc' || cmd === 'calc') {
        searchInput.dataset.mode = 'calc'; searchInput.placeholder = 'Enter a calculation, e.g. 12*(4+3)…'; searchInput.focus(); return;
      }
      if (action === 'time' || cmd === 'time') {
        searchInput.dataset.mode = 'time'; searchInput.placeholder = 'Enter a timezone, e.g. Tokyo…'; searchInput.focus(); return;
      }
      if (cmd === 'black') {
        enterBlackout();
        return;
      }

      activeSearchUrl = url;
      document.getElementById('engineName').textContent = engineName;
      searchInput.placeholder = `Search ${engineName}...`;
      searchInput.focus();
    }

    // Arithmetic only (+ - * / % ** and brackets), without eval.
    function calculate(expression) {
      const tokens = expression.match(/\d+(\.\d*)?|\.\d+|\*\*|[+\-*\/%()]|\S/g) || [];
      let i = 0;
      const sum = () => { let v = product(); while (tokens[i] === '+' || tokens[i] === '-') v = tokens[i++] === '+' ? v + product() : v - product(); return v; };
      const product = () => {
        let v = power();
        while (['*', '/', '%'].includes(tokens[i])) { const op = tokens[i++], r = power(); v = op === '*' ? v * r : op === '/' ? v / r : v % r; }
        return v;
      };
      const power = () => { const v = unary(); if (tokens[i] !== '**') return v; i++; return v ** power(); };
      const unary = () => {
        if (tokens[i] === '-') { i++; return -unary(); }
        if (tokens[i] === '+') { i++; return unary(); }
        if (tokens[i] === '(') { i++; const v = sum(); if (tokens[i++] !== ')') throw new Error('Missing bracket'); return v; }
        const t = tokens[i++];
        if (!/^(\d|\.\d)/.test(t || '')) throw new Error('Invalid expression');
        return Number(t);
      };
      const result = sum();
      if (i !== tokens.length) throw new Error('Invalid expression');
      return result;
    }

    function triggerSearch() {
      const input = document.getElementById('searchInput');
      const raw = input.value.trim();
      if (!raw) return;
      if (input.dataset.mode === 'calc') {
        try {
          if (!/^[0-9+\-*/().%\s]+$/.test(raw)) throw new Error("Invalid expression");
          const result = calculate(raw);
          if (!Number.isFinite(result)) throw new Error("Invalid result");
          input.value = String(result); input.dataset.mode = ""; input.placeholder = "Search the web…";
        } catch { input.value = "Invalid calculation"; }
        return;
      }
      if (input.dataset.mode === 'time') {
        const zone = raw.toLowerCase().includes('tokyo') ? 'Asia/Tokyo' : raw.toLowerCase().includes('london') ? 'Europe/London' : raw.toLowerCase().includes('new york') ? 'America/New_York' : raw.toLowerCase().includes('sydney') ? 'Australia/Sydney' : raw;
        try { input.value = new Intl.DateTimeFormat([], { timeZone: zone, dateStyle: 'medium', timeStyle: 'long' }).format(new Date()); }
        catch { input.value = "Unknown timezone. Try Tokyo, Sydney, London or New York."; }
        input.dataset.mode = ""; input.placeholder = "Search the web…"; return;
      }
      const typedCommand = raw.match(/^[\/>]\s*(\S+)\s*([\s\S]*)$/);
      if (typedCommand) {
        const command = typedCommand[1].toLowerCase();
        const query = typedCommand[2].trim();
        document.getElementById('slashMenu').classList.remove('active');
        if (command === 'blackout') { input.value = ''; enterBlackout(); return; }
        if (command === 'help') { input.value = SLASH_COMMANDS.map(item => '/' + item.cmd).join('  '); return; }
        const found = SLASH_COMMANDS.find(item => item.cmd === command);
        if (found) {
          if (query && found.url) { window.location.href = found.url + encodeURIComponent(query); return; }
          runSlashCommand(found.cmd, found.name, found.url, found.action);
          if (query && (found.action === 'calc' || found.action === 'time')) { input.value = query; triggerSearch(); }
          return;
        }
      }
      if (raw.startsWith('@')) {
        const target = QUICK_SHORTCUTS[raw.slice(1).toLowerCase()];
        if (target) { window.open(target, '_blank', 'noopener'); input.value = ''; return; }
      }
      window.location.href = activeSearchUrl + encodeURIComponent(raw);
    }

    function handleSearchKeydown(e) {
      if (e.defaultPrevented) return; // already handled by repository suggestions
      const slashMenu = document.getElementById('slashMenu');
      const items = slashMenu.querySelectorAll('.slash-item');
      
      if (slashMenu.classList.contains('active')) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          slashIndex = (slashIndex + 1) % items.length;
          updateSlashSelection(items);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          slashIndex = (slashIndex - 1 + items.length) % items.length;
          updateSlashSelection(items);
        } else if (e.key === 'Enter' && slashIndex >= 0) {
          e.preventDefault();
          items[slashIndex].click();
        } else if (e.key === 'Escape') {
          slashMenu.classList.remove('active');
          slashIndex = -1;
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        triggerSearch();
      }
    }

    function updateSlashSelection(items) {
      items.forEach((item, i) => {
        item.classList.toggle('selected', i === slashIndex);
        if (i === slashIndex) {
          item.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    // ---------- WORLD BRIEFING / OPTIONAL STEALTH MODELS ----------
    const stealthWidget = document.getElementById('stealth-widget');
    const briefingTitle = document.getElementById('briefing-title');
    let briefingMode = 'news';
    let worldHeadlines = [];
    const stealthList = document.getElementById('stealth-list');
    const stealthCount = document.getElementById('stealth-count');
    const FALLBACK_STEALTH_MODELS = [
       { name: 'Iceman Contributor', description: 'Free tokens on OpenCode Go. Reasoning, tool calls, 262K context.', platform: 'OpenCode Go' },
      { name: 'Glyph Cluster', description: '256K context, function calling and streamed replies.', platform: 'Vercel & Command Code' }
    ];

    window.currentStealthModels = FALLBACK_STEALTH_MODELS;

    function getSeenModels() {
      try {
        const stored = localStorage.getItem('stealth_seen');
        const parsed = stored ? JSON.parse(stored) : [];
        return Array.isArray(parsed) ? parsed.filter(name => typeof name === 'string') : [];
      } catch (error) {
        return [];
      }
    }

    function saveSeenModels(models) {
      try {
        localStorage.setItem('stealth_seen', JSON.stringify(models.map(model => model.name)));
      } catch (error) {}
    }

    function renderStealthModels(models) {
      const fragment = document.createDocumentFragment();
      models.forEach(model => {
        const item = document.createElement('div');
        item.className = 'stealth-item';
        // textContent keeps remote data as plain text, never as HTML.
        [
          ['stealth-name', model.name ?? 'Unnamed model'],
          ['stealth-desc', model.description ?? ''],
          ['stealth-platform', model.platform ?? 'Unknown platform']
        ].forEach(([className, text]) => {
          const span = document.createElement('span');
          span.className = className;
          span.textContent = String(text);
          item.appendChild(span);
        });
        fragment.appendChild(item);
      });

      const siteLink = document.createElement('a');
      siteLink.className = 'stealth-site-link';
      siteLink.href = 'https://stealthmodels.com/models';
      siteLink.target = '_blank';
      siteLink.rel = 'noopener noreferrer';
      siteLink.setAttribute('aria-label', 'Visit Stealth Models website');
      siteLink.innerHTML = '<span>Visit Stealth Models</span><svg viewBox="0 0 16 16" aria-hidden="true" fill="none"><path d="M6 3h7v7M13 3 6 10M11 9v4H3V5h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      fragment.appendChild(siteLink);

      stealthList.replaceChildren(fragment);
      stealthCount.textContent = `(${models.length})`;
    }

    function relativeHeadlineTime(value) {
      const date = new Date(value);
      if (!Number.isFinite(date.getTime())) return '';
      const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
      if (minutes < 60) return minutes + 'm ago';
      const hours = Math.round(minutes / 60);
      if (hours < 24) return hours + 'h ago';
      return Math.round(hours / 24) + 'd ago';
    }

    function renderWorldHeadlines(items) {
      const fragment = document.createDocumentFragment();
      items.slice(0, 5).forEach(item => {
        const link = document.createElement('a');
        link.className = 'headline-item';
        link.href = item.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const title = document.createElement('span');
        title.className = 'headline-title';
        title.textContent = item.title;
        const meta = document.createElement('span');
        meta.className = 'headline-meta';
        meta.textContent = [item.source || 'BBC News', relativeHeadlineTime(item.publishedAt)].filter(Boolean).join(' · ');
        link.append(title, meta);
        fragment.appendChild(link);
      });
      stealthList.replaceChildren(fragment);
      stealthCount.textContent = '(' + items.length + ')';
    }

    let worldNewsUpdatedAt = null;
    let worldNewsRefreshButton = null;
    let worldNewsUpdatedLabel = null;
    function ensureNewsRefreshControls() {
      if (worldNewsRefreshButton) return;
      const host = document.getElementById('briefingToolbar');
      if (!host) return;
      worldNewsRefreshButton = document.createElement('button');
      worldNewsRefreshButton.type = 'button'; worldNewsRefreshButton.className = 'news-refresh-control';
      worldNewsRefreshButton.textContent = '↻ Refresh';
      worldNewsRefreshButton.addEventListener('click', () => loadWorldHeadlines(true));
      worldNewsUpdatedLabel = document.createElement('span');
      worldNewsUpdatedLabel.className = 'news-updated-label'; worldNewsUpdatedLabel.setAttribute('aria-live','polite');
      host.append(worldNewsUpdatedLabel, worldNewsRefreshButton);
    }
    function updateNewsRefreshStatus() {
      ensureNewsRefreshControls();
      if (worldNewsUpdatedLabel) worldNewsUpdatedLabel.textContent = worldNewsUpdatedAt ? 'Updated ' + new Date(worldNewsUpdatedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : 'Not yet refreshed';
    }
    async function loadWorldHeadlines(force = false) {
      ensureNewsRefreshControls();
      if (worldNewsRefreshButton) { worldNewsRefreshButton.disabled = true; worldNewsRefreshButton.textContent = '↻ Updating…'; }
      try {
        const response = await fetch('/api/news' + (force ? '?refresh=1' : ''), { headers: { Accept: 'application/json' }, cache: 'no-store' });
        if (!response.ok) throw new Error('News request failed: ' + response.status);
        const payload = await response.json();
        if (!Array.isArray(payload.items) || !payload.items.length) throw new Error('No headlines returned');
        worldHeadlines = payload.items;
        worldNewsUpdatedAt = payload.updatedAt || new Date().toISOString();
        updateNewsRefreshStatus();
        if (briefingMode === 'news') renderWorldHeadlines(worldHeadlines);
      } catch (error) {
        console.warn('World headlines unavailable:', error);
        if (worldNewsUpdatedLabel) worldNewsUpdatedLabel.textContent = worldNewsUpdatedAt ? 'Refresh failed · showing previous update' : 'Refresh failed';
        if (briefingMode === 'news' && !worldHeadlines.length) {
          stealthList.innerHTML = '<div class="briefing-status">Could not load the news feed. Try again shortly.</div>';
        }
      } finally {
        if (worldNewsRefreshButton) { worldNewsRefreshButton.disabled = false; worldNewsRefreshButton.textContent = '↻ Refresh'; }
      }
    }

    function setBriefingMode(mode) {
      briefingMode = mode === 'models' ? 'models' : 'news';
      const isModels = briefingMode === 'models';
      briefingTitle.textContent = isModels ? 'Stealth Models' : 'World News';
      document.querySelectorAll('[data-briefing-mode]').forEach(button => {
        const active = button.dataset.briefingMode === briefingMode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      stealthWidget.classList.add('expanded');
      if (isModels) {
        renderStealthModels(window.currentStealthModels || FALLBACK_STEALTH_MODELS);
        checkStealthModels();
      } else if (worldHeadlines.length) {
        renderWorldHeadlines(worldHeadlines);
      } else {
        loadWorldHeadlines();
      }
    }

    function toggleWidget(e) {
      if (e) e.stopPropagation();
      stealthWidget.classList.toggle('expanded');
      if (!stealthWidget.classList.contains('expanded')) return;
      if (stealthWidget.classList.contains('has-new')) setBriefingMode('models');
      else if (briefingMode === 'models') markModelsSeen();
    }

    function markModelsSeen() {
      stealthWidget.classList.remove('has-new');
      saveSeenModels(window.currentStealthModels || []);
    }

    async function checkStealthModels() {
      const WORKER_URL = 'https://stealth.ayanzahnon.workers.dev/';
      try {
        const controller = new AbortController();
       const timeoutId = setTimeout(() => controller.abort(), 12000);
       let response;
       try {
         response = await fetch(`${WORKER_URL}?_=${Date.now()}`, { cache: 'no-store', signal: controller.signal });
       } finally {
         clearTimeout(timeoutId);
       }
        if (!response.ok) throw new Error(`Worker request failed (${response.status})`);
        const models = await response.json();
        if (!Array.isArray(models) || models.length === 0) throw new Error('Worker returned no models');
        
        const safeModels = models.filter(model => model && typeof model === 'object').map(model => ({
          name: String(model.name ?? 'Unnamed model'),
          description: String(model.description ?? ''),
          platform: String(model.platform ?? 'Unknown platform')
        }));

        if (safeModels.length === 0) throw new Error('Worker returned no usable models');

        window.currentStealthModels = safeModels;
        const viewing = briefingMode === 'models' && stealthWidget.classList.contains('expanded');
        if (briefingMode === 'models') renderStealthModels(safeModels);

        const seenModels = getSeenModels();
        const hasNewModel = safeModels.some(model => !seenModels.includes(model.name));

        if (viewing) markModelsSeen();
        else stealthWidget.classList.toggle('has-new', hasNewModel);
      } catch (error) {
        console.warn('Stealth model refresh failed; keeping existing models:', error);
      }
    }

    // ---------- BLACKOUT MODE ----------
    let isBlackout = false;
    const body = document.body;

    function enterBlackout() {
      if (isBlackout) return;
      isBlackout = true;
      body.classList.add('blackout-mode');
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (document.documentElement.webkitRequestFullscreen) {
        document.documentElement.webkitRequestFullscreen().catch(() => {});
      }
    }

    function exitBlackout() {
      if (!isBlackout) return;
      isBlackout = false;
      body.classList.remove('blackout-mode');
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitFullscreenElement) {
        document.webkitExitFullscreen().catch(() => {});
      }
    }

    // ---------- IMAGE FALLBACKS ----------
    function setupImageFallbacks() {
      document.querySelectorAll('img.custom-brand-icon').forEach(img => {
        img.addEventListener('error', function() {
          if (this.dataset.proxyTried) {
            this.style.display = 'none';
            this.parentElement.classList.add('fallback-text');
          } else {
            this.dataset.proxyTried = '1';
            this.src = `https://images.weserv.nl/?url=${encodeURIComponent(this.src)}`;
          }
        });
      });
    }

    // ---------- EVENT LISTENERS ----------
    function setupEventListeners() {
      // Settings Buttons
      document.getElementById('settings-btn').addEventListener('click', openSettings);
      document.getElementById('closeSettingsBtn').addEventListener('click', closeSettings);
      document.getElementById('cancelSettingsBtn').addEventListener('click', closeSettings);
      document.getElementById('saveSettingsBtn').addEventListener('click', saveSettings);
      document.getElementById('detectLocationBtn').addEventListener('click', detectLocation);
      document.getElementById('addWorldClockBtn').addEventListener('click', addWorldClock);
      document.getElementById('newWorldClockZone').addEventListener('input',event=>event.target.setCustomValidity(''));
      document.getElementById('newWorldClockZone').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();addWorldClock();}});
      
      // Theme Controls
      document.getElementById('theme-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        const themeControls = document.getElementById('theme-controls');
        themeControls.classList.toggle('active');
        document.getElementById('theme-btn').classList.toggle('active');

      });

      document.getElementById('hue-slider').addEventListener('input', applyTheme);
      document.getElementById('background-hue-slider').addEventListener('input', () => {
        applyBackgroundHue();
        applyBackgroundAdjustments();
      });
      document.getElementById('background-sat-slider').addEventListener('input', applyBackgroundAdjustments);
      document.getElementById('background-contrast-slider').addEventListener('input', applyBackgroundAdjustments);
      document.getElementById('sat-slider').addEventListener('input', applyTheme);
      document.getElementById('contrast-slider').addEventListener('input', applyTheme);
      document.getElementById('themePresetGrid').addEventListener('click', (event) => {
        const button = event.target.closest('.theme-preset');
        if (button) applyAesthetic(button.dataset.preset);
      });
      document.getElementById('wallpaperGrid').addEventListener('click', (event) => {
        const button = event.target.closest('.wallpaper-preset');
        if (button) applyWallpaper(button.dataset.wallpaper);
      });
      const canUsePointerMotion = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      if (canUsePointerMotion) {
        let parallaxFrame = 0;
        let pointerX = 0.5;
        let pointerY = 0.5;
        window.addEventListener('pointermove', (event) => {
          pointerX = event.clientX / Math.max(1, window.innerWidth);
          pointerY = event.clientY / Math.max(1, window.innerHeight);
          if (parallaxFrame) return;
          parallaxFrame = requestAnimationFrame(() => {
            document.documentElement.style.setProperty('--ambient-drift-x', `${((pointerX - 0.5) * -16).toFixed(1)}px`);
            document.documentElement.style.setProperty('--ambient-drift-y', `${((pointerY - 0.5) * -12).toFixed(1)}px`);
            parallaxFrame = 0;
          });
        }, { passive: true });
      }
      // Motion FX is on by default because this dashboard is intentionally
      // expressive; users can switch it off and the preference is remembered.
      const motionFxToggle = document.getElementById('motionFxToggle');
      let savedMotionFx = null;
      try { savedMotionFx = localStorage.getItem('nu_tab_motion_fx'); } catch (_) {}
      let motionFxEnabled = savedMotionFx !== 'off';
      motionFxToggle.checked = motionFxEnabled;
      document.body.classList.toggle('motion-fx-enabled', motionFxEnabled);

      // Tile illumination is split into two independent, persistent layers.
      const rainbowLightsToggle = document.getElementById('rainbowLightsToggle');
      const neonBorderToggle = document.getElementById('neonBorderToggle');
      const reflectiveInteriorsToggle = document.getElementById('reflectiveInteriorsToggle');
      const hyperspeedRainbowToggle = document.getElementById('hyperspeedRainbowToggle');
      let rainbowLightsEnabled = true;
      let neonBorderEnabled = true;
      let reflectiveInteriorsEnabled = true;
      let hyperspeedEnabled = true;
      let hyperspeedRainbowEnabled = false;
      try {
        const oldLighting = localStorage.getItem('nu_tab_tile_lighting');
        const legacyHyperspeed = localStorage.getItem('nu_tab_hyperspeed');
        const savedNeonBorder = localStorage.getItem('nu_tab_neon_border');
        const savedReflectiveInteriors = localStorage.getItem('nu_tab_reflective_interiors');
        rainbowLightsEnabled = localStorage.getItem('nu_tab_rainbow_lights') !== 'off';
        // Migrate the old combined switch into both new switches unless either
        // new preference has already been saved independently.
        neonBorderEnabled = savedNeonBorder === null ? legacyHyperspeed !== 'off' : savedNeonBorder !== 'off';
        reflectiveInteriorsEnabled = savedReflectiveInteriors === null ? legacyHyperspeed !== 'off' : savedReflectiveInteriors !== 'off';
        hyperspeedRainbowEnabled = localStorage.getItem('nu_tab_hyperspeed_rainbow') === 'on';
        if (oldLighting === 'hyperspeed' && localStorage.getItem('nu_tab_rainbow_lights') === null) rainbowLightsEnabled = false;
      } catch (_) {}
      hyperspeedEnabled = neonBorderEnabled || reflectiveInteriorsEnabled;
      function applyMotionLayers() {
        hyperspeedEnabled = neonBorderEnabled || reflectiveInteriorsEnabled;
        document.body.classList.toggle('rainbow-lights-enabled', rainbowLightsEnabled);
        document.body.classList.toggle('hyperspeed-enabled', hyperspeedEnabled);
        document.body.classList.toggle('neon-border-enabled', neonBorderEnabled);
        document.body.classList.toggle('reflective-interiors-enabled', reflectiveInteriorsEnabled);
        document.body.classList.toggle('hyperspeed-rainbow-enabled', hyperspeedRainbowEnabled);
        document.body.classList.toggle('hyperspeed-static-colour', !hyperspeedRainbowEnabled);
        rainbowLightsToggle.checked = rainbowLightsEnabled;
        neonBorderToggle.checked = neonBorderEnabled;
        reflectiveInteriorsToggle.checked = reflectiveInteriorsEnabled;
        hyperspeedRainbowToggle.checked = hyperspeedRainbowEnabled;
      }
      const hyperspeedStyleSelect = document.getElementById('hyperspeedStyle');
      let hyperspeedStyle = 'prism';
      try {
        const savedTrailStyle = localStorage.getItem('nu_tab_hyperspeed_style');
        if (['prism','comet','plasma','glitch','random'].includes(savedTrailStyle)) hyperspeedStyle = savedTrailStyle;
      } catch (_) {}
      hyperspeedStyleSelect.value = hyperspeedStyle;
      hyperspeedStyleSelect.addEventListener('change', () => {
        hyperspeedStyle = hyperspeedStyleSelect.value;
        try { localStorage.setItem('nu_tab_hyperspeed_style',hyperspeedStyle); } catch (_) {}
      });
      applyMotionLayers();
      rainbowLightsToggle.addEventListener('change', () => {
        rainbowLightsEnabled = rainbowLightsToggle.checked;
        try { localStorage.setItem('nu_tab_rainbow_lights', rainbowLightsEnabled ? 'on' : 'off'); } catch (_) {}
        applyMotionLayers();
      });
      neonBorderToggle.addEventListener('change', () => {
        neonBorderEnabled = neonBorderToggle.checked;
        try { localStorage.setItem('nu_tab_neon_border', neonBorderEnabled ? 'on' : 'off'); } catch (_) {}
        applyMotionLayers();
      });
      reflectiveInteriorsToggle.addEventListener('change', () => {
        reflectiveInteriorsEnabled = reflectiveInteriorsToggle.checked;
        try { localStorage.setItem('nu_tab_reflective_interiors', reflectiveInteriorsEnabled ? 'on' : 'off'); } catch (_) {}
        applyMotionLayers();
      });
      // Dramatic 3D hover presets are independent of the rainbow and trail layers.
      hyperspeedRainbowToggle.addEventListener('change', () => {
         hyperspeedRainbowEnabled = hyperspeedRainbowToggle.checked;
         try { localStorage.setItem('nu_tab_hyperspeed_rainbow', hyperspeedRainbowEnabled ? 'on' : 'off'); } catch (_) {}
         applyMotionLayers();
       });
       const motionStyleSelect = document.getElementById('motionStyleSelect');
      const motionIntensity = document.getElementById('motionIntensity');
      const motionStyles = ['orbit','flip','zero-g','rubber','glitch','vortex','hyperpop','chaos'];
      let motionStyle = 'orbit';
      let motionPower = '2';
      try {
        const storedStyle = localStorage.getItem('nu_tab_motion_style');
        if (motionStyles.includes(storedStyle)) motionStyle = storedStyle;
        motionPower = localStorage.getItem('nu_tab_motion_intensity') || '2';
      } catch (_) {}
      motionStyleSelect.value = motionStyle;
      motionIntensity.value = motionPower;
      document.body.dataset.motionStyle = motionStyle;
      document.body.dataset.motionIntensity = motionPower;
      motionStyleSelect.addEventListener('change', () => {
        motionStyle = motionStyles.includes(motionStyleSelect.value) ? motionStyleSelect.value : 'orbit';
        document.body.dataset.motionStyle = motionStyle;
        try { localStorage.setItem('nu_tab_motion_style',motionStyle); } catch (_) {}
      });
      motionIntensity.addEventListener('input', () => {
        motionPower = motionIntensity.value;
        document.body.dataset.motionIntensity = motionPower;
        document.documentElement.style.setProperty('--motion-depth', motionPower === '1' ? '.65' : motionPower === '3' ? '1.45' : '1');
        document.documentElement.style.setProperty('--motion-scale', motionPower === '1' ? '1.025' : motionPower === '3' ? '1.13' : '1.07');
        try { localStorage.setItem('nu_tab_motion_intensity',motionPower); } catch (_) {}
      });
      document.documentElement.style.setProperty('--motion-depth', motionPower === '1' ? '.65' : motionPower === '3' ? '1.45' : '1');
      document.documentElement.style.setProperty('--motion-scale', motionPower === '1' ? '1.025' : motionPower === '3' ? '1.13' : '1.07');

      function playDashboardEntrance() {
        if (!motionFxEnabled || !Element.prototype.animate) return;
        const panels = Array.from(document.querySelectorAll('.dashboard-row .category-group'));
        panels.forEach((panel, index) => {
          const entrance = panel.animate([
            { opacity: 0, transform: 'translateY(24px) scale(.94)', filter: 'blur(12px)' },
            { opacity: 1, transform: 'translateY(-3px) scale(1.012)', filter: 'blur(0)' , offset: .78 },
            { opacity: 1, transform: 'none', filter: 'none' }
          ], { duration: 1050, delay: index * 100, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
          entrance.addEventListener('finish', () => entrance.cancel(), { once: true });
        });

        const tileVariants = [
          [
            { opacity: 0, transform: 'perspective(1000px) rotateX(-88deg) translateY(48px) scale(.78)', filter: 'blur(9px)' },
            { opacity: 1, transform: 'perspective(1000px) rotateX(13deg) translateY(-7px) scale(1.055)', filter: 'blur(0)', offset: .72 },
            { opacity: 1, transform: 'none', filter: 'none' }
          ],
          [
            { opacity: 0, transform: 'perspective(1000px) rotateY(-96deg) scaleX(.18) translateX(-30px)', filter: 'blur(8px)' },
            { opacity: 1, transform: 'perspective(1000px) rotateY(13deg) scaleX(1.06)', filter: 'blur(0)', offset: .72 },
            { opacity: 1, transform: 'none', filter: 'none' }
          ],
          [
            { opacity: 0, transform: 'perspective(1000px) rotateZ(32deg) rotateY(58deg) scale(.32) translateY(42px)', filter: 'blur(10px)' },
            { opacity: 1, transform: 'perspective(1000px) rotateZ(-5deg) rotateY(-8deg) scale(1.07)', filter: 'blur(0)', offset: .72 },
            { opacity: 1, transform: 'none', filter: 'none' }
          ],
          [
            { opacity: 0, transform: 'translateY(76px) scale(.56)', filter: 'blur(11px)' },
            { opacity: 1, transform: 'translateY(-8px) scale(1.08)', filter: 'blur(0)', offset: .7 },
            { opacity: 1, transform: 'none', filter: 'none' }
          ]
        ];
        const tiles = Array.from(document.querySelectorAll('.dashboard-container .tile'));
        tiles.forEach((tile, index) => {
          const frames = tileVariants[Math.floor(Math.random() * tileVariants.length)];
          const entrance = tile.animate(frames, {
            duration: 1180,
            delay: 140 + index * 54 + Math.random() * 80,
            easing: 'cubic-bezier(.16,1,.3,1)',
            fill: 'both'
          });
          entrance.addEventListener('finish', () => entrance.cancel(), { once: true });
        });
      }

      motionFxToggle.addEventListener('change', () => {
        motionFxEnabled = motionFxToggle.checked;
        document.body.classList.toggle('motion-fx-enabled', motionFxEnabled);
        try { localStorage.setItem('nu_tab_motion_fx', motionFxEnabled ? 'on' : 'off'); } catch (_) {}
        if (motionFxEnabled) playDashboardEntrance();
      });

      playDashboardEntrance();

      // Shared pointer tracker: use elementFromPoint so nested text/icons never break target detection.
      if (canUsePointerMotion) {
        const motionTargets = '.tile, .weather, .world-clock, .search-form, .search-engine-btn, .action-btn';
        const trailStyles = ['prism','comet','plasma','glitch'];
        let previousPointer = null;
        let litTarget = null;  // fire once per visit, not on every move
        let activeHyperTarget = null;
        const hyperTimers = new WeakMap();
        const hyperFrames = new WeakMap();
        const igniteHyperTarget = (entry) => {
          const {target,dx,dy,speed} = entry;
          if (!hyperspeedEnabled || !target?.isConnected) return;
          if (activeHyperTarget && activeHyperTarget !== target) {
            const previous = activeHyperTarget;
            const previousFrame = hyperFrames.get(previous);
            if (previousFrame) cancelAnimationFrame(previousFrame);
            const previousTimer = hyperTimers.get(previous);
            if (previousTimer) clearTimeout(previousTimer);
            previous.classList.remove('hyperdrive');
            previous.removeAttribute('data-hyper-style');
            hyperFrames.delete(previous);
            hyperTimers.delete(previous);
          }
          activeHyperTarget = target;
          const direction = Math.atan2(dy,dx)*180/Math.PI;
          const interfaceHue = Number.parseInt(document.getElementById('hue-slider')?.value || '250',10);
          const hue = hyperspeedRainbowEnabled ? (190+direction+Math.min(145,speed*55)+Math.random()*48+720)%360 : (Number.isFinite(interfaceHue) ? interfaceHue : 250);
          const alternateHue = hyperspeedRainbowEnabled ? (hue+112+Math.random()*42)%360 : hue;
          const intensity = Math.min(1,Math.max(.48,speed/1.35));
          const style = hyperspeedStyle === 'random' ? trailStyles[Math.floor(Math.random()*trailStyles.length)] : hyperspeedStyle;
          target.style.setProperty('--hyper-hue',hue.toFixed(1));
          target.style.setProperty('--hyper-hue-alt',alternateHue.toFixed(1));
          target.style.setProperty('--hyper-intensity',intensity.toFixed(2));
          target.dataset.hyperStyle = style;
          target.classList.remove('hyperdrive');
          const oldFrame = hyperFrames.get(target);
          if (oldFrame) cancelAnimationFrame(oldFrame);
          hyperFrames.set(target,requestAnimationFrame(() => {
            hyperFrames.delete(target);
            if (target.isConnected) target.classList.add('hyperdrive');
          }));
          const oldTimer = hyperTimers.get(target);
          if (oldTimer) clearTimeout(oldTimer);
          // Always clear the burst, even if reduced-motion settings or CSS overrides suppress animationend.
          hyperTimers.set(target,setTimeout(() => {
            target.classList.remove('hyperdrive');
            target.removeAttribute('data-hyper-style');
            hyperTimers.delete(target);
            if (activeHyperTarget === target) activeHyperTarget = null;
          },1150));
        };
        let pointerFrame = 0;
        let latestPointer = null;
        const processPointerMove = (point) => {
          if (!motionFxEnabled && !rainbowLightsEnabled && !hyperspeedEnabled) { previousPointer=null; litTarget=null; return; }
          const now = point.timeStamp || performance.now();
          const dx = previousPointer ? point.clientX-previousPointer.x : 0;
          const dy = previousPointer ? point.clientY-previousPointer.y : 0;
          const elapsed = previousPointer ? Math.max(8,now-previousPointer.time) : 16;
          const speed = Math.hypot(dx,dy)/elapsed;
          previousPointer = {x:point.clientX,y:point.clientY,time:now};
          const underPointer = document.elementFromPoint(point.clientX,point.clientY);
          const target = underPointer?.closest?.(motionTargets);
          if (!target) { litTarget=null; return; }
          const rect = target.getBoundingClientRect();
          const x = ((point.clientX-rect.left)/Math.max(1,rect.width))*100;
          const y = ((point.clientY-rect.top)/Math.max(1,rect.height))*100;
          target.style.setProperty('--tile-light-x',x.toFixed(1)+'%');
          target.style.setProperty('--tile-light-y',y.toFixed(1)+'%');
          target.style.setProperty('--tile-tilt-x',(((x-50)/50)*5.5).toFixed(2)+'deg');
          target.style.setProperty('--tile-tilt-y',(((50-y)/50)*5.5).toFixed(2)+'deg');
          if (!hyperspeedEnabled) { litTarget=null; return; }
          if (target !== litTarget) {
            litTarget=target;
            igniteHyperTarget({target,dx,dy,speed});
          }
        };
        // Coalesce high-frequency pointer events to one geometry/style pass per frame.
        document.addEventListener('pointermove',(event) => {
          latestPointer = {clientX:event.clientX,clientY:event.clientY,timeStamp:event.timeStamp};
          if (pointerFrame) return;
          pointerFrame = requestAnimationFrame(() => {
            pointerFrame = 0;
            const point = latestPointer;
            latestPointer = null;
            if (point) processPointerMove(point);
          });
        },{passive:true,capture:true});
        document.addEventListener('pointerout',(event) => {
          const target = event.target?.closest?.(motionTargets);
          if (target && !target.contains(event.relatedTarget)) {
            litTarget=null;
            target.style.removeProperty('--tile-light-x');
            target.style.removeProperty('--tile-light-y');
            target.style.removeProperty('--tile-tilt-x');
            target.style.removeProperty('--tile-tilt-y');
          }
          if (!event.relatedTarget?.closest?.(motionTargets)) previousPointer=null;
        },true);
      }

      // Entrance choreography returns as small, tactile hover gestures across the UI.
      if (canUsePointerMotion && Element.prototype.animate) {
        const hoverTargets = '.tile, .action-btn';  // weather, clocks and search stay still
        const hoverVariants = [
          [{transform:'translateY(0) rotate(0) scale(1)'},{transform:'translateY(-4px) rotate(-3deg) scale(1.12)'},{transform:'translateY(0) rotate(0) scale(1)'}],
          [{transform:'perspective(500px) rotateY(0)'},{transform:'perspective(500px) rotateY(22deg) scale(1.08)'},{transform:'perspective(500px) rotateY(0)'}],
          [{transform:'translateY(0) scale(1)'},{transform:'translateY(-7px) scale(1.16)'},{transform:'translateY(1px) scale(.98)'},{transform:'translateY(0) scale(1)'}],
          [{transform:'rotate(0) scale(1)'},{transform:'rotate(180deg) scale(1.12)'},{transform:'rotate(360deg) scale(1)'}]
        ];
        const hoverAnimations = new WeakMap();
        document.addEventListener('pointerover',(event) => {
          const surface=event.target?.closest?.(hoverTargets);
          if (!surface || surface.contains(event.relatedTarget)) return;
          if (!motionFxEnabled) return;
          let movingPart;
          if (surface.matches('.tile')) movingPart=surface.querySelector('.icon') || surface;
          else movingPart=surface;
          const previous=hoverAnimations.get(movingPart);
          if (previous) previous.cancel();
          const frames=hoverVariants[Math.floor(Math.random()*hoverVariants.length)];
          const animation=movingPart.animate(frames,{duration:620+Math.random()*260,easing:'cubic-bezier(.16,1,.3,1)'});
          hoverAnimations.set(movingPart,animation);
          animation.addEventListener('finish',()=>{animation.cancel();if(hoverAnimations.get(movingPart)===animation)hoverAnimations.delete(movingPart);},{once:true});
        },true);
      }
      document.getElementById('weatherAmbienceToggle').addEventListener('change', (event) => {
        try { localStorage.setItem('nu_tab_weather_ambience', String(event.target.checked)); } catch (error) {}
        window.pixelWorld?.setMotionEnabled(event.target.checked);
        setWeatherAtmosphere(lastWeatherData);
      });
      
      // Modal Overlay Click
      modal.addEventListener('click', (e) => {
        if (e.target.id === 'settings-modal') closeSettings();
      });

      // Search & Input
      document.getElementById('searchForm').addEventListener('submit', (e) => {
        e.preventDefault();
        triggerSearch();
      });
      const searchInput = document.getElementById('searchInput');
      searchInput.addEventListener('input', (e) => handleInput(e.target.value));
      searchInput.addEventListener('keydown', handleSearchKeydown);
      
      // Search Engine Dropdown
      document.getElementById('engineBtn').addEventListener('click', toggleDropdown);
      
      // Global Click to close menus
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.top-controls')) {
          document.getElementById('theme-controls').classList.remove('active');
          document.getElementById('theme-btn').classList.remove('active');
        }
        if (!e.target.closest('.dropdown-container')) {
          document.getElementById('engineDropdown').classList.remove('active');
        }
        if (!e.target.closest('.search-wrapper')) {
          document.getElementById('slashMenu').classList.remove('active');
        }
        if (!e.target.closest('#stealth-widget') && stealthWidget.classList.contains('expanded')) {
          stealthWidget.classList.remove('expanded');
        }
      });

      // Keyboard Shortcuts
      document.addEventListener('keydown', (e) => {
        if (e.key === '/' || (e.metaKey && e.key === 'k') || (e.ctrlKey && e.key === 'k')) {
          if (document.activeElement.tagName !== 'INPUT' && !modal.classList.contains('active')) {
            e.preventDefault();
            searchInput.focus();
          }
        }
        if (e.key === 'Escape' && modal.classList.contains('active')) {
          closeSettings();
          document.getElementById('settings-btn').focus();
        }
        if (e.key === 'Escape' && isBlackout) exitBlackout();
      });

      // World briefing: the header expands/collapses; tabs switch the content.
      document.getElementById('widgetHeader').addEventListener('click', toggleWidget);
      document.querySelectorAll('[data-briefing-mode]').forEach(button => {
        button.addEventListener('click', event => {
          event.stopPropagation();
          setBriefingMode(button.dataset.briefingMode);
        });
      });

      // Blackout
      document.getElementById('blackoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        enterBlackout();
      });
      document.getElementById('blackoutExit').addEventListener('dblclick', exitBlackout);
      document.getElementById('blackoutHint').addEventListener('click', exitBlackout);
      document.addEventListener('fullscreenchange', () => {
        if (!document.fullscreenElement && isBlackout) exitBlackout();
      });
      document.addEventListener('webkitfullscreenchange', () => {
        if (!document.webkitFullscreenElement && isBlackout) exitBlackout();
      });
    }
