import { addFolder, childrenOf, linksUnder, move, pathTo } from './tree'
import type { Id, Link, Tree } from './types'
import { hostOf } from './url'

interface Rule {
  name: string
  /** "site.com", or "site.com/section" for one part of it. */
  sites: string
  /** Words in a title that settle it alone. */
  strong?: string
  /** Words that only count alongside another clue, because they have other meanings. */
  weak?: string
}

const RULES: Rule[] = [
  {
    name: 'AI',
    sites: `openai.com chatgpt.com claude.ai anthropic.com gemini.google.com aistudio.google.com
      perplexity.ai huggingface.co midjourney.com poe.com character.ai mistral.ai ollama.com
      lmstudio.ai civitai.com replicate.com suno.com runwayml.com elevenlabs.io deepseek.com
      x.ai grok.com notebooklm.google.com copilot.microsoft.com cursor.com groq.com leonardo.ai
      openrouter.ai lovable.dev v0.dev bolt.new udio.com pika.art ideogram.ai stability.ai
      phind.com you.com jasper.ai otter.ai kimi.com meta.ai quillbot.com jan.ai`,
    strong:
      'chatgpt|gpt-?\\d|llms?|large language models?|machine learning|neural networks?|deep learning|stable diffusion|prompt engineering|ai (?:tools?|chat|chatbots?|art|images?|assistants?|agents?)',
    weak: 'ai|artificial intelligence|chatbots?',
  },
  {
    name: 'Dev',
    sites: `github.com gitlab.com bitbucket.org stackoverflow.com stackexchange.com
      developer.mozilla.org npmjs.com pypi.org dev.to codepen.io codesandbox.io stackblitz.com
      replit.com leetcode.com hackerrank.com w3schools.com css-tricks.com vercel.com netlify.com
      render.com railway.app supabase.com firebase.google.com docker.com kubernetes.io
      python.org nodejs.org react.dev vuejs.org svelte.dev tailwindcss.com typescriptlang.org
      rust-lang.org go.dev cloudflare.com digitalocean.com aws.amazon.com azure.microsoft.com
      cloud.google.com news.ycombinator.com freecodecamp.org geeksforgeeks.org regex101.com
      caniuse.com postman.com jetbrains.com code.visualstudio.com arduino.cc raspberrypi.com
      jsfiddle.net readthedocs.io crates.io reactbits.dev ui.shadcn.com learn.microsoft.com
      developer.apple.com developer.android.com developers.google.com console.cloud.google.com
      console.firebase.google.com colab.research.google.com kaggle.com discord.com/developers
      nextjs.org angular.dev vite.dev web.dev php.net ruby-lang.org java.com oracle.com/java
      kotlinlang.org swift.org cppreference.com mongodb.com postgresql.org mysql.com git-scm.com
      ubuntu.com archlinux.org linuxmint.com kernel.org heroku.com glitch.com scratch.mit.edu
      codewars.com exercism.org theodinproject.com frontendmentor.io adventofcode.com
      sourceforge.net jsr.io deno.com bun.sh expo.dev unity.com unrealengine.com godotengine.org
      threejs.org huggingface.co/docs sentry.io grafana.com figma.com/developers getbootstrap.com motion-primitives.com fedoraproject.org kde.org debian.org randomnerdtutorials.com hackster.io instructables.com/circuits platformio.org wokwi.com`,
    strong:
      'javascript|typescript|python|reactjs|react hooks?|node\\.?js|programming|web development|software engineer(?:ing)?|coding|developer docs|open source|rest apis?|css|html5?|sql|regex|localhost|linux|docker|kubernetes|git(?:hub)?|rust lang|golang',
    weak: 'api|apis|developers?|documentation|docs|sdk|frontend|backend|code|algorithms?|react|java',
  },
  {
    name: 'Movies & TV',
    sites: `netflix.com primevideo.com disneyplus.com hulu.com hbomax.com peacocktv.com
      paramountplus.com tv.apple.com imdb.com rottentomatoes.com letterboxd.com crunchyroll.com
      themoviedb.org trakt.tv justwatch.com tubitv.com pluto.tv plex.tv myanimelist.net
      anilist.co hotstar.com jiocinema.com thetvdb.com metacritic.com bbc.co.uk/iplayer
      bbc.com/iplayer itv.com channel4.com nowtv.com sky.com/watch amazon.com/gp/video
      amazon.com/video play.max.com max.com simkl.com mubi.com tvmaze.com viki.com
      funimation.com apple.com/apple-tv-plus rakuten.tv odeon.co.uk myvue.com cineworld.co.uk
      fandango.com bfi.org.uk`,
    strong:
      'movies?|anime|tv shows?|tv series|box office|film reviews?|watch online|watch free|(?:video|movie) streaming',
    weak: 'films?|cinema|episodes?|trailers?|streaming',
  },
  {
    name: 'Video',
    sites: `youtube.com youtu.be vimeo.com twitch.tv dailymotion.com nebula.tv ted.com rumble.com
      kick.com bilibili.com streamable.com loom.com odysee.com`,
  },
  {
    name: 'Music',
    sites: `spotify.com music.apple.com music.youtube.com soundcloud.com bandcamp.com tidal.com
      deezer.com last.fm genius.com ultimate-guitar.com beatport.com musescore.com pandora.com
      discogs.com splice.com music.amazon.com bbc.co.uk/sounds bbc.com/sounds songkick.com
      ticketmaster.co.uk/music setlist.fm rateyourmusic.com azlyrics.com musixmatch.com
      chordify.net songsterr.com bandlab.com audiomack.com mixcloud.com shazam.com pitchfork.com
      imslp.org flat.io noteflight.com open.spotify.com`,
    strong:
      'lyrics|guitar|piano|ukulele|drum kits?|playlists?|sheet music|songwriting|music theory|music production|spotify',
    weak: 'music|songs?|albums?|chords?|bands?|vinyl',
  },
  {
    name: 'Games',
    sites: `steampowered.com steamcommunity.com epicgames.com gog.com itch.io ign.com gamespot.com
      polygon.com kotaku.com playstation.com xbox.com nintendo.com ea.com ubisoft.com roblox.com
      minecraft.net curseforge.com modrinth.com nexusmods.com chess.com lichess.org speedrun.com
      howlongtobeat.com isthereanydeal.com pcgamingwiki.com riotgames.com op.gg tracker.gg
      battle.net rockstargames.com protondb.com assettocorsa.net overtake.gg geoguessr.com contexto.me
      neal.fun sporcle.com poki.com coolmathgames.com crazygames.com miniclip.com
      addictinggames.com kongregate.com newgrounds.com armorgames.com y8.com friv.com slither.io
      agar.io skribbl.io gartic.io jackbox.tv jackbox.games boardgamearena.com boardgamegeek.com
      catan.com wordleunlimited.org quordle.com octordle.com heardle.com worldle.teuteuf.fr
      semantle.com sudoku.com websudoku.com jigsawplanet.com thewordfinder.com tetris.com
      chessable.com duolingo.com/chess humblebundle.com fanatical.com greenmangaming.com g2a.com
      cdkeys.com eurogamer.net pcgamer.com rockpapershotgun.com gamesradar.com
      gamefaqs.gamespot.com metacritic.com/game hltv.org liquipedia.net dotabuff.com
      leagueoflegends.com playvalorant.com fortnite.com fortnite.gg callofduty.com easports.com
      bungie.net genshin.hoyoverse.com hoyoverse.com pokemon.com pokemonshowdown.com serebii.net
      bulbapedia.bulbagarden.net smogon.com dndbeyond.com roll20.net hypixel.net
      planetminecraft.com minecraft.wiki namemc.com backloggd.com retroachievements.org
      archive.org/details/softwarelibrary games.google.com lego.com/games
      scratch.mit.edu/explore steamdb.info steamgriddb.com openguessr.com smashkarts.io monkeytype.com loaded.com models-resource.com wplace.live`,
    strong:
      'wordle|crosswords?|sudoku|solitaire|(?:video|pc|board|browser|online|mobile|indie|retro|mini|free|word|card|puzzle) games?|gaming|gamers?|minecraft|roblox|fortnite|pok[eé]mon|emulators?|speedrun(?:s|ning)?|esports|gameplay|walkthroughs?|dungeons (?:&|and) dragons',
    weak: 'games?|puzzles?|quiz(?:zes)?|trivia|mods?|arcade|play',
  },
  {
    name: 'Sport',
    sites: `espn.com skysports.com bbc.co.uk/sport bbc.com/sport nytimes.com/athletic theathletic.com
      sports.yahoo.com premierleague.com uefa.com fifa.com thefa.com efl.com goal.com
      onefootball.com transfermarkt.com transfermarkt.co.uk flashscore.com flashscore.co.uk
      livescore.com sofascore.com fotmob.com whoscored.com fbref.com fantasy.premierleague.com
      formula1.com motogp.com autosport.com the-race.com nba.com nfl.com mlb.com nhl.com ufc.com
      wwe.com cricbuzz.com espncricinfo.com cricinfo.com icc-cricket.com iplt20.com ecb.co.uk
      lords.org wimbledon.com atptour.com wtatennis.com pgatour.com rugbypass.com world.rugby
      olympics.com dazn.com tntsports.co.uk eurosport.com bleacherreport.com cbssports.com
      foxsports.com nbcsports.com sports-reference.com basketball-reference.com arsenal.com
      chelseafc.com liverpoolfc.com manutd.com mancity.com tottenhamhotspur.com fcbarcelona.com
      realmadrid.com`,
    strong:
      'premier league|champions league|football (?:scores?|fixtures?|news|results)|fixtures|formula (?:1|one)|f1|cricket|rugby|nba|nfl|grand prix|livescores?',
    weak: 'football|soccer|tennis|golf|basketball|cycling|sports?|league|scores?',
  },
  {
    name: 'Social',
    sites: `facebook.com instagram.com twitter.com x.com threads.net bsky.app reddit.com tiktok.com
      tumblr.com snapchat.com linkedin.com discord.com mastodon.social whatsapp.com telegram.org
      t.me quora.com messenger.com pinterest.com/ideas lemmy.world threads.com
      bereal.com signal.org wechat.com vk.com nextdoor.com meetup.com patreon.com
      web.telegram.org`,
  },
  {
    name: 'Shopping',
    sites: `amazon.com ebay.com etsy.com aliexpress.com walmart.com target.com bestbuy.com newegg.com
      ikea.com argos.co.uk currys.co.uk flipkart.com shein.com temu.com asos.com nike.com
      adidas.com zalando.com wayfair.com costco.com homedepot.com pcpartpicker.com scan.co.uk
      overclockers.co.uk vinted.co.uk gumtree.com camelcamelcamel.com johnlewis.com
      marksandspencer.com next.co.uk very.co.uk boots.com superdrug.com screwfix.com diy.com
      wickes.co.uk toolstation.com halfords.com decathlon.co.uk sportsdirect.com jdsports.co.uk
      zara.com hm.com uniqlo.com primark.com apple.com/shop store.google.com ao.com cexuk.com
      webuy.com richersounds.com smythstoys.com lego.com depop.com vinted.com stockx.com
      goat.com poshmark.com mercari.com wish.com macys.com nordstrom.com sephora.com lowes.com
      gap.com gymshark.com dunelm.com the-range.co.uk notonthehighstreet.com hotukdeals.com
      slickdeals.net idealo.co.uk pricespy.co.uk nytimes.com/wirecutter pricespy.com pricespy.co.nz priceme.co.nz alibaba.com pbtech.co.nz lenovo.com dell.com hp.com samsung.com trademe.co.nz mightyape.co.nz jbhifi.co.nz jbhifi.com.au kmart.co.nz kmart.com.au`,
    strong:
      'coupons?|discount codes?|voucher codes?|online shop|online shopping|free delivery|buy online',
    weak: 'shop|shopping|store|deals?|discounts?|sale|buy|clothing',
  },
  {
    name: 'News',
    sites: `bbc.co.uk bbc.com cnn.com nytimes.com theguardian.com washingtonpost.com reuters.com
      apnews.com aljazeera.com bloomberg.com wsj.com ft.com economist.com independent.co.uk
      telegraph.co.uk theverge.com arstechnica.com techcrunch.com wired.com engadget.com
      axios.com npr.org politico.com ndtv.com timesofindia.indiatimes.com news.sky.com
      itv.com/news channel4.com/news thetimes.co.uk thetimes.com dailymail.co.uk mirror.co.uk
      thesun.co.uk metro.co.uk standard.co.uk inews.co.uk huffpost.com foxnews.com nbcnews.com
      cbsnews.com abcnews.go.com usatoday.com latimes.com nypost.com theatlantic.com
      newyorker.com time.com newsweek.com forbes.com businessinsider.com cnbc.com vox.com
      vice.com buzzfeednews.com news.google.com news.yahoo.com apple.news hindustantimes.com
      thehindu.com indianexpress.com scmp.com dw.com france24.com euronews.com abc.net.au cbc.ca
      irishtimes.com zdnet.com cnet.com gizmodo.com 9to5mac.com 9to5google.com macrumors.com
      androidauthority.com tomshardware.com theregister.com bleepingcomputer.com thenextweb.com nzherald.co.nz stuff.co.nz rnz.co.nz`,
    strong: 'breaking news|latest news|world news|local news',
    weak: 'news|headlines|newspaper|journalism',
  },
  {
    name: 'Learning',
    sites: `wikipedia.org khanacademy.org coursera.org udemy.com edx.org duolingo.com quizlet.com
      brilliant.org codecademy.com skillshare.com scholar.google.com jstor.org arxiv.org
      researchgate.net sparknotes.com wolframalpha.com desmos.com geogebra.org savemyexams.com
      physicsandmathstutor.com drfrostmaths.com senecalearning.com bbc.co.uk/bitesize
      britannica.com classroom.google.com instructure.com ankiweb.net study.com chegg.com
      linkedin.com/learning bbc.com/bitesize futurelearn.com open.edu openlearn.com
      masterclass.com memrise.com babbel.com busuu.com studocu.com coursehero.com turnitin.com
      ucas.com seneca.io isaacphysics.org isaacscience.org corbettmaths.com mathsgenie.co.uk
      onmaths.com hegartymaths.com sparxmaths.com sparxmaths.uk drfrost.org cognitoedu.org
      tassomai.com kahoot.com blooket.com gimkit.com aqa.org.uk ocr.org.uk
      qualifications.pearson.com ted.com/ted-ed pubmed.ncbi.nlm.nih.gov nature.com
      sciencedirect.com sciencemag.org newscientist.com nasa.gov nationalgeographic.com
      plato.stanford.edu mathway.com symbolab.com overleaf.com simplepsychology.org
      classroom.com thestudentroom.co.uk canvas.net moodle.org moodle.com wikihow.com classcentral.com ocw.mit.edu studytime.co.nz nobraintoosmall.co.nz nzqa.govt.nz`,
    strong:
      'gcses?|a-levels?|past papers?|revision notes|textbooks?|homework|(?:online|free|best) courses?|tutorials|flashcards?|university|lecture notes|study guides?',
    weak: 'courses?|tutorials?|lessons?|school|exams?|revision|study|learning|college|lectures?|notes',
  },
  {
    name: 'Books',
    sites: `goodreads.com thestorygraph.com librarything.com openlibrary.org gutenberg.org audible.com
      audible.co.uk read.amazon.com amazon.com/kindle-dbs archiveofourown.org fanfiction.net
      wattpad.com royalroad.com webnovel.com webtoons.com tapas.io mangadex.org viz.com
      mangaplus.shueisha.co.jp libbyapp.com overdrive.com scribd.com everand.com kobo.com
      bookshop.org waterstones.com barnesandnoble.com worldofbooks.com play.google.com/books
      books.google.com standardebooks.org librivox.org marvel.com/comics`,
    strong:
      'novels?|e-?books?|audiobooks?|manga|book reviews?|reading lists?|fan ?fiction|webtoons?|book club',
    weak: 'books?|comics?|author|library|poetry|chapters?',
  },
  {
    name: 'Design',
    sites: `figma.com dribbble.com behance.net canva.com adobe.com fonts.google.com unsplash.com
      pexels.com pixabay.com coolors.co awwwards.com mobbin.com flaticon.com fontawesome.com
      lucide.dev heroicons.com dafont.com framer.com webflow.com sketch.com blender.org
      affinity.studio spline.design freepik.com colorhunt.co pinterest.com fontsquirrel.com
      1001fonts.com myfonts.com thenounproject.com icons8.com iconify.design phosphoricons.com
      undraw.co storyset.com vecteezy.com shutterstock.com istockphoto.com gettyimages.com
      artstation.com deviantart.com procreate.com krita.org gimp.org inkscape.org
      lottiefiles.com rive.app penpot.app uiverse.io refactoringui.com godly.website
      land-book.com siteinspire.com realtimecolors.com huemint.com adobe.com/express printables.com thingiverse.com makerworld.com tinkercad.com onshape.com kenney.nl cleanpng.com free-images.com`,
    strong:
      'typography|fonts?|colou?r palettes?|mockups?|graphic design|3d (?:cad|models?|printing)|web design|ui design|ux design|logo design|illustrations?|wallpapers?|figma',
    weak: 'design|icons?|logos?|templates?|inspiration|photography',
  },
  {
    name: 'Work',
    sites: `mail.google.com gmail.com outlook.com outlook.live.com outlook.office.com outlook.office365.com office.com
      microsoft365.com docs.google.com drive.google.com sheets.google.com calendar.google.com
      meet.google.com notion.so notion.com slack.com teams.microsoft.com zoom.us trello.com
      asana.com monday.com linear.app atlassian.net atlassian.com dropbox.com onedrive.live.com
      box.com airtable.com evernote.com todoist.com clickup.com miro.com calendly.com indeed.com
      glassdoor.com icloud.com proton.me linkedin.com/jobs mail.yahoo.com contacts.google.com
      keep.google.com slides.google.com forms.google.com ticktick.com
      basecamp.com smartsheet.com docusign.com hubspot.com salesforce.com zendesk.com reed.co.uk
      totaljobs.com monster.com cv-library.co.uk gov.uk/find-a-job wellfound.com upwork.com
      fiverr.com freelancer.com workday.com myworkday.com bamboohr.com fastmail.com tutanota.com
      tuta.com grammarly.com doodle.com loop.microsoft.com onenote.com obsidian.md`,
    strong:
      'inbox|spreadsheets?|curriculum vitae|cv|resumes?|cover letters?|job search|vacancies|job board|timesheets?|payslips?',
    weak: 'jobs?|careers?|calendar|meetings?|project management|salary',
  },
  {
    name: 'Money',
    sites: `paypal.com monzo.com revolut.com starlingbank.com wise.com chase.com bankofamerica.com
      wellsfargo.com capitalone.com barclays.co.uk hsbc.co.uk lloydsbank.com natwest.com
      santander.co.uk coinbase.com binance.com kraken.com robinhood.com tradingview.com
      finance.yahoo.com investopedia.com moneysavingexpert.com coinmarketcap.com stripe.com
      irs.gov hmrc.gov.uk online.hmrc.gov.uk tax.service.gov.uk
      gov.uk/log-in-register-hmrc-online-services gov.uk/self-assessment-tax-returns
      gov.uk/income-tax nationwide.co.uk halifax.co.uk tsb.co.uk first-direct.com
      firstdirect.com co-operativebank.co.uk virginmoney.com americanexpress.com experian.co.uk
      clearscore.com creditkarma.com klarna.com clearpay.co.uk nerdwallet.com trading212.com
      freetrade.io vanguardinvestor.co.uk vanguard.com fidelity.com schwab.com hl.co.uk
      ajbell.co.uk etoro.com morningstar.com marketwatch.com coingecko.com ynab.com
      splitwise.com xe.com moneysupermarket.com comparethemarket.com gocompare.com venmo.com
      cash.app ird.govt.nz anz.co.nz asb.co.nz westpac.co.nz bnz.co.nz kiwibank.co.nz`,
    strong:
      'online banking|investing|stock market|crypto(?:currency)?|bitcoin|ethereum|mortgages?|pensions?|tax returns?|personal finance|savings accounts?|credit cards?|isas?',
    weak: 'bank|banking|investments?|stocks?|budget|money|loans?|savings|tax|finance',
  },
  {
    name: 'Travel',
    sites: `booking.com airbnb.com expedia.com skyscanner.net kayak.com tripadvisor.com hotels.com
      maps.google.com ryanair.com easyjet.com britishairways.com emirates.com thetrainline.com
      uber.com lonelyplanet.com google.com/maps google.com/flights rome2rio.com seat61.com
      google.com/travel agoda.com trivago.com hostelworld.com vrbo.com momondo.com omio.com
      flixbus.com nationalexpress.com nationalrail.co.uk tfl.gov.uk citymapper.com trainline.com
      eurostar.com lner.co.uk gwr.com avantiwestcoast.co.uk jet2.com jet2holidays.com tui.co.uk
      wizzair.com delta.com united.com aa.com lufthansa.com qatarairways.com airindia.com
      makemytrip.com irctc.co.in flightradar24.com atlasobscura.com wikivoyage.org
      openstreetmap.org maps.apple.com waze.com lyft.com nationaltrust.org.uk timeout.com
      gov.uk/foreign-travel-advice heathrow.com tripit.com airnewzealand.co.nz`,
    strong:
      'flights?|hotels?|itinerary|itineraries|airports?|airlines?|city breaks?|train tickets?|things to do in|travel guides?|road trips?|backpacking',
    weak: 'travel|holidays?|trips?|beach(?:es)?|visit|tours?',
  },
  {
    name: 'Food',
    sites: `allrecipes.com bbcgoodfood.com seriouseats.com epicurious.com foodnetwork.com
      deliveroo.co.uk ubereats.com just-eat.co.uk doordash.com tasty.co budgetbytes.com
      tesco.com sainsburys.co.uk ocado.com yelp.com opentable.com cooking.nytimes.com
      bbc.co.uk/food bbc.com/food bonappetit.com simplyrecipes.com delish.com food.com
      food52.com jamieoliver.com nigella.com tastecooking.com smittenkitchen.com
      minimalistbaker.com cookieandkate.com recipetineats.com sallysbakingaddiction.com
      loveandlemons.com kingarthurbaking.com thekitchn.com greatbritishchefs.com
      hellofresh.co.uk hellofresh.com gousto.co.uk mindfulchef.com waitrose.com asda.com
      groceries.asda.com morrisons.com aldi.co.uk lidl.co.uk instacart.com grubhub.com
      dominos.co.uk dominos.com mcdonalds.com nandos.co.uk starbucks.com supercook.com
      cookpad.com whisk.com samsungfood.com thecocktaildb.com`,
    strong:
      'recipes?|cooking|baking|restaurants?|cocktails?|meal prep|meal plans?|air fryer|slow cooker|sourdough',
    weak: 'food|dinner|kitchen|vegan|menu|bread|cake|cookies|chicken',
  },
  {
    name: 'Home',
    sites: `rightmove.co.uk zoopla.co.uk onthemarket.com openrent.co.uk spareroom.co.uk zillow.com
      realtor.com trulia.com apartments.com redfin.com houzz.com houzz.co.uk apartmenttherapy.com
      thespruce.com bobvila.com instructables.com familyhandyman.com gardenersworld.com rhs.org.uk`,
    strong:
      'interior design|home decor|(?:houses?|homes?|flats?|property) (?:for sale|to rent)|gardening|houseplants?|diy projects?|home improvement',
    weak: 'home|house|garden|furniture|diy|plants?|decor|property',
  },
  {
    name: 'Health',
    sites: `nhs.uk webmd.com mayoclinic.org healthline.com strava.com myfitnesspal.com garmin.com
      fitbit.com headspace.com examine.com muscleandstrength.com darebee.com 111.nhs.uk
      patient.info medicalnewstoday.com clevelandclinic.org cdc.gov who.int drugs.com
      mind.org.uk samaritans.org betterhelp.com nerdfitness.com hevyapp.com strongapp.com
      exrx.net bodybuilding.com cronometer.com whoop.com ouraring.com fitnessblender.com
      puregym.com thegymgroup.com davidlloyd.co.uk parkrun.org.uk parkrun.com mapmyrun.com
      alltrails.com komoot.com insighttimer.com sleepfoundation.org bupa.co.uk calm.com`,
    strong:
      'workouts?|fitness|yoga|nutrition|dumbbells?|calisthenics|mental health|meditation|symptoms|physiotherapy|marathon training',
    weak: 'health|healthy|gym|exercises?|diet|protein|sleep|running|stretches',
  },
  {
    name: 'Tools',
    sites: `translate.google.com deepl.com speedtest.net virustotal.com remove.bg tinypng.com
      squoosh.app ilovepdf.com smallpdf.com cloudconvert.com convertio.co wetransfer.com
      haveibeenpwned.com bitwarden.com 1password.com downdetector.com fast.com photopea.com
      excalidraw.com draw.io alternativeto.net ninite.com obsproject.com 7-zip.org vscode.dev
      archive.org/web web.archive.org dropbox.com/transfer lastpass.com dashlane.com
      proton.me/pass nordvpn.com mullvad.net protonvpn.com expressvpn.com timeanddate.com
      time.is worldtimebuddy.com desmos.com/scientific calculator.net rapidtables.com
      qr-code-generator.com bitly.com tinyurl.com temp-mail.org pastebin.com privnote.com pdf24.org sejda.com
      online-convert.com cobalt.tools tampermonkey.net addons.mozilla.org
      chromewebstore.google.com chrome.google.com/webstore malwarebytes.com ccleaner.com
      rufus.ie etcher.balena.io videolan.org handbrake.fr audacityteam.org sharex.com
      getsharex.com voidtools.com wolframalpha.com/calculators passwords.google.com weather.com
      metoffice.gov.uk accuweather.com windy.com qrcode-monkey.com rustdesk.com immich.app jspaint.app microsoft.com/en-gb/software-download microsoft.com/en-us/software-download`,
    strong:
      'converter|calculator|downloader|compressor|password generator|qr code|speed test|unit conver(?:ter|sion)|pdf (?:editor|merger?)|translator',
    weak: 'generator|checker|utility|online tool|free tool|editor|tracker',
  },
]

