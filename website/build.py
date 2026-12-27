"""Build only approved public routes. Default output is a non-sending, noindex preview."""
from pathlib import Path
import os, json, shutil, re
from html import escape as esc
from content import pages, faq, partner_messages
from business import business as b, schema
from indexnow import KEY
import comparison

here=Path(__file__).resolve().parent
root=here.parent
art_dir=here/'art'
out=root/'_site'
if out.exists():
    if out.is_symlink() or not (out/'.petvax-build').is_file():
        raise RuntimeError('Use an empty build destination')
    shutil.rmtree(out)
out.mkdir()
(out/'.petvax-build').touch()
mode=os.environ.get('PETVAX_BOOKING','preview')
assert mode in ('preview','office','legacy')
preview=mode=='preview'
base, area, phone, price = b.base, b.area, b.phone, f"${b.visit}"
def write(path,content):
    file=out/path.lstrip('/')
    file.parent.mkdir(parents=True,exist_ok=True)
    file.write_text(content)
for asset in ('logo-small.jpeg','visit.jpg','michael2.jpg'):
    (out/'assets').mkdir(exist_ok=True)
    shutil.copyfile(root/'assets'/asset,out/'assets'/asset)
chart = comparison.render(b.visit)
write("site.css", (here/"site.css").read_text() + (here/"comparison.css").read_text())
shutil.copyfile(here/'site.js',out/'site.js')
shutil.copyfile(root/'CNAME',out/'CNAME')
index=(root/'index.html').read_text()
gtm='' if preview else re.search('<!-- Google Tag Manager -->.*?<!-- End Google Tag Manager -->',index,re.S)[0]
# GTM's current container can inspect form fields. Keep it outside intake and
# confirmation pages, and never bootstrap it on unrecognized URL parameters.
# The only exception is Tag Assistant's millisecond timestamp for GTM Preview.
campaigns = {
    'utm_source': ['gbp','yelp','bing','chatgpt','google','instagram','facebook','pawprice',
                   'referral','apple','nextdoor','partnership','groupon'],
    'utm_medium': ['organic','social','referral','community','local'],
    'utm_campaign': ['local'],
    'utm_content': list(partner_messages),
}
privacy = '<script>window.petvaxLabels = ' + json.dumps(campaigns) + """;
try {
  const preference = localStorage.getItem('petvax.measure');
  if (preference === 'yes' || preference === 'no') window.petvaxAnalyticsConsent = preference === 'yes';
} catch {}
if (navigator.globalPrivacyControl === true) window.petvaxAnalyticsConsent = false;
</script>"""
guard = """if (window.petvaxAnalyticsConsent !== false &&
  !document.referrer.includes('?') &&
  /^(#(main|services|pricing|schedules|about|contact-form))?$/.test(location.hash) &&
  [...new URLSearchParams(location.search)].every(([key, value]) =>
    (Object.hasOwn(window.petvaxLabels, key) && window.petvaxLabels[key].includes(value)) ||
    (key === 'gtm_debug' && /^[0-9]{13}$/.test(value)))) """
gtm = gtm.replace('<script>', '<script>' + guard)
art=json.loads((art_dir/'animations.json').read_text())
shutil.copyfile(art_dir/'visit.svg',out/'assets/visit.svg')
shutil.copyfile(art_dir/'pet-art.js',out/'pet-art.js')
(out/'pet-art').mkdir()
for i in range(1,len(art['pets'])+1):
    for name in (f'{i:02}.svg',f'{i:02}-still.svg'):
        shutil.copyfile(art_dir/'pet-art'/name,out/'pet-art'/name)
loader='<div id="loading" role="status" hidden><span></span></div>'
motion='<button hidden id="motion" type="button">Pause animations</button>'
portrait=f'<figure><img src="/assets/visit.svg" alt="{b.person} with two small dogs" width="560" height="315" id="visit" fetchpriority="high" referrerpolicy="no-referrer" data-animation="{esc(art["main"])}"><figcaption><a class="portrait-name" href="/about/">{b.person}</a>{motion}</figcaption></figure>'
accent='<span class="mascot" aria-hidden="true"></span>'
def divider(kind=''):
    return f'<div class="pet-divider" aria-hidden="true"><span class="mascot" data-kind="{kind}"></span></div>'
