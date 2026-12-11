import { addFolder, childrenOf, linksUnder, move, pathTo } from './tree'
import type { Id, Link, Tree } from './types'
import { hostOf } from './url'

/** Site rules are checked first, then words in the title. The first match wins. */
const RULES: { name: string; sites: string; words?: string }[] = [
  {
    name: 'AI',
    sites: `openai.com chatgpt.com claude.ai anthropic.com gemini.google.com aistudio.google.com
      perplexity.ai huggingface.co midjourney.com poe.com character.ai mistral.ai ollama.com
      lmstudio.ai civitai.com replicate.com suno.com runwayml.com elevenlabs.io deepseek.com x.ai
      grok.com notebooklm.google.com copilot.microsoft.com cursor.com groq.com leonardo.ai`,
    words:
      'chatgpt|gpt-?\\d|llms?|machine learning|neural networks?|stable diffusion|ai (?:tools?|chat|art|images?)',
  },
  {
    name: 'Dev',
    sites: `github.com gitlab.com bitbucket.org stackoverflow.com stackexchange.com
      developer.mozilla.org npmjs.com pypi.org dev.to codepen.io codesandbox.io stackblitz.com
      replit.com leetcode.com hackerrank.com w3schools.com css-tricks.com vercel.com netlify.com
      render.com railway.app supabase.com firebase.google.com docker.com kubernetes.io python.org
      nodejs.org react.dev vuejs.org svelte.dev tailwindcss.com typescriptlang.org rust-lang.org
      go.dev cloudflare.com digitalocean.com aws.amazon.com azure.microsoft.com cloud.google.com
      news.ycombinator.com freecodecamp.org geeksforgeeks.org regex101.com caniuse.com postman.com
      jetbrains.com code.visualstudio.com arduino.cc raspberrypi.com jsfiddle.net readthedocs.io
      crates.io reactbits.dev ui.shadcn.com`,
    words:
      'javascript|typescript|python|reactjs|node\\.js|programming|coding|developers?|open source|api|css|sql|localhost',
  },
  {
    name: 'Movies & TV',
    sites: `netflix.com primevideo.com disneyplus.com hulu.com max.com hbomax.com peacocktv.com
      paramountplus.com tv.apple.com imdb.com rottentomatoes.com letterboxd.com crunchyroll.com
      themoviedb.org trakt.tv justwatch.com tubitv.com pluto.tv plex.tv myanimelist.net anilist.co
      hotstar.com jiocinema.com thetvdb.com metacritic.com`,
    words: 'movies?|anime|tv shows?|tv series|watch online',
  },
  {
    name: 'Video',
    sites: `youtube.com youtu.be vimeo.com twitch.tv dailymotion.com nebula.tv ted.com rumble.com
      kick.com bilibili.com`,
  },
  {
    name: 'Music',
    sites: `spotify.com music.apple.com music.youtube.com soundcloud.com bandcamp.com tidal.com
      deezer.com last.fm genius.com ultimate-guitar.com beatport.com musescore.com pandora.com
      discogs.com splice.com`,
    words: 'lyrics|guitar|playlists?|sheet music',
  },
  {
    name: 'Games',
    sites: `steampowered.com steamcommunity.com epicgames.com gog.com itch.io ign.com gamespot.com
      polygon.com kotaku.com playstation.com xbox.com nintendo.com ea.com ubisoft.com roblox.com
      minecraft.net curseforge.com modrinth.com nexusmods.com chess.com lichess.org speedrun.com
      howlongtobeat.com isthereanydeal.com pcgamingwiki.com riotgames.com op.gg tracker.gg
      battle.net rockstargames.com protondb.com assettocorsa.net overtake.gg`,
    words: 'games?|gaming|minecraft|steam|emulators?|speedrun|esports|gameplay|walkthrough',
  },
  {
    name: 'Social',
    sites: `facebook.com instagram.com twitter.com x.com threads.net bsky.app reddit.com tiktok.com
      tumblr.com snapchat.com linkedin.com discord.com mastodon.social whatsapp.com telegram.org
      t.me quora.com messenger.com`,
  },
  {
    name: 'Shopping',
    sites: `amazon.com amazon.co.uk amazon.in amazon.ca amazon.de ebay.com ebay.co.uk etsy.com
      aliexpress.com walmart.com target.com bestbuy.com newegg.com ikea.com argos.co.uk
      currys.co.uk flipkart.com shein.com temu.com asos.com nike.com adidas.com zalando.com
      wayfair.com costco.com homedepot.com pcpartpicker.com scan.co.uk overclockers.co.uk
      vinted.co.uk gumtree.com facebook.com/marketplace camelcamelcamel.com`,
    words: 'shop|shopping|deals?|coupons?|discounts?',
  },
  {
    name: 'News',
    sites: `bbc.co.uk bbc.com cnn.com nytimes.com theguardian.com washingtonpost.com reuters.com
      apnews.com aljazeera.com bloomberg.com wsj.com ft.com economist.com independent.co.uk
      telegraph.co.uk sky.com theverge.com arstechnica.com techcrunch.com wired.com engadget.com
      medium.com substack.com axios.com npr.org politico.com ndtv.com
      timesofindia.indiatimes.com`,
    words: 'news|headlines',
  },
  {
    name: 'Learning',
    sites: `wikipedia.org khanacademy.org coursera.org udemy.com edx.org duolingo.com quizlet.com
      brilliant.org codecademy.com skillshare.com scholar.google.com jstor.org arxiv.org
      researchgate.net sparknotes.com wolframalpha.com desmos.com geogebra.org savemyexams.com
      physicsandmathstutor.com drfrostmaths.com senecalearning.com bbc.co.uk/bitesize
      britannica.com archive.org goodreads.com classroom.google.com instructure.com ankiweb.net
      study.com chegg.com`,
    words:
      'learn|learning|courses?|tutorials?|lessons?|university|school|homework|revision|exams?|gcse|a-?levels?|past papers?|textbooks?',
  },
  {
    name: 'Design',
    sites: `figma.com dribbble.com behance.net canva.com adobe.com fonts.google.com unsplash.com
      pexels.com pixabay.com coolors.co awwwards.com mobbin.com flaticon.com fontawesome.com
      lucide.dev heroicons.com dafont.com framer.com webflow.com sketch.com blender.org
      affinity.studio spline.design freepik.com colorhunt.co pinterest.com`,
    words: 'design|fonts?|typography|icons?|colou?r palettes?|mockups?|illustrations?|wallpapers?',
  },
  {
    name: 'Work',
    sites: `mail.google.com gmail.com outlook.com outlook.live.com outlook.office.com office.com
      microsoft365.com docs.google.com drive.google.com sheets.google.com calendar.google.com
      meet.google.com notion.so notion.com slack.com teams.microsoft.com zoom.us trello.com
      asana.com monday.com linear.app atlassian.net atlassian.com dropbox.com onedrive.live.com
      box.com airtable.com evernote.com todoist.com clickup.com miro.com calendly.com indeed.com
      glassdoor.com icloud.com proton.me`,
    words: 'inbox|calendar|spreadsheets?|jobs?|careers?|cv|resume',
  },
  {
    name: 'Money',
    sites: `paypal.com monzo.com revolut.com starlingbank.com wise.com chase.com bankofamerica.com
      wellsfargo.com capitalone.com barclays.co.uk hsbc.co.uk lloydsbank.com natwest.com
      santander.co.uk coinbase.com binance.com kraken.com robinhood.com tradingview.com
      finance.yahoo.com investopedia.com moneysavingexpert.com coinmarketcap.com stripe.com
      irs.gov`,
    words: 'bank|banking|invest(?:ing|ments?)?|stocks|crypto|bitcoin|mortgages?|pensions?|budget',
  },
  {
    name: 'Travel',
    sites: `booking.com airbnb.com airbnb.co.uk expedia.com skyscanner.net kayak.com
      tripadvisor.com hotels.com maps.google.com ryanair.com easyjet.com britishairways.com
      emirates.com thetrainline.com uber.com lonelyplanet.com google.com/maps google.com/flights
      rome2rio.com seat61.com`,
    words: 'flights?|hotels?|travel|holidays?|itinerary|airports?',
  },
  {
    name: 'Food',
    sites: `allrecipes.com bbcgoodfood.com seriouseats.com epicurious.com foodnetwork.com
      deliveroo.co.uk ubereats.com just-eat.co.uk doordash.com tasty.co budgetbytes.com tesco.com
      sainsburys.co.uk ocado.com yelp.com opentable.com`,
    words: 'recipes?|cooking|baking|restaurants?|cocktails?',
  },
  {
    name: 'Health',
    sites: `nhs.uk webmd.com mayoclinic.org healthline.com strava.com myfitnesspal.com garmin.com
      fitbit.com headspace.com calm.com examine.com muscleandstrength.com darebee.com`,
    words: 'workouts?|fitness|gym|yoga|nutrition|health',
  },
  {
    name: 'Tools',
    sites: `translate.google.com deepl.com speedtest.net virustotal.com remove.bg tinypng.com
      squoosh.app ilovepdf.com smallpdf.com cloudconvert.com convertio.co wetransfer.com
      haveibeenpwned.com bitwarden.com 1password.com downdetector.com fast.com photopea.com
      excalidraw.com draw.io alternativeto.net ninite.com obsproject.com 7-zip.org vscode.dev`,
    words: 'converter|generator|calculator|downloader|compressor|checker|tools?|utility',
  },
]