/** Small groups that fit under one broader folder, when none is big enough alone. */
const BROADER: Record<string, string[]> = {
  Entertainment: ['Movies & TV', 'Video', 'Music', 'Games', 'Sport'],
  Tech: ['AI', 'Dev', 'Design', 'Tools'],
  Reading: ['News', 'Books'],
  'Work & study': ['Work', 'Learning'],
  Everyday: ['Shopping', 'Money', 'Travel', 'Food', 'Home', 'Health'],
}
const broaderOf = (name: string) =>
  Object.keys(BROADER).find((broad) => BROADER[broad]?.includes(name))

/** Other names people give these folders, so "Films" or "My coding" is not made twice. */
const ALIASES: Record<string, string> = {
  AI: 'ai|chatbots?|llms?',
  Dev: 'dev|development|developer|code|coding|programming|computing',
  'Movies & TV': 'movies?|films?|tv|shows?|series|cinema|anime',
  Video: 'videos?|youtube',
  Music: 'music|songs?|audio',
  Games: 'games?|gaming|puzzles?',
  Sport: 'sports?|football',
  Social: 'socials?|social media',
  Shopping: 'shops?|shopping|wish ?list|buy',
  News: 'news',
  Learning:
    'learning|learn|education|school|study|studies|knowledge|uni|university|college|revision|courses?',
  Books: 'books?|novels?|manga|comics?',
  Design: 'design|fonts?|graphics|art',
  Work: 'work|jobs?|office|careers?',
  Money: 'money|finances?|bank|banking|investing',
  Travel: 'travel|holidays?|trips?',
  Food: 'food|recipes?|cooking',
  Home: 'home|house|garden|diy',
  Health: 'health|fitness|gym|workouts?',
  Tools: 'tools?|utilities|utility|software',
  Entertainment: 'entertainment|fun',
  Tech: 'tech|technology',
  Reading: 'reading',
  'Work & study': 'work (?:and|&) study',
  Everyday: 'everyday',
}