cta=f'<a href="sms:{phone}" class="button">Text Us to Book</a>'
actions=f'<div class="actions">{cta}<a class="secondary-button" href="/book.html">Book Online</a></div>'
nav_links='<a href="/about/">About</a><a href="/#services">Services</a><a href="/pricing/">Pricing</a><a href="/#schedules">Schedules</a><a href="/faq/">FAQ</a><a href="/contact/">Contact</a>'
text_number=f'<a class="header-phone" href="sms:{phone}"><span>Text us</span><strong>{b.display_phone}</strong></a>'
site_header=f"""<header class="site-header" id="navbar"><div class="header-inner">
<a class="brand" href="/" aria-label="PetVax home">PetVax</a>
<nav class="desktop-nav" aria-label="Main">{nav_links}</nav>
{text_number}
<details class="header-menu" id="mobile-menu"><summary aria-label="Menu"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Menu</span></summary>
<nav aria-label="Mobile navigation">{nav_links}<a href="/book.html" class="button">Book Online</a></nav></details>
</div></header>"""
pages['/guides/leptospirosis-nyc/']=('Leptospirosis vaccination in NYC',
    'Bring your dog’s vaccine record and ask your veterinarian whether leptospirosis is listed and when to review it.',
    [('What to bring','Check whether your dog’s record names leptospirosis separately or lists it in a combination product. Bring the record so the clinician can check what was given.'),
    ('Questions for a city walk','Tell the clinician about parks, puddles and other places your dog explores. Ask your veterinarian how your dog’s history affects the next visit.')])
pages['/faq/']=('At-home pet vaccination FAQ','Check service limits, visit preparation, paperwork and scheduling before you request an appointment.',[])
pages['/book.html']=('Request an at-home pet vaccination visit', b.pricing + " " + b.eligibility, [])
pages['/']=('At-Home Dog & Cat Vaccinations in Hell’s Kitchen, NYC',f'Pet vaccinations at home in Hell’s Kitchen, Manhattan. {price} includes the visit, pre-vaccination assessment and one vaccine. Text us to book.',[])
for species in ('dog','cat'):
    pages[f'/guides/{species}-breeds/']=(f'{species.title()} breeds and home visits',f'Find a breed or coat type and prepare for a {species} vaccination visit in a Manhattan apartment.',[])

def breeds(kind):
    data=json.loads((art_dir/'breeds.json').read_text())
    labels=''.join(f'<li>{esc(v)}</li>' for v in data[kind]+data['other'])
    text='<p>For short-nosed dogs such as French Bulldogs and Pugs, describe how they cope with excitement. For a small dog such as a Chihuahua or Yorkie, explain how they prefer to be handled. For a large or energetic dog, plan a little space away from the entryway.</p>' if kind=='dog' else '<p>Domestic shorthair, medium hair and longhair describe coat types. A shelter record may use DSH, DMH or DLH. For a Maine Coon or Ragdoll, leave space for a large carrier. Tell us if your cat hides from unfamiliar people.</p>'
    text+=divider(kind)+f'<p>Breed alone does not set a vaccine schedule. You can enter a mix, an unlisted name or “Unknown” at intake.</p><label>Find a {kind} breed<input type="search" id="find"></label><output id="matches" aria-live="polite"></output><ul id="breeds">{labels}</ul>'
    if kind=='cat':
        return text+'<p>These examples are alphabetical. The city dog licensing data cannot establish cat breed popularity.</p>'
    d=json.loads((here/'dogs.json').read_text())
    rows=''.join(f'<tr><td>{esc(label)}</td><td>{count}</td></tr>' for label,count in d['labels'])
    return text+f"""<h2>What local license records show</h2>
    <p>The NYC {d['year']} extract contains {sum(d['totals'].values()):,} active license periods across 10019 ({d['totals']['10019']:,}) and 10036 ({d['totals']['10036']:,}). The latest issue date in these records is December 31, 2025.</p>
    <table><caption>Most frequent labels in the two ZIP codes</caption><thead><tr><th scope="col">Recorded label</th><th scope="col">License periods</th></tr></thead><tbody>{rows}</tbody></table>
    <p>Renewals can count the same dog twice. Unlicensed dogs are absent. These ZIP codes include areas outside Hell’s Kitchen. We kept unknowns and counted crossbreeds under their recorded names, separately from purebred labels.</p>
    <a href="https://data.cityofnewyork.us/Health/NYC-Dog-Licensing-Dataset/nu7n-tubp">NYC Dog Licensing Dataset</a> · Retrieved {d['date']}"""