const SITES = new Map<string, string>()
for (const rule of RULES) {
  for (const site of rule.sites.split(/\s+/)) {
    if (!SITES.has(site)) SITES.set(site, rule.name)
  }
}

const WORDS = RULES.flatMap(({ name, words }) =>
  words ? [{ name, pattern: new RegExp(`\\b(?:${words})\\b`, 'i') }] : [],
)

/** The folder a link probably belongs in, or null when there is no good guess. */
export function categorise(link: Pick<Link, 'url' | 'title'>): string | null {
  const host = hostOf(link.url)
  if (!host) return null

  const firstSegment = /^https?:\/\/[^/]+\/([^/?#]+)/i.exec(link.url)?.[1]
  const byPath = firstSegment && SITES.get(`${host}/${firstSegment}`)
  if (byPath) return byPath

  // Try music.youtube.com, then youtube.com.
  const parts = host.split('.')
  for (let i = 0; i < parts.length - 1; i++) {
    const hit = SITES.get(parts.slice(i).join('.'))
    if (hit) return hit
  }
  if (/\.(edu|ac\.[a-z]{2}|sch\.uk)$/.test(host)) return 'Learning'
  return WORDS.find(({ pattern }) => pattern.test(link.title))?.name ?? null
}

export interface Suggestion {
  name: string
  links: Link[]
}

export type Scope = 'loose' | 'all'

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/**
 * Suggests folders for links inside `from`. "loose" looks only at links sitting
 * directly in it; "all" looks in its subfolders too. Links already inside a
 * folder of the suggested name are left alone.
 */
export function suggest(tree: Tree, from: Id, scope: Scope): Suggestion[] {
  const links =
    scope === 'all'
      ? linksUnder(tree, from)
      : childrenOf(tree, from).filter((n) => n.kind === 'link')
  const groups = new Map<string, Link[]>()
  for (const link of links) {
    const name = categorise(link)
    if (!name || pathTo(tree, link.parent).some((f) => sameName(f.title, name))) continue
    const group = groups.get(name)
    if (group) group.push(link)
    else groups.set(name, [link])
  }
  return [...groups]
    .map(([name, found]) => ({ name, links: found }))
    .sort((a, b) => b.links.length - a.links.length || a.name.localeCompare(b.name))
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