/** Sites with a version per country, so amazon.co.uk and amazon.de both count as amazon.com. */
const WORLDWIDE =
  /^((?:.+\.)?(?:amazon|google|ebay|yahoo|espn|ikea|airbnb|tripadvisor|uber|expedia|booking|skyscanner|kayak|nike|adidas|apple|microsoft|netflix|hellofresh|decathlon|zalando|etsy|lego))\.(?:com?\.)?[a-z]{2}$/

/** These hold every subject, so their titles are a better clue than their address. */
const BLOGS = ['medium.com', 'substack.com', 'wordpress.com', 'blogspot.com', 'sites.google.com']

/** Free hosting, where the address says nothing about the site. */
const HOSTING = /\.(?:(?:workers|pages|deno)\.dev|(?:web|vercel|netlify)\.app|github\.io)$/

/** A page of search results is not about anything in particular. */
const SEARCH =
  /^https?:\/\/(?:[^/]+\.)?(?:google|bing|duckduckgo|ecosia)\.[a-z.]+\/(?:search\b|\?q=)/i

/** Parts of a news or social site that are not news or social. */
const SECTIONS: Record<string, string> = {
  games: 'Games',
  game: 'Games',
  crosswords: 'Games',
  crossword: 'Games',
  puzzles: 'Games',
  food: 'Food',
  recipes: 'Food',
  cooking: 'Food',
  sport: 'Sport',
  sports: 'Sport',
  football: 'Sport',
  film: 'Movies & TV',
  movies: 'Movies & TV',
  tv: 'Movies & TV',
  'tv-and-radio': 'Movies & TV',
  television: 'Movies & TV',
  music: 'Music',
  travel: 'Travel',
  books: 'Books',
  shopping: 'Shopping',
}