def questions(n):
    return ''.join((divider() if i and i%5==0 else '') +
                   f'<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>'
                   for i,(q,a) in enumerate(faq[:n]))
def booking():
    provider={'preview':'Preview only. Sending is disabled.','legacy':'FormSubmit will forward your request to PetVax.','office':'PetVax Office will store your request.'}[mode]
    action={'preview':'#','legacy':'https://formsubmit.co/petvaxnyc@gmail.com','office':'https://office.petvax.org/api/public/leads'}[mode]
    code = ''
    if b.referral_enabled and mode != 'office':
        code = '<label>Referral code (optional)<input name="referral_code" autocomplete="off" maxlength="24" pattern="[A-Za-z0-9]{4,24}" placeholder="Code only, no names"></label>'
    form = (here/'book.html').read_text()
    for token, value in {'action':action, 'mode':mode, 'provider':provider, 'lock':'disabled' if preview else '',
                         'area':area, 'quote':b.pricing, 'additional':str(b.additional),
                         'records':b.documentation,'code':code}.items():
        form = form.replace('@'+token, value)
    if mode=='legacy':
        form=form.replace('</form>',f'<input type="hidden" name="_next" value="{base}/confirmation-booking.html"><input type="hidden" name="_captcha" value="true"><input type="hidden" name="_subject" value="New PetVax Appointment Booking!"><input type="hidden" name="_template" value="table"></form>')
    if mode=='office':
        form=form.replace('action="'+action+'"','data-endpoint="'+action+'" action="#"').replace('type="submit"', 'type="submit" disabled')+'<noscript>Text PetVax to request a visit without JavaScript.</noscript>'
    return form+'<p id="thanks" hidden tabindex="-1" class="tint">Request received. Your visit is not confirmed yet. PetVax will contact you to agree on a time.</p>'
def link(path):
    return f'<a href="{path}">{esc(pages[path][0])}</a>'
def vaccine_details():
    return f"""<div class="information-panel"><h3>What’s on your pet’s record?</h3>
    <details><summary>Dog vaccines</summary><p>Look for DHPP or DHPPi, Bordetella, leptospirosis, Lyme disease and canine influenza. Bring the original record so the veterinarian can review each entry.</p><p>{link('/services/dog-vaccinations/')} · {link('/guides/leptospirosis-nyc/')}</p></details>
    <details><summary>Cat vaccines</summary><p>Look for FVRCP and a separate entry for feline leukemia virus (FeLV). Note any upcoming boarding deadlines.</p><p>{link('/services/cat-vaccinations/')}</p></details>
    <p>Ask about specific products before booking. {b.eligibility} For rabies, see our <a href="/services/rabies-vaccination/">NYC certificate guide</a>.</p></div>"""


def schedule_details():
    return """<section id="schedules"><h2>Vaccination schedules</h2><p>Your veterinarian can use prior doses, age, lifestyle and vaccine labeling to plan the next visit. Start with the dates on your pet’s records.</p>
    <div class="information-panel">
    <details><summary>Puppy vaccine schedule</summary><p>Gather dated doses from the breeder or shelter. Ask your veterinarian about the next dose and when your puppy can start classes.</p><a href="/guides/puppy-vaccinations/">Preparing for puppy vaccinations</a></details>
    <details><summary>Kitten vaccine schedule</summary><p>Keep each littermate’s records separate. Ask which vaccinations were given before adoption and when to return.</p><a href="/guides/kitten-vaccinations/">Preparing for kitten vaccinations</a></details>
    <details><summary>Adult dog and cat boosters</summary><p>Compare your last visit with reminder dates. Confirm timing with your veterinarian before a change in routine, travel or daycare.</p><a href="/guides/adult-boosters/">Planning adult boosters</a></details>
    </div></section>"""


def sharing(channel):
    def message(path, intro, audience=''):
        url = f"{base}{path}?utm_source={channel}&utm_medium=community&utm_campaign=local"
        if audience:
            url += f"&utm_content={audience}"
        copy = (f"{intro} {b.name} offers at-home dog and cat vaccinations in Hell’s Kitchen. "
                f"{b.pricing} Text {b.display_phone} to check eligibility and confirm a visit.")
        return f"""<div class="share-copy"><p>{esc(copy)} <a href="{esc(url)}">{esc(url)}</a></p>
        <button type="button" class="secondary-button" hidden>Copy message</button>
        <output aria-live="polite"></output></div>"""

    if channel == 'referral':
        return '<div class="information-panel"><h2>Share with a neighbor</h2>' + message('/', 'Looking for a home visit?') + '</div>'
    items = ''.join(
        f'<details><summary>{esc(label)}</summary>{message(path, intro, audience)}</details>'
        for audience, (label, path, intro) in partner_messages.items()
    )
    return f'<div class="information-panel"><h2>Messages to share</h2>{items}</div>'


def referrals():
    if not b.referral_enabled:
        return ""
    name, terms, _ = pages['/referrals/']
    return f'<section class="tint"><h2>{name}</h2><p>{terms}</p><a href="/referrals/">How to refer a neighbor</a></section>'


def home():
    cards=''.join(f'<a href="/services/{slug}/"><span aria-hidden="true">0{i} ↗</span><h3>{name}</h3>{desc}</a>' for i,(slug,name,desc) in enumerate([
        ('dog-vaccinations','Dog vaccines','Plan for boosters, a new puppy or a daycare deadline.'),
        ('cat-vaccinations','Cat vaccines','Keep your cat in familiar surroundings for the visit.'),
        ('microchipping','Microchipping','Check existing records and ask about chip registration.')],1))
    return f"""<div class="hero"><div><span class="eyebrow">House calls · Manhattan, NYC</span>
    <h1>{esc(pages['/'][0])}</h1>
    <p class="hero-intro">Affordable pet vaccinations. At home. In your neighborhood.</p>
    <div class="price-card" id="pricing"><p class="price-lead"><strong>{price}</strong> <span>per visit</span></p>
    <ul><li>House call and pre-vaccination assessment</li><li>One vaccine for one eligible pet</li></ul>
    <p>Each additional vaccine is ${b.additional}. <a href="/pricing/">Pricing details</a></p></div>
    <div class="hero-contact"><a href="sms:{phone}" class="hero-number"><span class="contact-label">Text Us to Book</span>{b.display_phone}</a><a href="/book.html" class="secondary-button">Book Online</a></div>
    <p class="fine">Appointments require confirmation. {b.eligibility}</p></div>{portrait}</div>
    <div class="strip"><strong>Serving {area}</strong>{accent}</div>
    <section id="services"><p class="eyebrow">Our services</p><h2 class="accented">Vaccinations and microchipping{accent}</h2>
    <p>Skip the trip across town and the wait with other pets. Choose a quiet room at home and let us know if a text on arrival would help.</p>
    <div class="cards">{cards}</div>{vaccine_details()}</section>
    {chart}{referrals()}
    {divider()}<section class="tint" id="about"><h2>How a home visit works</h2><p>Meet <a href="/about/"><strong>{b.person}</strong></a>, the person behind {b.name}.</p>
    <ol><li>Text to check availability, pricing and what records to have ready.</li><li>Confirm who will attend and how your pet’s eligibility and veterinary authorization will be established.</li><li>{b.documentation} <a href="/vaccination-certificates/">About records and certificates</a></li></ol>
    <img class="care-photo" src="/assets/michael2.jpg" alt="{b.person} with a pet" loading="lazy" decoding="async" width="1280" height="852">
    <h3>Where do you travel?</h3><p>We visit {area}. Near Midtown West? Text the nearest cross streets to check availability.</p>
    <p>{link('/service-area/')} · {link('/service-area/hells-kitchen/')}</p></section>
    {schedule_details()}
    <section id="before-book"><h2 class="accented">Before you book{accent}</h2>{questions(5)}<p>{link('/faq/')}</p></section>
    <section id="contact-form" class="booking-panel"><h2 class="accented">Request an appointment{accent}</h2><p>Serving {area}.</p><p><a class="contact-number" href="sms:{phone}">{b.display_phone}</a><br>Texting is preferred.</p>{actions}</section>"""