/** Clues in the address of a site that is not on the list. */
const ADDRESSES: [RegExp, string][] = [
  [/\.(?:edu|ac\.[a-z]{2}|sch\.uk|edu\.[a-z]{2})$/, 'Learning'],
  [/\.dev$|^(?:docs|developers?|api)\./, 'Dev'],
  [/\.ai$/, 'AI'],
  [/\.(?:gg|games)$|games?\.|sudoku|wordle|crossword|guessr/, 'Games'],
  [/\.(?:shop|store)$|^(?:shop|store)\./, 'Shopping'],
  [/recipes?\.|kitchen\./, 'Food'],
  [/^news\.|(?:news|gazette|tribune)\./, 'News'],
  [/\.(?:travel)$|travel\.|hotels?\./, 'Travel'],
  [/\.(?:bank)$/, 'Money'],
  [/fitness\./, 'Health'],
  [/movies?\.|anime/, 'Movies & TV'],
  [/(?:tutorials|courses|academy)\.|\.study$/, 'Learning'],
]

/** Puzzles that newspapers write about on their ordinary pages. */
const PUZZLES = /\b(?:wordle|crosswords?|sudoku|spelling bee|nyt (?:connections|strands|mini))\b/i

const SITES = new Map<string, string>()
for (const rule of RULES) {
  for (const site of rule.sites.split(/\s+/)) {
    if (!SITES.has(site)) SITES.set(site, rule.name)
  }
}

const words = (list: string | undefined) => list && new RegExp(`\\b(?:${list})\\b`, 'gi')
const WORDS = RULES.map(({ name, strong, weak }) => ({
  name,
  strong: words(strong),
  weak: words(weak),
}))

const count = (text: string, pattern: RegExp | string | undefined) =>
  pattern ? new Set(text.match(pattern)?.map((w) => w.toLowerCase())).size : 0

/** Adds up the clues. Nothing is returned when they are weak, or point two ways. */
function fromClues(host: string, title: string): string | null {
  const scores = WORDS.map(({ name, strong, weak }) => ({
    name,
    score:
      2 * count(title, strong) +
      count(title, weak) +
      2 * ADDRESSES.filter(([pattern, at]) => at === name && pattern.test(host)).length,
  })).sort((a, b) => b.score - a.score)
  const best = scores[0]?.score ?? 0
  if (best < 2) return null
  // A mortgage calculator is about money first, and a tool second.
  const tied = scores.filter((s) => s.score === best)
  const left = tied.length > 1 ? tied.filter((s) => s.name !== 'Tools') : tied
  return left.length === 1 ? (left[0]?.name ?? null) : null
}

/** Looks up the most exact match first: music.site.com/a/b, then down to site.com. */
function fromSite(host: string, path: string[]): string | null {
  const parts = host.split('.')
  for (let i = 0; i < parts.length - 1; i++) {
    const site = parts.slice(i).join('.')
    for (const at of new Set([site, site.replace(WORLDWIDE, '$1.com')])) {
      const hit =
        SITES.get(`${at}/${path[0]}/${path[1]}`) ?? SITES.get(`${at}/${path[0]}`) ?? SITES.get(at)
      if (hit) return hit
    }
  }
  return null
}