canine = ('https://www.aaha.org/resources/2022-aaha-canine-vaccination-guidelines/', 'AAHA canine vaccination guidelines')
feline = ('https://www.aaha.org/resources/2020-aahaaafp-feline-vaccination-guidelines/', 'AAHA/AAFP feline vaccination guidelines')
refs = {
    '/services/rabies-vaccination/': [('https://www.nyc.gov/site/doh/health/health-topics/rabies.page', 'NYC Health on rabies'),
                                    ('https://www.nyc.gov/assets/doh/downloads/pdf/about/healthcode/health-code-article11.pdf','NYC Health Code Article 11 (PDF)')],
    '/services/dog-vaccinations/': [canine], '/guides/puppy-vaccinations/': [canine],
    '/guides/leptospirosis-nyc/': [canine], '/services/cat-vaccinations/': [feline],
    '/guides/kitten-vaccinations/': [feline], '/guides/adult-boosters/': [canine, feline],
}
related = {
    '/services/dog-vaccinations/': ['/guides/puppy-vaccinations/', '/guides/leptospirosis-nyc/', '/guides/boarding-daycare-vaccines-nyc/'],
    '/services/cat-vaccinations/': ['/guides/kitten-vaccinations/', '/guides/adult-boosters/'],
    '/services/rabies-vaccination/': ['/vaccination-certificates/'],
    '/vaccination-certificates/': ['/services/rabies-vaccination/', '/guides/boarding-daycare-vaccines-nyc/'],
    '/service-area/': ['/service-area/hells-kitchen/', '/partners/'],
    '/service-area/hells-kitchen/': ['/services/dog-vaccinations/', '/services/cat-vaccinations/', '/guides/puppy-vaccinations/'],
    '/pricing/': ['/services/microchipping/', '/service-area/'],
    '/faq/': ['/vaccination-certificates/', '/guides/adult-boosters/'],
    '/guides/puppy-vaccinations/': ['/services/dog-vaccinations/'],
    '/guides/kitten-vaccinations/': ['/services/cat-vaccinations/'],
}


def body(path):
    title,desc,sections=pages[path]
    if path=='/':return home()
    control='' if path=='/about/' else motion
    x=f'<article><div class="article-top"><span><a href="/">Home</a> / {b.name}</span>{control}</div><h1>{esc(title)}</h1><p class="lede">{esc(desc)}</p>'
    if path=='/about/':x+=portrait
    if path=='/book.html':x+=booking()+divider()
    if path=='/pricing/':x+=chart
    if path=='/partners/':x+=sharing('partnership')
    if path=='/referrals/':x+=sharing('referral')
    if path=='/contact/' and b.review_url:
        x+=f'<p><a data-review href="{esc(b.review_url)}">Share an honest Google review</a></p>'
    if path=='/faq/':x+=questions(len(faq))
    if '-breeds/' in path:x+=breeds(path.split('/')[2].split('-')[0])
    kind='dog' if any(t in path for t in ('/dog-','/puppy-','/leptospirosis-')) else 'cat' if any(t in path for t in ('/cat-','/kitten-')) else ''
    for i,(h,p) in enumerate(sections):
        if i==1:x+=divider(kind)
        x+=f'<h2>{esc(h)}</h2><p>{esc(p)}</p>'
    if path in refs:
        x+='<p>Further reading · '+' · '.join(f'<a href="{u}">{label}</a>' for u,label in refs[path])+'</p>'
    if path in related:
        x+='<p>'+' · '.join(link(p) for p in related[path])+'</p>'
    if path=='/privacy/':
        x+='''<h2>Measurement choices</h2><p>Google Tag Manager loads analytics and advertising tools on public pages. Booking form fields are kept separate. By default they count page views and actions such as opening a text message, following a booking link or viewing prices. Global Privacy Control turns this off, and you can turn it off below. If you allow campaign labels, this tab also remembers which approved link brought you here until you close it. Contact details and pet records are excluded. You can change your preference here.</p>
        <div id="analytics-choice" hidden><label>Measurement on this browser<select>
        <option value="default">Page views and interaction events (default)</option>
        <option value="yes">Default plus campaign labels in this tab</option>
        <option value="no">Off</option></select></label><output aria-live="polite"></output></div>'''
    if path != '/book.html':
        if path == '/pricing/':
            x+=f'<p>{b.eligibility} {b.documentation}</p>'
        elif path == '/services/microchipping/':
            x+=f'<p class="tint">{b.chip} {b.eligibility} <a href="/pricing/">See vaccination prices separately</a></p>'
        elif path == '/services/rabies-vaccination/':
            x+='<p>Contact PetVax about general visit requests. Confirm rabies arrangements separately with a licensed veterinarian.</p>'
        else:
            x+=f'<p class="tint">{b.pricing} {b.eligibility} <a href="/pricing/">Pricing details</a></p>'
        x+=actions
    else:
        x+=f'<p>Texting is preferred. <a href="sms:{phone}">Text us at {b.display_phone}</a> to arrange a visit.</p>'
    return x+'</article>'