/** The folder a link probably belongs in, or null when there is no good guess. */
export function categorise(link: Pick<Link, 'url' | 'title'>): string | null {
  const host = hostOf(link.url)
  if (!host || SEARCH.test(link.url)) return null
  const path = (/^https?:\/\/[^/?#]+\/([^?#]*)/i.exec(link.url)?.[1] ?? '').toLowerCase().split('/')

  const site = fromSite(host, path)
  if (site === 'News' || site === 'Social') {
    const section = SECTIONS[path[0] ?? '']
    if (section) return section
    if (site === 'News' && PUZZLES.test(link.title)) return 'Games'
  }
  if (site) return site
  const blog = BLOGS.some((b) => host === b || host.endsWith(`.${b}`))
  return fromClues(blog || HOSTING.test(host) ? '' : host, link.title)
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Whether a folder is already the right home for this kind of bookmark. */
const isFor = (title: string, name: string) =>
  sameName(title, name) || new RegExp(`\\b(?:${ALIASES[name]})\\b`, 'i').test(title)

export interface Suggestion {
  name: string
  links: Link[]
}

export interface Plan {
  folders: Suggestion[]
  /** Recognised, but each would have been alone in a new folder, so they stay put. */
  alone: Link[]
}

export type Scope = 'loose' | 'all'

/** A new folder needs at least this many bookmarks to be worth making. */
const ENOUGH = 2

/**
 * Suggests folders for links inside `from`. "loose" looks only at links sitting
 * directly in it; "all" looks in its subfolders too. Links already inside a
 * folder of the suggested name are left alone.
 *
 * A folder you already have can take a single bookmark. A new one needs a few,
 * so small groups are joined into a broader folder, or left where they are.
 */
export function suggest(tree: Tree, from: Id, scope: Scope): Plan {
  const links =
    scope === 'all'
      ? linksUnder(tree, from)
      : childrenOf(tree, from).filter((n) => n.kind === 'link')
  const groups = new Map<string, Link[]>()
  const add = (name: string, found: Link[]) =>
    groups.set(name, [...(groups.get(name) ?? []), ...found])

  for (const link of links) {
    const name = categorise(link)
    if (!name) continue
    const names = [name, broaderOf(name)]
    const home = pathTo(tree, link.parent)
    if (!home.some((f) => names.some((n) => n && isFor(f.title, n)))) add(name, [link])
  }

  const existing = childrenOf(tree, from).filter((n) => n.kind === 'folder')
  const yours = (name: string) =>
    (existing.find((f) => sameName(f.title, name)) ?? existing.find((f) => isFor(f.title, name)))
      ?.title
  const worthIt = (name: string) =>
    (groups.get(name)?.length ?? 0) >= ENOUGH || yours(name) !== undefined

  for (const [name, found] of [...groups]) {
    const broad = broaderOf(name)
    if (worthIt(name) || !broad) continue
    groups.delete(name)
    add(broad, found)
  }

  // Two kinds can share one of your folders, such as films and games in "Fun".
  const folders = new Map<string, Link[]>()
  const alone: Link[] = []
  for (const [name, found] of groups) {
    if (!worthIt(name)) {
      alone.push(...found)
      continue
    }
    const title = yours(name) ?? name
    folders.set(title, [...(folders.get(title) ?? []), ...found])
  }
  return {
    folders: [...folders]
      .map(([name, found]) => ({ name, links: found }))
      .sort((a, b) => b.links.length - a.links.length || a.name.localeCompare(b.name)),
    alone,
  }
}

/** Moves each suggestion into a folder of that name inside `into`, reusing one if it exists. */
export function applySuggestions(tree: Tree, into: Id, suggestions: Suggestion[]): Tree {
  let next = tree
  for (const { name, links } of suggestions) {
    if (!links.length) continue
    const existing = childrenOf(next, into).find(
      (n) => n.kind === 'folder' && sameName(n.title, name),
    )
    let target = existing?.id
    if (!target) {
      const made = addFolder(next, name.trim() || 'Untitled', into)
      next = made.tree
      target = made.id
    }
    next = move(
      next,
      links.map((l) => l.id),
      target,
    )
  }
  return next
}