guides=''.join('<li>'+link(path)+'</li>' for path in pages if path.startswith(('/guides/','/vaccination-','/services/rabies')))
for path,(title,desc,_) in pages.items():
    url=base+path
    meta_title = f"At-Home Pet Vaccinations NYC | {price} | PetVax" if path == "/" else f"{title} | {b.name}"
    robots='<meta name="robots" content="noindex,nofollow">' if preview else ''
    tags = '' if preview else privacy + (gtm if path != '/book.html' else '')
    mobile='' if path=='/book.html' else f'<div class="mobile"><a href="sms:{phone}" class="button">Text {b.display_phone}</a><a href="/book.html">Book Online</a></div>'
    write(path+('index.html' if path.endswith('/') else ''),f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="referrer" content="strict-origin"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(meta_title)}</title>{robots}<meta name="description" content="{esc(desc)}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{esc(meta_title)}"><meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:description" content="{esc(desc)}"><meta property="og:image" content="{base}/assets/visit.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/json" title="PetVax business information" href="/api/public/business-info.json"><link rel="icon" href="/assets/logo-small.jpeg"><link rel="stylesheet" href="/site.css?v=20261227"><link rel="modulepreload" href="/pet-art.js"><script type="module" src="/site.js?v=20261227"></script>
<script type="application/ld+json">{schema(path,title,desc,faq)}</script>{tags}</head><body data-mode="{mode}"><a class="skip" href="#main">Skip to content</a>
{site_header}
<main id="main"{" data-pricing" if path=="/pricing/" else ""}>{body(path)}<details><summary>Pet owner guides and records</summary><ul>{guides}</ul></details></main>
<footer><p><b>{b.name} · {area}</b><br>{b.person}<br>Appointments require confirmation. For emergencies, contact an emergency animal hospital.</p>
<nav aria-label="Footer"><a href="/contact/">Contact</a><a href="sms:{phone}">Text {b.display_phone}</a><a href="/privacy/">Privacy</a><a href="/partners/">Partners</a><a href="{b.instagram}">Instagram</a></nav></footer>{mobile}{loader}</body></html>""")
for file in root.glob('confirmation*.html'):
    # Preserve legacy URLs without implying that a click reached the practice.
    msg='If you sent a request, wait for PetVax to confirm your visit.' if file.name=='confirmation-booking.html' else 'Please contact PetVax to confirm your visit.'
    write(file.name,f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="referrer" content="strict-origin"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Next steps | PetVax</title><link rel="stylesheet" href="/site.css"><main><h1>Next steps</h1><p>{msg}</p><a href="/">Return home</a></main></html>')
# Pages serves this with HTTP 404 for unknown paths, including /office/ on this host.
write('404.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="referrer" content="strict-origin"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Page not found | PetVax NYC</title><link rel="stylesheet" href="/site.css"></head><body><main><h1>Page not found</h1><p>This page is not available. You can <a href="/">return home</a>, <a href="/pricing/">check pricing</a> or <a href="/book.html">request a visit</a>.</p></main></body></html>')
# Owner approved public search, retrieval and AI training/grounding access.
# Keep previews and private Office routes restricted.
public = f"User-agent: *\nDisallow: /office/\nAllow: /\n\nSitemap: {base}/sitemap.xml\n"
write("robots.txt", "User-agent: *\nDisallow: /\n" if preview else public)
if not preview:
    write(KEY + ".txt", KEY)
write("api/public/business-info.json", json.dumps(b.public_info(), ensure_ascii=False, indent=2) + "\n")
write("llms.txt", b.summary(pages))
# Dates describe substantive route edits, never the date of a rebuild.
modified = dict.fromkeys(("/", "/book.html", "/pricing/", "/faq/", "/about/", "/privacy/",
                          "/services/dog-vaccinations/", "/services/cat-vaccinations/",
                          "/services/rabies-vaccination/", "/service-area/", "/partners/",
                          "/vaccination-certificates/", "/guides/adult-boosters/",
                          "/service-area/hells-kitchen/", "/guides/puppy-vaccinations/"), "2026-12-24")
modified.update(dict.fromkeys(("/", "/book.html", "/pricing/", "/faq/", "/about/", "/service-area/",
                               "/services/microchipping/", "/privacy/"), "2026-12-26"))
entries = ""
for path in pages:
    stamp = f"<lastmod>{modified[path]}</lastmod>" if path in modified else ""
    entries += f"<url><loc>{base}{path}</loc>{stamp}</url>\n"
write("sitemap.xml", '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries + "</urlset>\n")
print(mode,len(pages),'public routes')
